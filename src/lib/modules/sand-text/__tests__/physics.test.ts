import { describe, expect, it } from 'vitest';
import { FallingSystem } from '../physics/FallingSystem';
import { FixedGrid } from '../physics/FixedGrid';
import { PileGrid } from '../physics/PileGrid';
import { ColorTable } from '../physics/ColorTable';
import { createRng } from '../physics/rng';

const count = (cells: Uint8Array) => cells.reduce((n, v) => n + (v ? 1 : 0), 0);

function pile(cols: number, rows: number, cell = 3, seed = 1) {
	const grid = new PileGrid(createRng(seed));
	grid.resize(cols, rows, cell);
	return grid;
}

describe('PileGrid', () => {
	it('1.6: grains in edge columns also fall', () => {
		const grid = pile(5, 10);
		grid.depositAt(0, 0, 0);
		grid.depositAt(4 * 3, 0, 0);

		for (let i = 0; i < 20; i++) grid.stepSettle(1);

		const bottom = 9 * grid.cols;
		expect(grid.cells[bottom + 0]).not.toBe(0);
		expect(grid.cells[bottom + 4]).not.toBe(0);
	});

	it('preserves the grain count while settling', () => {
		const grid = pile(20, 30, 3, 7);
		for (let i = 0; i < 60; i++) grid.depositAt((i % 20) * 3, 0, i % 4);
		const before = grid.grainCount;
		for (let i = 0; i < 80; i++) grid.stepSettle(2);
		expect(grid.grainCount).toBe(before);
		expect(count(grid.cells)).toBe(before);
	});

	it('becomes stable and stops processing (stable version)', () => {
		const grid = pile(8, 8);
		grid.depositAt(9, 0, 0);
		for (let i = 0; i < 30; i++) grid.stepSettle(1);
		const version = grid.version;
		expect(grid.stepSettle(5)).toBe(false);
		expect(grid.version).toBe(version);
	});

	it('stepSettle ignores fractional and negative step counts', () => {
		const grid = pile(6, 6);
		grid.depositAt(0, 0, 0);
		expect(grid.stepSettle(0.9)).toBe(false);
		expect(grid.stepSettle(-3)).toBe(false);
	});

	it('reclaimGrains returns the highest grains first and removes them', () => {
		const grid = pile(5, 5);
		grid.depositAt(0, 4 * 3, 1);
		grid.depositAt(6, 0, 2);
		const taken = grid.reclaimGrains(1);
		expect(taken).toHaveLength(1);
		expect(taken[0].row).toBeLessThan(4);
		expect(grid.grainCount).toBe(1);
	});

	it('the renderable range includes all grains', () => {
		const grid = pile(6, 6);
		grid.depositAt(6, 3 * 3, 0);
		const { startIndex, endIndex } = grid.toRenderableGrid();
		const idx = grid.cells.findIndex((v) => v !== 0);
		expect(idx).toBeGreaterThanOrEqual(startIndex);
		expect(idx).toBeLessThan(endIndex);
	});
});

describe('FallingSystem', () => {
	const params = { gravity: 850, airResistance: 0.992, wind: 0, dispersion: 0 };

	it('1.7: a fast-moving particle does not pass through a thin pile', () => {
		const grid = pile(10, 200, 3);
		const wallRow = 100;
		for (let c = 0; c < 10; c++) grid.cells[wallRow * 10 + c] = 1;

		const sys = new FallingSystem(createRng(3));
		sys.spawn(15, 0, 0, 0);
		(sys as unknown as { vy: Float32Array }).vy[0] = 3000;

		for (let i = 0; i < 120 && sys.count > 0; i++) sys.update(1 / 60, params, grid, 30, 600, 3);

		expect(sys.count).toBe(0);
		let below = 0;
		for (let r = wallRow + 1; r < 200; r++) {
			for (let c = 0; c < 10; c++) below += grid.cells[r * 10 + c] ? 1 : 0;
		}
		expect(below).toBe(0);
	});

	it('swap-remove keeps the remaining particles intact', () => {
		const grid = pile(10, 50, 3);
		const sys = new FallingSystem(createRng(5));
		for (let i = 0; i < 5; i++) sys.spawn(i * 3, 10 + i, i, 0);
		const landed: number[] = [];
		sys.update(0.001, params, grid, 30, 150, 3, () => landed.push(1));
		expect(sys.count).toBe(5);
		expect(Array.from(sys.color.slice(0, 5)).sort()).toEqual([0, 1, 2, 3, 4]);
	});

	it('grows its capacity without losing data', () => {
		const sys = new FallingSystem(createRng(2));
		for (let i = 0; i < 3000; i++) sys.spawn(i % 30, 0, i % 7, 1);
		expect(sys.count).toBe(3000);
		expect(sys.color[2999]).toBe(2999 % 7);
	});

	it('a disturbance only affects particles within its radius', () => {
		const grid = pile(100, 100, 3);
		const sys = new FallingSystem(createRng(9));
		sys.spawn(50, 50, 0, 0);
		sys.spawn(250, 250, 0, 0);
		sys.disturb({ x: 50, y: 50, radius: 40, forceX: 500, forceY: 0 });
		sys.update(0.05, { ...params, gravity: 0 }, grid, 300, 300, 3);
		expect(sys.x[0]).toBeGreaterThan(55);
		expect(sys.x[1]).toBeCloseTo(250, 0);
	});
});

describe('FixedGrid', () => {
	it('locks, unlocks, and counts cells correctly', () => {
		const grid = new FixedGrid();
		grid.resize(4, 4, 3);
		expect(grid.lock(5, 2)).toBe(true);
		expect(grid.lock(5, 1)).toBe(false);
		expect(grid.count).toBe(1);
		expect(grid.unlock(5)).toBe(2);
		expect(grid.unlock(5)).toBe(-1);
		expect(grid.count).toBe(0);
	});
});

describe('ColorTable', () => {
	it('reuses indices without recoloring existing grains', () => {
		const table = new ColorTable();
		const a = table.intern('#f00');
		const b = table.intern('#0f0');
		expect(table.intern('#f00')).toBe(a);
		expect(b).not.toBe(a);
		expect(table.colors[a]).toBe('#f00');
	});
});

describe('rng', () => {
	it('produces reproducible results with the same seed', () => {
		const a = createRng(42);
		const b = createRng(42);
		expect(Array.from({ length: 5 }, () => a.next())).toEqual(
			Array.from({ length: 5 }, () => b.next())
		);
	});

	it('shuffle preserves all elements', () => {
		const items = [1, 2, 3, 4, 5, 6];
		expect([...createRng(1).shuffle([...items])].sort()).toEqual(items);
	});
});
