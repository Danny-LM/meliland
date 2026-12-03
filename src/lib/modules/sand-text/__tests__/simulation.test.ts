import { describe, expect, it } from 'vitest';
import { SandSimulation } from '../physics/SandSimulation';
import type { TextLayoutResult } from '../types/layout';
import { frag, song } from './helpers';

function layoutOf(cols: number, rows: number, cell: number): TextLayoutResult {
	const targets = [];

	for (let row = 4; row < 8; row++) {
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
