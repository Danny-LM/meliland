import type { MovementCurve } from './config';
import type { RenderableGrid, RenderableParticle } from './render';

export interface ReformingParticle {
	startX: number;
	startY: number;
	targetX: number;
	targetY: number;
	targetCellIndex: number;
	x: number;
	y: number;
	colorIndex: number;
	delay: number;
	duration: number;
	waveAmplitude: number;
	phaseOffset: number;
	curve: MovementCurve;
}

export interface FallingParticle {
	x: number;
	y: number;
	vx: number;
	vy: number;
	colorIndex: number;
	drift: number;
	driftTarget: number;
	driftTimer: number;
}

export interface SimulationRenderState {
	pileGrid: RenderableGrid;
	fixedGrid: RenderableGrid;
	particles: RenderableParticle[];
}
