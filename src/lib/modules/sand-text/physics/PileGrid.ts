import type { RenderableGrid } from '../types/render';
import { randInt } from './easing';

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

	public resize(cols: number, rows: number, cellSize: number): void {
		this.cols = Math.max(1, cols);
		this.rows = Math.max(1, rows);
		this.cellSize = Math.max(1, cellSize);
		this.cells = new Uint8Array(this.cols * this.rows);
	}

	public clear(): void {
		this.cells.fill(0);
	}

	public inBounds(col: number, row: number): boolean {
		return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
	}

	public isSolid(col: number, row: number): boolean {
		if (row >= this.rows) return true;
		if (col < 0 || col >= this.cols) return true;
		return this.cells[row * this.cols + col] !== 0;
	}

	public setColorIndex(col: number, row: number, colorIndex: number): void {
		if (!this.inBounds(col, row)) return;
		this.cells[row * this.cols + col] = Math.max(0, colorIndex) + 1;
	}

	public depositAt(x: number, y: number, colorIndex: number): void {
		let col = Math.floor(x / this.cellSize);
		let row = Math.floor(y / this.cellSize);

		col = Math.max(0, Math.min(this.cols - 1, col));
		row = Math.max(0, Math.min(this.rows - 1, row));

		if (!this.isSolid(col, row)) {
			this.setColorIndex(col, row, colorIndex);
			return;
		}
		if (!this.isSolid(col - 1, row)) {
			this.setColorIndex(col - 1, row, colorIndex);
			return;
		}
		if (!this.isSolid(col + 1, row)) {
			this.setColorIndex(col + 1, row, colorIndex);
			return;
		}

		for (let searchRow = row - 1; searchRow >= 0; searchRow--) {
			if (!this.isSolid(col, searchRow)) {
				this.setColorIndex(col, searchRow, colorIndex);
				return;
			}
		}
	}

	public reclaimGrains(maxCount: number): ReclaimedGrain[] {
		if (maxCount <= 0 || this.cells.length === 0) return [];

		const occupiedIndices: number[] = [];
		for (let i = 0; i < this.cells.length; i++) {
			if (this.cells[i] !== 0) {
				occupiedIndices.push(i);
			}
		}

		if (occupiedIndices.length === 0) return [];

		occupiedIndices.sort((a, b) => Math.floor(a / this.cols) - Math.floor(b / this.cols));

		const take = Math.min(maxCount, occupiedIndices.length);
		const reclaimed: ReclaimedGrain[] = [];

		for (let i = 0; i < take; i++) {
			const idx = occupiedIndices[i];
			const rawValue = this.cells[idx];
			this.cells[idx] = 0;
			reclaimed.push({
				col: idx % this.cols,
				row: Math.floor(idx / this.cols),
				colorIndex: Math.max(0, rawValue - 1)
			});
		}

		return reclaimed;
	}

	public stepSettle(steps: number): void {
		const wholeSteps = Math.max(0, Math.floor(steps));
		for (let s = 0; s < wholeSteps; s++) {
			const leftToRight = Math.random() > 0.5;
			for (let row = this.rows - 2; row >= 0; row--) {
				if (leftToRight) {
					for (let col = 1; col < this.cols - 1; col++) {
						this.settleCell(col, row);
					}
				} else {
					for (let col = this.cols - 2; col >= 1; col--) {
						this.settleCell(col, row);
					}
				}
			}
		}
	}

	public toRenderableGrid(): RenderableGrid {
		return {
			cols: this.cols,
			rows: this.rows,
			cellSize: this.cellSize,
			cells: this.cells
		};
	}

	private settleCell(col: number, row: number): void {
		const idx = row * this.cols + col;
		const value = this.cells[idx];
		if (value === 0) return;

		if (!this.isSolid(col, row + 1)) {
			this.cells[(row + 1) * this.cols + col] = value;
			this.cells[idx] = 0;
			return;
		}

		const firstDir = randInt(0, 1) === 0 ? -1 : 1;
		const secondDir = -firstDir;

		if (!this.isSolid(col + firstDir, row + 1)) {
			this.cells[(row + 1) * this.cols + (col + firstDir)] = value;
			this.cells[idx] = 0;
			return;
		}

		if (!this.isSolid(col + secondDir, row + 1)) {
			this.cells[(row + 1) * this.cols + (col + secondDir)] = value;
			this.cells[idx] = 0;
		}
	}
}
