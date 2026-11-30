import { MAX_QUALITY_LEVEL } from '../render/cellSize';

export interface QualityOptions {
	slowMs?: number;
	fastMs?: number;
	slowHoldSeconds?: number;
	fastHoldSeconds?: number;
	onChange: (level: number) => void;
}

export class QualityController {
	private readonly slowMs: number;
	private readonly fastMs: number;
	private readonly slowHold: number;
	private readonly fastHold: number;

	private average = 16.7;
	private slowFor = 0;
	private fastFor = 0;
	private level = 0;
	private enabled = true;

	constructor(private readonly options: QualityOptions) {
		this.slowMs = options.slowMs ?? 24;
		this.fastMs = options.fastMs ?? 12;
		this.slowHold = options.slowHoldSeconds ?? 1.5;
		this.fastHold = options.fastHoldSeconds ?? 10;
	}

	public get currentLevel(): number {
		return this.level;
	}

	public get averageFrameMs(): number {
		return this.average;
	}

	public setEnabled(value: boolean): void {
		this.enabled = value;
		if (!value) this.resetWindows();
	}

	public sample(frameMs: number): void {
		if (!Number.isFinite(frameMs) || frameMs <= 0) return;

		const clamped = Math.min(frameMs, 100);
		this.average += (clamped - this.average) * 0.05;
		if (!this.enabled) return;

		const seconds = clamped / 1000;

		if (this.average > this.slowMs) {
			this.slowFor += seconds;
			this.fastFor = 0;
		} else if (this.average < this.fastMs) {
			this.fastFor += seconds;
			this.slowFor = 0;
		} else {
			this.slowFor = 0;
			this.fastFor = 0;
		}

		if (this.slowFor >= this.slowHold && this.level < MAX_QUALITY_LEVEL) {
			this.apply(this.level + 1);
		} else if (this.fastFor >= this.fastHold && this.level > 0) {
			this.apply(this.level - 1);
		}
	}

	private apply(level: number): void {
		this.level = level;
		this.resetWindows();
		this.average = 16.7;
		this.options.onChange(level);
	}

	private resetWindows(): void {
		this.slowFor = 0;
		this.fastFor = 0;
	}
}
