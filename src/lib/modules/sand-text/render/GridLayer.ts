import type { RenderableGrid } from '../types/render';
import { cssColorToUint32 } from './color';

export class GridLayer {
	private canvas: HTMLCanvasElement | null = null;
	private ctx: CanvasRenderingContext2D | null = null;
	private image: ImageData | null = null;
	private pixels: Uint32Array | null = null;

	private paintedVersion = -1;
	private paintedColorCount = -1;
	private paintedStart = -1;
	private paintedEnd = -1;
	private lookup = new Uint32Array(0);

	public draw(
		target: CanvasRenderingContext2D,
		grid: RenderableGrid,
		colors: readonly string[]
	): void {
		if (grid.cols < 1 || grid.rows < 1) return;

		this.ensure(grid.cols, grid.rows);
		if (!this.ctx || !this.image || !this.pixels || !this.canvas) return;

		const stale =
			grid.version !== this.paintedVersion ||
			colors.length !== this.paintedColorCount ||
			grid.startIndex !== this.paintedStart ||
			grid.endIndex !== this.paintedEnd;

		if (stale) {
			this.buildLookup(colors);
			this.paint(grid);
			this.ctx.putImageData(this.image, 0, 0);
			this.paintedVersion = grid.version;
			this.paintedColorCount = colors.length;
			this.paintedStart = grid.startIndex;
			this.paintedEnd = grid.endIndex;
		}

		target.drawImage(this.canvas, 0, 0, grid.cols * grid.cellSize, grid.rows * grid.cellSize);
	}

	public invalidate(): void {
		this.paintedVersion = -1;
		this.paintedStart = -1;
		this.paintedEnd = -1;
	}

	private ensure(cols: number, rows: number): void {
		if (this.canvas && this.canvas.width === cols && this.canvas.height === rows) return;

		const canvas = document.createElement('canvas');
		canvas.width = cols;
		canvas.height = rows;

		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		this.image = this.ctx?.createImageData(cols, rows) ?? null;
		this.pixels = this.image ? new Uint32Array(this.image.data.buffer) : null;
		this.invalidate();
	}

	private buildLookup(colors: readonly string[]): void {
		if (this.lookup.length < colors.length) this.lookup = new Uint32Array(colors.length);
		for (let i = 0; i < colors.length; i++) this.lookup[i] = cssColorToUint32(colors[i]);
	}

	private paint(grid: RenderableGrid): void {
		const pixels = this.pixels as Uint32Array;
		const { cells, startIndex, endIndex } = grid;
		const lookup = this.lookup;
		const last = Math.min(endIndex, cells.length);

		pixels.fill(0);

		for (let i = Math.max(0, startIndex); i < last; i++) {
			const value = cells[i];
			if (value !== 0) pixels[i] = lookup[value - 1];
		}
	}
}
