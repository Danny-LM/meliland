import type { MovementCurve } from './config';
import type { ParticleBuffers, RenderableGrid } from './render';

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

export interface SimulationRenderState {
	pileGrid: RenderableGrid;
	fixedGrid: RenderableGrid;
	falling: ParticleBuffers;
	reforming: ParticleBuffers;
}

export interface SimulationStats {
	falling: number;
	reforming: number;
	fixed: number;
	pile: number;
}
