import type { ViewportMetrics } from '../types/render';
import { computeCellSize } from './cellSize';

export interface SafeInsets {
	top: number;
	bottom: number;
}

export interface ViewportOptions {
	maxDpr: number;
	onChange: (metrics: ViewportMetrics) => void;
}

const SOFT_HEIGHT_DELTA = 120;

export class Viewport {
	private width = 0;
	private height = 0;
	private dpr = 1;
	private cellSize = 3;
	private preferredParticleSize = 3;
	private qualityLevel = 0;
	private insets: SafeInsets = { top: 0, bottom: 0 };

	private observer: ResizeObserver | null = null;
	private windowBound = false;
	private rafId: number | null = null;
	private probe: HTMLElement | null = null;
	private destroyed = false;

	constructor(
		private readonly canvas: HTMLCanvasElement,
		private readonly options: ViewportOptions
	) {
		this.measure(false);
		this.attach();
	}

	public getMetrics(): ViewportMetrics {
		return { width: this.width, height: this.height, dpr: this.dpr, cellSize: this.cellSize };
	}

	public getSafeInsets(): SafeInsets {
		return this.insets;
	}

	public setPreferredParticleSize(size: number): void {
		if (size === this.preferredParticleSize) return;
		this.preferredParticleSize = size;
		this.recomputeCell();
	}

	public setQualityLevel(level: number): void {
		if (level === this.qualityLevel) return;
		this.qualityLevel = level;
		this.recomputeCell();
	}

	public refresh(notify = true): void {
		this.measure(notify);
	}

	public destroy(): void {
		this.destroyed = true;
		this.observer?.disconnect();
		this.observer = null;

		if (this.windowBound && typeof window !== 'undefined') {
			window.removeEventListener('resize', this.scheduleMeasure);
			this.windowBound = false;
		}
		if (this.rafId !== null) cancelAnimationFrame(this.rafId);
		this.rafId = null;
		this.probe?.remove();
		this.probe = null;
	}

	private recomputeCell(): void {
		const next = computeCellSize(this.width, this.preferredParticleSize, this.qualityLevel);
		if (next === this.cellSize) return;

		this.cellSize = next;
		this.options.onChange(this.getMetrics());
	}

	private readonly scheduleMeasure = (): void => {
		if (this.destroyed || this.rafId !== null) return;

		this.rafId = requestAnimationFrame(() => {
			this.rafId = null;
			if (!this.destroyed) this.measure(true);
		});
	};

	private attach(): void {
		if (typeof ResizeObserver !== 'undefined') {
			this.observer = new ResizeObserver(this.scheduleMeasure);
			const target = this.canvas.parentElement ?? this.canvas;
			this.observer.observe(target);
		} else if (typeof window !== 'undefined') {
			window.addEventListener('resize', this.scheduleMeasure);
			this.windowBound = true;
		}
	}

	private measure(notify: boolean): void {
		const parent = this.canvas.parentElement;
		const rect = (parent ?? this.canvas).getBoundingClientRect();

		const rawW =
			rect.width > 0 ? rect.width : typeof window !== 'undefined' ? window.innerWidth : 1;
		const rawH =
			rect.height > 0 ? rect.height : typeof window !== 'undefined' ? window.innerHeight : 1;

		const width = Math.max(1, Math.floor(rawW));
		const height = Math.max(1, Math.floor(rawH));
		const dpr = Math.max(
			1,
			Math.min(
				typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
				this.options.maxDpr
			)
		);

		const initialized = this.width > 0 && this.height > 0;
		const heightOnly = width === this.width && Math.abs(height - this.height) < SOFT_HEIGHT_DELTA;
		if (initialized && heightOnly && dpr === this.dpr && this.isCoarsePointer()) return;

		const cellSize = computeCellSize(width, this.preferredParticleSize, this.qualityLevel);
		const changed =
			width !== this.width ||
			height !== this.height ||
			dpr !== this.dpr ||
			cellSize !== this.cellSize;

		this.width = width;
		this.height = height;
		this.dpr = dpr;
		this.cellSize = cellSize;
		this.insets = this.readSafeInsets();

		this.applyToCanvas();

		if (changed && notify) this.options.onChange(this.getMetrics());
	}

	private applyToCanvas(): void {
		const { canvas, width, height, dpr } = this;
		const pixelW = Math.round(width * dpr);
		const pixelH = Math.round(height * dpr);

		if (canvas.width !== pixelW) canvas.width = pixelW;
		if (canvas.height !== pixelH) canvas.height = pixelH;

		canvas.style.display = 'block';
		canvas.style.width = `${width}px`;
		canvas.style.height = `${height}px`;
	}

	private isCoarsePointer(): boolean {
		return typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
	}

	private readSafeInsets(): SafeInsets {
		const parent = this.canvas.parentElement;
		if (!parent || typeof getComputedStyle === 'undefined') return { top: 0, bottom: 0 };

		if (!this.probe) {
			const probe = document.createElement('div');
			probe.setAttribute('aria-hidden', 'true');
			probe.style.cssText =
				'position:absolute;visibility:hidden;pointer-events:none;width:0;height:0;' +
				'padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);';
			parent.appendChild(probe);
			this.probe = probe;
		}

		const style = getComputedStyle(this.probe);

		return {
			top: Number.parseFloat(style.paddingTop) || 0,
			bottom: Number.parseFloat(style.paddingBottom) || 0
		};
	}
}
