import { getPaletteColors } from '../config/palettes';
import type { RenderFramePayload, ViewportMetrics } from '../types/render';

export interface CanvasRendererOptions {
	maxDpr?: number;
	computeCellSize?: (width: number, height: number, particleSize: number) => number;
	onResize?: (metrics: ViewportMetrics) => void;
}

function defaultCellSize(width: number, _height: number, particleSize: number): number {
	if (width < 600) {
		return Math.max(2, Math.min(particleSize, 2.5));
	}
	return Math.max(2, particleSize);
}

export class CanvasRenderer {
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D;
	private maxDpr: number;
	private computeCellSize: (width: number, height: number, particleSize: number) => number;
	private onResizeCallback?: (metrics: ViewportMetrics) => void;

	private width = 0;
	private height = 0;
	private dpr = 1;
	private cellSize = 3;
	private activeParticleSize = 3;
	private resizeObserver: ResizeObserver | null = null;
	private windowResizeBound = false;

	constructor(canvas: HTMLCanvasElement, options: CanvasRendererOptions = {}) {
		const context = canvas.getContext('2d');
		if (!context) {
			throw new Error('[sand-text] Could not initialize 2D canvas context.');
		}

		this.canvas = canvas;
		this.ctx = context;
		this.maxDpr = options.maxDpr ?? 2;
		this.computeCellSize = options.computeCellSize ?? defaultCellSize;
		this.onResizeCallback = options.onResize;

		this.resize(this.activeParticleSize, false);
		this.attachResizeListeners();
	}

	public getMetrics(): ViewportMetrics {
		return {
			width: this.width,
			height: this.height,
			dpr: this.dpr,
			cellSize: this.cellSize
		};
	}

	public setParticleSizeHint(particleSize: number): boolean {
		const nextCell = this.computeCellSize(this.width, this.height, particleSize);
		this.activeParticleSize = particleSize;
		if (nextCell !== this.cellSize && this.width > 0 && this.height > 0) {
			this.cellSize = nextCell;
			this.notifyResize();
			return true;
		}
		return false;
	}

	public resize(particleSize = this.activeParticleSize, notify = true): ViewportMetrics {
		this.activeParticleSize = particleSize;

		this.canvas.style.display = 'block';
		this.canvas.style.width = '100%';
		this.canvas.style.height = '100%';

		const parent = this.canvas.parentElement;
		const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();

		const rawW = rect.width > 0 ? rect.width : window.innerWidth;
		const rawH = rect.height > 0 ? rect.height : window.innerHeight;

		const width = Math.max(1, Math.floor(rawW));
		const height = Math.max(1, Math.floor(rawH));
		const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, this.maxDpr));
		const cellSize = this.computeCellSize(width, height, particleSize);

		const changed =
			width !== this.width ||
			height !== this.height ||
			dpr !== this.dpr ||
			cellSize !== this.cellSize;

		this.width = width;
		this.height = height;
		this.dpr = dpr;
		this.cellSize = cellSize;

		this.canvas.width = Math.round(width * dpr);
		this.canvas.height = Math.round(height * dpr);

		this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		if (changed && notify) {
			this.notifyResize();
		}

		return this.getMetrics();
	}

	public render(payload: RenderFramePayload): void {
		this.setParticleSizeHint(payload.particleSize);

		const { ctx, width, height } = this;
		ctx.clearRect(0, 0, width, height);

		const colors = getPaletteColors(payload.paletteName);
		const useFixed = payload.colorMode === 'fixed' && Boolean(payload.fixedColor);
		const fixedColor = payload.fixedColor ?? colors[0] ?? '#ffffff';

		const bucketKeys: string[] = useFixed ? [fixedColor] : [...colors];
		const bucketIndexByColor = new Map<string, number>();
		const paths: Path2D[] = [];

		bucketKeys.forEach((color, idx) => {
			bucketIndexByColor.set(color, idx);
			paths.push(new Path2D());
		});

		const getBucketIndex = (colorIndex?: number, explicitColor?: string): number => {
			if (useFixed) return 0;

			if (explicitColor) {
				let idx = bucketIndexByColor.get(explicitColor);
				if (idx === undefined) {
					idx = paths.length;
					bucketIndexByColor.set(explicitColor, idx);
					paths.push(new Path2D());
				}
				return idx;
			}

			if (typeof colorIndex === 'number' && colorIndex >= 0 && colors.length > 0) {
				return colorIndex % colors.length;
			}

			return 0;
		};

		if (payload.grids) {
			for (const grid of payload.grids) {
				const { cols, rows, cellSize, cells } = grid;
				for (let row = 0; row < rows; row++) {
					const rowOffset = row * cols;
					const py = row * cellSize;
					for (let col = 0; col < cols; col++) {
						const val = cells[rowOffset + col];
						if (val === 0) continue;
						const paletteIdx = (val - 1) % colors.length;
						const bucketIdx = getBucketIndex(paletteIdx);
						paths[bucketIdx].rect(col * cellSize, py, cellSize, cellSize);
					}
				}
			}
		}

		if (payload.particles) {
			for (const p of payload.particles) {
				const size = p.size ?? payload.particleSize;
				const bucketIdx = getBucketIndex(p.colorIndex, p.color);
				paths[bucketIdx].rect(p.x, p.y, size, size);
			}
		}

		for (let i = 0; i < paths.length; i++) {
			const fill = useFixed
				? fixedColor
				: (colors[i] ?? Array.from(bucketIndexByColor.keys())[i] ?? '#ffffff');
			ctx.fillStyle = fill;
			ctx.fill(paths[i]);
		}
	}

	public destroy(): void {
		if (this.resizeObserver) {
			this.resizeObserver.disconnect();
			this.resizeObserver = null;
		}
		if (this.windowResizeBound && typeof window !== 'undefined') {
			window.removeEventListener('resize', this.handleWindowResize);
			this.windowResizeBound = false;
		}
	}

	private handleWindowResize = (): void => {
		this.resize(this.activeParticleSize, true);
	};

	private attachResizeListeners(): void {
		if (typeof ResizeObserver !== 'undefined') {
			this.resizeObserver = new ResizeObserver(() => {
				this.resize(this.activeParticleSize, true);
			});
			this.resizeObserver.observe(this.canvas);
		} else if (typeof window !== 'undefined' && !this.windowResizeBound) {
			window.addEventListener('resize', this.handleWindowResize);
			this.windowResizeBound = true;
		}
	}

	private notifyResize(): void {
		this.onResizeCallback?.(this.getMetrics());
	}
}
