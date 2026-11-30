import type { FixedGrid } from './FixedGrid';
import type { Rng } from './rng';

export class ReleaseController {
	private queue: number[] = [];
	private accumulator = 0;

	constructor(private readonly rng: Rng) {}

	public reset(): void {
		this.queue = [];
		this.accumulator = 0;
	}

	public prepare(fixed: FixedGrid): void {
		if (this.queue.length === 0 && fixed.count > 0) {
			this.queue = this.rng.shuffle(fixed.snapshotIndices());
		}
	}

	public step(
		dt: number,
		duration: number,
		fixed: FixedGrid,
		onRelease: (cellIndex: number, colorIndex: number) => void
	): void {
		if (this.queue.length === 0 || dt <= 0) return;

		const safeDuration = Math.max(0.05, duration);
		this.accumulator += (this.queue.length / safeDuration) * dt;

		const toRelease = Math.min(this.queue.length, Math.floor(this.accumulator));
		this.accumulator -= toRelease;

		for (let i = 0; i < toRelease; i++) {
			const cellIndex = this.queue.pop();
			if (cellIndex === undefined) break;

			const colorIndex = fixed.unlock(cellIndex);
			if (colorIndex >= 0) onRelease(cellIndex, colorIndex);
		}

		if (this.queue.length === 0) fixed.forgetAll();
	}

	public releaseAll(
		fixed: FixedGrid,
		onRelease: (cellIndex: number, colorIndex: number) => void
	): void {
		for (const cellIndex of fixed.snapshotIndices()) {
			const colorIndex = fixed.unlock(cellIndex);
			if (colorIndex >= 0) onRelease(cellIndex, colorIndex);
		}
		fixed.forgetAll();
		this.reset();
	}
}
