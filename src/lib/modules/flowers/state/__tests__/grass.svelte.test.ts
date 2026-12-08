import { describe, expect, it } from 'vitest';
import { GRASS_STORAGE_KEY, MAX_CLICKS } from '../../domain/grass';
import { createGrassGarden, type GrassStorage } from '../grass.svelte';

class MemoryStorage implements GrassStorage {
	data = new Map<string, string>();
	getItem(key: string) {
		return this.data.get(key) ?? null;
	}
	setItem(key: string, value: string) {
		this.data.set(key, value);
	}
	removeItem(key: string) {
		this.data.delete(key);
	}
}

const BROKEN: GrassStorage = {
	getItem() {
		throw new Error('blocked');
	},
	setItem() {
		throw new Error('blocked');
	},
	removeItem() {
		throw new Error('blocked');
	}
};

function seeded() {
	let n = 0;
	return () => (n = (n + 0.137) % 1);
}

describe('createGrassGarden', () => {
	it('adds a new grass clump with each click and marks it as fresh', () => {
		const storage = new MemoryStorage();
		const garden = createGrassGarden({ storage: () => storage, random: seeded() });
		garden.add(0.25);
		expect(garden.clicks).toHaveLength(1);
		expect(garden.clicks[0]).toMatchObject({ x: 0.25, fresh: true });
		expect(storage.data.has(GRASS_STORAGE_KEY)).toBe(true);
	});

	it('restores saved clicks without animation and preserves their seeds', () => {
		const storage = new MemoryStorage();
		const a = createGrassGarden({ storage: () => storage, random: seeded() });
		a.add(0.1);
		a.add(0.8);

		const b = createGrassGarden({ storage: () => storage });
		b.load();
		expect(b.clicks.map((c) => [c.x, c.seed])).toEqual(a.clicks.map((c) => [c.x, c.seed]));
		expect(b.clicks.every((c) => !c.fresh)).toBe(true);
	});

	it('clamps x to the valid range and enforces the maximum click limit', () => {
		const garden = createGrassGarden({ storage: () => new MemoryStorage(), random: seeded() });
		garden.add(-4);
		garden.add(9);
		expect(garden.clicks.map((c) => c.x)).toEqual([0, 1]);
		for (let i = 0; i < MAX_CLICKS + 20; i++) garden.add(0.5);
		expect(garden.clicks).toHaveLength(MAX_CLICKS);
	});

	it('generates unique IDs even after older clicks are discarded', () => {
		const garden = createGrassGarden({ storage: () => null, random: seeded(), max: 3 });
		for (let i = 0; i < 10; i++) garden.add(0.5);
		const ids = garden.clicks.map((c) => c.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('works correctly without storage or when storage is unavailable', () => {
		for (const storage of [null, BROKEN]) {
			const garden = createGrassGarden({ storage: () => storage, random: seeded() });
			expect(() => garden.load()).not.toThrow();
			expect(() => garden.add(0.4)).not.toThrow();
			expect(garden.clicks).toHaveLength(1);
			expect(() => garden.clear()).not.toThrow();
			expect(garden.clicks).toHaveLength(0);
		}
	});

	it('clear also removes saved data', () => {
		const storage = new MemoryStorage();
		const garden = createGrassGarden({ storage: () => storage, random: seeded() });
		garden.add(0.5);
		garden.clear();
		expect(storage.data.has(GRASS_STORAGE_KEY)).toBe(false);
	});
});
