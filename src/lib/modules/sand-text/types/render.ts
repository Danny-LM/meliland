export interface ParticleBuffers {
	x: Float32Array;
	y: Float32Array;
	color: Uint8Array;
	count: number;
}

export interface RenderableGrid {
	cols: number;
	rows: number;
	cellSize: number;
	cells: Uint8Array;
	version: number;
	startIndex: number;
	endIndex: number;
}

export interface RenderFramePayload {
	particleSize: number;
	colors: readonly string[];
	grids: readonly RenderableGrid[];
	particles: readonly ParticleBuffers[];
}

export interface ViewportMetrics {
	width: number;
	height: number;
	dpr: number;
	cellSize: number;
}
