import type { RenderFramePayload, ViewportMetrics } from '../types/render';
import { GridLayer } from './GridLayer';
import { ParticlePainter } from './ParticlePainter';
import { Viewport, type SafeInsets } from './Viewport';

export interface CanvasRendererOptions {
	maxDpr?: number;
	onResize?: (metrics: ViewportMetrics) => void;
}

export class CanvasRenderer {
	private readonly ctx: CanvasRenderingContext2D;
	private readonly viewport: Viewport;
	private readonly gridLayers: GridLayer[] = [];
	private readonly particles = new ParticlePainter();

	constructor(
		private readonly canvas: HTMLCanvasElement,
		options: CanvasRendererOptions = {}
	) {
		const context = canvas.getContext('2d');
		if (!context) throw new Error('[sand-text] Could not initialize 2D canvas context.');

		this.ctx = context;
		this.viewport = new Viewport(canvas, {
			maxDpr: options.maxDpr ?? 2,
			onChange: (metrics) => {
				this.gridLayers.forEach((layer) => layer.invalidate());
				options.onResize?.(metrics);
			}
		});
	}

	public getMetrics(): ViewportMetrics {
		return this.viewport.getMetrics();
	}

	public getSafeInsets(): SafeInsets {
		return this.viewport.getSafeInsets();
	}

	public setPreferredParticleSize(size: number): void {
		this.viewport.setPreferredParticleSize(size);
	}

	public setQualityLevel(level: number): void {
		this.viewport.setQualityLevel(level);
	}

	public resize(notify = true): void {
		this.viewport.refresh(notify);
	}

	public render(payload: RenderFramePayload): void {
		const { ctx } = this;
		const { dpr, width, height } = this.viewport.getMetrics();

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, width, height);
		ctx.imageSmoothingEnabled = false;

		payload.grids.forEach((grid, index) => {
			let layer = this.gridLayers[index];
			if (!layer) layer = this.gridLayers[index] = new GridLayer();
			layer.draw(ctx, grid, payload.colors);
		});

		const size = Math.max(1, payload.particleSize);
		this.particles.draw(ctx, payload.particles, payload.colors, size);
	}

	public destroy(): void {
		this.viewport.destroy();
		this.gridLayers.length = 0;
	}
}
