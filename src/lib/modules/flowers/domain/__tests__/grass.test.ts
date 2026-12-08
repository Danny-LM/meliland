import { describe, expect, it } from 'vitest';
import {
	ambientBlades,
	BLADES_PER_CLICK,
	clickBlades,
	MAX_CLICKS,
	parseClicks,
	pushClick,
	serializeClicks
} from '../grass';

describe('grass blades', () => {
	it('keeps background blades consistent and within bounds', () => {
		const a = ambientBlades();
		expect(a).toEqual(ambientBlades());
		expect(a.length).toBe(130);

		for (const b of a) {
			expect(b.x).toBeGreaterThanOrEqual(0);
			expect(b.x).toBeLessThanOrEqual(100);
		}
	});

	it('generates a consistent cluster of blades centered around each click', () => {
		const blades = clickBlades({ x: 0.5, seed: 42 });
		expect(blades).toHaveLength(BLADES_PER_CLICK);
		expect(blades).toEqual(clickBlades({ x: 0.5, seed: 42 }));
		for (const b of blades) expect(Math.abs(b.x - 50)).toBeLessThan(6);
	});

	it('keeps blades within the grass area when clicking near the edges', () => {
		for (const x of [0, 1]) {
			for (const b of clickBlades({ x, seed: 1 })) {
				expect(b.x).toBeGreaterThanOrEqual(1);
				expect(b.x).toBeLessThanOrEqual(99);
			}
		}
	});

	it('generates taller blades for clicks than for the background', () => {
		const maxAmbient = Math.max(...ambientBlades().map((b) => b.h));
		const minClick = Math.min(...clickBlades({ x: 0.3, seed: 9 }).map((b) => b.h));
		expect(minClick).toBeGreaterThanOrEqual(maxAmbient - 1);
	});
});

describe('persistence', () => {
	it('round-trips click data correctly', () => {
		const clicks = [
			{ x: 0.123, seed: 5 },
			{ x: 0.9, seed: 4294967295 }
		];
		expect(parseClicks(serializeClicks(clicks))).toEqual(clicks);
	});

	it('handles malformed or unexpected data gracefully', () => {
		expect(parseClicks(null)).toEqual([]);
		expect(parseClicks('')).toEqual([]);
		expect(parseClicks('{not valid json')).toEqual([]);
		expect(parseClicks('{"a":1}')).toEqual([]);
		expect(parseClicks('[[0.5],["x",1],[null,2],[0.2,1],[0.3,"s"]]')).toEqual([
			{ x: 0.2, seed: 1 }
		]);
	});

	it('clamps x to [0,1] and enforces the maximum limit while keeping the most recent clicks', () => {
		expect(parseClicks('[[5,1],[-3,2]]')).toEqual([
			{ x: 1, seed: 1 },
			{ x: 0, seed: 2 }
		]);
		const many = JSON.stringify(Array.from({ length: 200 }, (_, i) => [0.5, i]));
		const parsed = parseClicks(many);
		expect(parsed).toHaveLength(MAX_CLICKS);
		expect(parsed.at(-1)?.seed).toBe(199);
	});

	it('discards the oldest entries when pushing a new click', () => {
		let list: number[] = [];
		for (let i = 0; i < 10; i++) list = pushClick(list, i, 4);
		expect(list).toEqual([6, 7, 8, 9]);
	});
});
