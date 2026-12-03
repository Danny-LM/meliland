import { describe, expect, it } from 'vitest';
import { SandSimulation } from '../physics/SandSimulation';
import type { TextLayoutResult } from '../types/layout';
import { frag, song } from './helpers';

function layoutOf(cols: number, rows: number, cell: number, textRows = 4): TextLayoutResult {
	const targets = [];

	for (let row = 4; row < 4 + textRows; row++) {
		for (let col = 3; col < cols - 3; col++) {
			targets.push({ col, row, x: col * cell, y: row * cell, order: col / cols });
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

function setup() {
	const sim = new SandSimulation({ seed: 3 });
	sim.setViewport(60, 60, 3);
	const fragment = song({ sequence: [frag('x')] }).fragments[0];
	const layout = layoutOf(20, 20, 3);
	sim.beginFragmentFormation('k', fragment, layout);

	return { sim, fragment, total: layout.targets.length };
}

describe('SandSimulation', () => {
	it('forms the text during "hold"', () => {
		const { sim, fragment, total } = setup();
		sim.step(0.016, 'hold', 0, fragment);
		expect(sim.getStats().fixed).toBe(total);
	});

	it('releases the text when the phase is "ended" (e.g. seeking past the end)', () => {
		const { sim, fragment } = setup();
		sim.step(0.016, 'hold', 0, fragment);
		expect(sim.getStats().fixed).toBeGreaterThan(0);

		for (let i = 0; i < 90; i++) sim.step(1 / 60, 'ended', 0, fragment);
		expect(sim.getStats().fixed).toBe(0);
	});

	it('also releases during "idle"', () => {
		const { sim, fragment } = setup();
		sim.step(0.016, 'hold', 0, fragment);
		for (let i = 0; i < 90; i++) sim.step(1 / 60, 'idle', 0, fragment);
		expect(sim.getStats().fixed).toBe(0);
	});

	it('released sand is preserved (it falls or accumulates, it does not disappear)', () => {
		const { sim, fragment, total } = setup();
		sim.step(0.016, 'hold', 0, fragment);
		for (let i = 0; i < 600; i++) sim.step(1 / 60, 'ended', 0, fragment);
		const { falling, pile } = sim.getStats();
		expect(falling + pile).toBe(total);
	});
});

describe('SandSimulation · particle cap', () => {
	const COLS = 100;
	const ROWS = 300;
	const bigText = () => layoutOf(COLS, ROWS, 3, 26);
	const alive = (sim: SandSimulation) => {
		const s = sim.getStats();

		return s.falling + s.pile + s.fixed + s.reforming;
	};

	function scrubbing(maxParticles: number | undefined, jumps = 60) {
		const sim = new SandSimulation({ seed: 5, maxParticles });
		sim.setViewport(COLS * 3, ROWS * 3, 3);
		const fragment = song({ sequence: [frag('x')] }).fragments[0];
		const layout = bigText();
		let peak = 0;

		for (let i = 0; i < jumps; i++) {
			sim.beginFragmentFormation(`k${i}`, fragment, layout);
			for (let f = 0; f < 6; f++) {
				sim.step(1 / 60, f === 0 ? 'hold' : 'release', 0, fragment);
				peak = Math.max(peak, alive(sim));
			}
		}

		for (let f = 0; f < 120; f++) sim.step(1 / 60, 'ended', 0, fragment);

		return { sim, peak, text: layout.targets.length, total: alive(sim) };
	}

	it('accumulates tens of thousands of grains when scrubbing without a cap', () => {
		const { peak, text } = scrubbing(1e9);
		expect(peak).toBeGreaterThan(text * 8);
	});

	it('keeps the total bounded with the default cap (35% of cells)', () => {
		const { sim, total, peak } = scrubbing(undefined);
		expect(sim.maxParticles).toBe(10500);
		expect(total).toBeLessThanOrEqual(10500);
		expect(peak).toBeLessThanOrEqual(10500);
		expect(peak).toBeLessThan(scrubbing(1e9).peak / 2);
	});

	it('respects an explicit cap, even if smaller than the text itself', () => {
		expect(scrubbing(6000).total).toBeLessThanOrEqual(6000);
		expect(scrubbing(100).total).toBeLessThanOrEqual(100);
	});

	it('can be updated on the fly and falls back to automatic on invalid values', () => {
		const sim = new SandSimulation({ seed: 5 });
		sim.setViewport(COLS * 3, ROWS * 3, 3);
		sim.setMaxParticles(1200);
		expect(sim.maxParticles).toBe(1200);
		sim.setMaxParticles(undefined);
		expect(sim.maxParticles).toBe(10500);
		sim.setMaxParticles(Number.NaN);
		expect(sim.maxParticles).toBe(10500);
		sim.setMaxParticles(-5);
		expect(sim.maxParticles).toBe(10500);
	});

	it('does not affect normal playback: nothing is discarded', () => {
		const sim = new SandSimulation({ seed: 5 });
		sim.setViewport(COLS * 3, ROWS * 3, 3);
		const fragment = song({ sequence: [frag('x')] }).fragments[0];
		const layout = bigText();

		sim.beginFragmentFormation('a', fragment, layout);
		sim.step(0.016, 'hold', 0, fragment);
		for (let f = 0; f < 90; f++) sim.step(1 / 60, 'release', f / 60, fragment);
		for (let f = 0; f < 600; f++) sim.step(1 / 60, 'transition', f / 60, fragment);
		const { falling, pile } = sim.getStats();
		expect(falling + pile).toBe(layout.targets.length);
	});

	it('trims gradually: a large excess is not wiped in a single frame', () => {
		const sim = new SandSimulation({ seed: 5, maxParticles: 1000 });
		sim.setViewport(COLS * 3, ROWS * 3, 3);
		const fragment = song({ sequence: [frag('x')] }).fragments[0];
		const layout = bigText();
		sim.beginFragmentFormation('a', fragment, layout);
		sim.step(0.016, 'hold', 0, fragment);
		sim.step(1 / 60, 'ended', 0, fragment);
		const first = alive(sim);
		expect(first).toBeGreaterThan(1000);
		expect(first).toBeLessThan(layout.targets.length);
		for (let f = 0; f < 120; f++) sim.step(1 / 60, 'ended', 0, fragment);
		expect(alive(sim)).toBeLessThanOrEqual(1000);
	});
});
