import { describe, expect, it } from 'vitest';
import {
	MINI_BOTTOM_MAX,
	MINI_BOTTOM_MIN,
	MINI_LEFT_MAX,
	MINI_LEFT_MIN,
	miniPlacement
} from '../placement';

describe('miniPlacement', () => {
	it('is deterministic', () => {
		expect(miniPlacement(7)).toEqual(miniPlacement(7));
	});

	it('keeps values within their expected ranges', () => {
		for (let i = 0; i < 60; i++) {
			const p = miniPlacement(i);
			expect(p.left).toBeGreaterThanOrEqual(MINI_LEFT_MIN);
			expect(p.left).toBeLessThanOrEqual(MINI_LEFT_MAX);
			expect(p.bottom).toBeGreaterThanOrEqual(MINI_BOTTOM_MIN);
			expect(p.bottom).toBeLessThanOrEqual(MINI_BOTTOM_MAX);
			expect(p.scale).toBeGreaterThan(0.75);
			expect(p.scale).toBeLessThanOrEqual(1);
			expect(p.growDelay).toBeGreaterThanOrEqual(0);
			expect(p.swayDelay).toBeLessThanOrEqual(0);
		}
	});

	it('distributes tulips evenly, preventing them from overlapping too closely (up to 24)', () => {
		const range = MINI_LEFT_MAX - MINI_LEFT_MIN;
		for (let n = 2; n <= 24; n++) {
			const lefts = Array.from({ length: n }, (_, i) => miniPlacement(i).left).sort(
				(a, b) => a - b
			);
			let minGap = Infinity;
			for (let i = 1; i < lefts.length; i++) minGap = Math.min(minGap, lefts[i] - lefts[i - 1]);
			expect(minGap).toBeGreaterThan((range / n) * 0.3);
		}
	});

	it('places closer tulips in front of farther ones', () => {
		const a = miniPlacement(1);
		const b = miniPlacement(2);
		expect(a.depth < b.depth).toBe(a.z > b.z);
	});
});
