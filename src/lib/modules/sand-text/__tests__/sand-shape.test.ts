import { describe, expect, it } from 'vitest';
import { FallingSystem } from '../physics/FallingSystem';
import { PileGrid } from '../physics/PileGrid';
import { SandSimulation } from '../physics/SandSimulation';
import { createRng } from '../physics/rng';
import type { TextLayoutResult } from '../types/layout';
import { frag, song } from './helpers';

function pileWith(cols: number, rows: number, heights: number[] | number, seed = 1) {
	const pile = new PileGrid(createRng(seed));
	pile.resize(cols, rows, 1);
	for (let c = 0; c < cols; c++) {
		const h = typeof heights === 'number' ? heights : heights[c];
		for (let r = 0; r < h; r++) pile.depositAt(c, rows - 1 - r, 0);
	}
	return pile;
}

function columnHeights(pile: PileGrid): number[] {
	const out: number[] = [];
	for (let c = 0; c < pile.cols; c++) {
		let n = 0;
		for (let r = 0; r < pile.rows; r++) if (pile.cells[r * pile.cols + c] !== 0) n++;
		out.push(n);
	}
	return out;
}

describe('PileGrid.reclaimRandomTops', () => {
	it('preserves the grain count and only removes the topmost grain from each column', () => {
		const pile = pileWith(40, 60, 20);
		const before = pile.grainCount;
		const rowsBefore = Array.from({ length: pile.cols }, (_, c) => {
			const rows: number[] = [];
			for (let r = 0; r < pile.rows; r++) if (pile.cells[r * pile.cols + c]) rows.push(r);
			return rows;
		});

		const got = pile.reclaimRandomTops(300);
		expect(got).toHaveLength(300);
		expect(pile.grainCount).toBe(before - 300);

		for (let c = 0; c < pile.cols; c++) {
			const taken = got
				.filter((g) => g.col === c)
				.map((g) => g.row)
				.sort((a, b) => a - b);
			expect(taken).toEqual(rowsBefore[c].slice(0, taken.length));
		}
	});

	it('does not favor the left side (unlike row-based removal)', () => {
		const mean = (g: { col: number }[]) => g.reduce((s, x) => s + x.col, 0) / g.length;

		const byRows = pileWith(100, 40, 10).reclaimGrains(60);
		expect(mean(byRows)).toBeLessThan(35);

		const random = pileWith(100, 40, 10).reclaimRandomTops(60);
		expect(Math.abs(mean(random) - 50)).toBeLessThan(12);
	});

	it('returns all available grains and leaves the pile empty when asked for more than it contains', () => {
		const pile = pileWith(10, 10, 3);
		expect(pile.reclaimRandomTops(1000)).toHaveLength(30);
		expect(pile.grainCount).toBe(0);
		expect(pile.reclaimRandomTops(5)).toEqual([]);
	});

	it('produces an uneven profile instead of a perfectly flat layer', () => {
		const pile = pileWith(100, 60, 30);
		pile.reclaimRandomTops(1000);
		const h = columnHeights(pile).filter((x) => x > 0);
		expect(Math.max(...h) - Math.min(...h)).toBeGreaterThanOrEqual(3);
	});
});

describe('PileGrid · shelf jumping', () => {
	it('settling eventually completes without losing or creating grains', () => {
		const rng = createRng(9);
		const pile = new PileGrid(rng);
		pile.resize(60, 80, 1);
		for (let i = 0; i < 1500; i++) pile.depositAt(rng.range(0, 59), rng.range(0, 40), 0);
		const count = pile.grainCount;

		let passes = 0;
		while (pile.stepSettle(1) && passes < 5000) passes++;
		expect(passes).toBeLessThan(5000);
		expect(pile.grainCount).toBe(count);
		let counted = 0;
		for (const v of pile.cells) if (v !== 0) counted++;
		expect(counted).toBe(count);
	});
});

describe('FallingSystem · reuse and distribution', () => {
	function fill(sys: FallingSystem, n: number) {
		for (let i = 0; i < n; i++) sys.spawn(i, 0, 0, 0);
	}

	it('takeRandom removes distinct grains from across the entire array', () => {
		const sys = new FallingSystem(createRng(4));
		fill(sys, 1000);
		const xs: number[] = [];
		const taken = sys.takeRandom(200, xs, [], []);
		expect(taken).toBe(200);
		expect(sys.count).toBe(800);
		expect(new Set(xs).size).toBe(200);
		expect(xs.some((x) => x < 500)).toBe(true);
		expect(xs.some((x) => x >= 800)).toBe(true);
	});

	it('takeRandom never removes more grains than are available', () => {
		const sys = new FallingSystem(createRng(4));
		fill(sys, 10);
		expect(sys.takeRandom(50, [], [], [])).toBe(10);
		expect(sys.count).toBe(0);
	});

	it('disperse spreads landings across both time and space', () => {
		function landing(dispersed: boolean) {
			const rng = createRng(2);
			const sys = new FallingSystem(rng);
			const pile = new PileGrid(rng);
			pile.resize(100, 1000, 3);
			for (let i = 0; i < 600; i++) sys.spawn(150 + (i % 10), 0, 0, 0);
			if (dispersed) sys.disperse(70, 0.45);

			const params = { gravity: 850, airResistance: 0.992, wind: 0, dispersion: 0 };
			let f10 = -1;
			let f90 = -1;
			for (let f = 0; f < 900; f++) {
				sys.update(1 / 60, params, pile, 300, 3000, 3);
				if (f10 < 0 && pile.grainCount >= 60) f10 = f;
				if (f90 < 0 && pile.grainCount >= 540) f90 = f;
			}
			const cols = columnHeights(pile).filter((h) => h > 0).length;
			return { window: f90 - f10, cols, total: pile.grainCount };
		}

		const tight = landing(false);
		const spread = landing(true);
		expect(spread.total).toBe(600);
		expect(spread.cols).toBeGreaterThan(tight.cols * 2);
		expect(spread.window).toBeGreaterThan(tight.window * 1.5);
	});
});

describe('SandSimulation · sand forms dunes instead of a flat slab', () => {
	const COLS = 120;
	const ROWS = 260;

	function layout(rows: number): TextLayoutResult {
		const targets = [];
		for (let row = 4; row < 4 + rows; row++) {
			for (let col = 3; col < COLS - 3; col++) {
				targets.push({ col, row, x: col * 2, y: row * 2, order: col / COLS });
			}
		}
		return {
			lines: ['x'],
			fontSize: 10,
			lineHeight: 12,
			startY: 0,
			alignment: 'center',
			targets,
			charCount: 1
		};
	}

	function finalProfile(seed: number, reducedMotion = false) {
		const sim = new SandSimulation({ seed, reducedMotion });
		sim.setViewport(COLS * 2, ROWS * 2, 2);
		const fragment = song({ sequence: [frag('x')] }).fragments[0];
		sim.beginFragmentFormation('a', fragment, layout(25));
		sim.step(0.016, 'hold', 0, fragment);
		for (let f = 0; f < 100; f++) sim.step(1 / 60, 'release', f / 60, fragment);
		for (let f = 0; f < 600; f++) sim.step(1 / 60, 'transition', f / 60, fragment);
		const grid = sim.getRenderState().pileGrid;
		const h: number[] = [];
		for (let c = 0; c < COLS; c++) {
			let n = 0;
			for (let r = 0; r < ROWS; r++) if (grid.cells[r * COLS + c]) n++;
			h.push(n);
		}
		const mean = h.reduce((a, b) => a + b, 0) / h.length;
		const sd = Math.sqrt(h.reduce((a, b) => a + (b - mean) ** 2, 0) / h.length);
		return { cv: sd / mean, min: Math.min(...h), max: Math.max(...h), pile: sim.getStats().pile };
	}

	it('produces a clearly uneven pile profile (without dunes, the coefficient of variation would be close to 0.03)', () => {
		for (const seed of [1, 2, 3, 4]) {
			const p = finalProfile(seed);
			expect(p.cv).toBeGreaterThan(0.12);
			expect(p.max).toBeGreaterThan(p.min * 1.5);
		}
	});

	it('preserves all grains', () => {
		const p = finalProfile(5);
		expect(p.pile).toBe(layout(25).targets.length);
	});

	it('does not produce sand or dunes when reduced motion is enabled', () => {
		expect(finalProfile(1, true).pile).toBe(0);
	});
});
