import { describe, expect, it } from 'vitest';
import {
	COMBO_WINDOW_MS,
	MAX_AMPLITUDE_FACTOR,
	nextCombo,
	pokeAmplitude,
	pokeDirection,
	pokeKeyframes
} from '../poke';

const angle = (rotate: string) => parseFloat(rotate);

describe('pokeDirection', () => {
	it('a poke from the left pushes right, and vice versa', () => {
		expect(pokeDirection(10, 0, 100)).toBe(1);
		expect(pokeDirection(90, 0, 100)).toBe(-1);
	});

	it('treats the exact center as the left side (never returning NaN or 0)', () => {
		expect(pokeDirection(50, 0, 100)).toBe(1);
	});
});

describe('nextCombo', () => {
	it('increments the combo within the time window and resets it after the window expires', () => {
		expect(nextCombo(0, 1000, 1000 + COMBO_WINDOW_MS)).toBe(1);
		expect(nextCombo(3, 1000, 1000 + COMBO_WINDOW_MS)).toBe(4);
		expect(nextCombo(3, 1000, 1000 + COMBO_WINDOW_MS + 1)).toBe(0);
	});
});

describe('pokeAmplitude', () => {
	it('increases with the combo count but never exceeds the maximum', () => {
		expect(pokeAmplitude(10, 0)).toBe(10);
		expect(pokeAmplitude(10, 1)).toBeCloseTo(13.5);
		expect(pokeAmplitude(10, 50)).toBe(10 * MAX_AMPLITUDE_FACTOR);
	});
});

describe('pokeKeyframes', () => {
	it('starts at the current rotation, ends at rest, and keeps offsets in ascending order', () => {
		const frames = pokeKeyframes(8, 1, 3);
		expect(frames[0]).toMatchObject({ offset: 0, rotate: '3deg' });
		expect(frames.at(-1)).toMatchObject({ offset: 1, rotate: '0deg' });

		for (let i = 1; i < frames.length; i++) {
			expect(frames[i].offset).toBeGreaterThan(frames[i - 1].offset);
		}
	});

	it('first peaks in the direction of the poke, then bounces in the opposite direction', () => {
		const right = pokeKeyframes(8, 1);
		expect(angle(right[1].rotate)).toBeCloseTo(8);
		expect(angle(right[2].rotate)).toBeLessThan(0);

		const left = pokeKeyframes(8, -1);
		expect(angle(left[1].rotate)).toBeCloseTo(-8);
		expect(angle(left[2].rotate)).toBeGreaterThan(0);
	});

	it('gradually settles down, with each peak smaller than the previous one', () => {
		const peaks = pokeKeyframes(10, 1)
			.slice(1, -1)
			.map((f) => Math.abs(angle(f.rotate)));
		for (let i = 1; i < peaks.length; i++) expect(peaks[i]).toBeLessThan(peaks[i - 1]);
	});
});
