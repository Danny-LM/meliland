import type { RenderableGrid } from '../types/render';
import type { Rng } from './rng';

export interface ReclaimedGrain {
	col: number;
	row: number;
	colorIndex: number;
}

export class PileGrid {
	public cols = 0;
	public rows = 0;
	public cellSize = 3;
	public cells: Uint8Array = new Uint8Array(0);
	public version = 0;
	public grainCount = 0;

	private topRow = 0;
	private stable = true;

	constructor(private readonly rng: Rng) {}

	public resize(cols: number, rows: number, cellSize: number): void {
		this.cols = Math.max(1, cols);
		this.rows = Math.max(1, rows);
		this.cellSize = Math.max(1, cellSize);
		this.cells = new Uint8Array(this.cols * this.rows);
		this.grainCount = 0;
		this.topRow = this.rows;
		this.stable = true;
		this.version++;
	}

	public clear(): void {
		this.cells.fill(0);
		this.grainCount = 0;
		this.topRow = this.rows;
		this.stable = true;
		this.version++;
	}

	public inBounds(col: number, row: number): boolean {
		return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
	}

	public isSolid(col: number, row: number): boolean {
		if (row < 0) return false;
		if (row >= this.rows) return true;
		if (col < 0 || col >= this.cols) return true;

		return this.cells[row * this.cols + col] !== 0;
	}

	public depositAt(x: number, y: number, colorIndex: number): boolean {
		const col = Math.max(0, Math.min(this.cols - 1, Math.floor(x / this.cellSize)));
		const row = Math.max(0, Math.min(this.rows - 1, Math.floor(y / this.cellSize)));

		if (!this.isSolid(col, row)) return this.place(col, row, colorIndex);
		if (!this.isSolid(col - 1, row)) return this.place(col - 1, row, colorIndex);
		if (!this.isSolid(col + 1, row)) return this.place(col + 1, row, colorIndex);

		for (let searchRow = row - 1; searchRow >= 0; searchRow--) {
			if (!this.isSolid(col, searchRow)) return this.place(col, searchRow, colorIndex);
		}

		return false;
	}

	public reclaimGrains(maxCount: number): ReclaimedGrain[] {
		if (maxCount <= 0 || this.grainCount === 0) return [];

		const reclaimed: ReclaimedGrain[] = [];
		const startRow = Math.min(this.topRow, this.rows - 1);

		outer: for (let row = startRow; row < this.rows; row++) {
			const offset = row * this.cols;
			for (let col = 0; col < this.cols; col++) {
				const value = this.cells[offset + col];
				if (value === 0) continue;

				this.cells[offset + col] = 0;
				reclaimed.push({ col, row, colorIndex: value - 1 });
				if (reclaimed.length >= maxCount) break outer;
			}
		}

		this.grainCount -= reclaimed.length;
		this.stable = false;
		this.version++;
		if (this.grainCount === 0) this.topRow = this.rows;

		return reclaimed;
	}

	public stepSettle(steps: number): boolean {
		const wholeSteps = Math.max(0, Math.floor(steps));
		if (wholeSteps === 0 || this.stable || this.grainCount === 0) return false;

		let movedAny = false;

		for (let s = 0; s < wholeSteps; s++) {
			const moved = this.settlePass();
			movedAny ||= moved;
			if (!moved) {
				this.stable = true;
				break;
			}
		}

		if (movedAny) this.version++;

		return movedAny;
	}

	public toRenderableGrid(): RenderableGrid {
		return {
			cols: this.cols,
			rows: this.rows,
			cellSize: this.cellSize,
			cells: this.cells,
			version: this.version,
			startIndex: Math.max(0, Math.min(this.topRow, this.rows)) * this.cols,
			endIndex: this.rows * this.cols
		};
	}

	private place(col: number, row: number, colorIndex: number): boolean {
		this.cells[row * this.cols + col] = Math.max(0, colorIndex) + 1;
		this.grainCount++;
		if (row < this.topRow) this.topRow = row;
		this.stable = false;
		this.version++;

		return true;
	}

	private settlePass(): boolean {
		const leftToRight = this.rng.next() > 0.5;
		const firstRow = Math.max(0, this.topRow - 1);
		let moved = false;
		let newTop = this.rows;

		for (let row = this.rows - 2; row >= firstRow; row--) {
			if (leftToRight) {
				for (let col = 0; col < this.cols; col++) {
					if (this.cells[row * this.cols + col] === 0) continue;
					if (row < newTop) newTop = row;
					if (this.settleCell(col, row)) moved = true;
				}
			} else {
				for (let col = this.cols - 1; col >= 0; col--) {
					if (this.cells[row * this.cols + col] === 0) continue;
					if (row < newTop) newTop = row;
					if (this.settleCell(col, row)) moved = true;
				}
			}
		}

		if (newTop < this.rows) this.topRow = Math.max(0, newTop);

		return moved;
	}

	private settleCell(col: number, row: number): boolean {
		const idx = row * this.cols + col;
		const value = this.cells[idx];
		if (value === 0) return false;

		const below = (row + 1) * this.cols;

		if (!this.isSolid(col, row + 1)) {
			this.cells[below + col] = value;
			this.cells[idx] = 0;

			return true;
		}

		const firstDir = this.rng.next() < 0.5 ? -1 : 1;
		const secondDir = -firstDir;

		if (!this.isSolid(col + firstDir, row + 1)) {
			this.cells[below + col + firstDir] = value;
			this.cells[idx] = 0;

			return true;
		}

		if (!this.isSolid(col + secondDir, row + 1)) {
			this.cells[below + col + secondDir] = value;
			this.cells[idx] = 0;

			return true;
		}

		return false;
	}
}
