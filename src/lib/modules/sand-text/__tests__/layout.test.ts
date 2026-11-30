import { describe, expect, it } from 'vitest';
import { LayoutCache } from '../layout/LayoutCache';
import { computeNormalizedOrder } from '../layout/ordering';
import { splitGraphemes } from '../layout/graphemes';
import { wrapText } from '../layout/wrap';
import { getAlignedX } from '../layout/alignment';
import { createRng } from '../physics/rng';
import type { TextLayoutResult } from '../types/layout';

const layout = (n: number): TextLayoutResult => ({
	lines: [String(n)],
	fontSize: 10,
	lineHeight: 12,
	startY: 0,
	alignment: 'center',
	targets: [],
	charCount: n
});

describe('LayoutCache', () => {
	it('evicts the least recently used entry (LRU)', () => {
		const cache = new LayoutCache(2);
		cache.set('a', layout(1));
		cache.set('b', layout(2));
		cache.get('a');
		cache.set('c', layout(3));
		expect(cache.has('a')).toBe(true);
		expect(cache.has('b')).toBe(false);
		expect(cache.size).toBe(2);
	});
});

describe('graphemes', () => {
	it('keeps emojis and combining characters intact', () => {
		expect(splitGraphemes('a👨‍👩‍👧é')).toEqual(['a', '👨‍👩‍👧', 'é']);
	});
});

describe('wrapText', () => {
	const measure = (s: string) => s.length * 10;

	it('wraps text at word boundaries', () => {
		expect(wrapText('one two three', 70, measure)).toEqual(['one two', 'three']);
	});

	it('preserves line breaks and removes empty lines', () => {
		expect(wrapText('a\n\nb', 100, measure)).toEqual(['a', 'b']);
	});

	it('breaks words that exceed the maximum width', () => {
		const lines = wrapText('supercalifragilistic', 80, measure);
		expect(lines.length).toBeGreaterThan(1);
		expect(lines.every((l) => measure(l) <= 80)).toBe(true);
		expect(lines.join('')).toBe('supercalifragilistic');
	});

	it('preserves text with no meaningful whitespace', () => {
		expect(wrapText('   ', 100, measure)).toEqual(['']);
	});
});

describe('ordering', () => {
	const ctx = (pattern: number) => ({ cols: 10, rows: 10, totalChars: 5, rng: createRng(pattern) });

	it('sequential ordering follows the character index', () => {
		expect(computeNormalizedOrder('sequential', 0, 0, 0, ctx(1))).toBe(0);
		expect(computeNormalizedOrder('sequential', 0, 0, 4, ctx(1))).toBe(1);
	});

	it('random ordering uses a seeded RNG (reproducible)', () => {
		const a = computeNormalizedOrder('random', 1, 1, 0, ctx(7));
		const b = computeNormalizedOrder('random', 1, 1, 0, ctx(7));
		expect(a).toBe(b);
	});

	it('center-out and wave patterns return values within [0, 1]', () => {
		for (const pattern of ['wave', 'center-out'] as const) {
			for (const [c, r] of [
				[0, 0],
				[9, 9],
				[5, 5]
			]) {
				const v = computeNormalizedOrder(pattern, c, r, 0, ctx(1));
				expect(v).toBeGreaterThanOrEqual(0);
				expect(v).toBeLessThanOrEqual(1);
			}
		}
	});
});

describe('alignment', () => {
	it('aligns text according to the specified mode', () => {
		expect(getAlignedX(100, 1000, 'center')).toBe(450);
		expect(getAlignedX(100, 1000, 'left')).toBe(60);
		expect(getAlignedX(100, 1000, 'right')).toBe(840);
	});
});
