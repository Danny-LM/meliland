export interface RenderableParticle {
	x: number;
	y: number;
	colorIndex?: number;
	color?: string;
	size?: number;
}

export interface RenderableGrid {
	cols: number;
	rows: number;
	cellSize: number;
	cells: Uint8Array;
}

export interface RenderFramePayload {
	particleSize: number;
	paletteName: string;
	colorMode: 'palette' | 'fixed';
	fixedColor?: string;
	grids?: readonly RenderableGrid[];
	particles?: readonly RenderableParticle[];
}

export interface ViewportMetrics {
	width: number;
	height: number;
	dpr: number;
	cellSize: number;
}
