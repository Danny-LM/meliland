import type { RenderableGrid } from '../types/render';

export class FixedGrid {
	public cols = 1;
	public rows = 1;
	public cellSize = 3;
	public cells: Uint8Array = new Uint8Array(1);
	public version = 0;

	private occupied: number[] = [];
	private live = 0;
	private minIndex = Number.POSITIVE_INFINITY;
	private maxIndex = -1;

	public get count(): number {
		return this.live;
	}

	public resize(cols: number, rows: number, cellSize: number): void {
		this.cols = Math.max(1, cols);
		this.rows = Math.max(1, rows);
		this.cellSize = Math.max(1, cellSize);
		this.cells = new Uint8Array(this.cols * this.rows);
		this.occupied = [];
		this.live = 0;
		this.resetBounds();
		this.version++;
	}

	public clear(): void {
		if (this.live === 0 && this.occupied.length === 0) return;
		this.cells.fill(0);
		this.occupied = [];
		this.live = 0;
		this.resetBounds();
		this.version++;
	}

	public lock(cellIndex: number, colorIndex: number): boolean {
		if (cellIndex < 0 || cellIndex >= this.cells.length) return false;
		if (this.cells[cellIndex] !== 0) return false;

		this.cells[cellIndex] = colorIndex + 1;
		this.occupied.push(cellIndex);
		this.live++;
		if (cellIndex < this.minIndex) this.minIndex = cellIndex;
		if (cellIndex > this.maxIndex) this.maxIndex = cellIndex;
		this.version++;

		return true;
	}

	public unlock(cellIndex: number): number {
		const raw = this.cells[cellIndex];
		if (raw === undefined || raw === 0) return -1;

		this.cells[cellIndex] = 0;
		this.live--;
		this.version++;
		return raw - 1;
	}

	public snapshotIndices(): number[] {
		return this.occupied.filter((index) => this.cells[index] !== 0);
	}

	public forgetAll(): void {
		this.occupied = [];
	}

	public toRenderableGrid(): RenderableGrid {
		return {
			cols: this.cols,
			rows: this.rows,
			cellSize: this.cellSize,
			cells: this.cells,
			version: this.version,
			startIndex: this.maxIndex < 0 ? 0 : this.minIndex,
			endIndex: this.maxIndex + 1
		};
	}

	private resetBounds(): void {
		this.minIndex = Number.POSITIVE_INFINITY;
		this.maxIndex = -1;
	}
}
