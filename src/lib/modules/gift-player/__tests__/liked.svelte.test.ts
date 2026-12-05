// @vitest-environment jsdom
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
	createLiked,
	likedStorageKey,
	readLiked,
	writeLiked,
	type LikedStorage
} from '../audio/liked.svelte';

class MemoryStorage implements LikedStorage {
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

const BROKEN: LikedStorage = {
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

describe('readLiked / writeLiked', () => {
	it('stores likes under a per-song key and removes them when unliked', () => {
		const storage = new MemoryStorage();
		writeLiked(storage, 'a', true);
		expect(storage.data.get(likedStorageKey('a'))).toBe('1');
		expect(readLiked(storage, 'a')).toBe(true);
		expect(readLiked(storage, 'b')).toBe(false);

		writeLiked(storage, 'a', false);
		expect(storage.data.size).toBe(0);
	});

	it('does not throw when storage fails or is unavailable', () => {
		expect(readLiked(BROKEN, 'a')).toBe(false);
		expect(() => writeLiked(BROKEN, 'a', true)).not.toThrow();
		expect(readLiked(null, 'a')).toBe(false);
		expect(() => writeLiked(undefined, 'a', true)).not.toThrow();
	});
});

describe('createLiked', () => {
	let cleanup: (() => void) | null = null;
	afterEach(() => {
		cleanup?.();
		cleanup = null;
	});

	function mount(storage: LikedStorage | null, id = () => 'song') {
		let liked!: ReturnType<typeof createLiked>;
		cleanup = $effect.root(() => {
			liked = createLiked(id, () => storage);
		});
		flushSync();
		return liked;
	}

	it('starts unliked and toggles while persisting changes', () => {
		const storage = new MemoryStorage();
		const liked = mount(storage);
		expect(liked.liked).toBe(false);

		liked.toggle();
		expect(liked.liked).toBe(true);
		expect(readLiked(storage, 'song')).toBe(true);

		liked.toggle();
		expect(liked.liked).toBe(false);
		expect(readLiked(storage, 'song')).toBe(false);
	});

	it('restores the saved like state on mount', () => {
		const storage = new MemoryStorage();
		writeLiked(storage, 'song', true);
		expect(mount(storage).liked).toBe(true);
	});

	it('works without storage (the like state is simply not persisted)', () => {
		const liked = mount(BROKEN);
		liked.toggle();
		expect(liked.liked).toBe(true);
	});

	it('re-reads the like state when the song changes', () => {
		const storage = new MemoryStorage();
		writeLiked(storage, 'b', true);
		let id = $state('a');
		const liked = mount(storage, () => id);
		expect(liked.liked).toBe(false);

		id = 'b';
		flushSync();
		expect(liked.liked).toBe(true);
	});
});
