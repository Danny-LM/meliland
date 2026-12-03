import type { MovementCurve } from '../types/config';
import type { ParticleBuffers } from '../types/render';
import { applyCurve } from './easing';
import type { FixedGrid } from './FixedGrid';

export interface ReformingSeed {
	startX: number;
	startY: number;
	targetX: number;
	targetY: number;
	targetCellIndex: number;
	colorIndex: number;
	delay: number;
	duration: number;
	waveAmplitude: number;
	phaseOffset: number;
}

export class ReformingSystem implements ParticleBuffers {
	public x = new Float32Array(0);
	public y = new Float32Array(0);
	public color = new Uint8Array(0);
	public count = 0;

	private startX = new Float32Array(0);
	private startY = new Float32Array(0);
	private targetX = new Float32Array(0);
	private targetY = new Float32Array(0);
	private targetCell = new Int32Array(0);
	private delay = new Float32Array(0);
	private duration = new Float32Array(0);
	private waveAmp = new Float32Array(0);
	private phase = new Float32Array(0);

	private curve: MovementCurve = 'easeInOutCubic';

	public clear(): void {
		this.count = 0;
	}

	public load(seeds: readonly ReformingSeed[], curve: MovementCurve): void {
		const n = seeds.length;
		this.curve = curve;

		this.x = new Float32Array(n);
		this.y = new Float32Array(n);
		this.color = new Uint8Array(n);
		this.startX = new Float32Array(n);
		this.startY = new Float32Array(n);
		this.targetX = new Float32Array(n);
		this.targetY = new Float32Array(n);
		this.targetCell = new Int32Array(n);
		this.delay = new Float32Array(n);
		this.duration = new Float32Array(n);
		this.waveAmp = new Float32Array(n);
		this.phase = new Float32Array(n);

		for (let i = 0; i < n; i++) {
			const s = seeds[i];
			this.x[i] = s.startX;
			this.y[i] = s.startY;
			this.color[i] = s.colorIndex;
			this.startX[i] = s.startX;
			this.startY[i] = s.startY;
			this.targetX[i] = s.targetX;
			this.targetY[i] = s.targetY;
			this.targetCell[i] = s.targetCellIndex;
			this.delay[i] = s.delay;
			this.duration[i] = s.duration;
			this.waveAmp[i] = s.waveAmplitude;
			this.phase[i] = s.phaseOffset;
		}

		this.count = n;
	}

	public update(phaseElapsed: number, fixed: FixedGrid, height: number): void {
		const arcHeight = height * 0.045;

		for (let i = this.count - 1; i >= 0; i--) {
			const localElapsed = phaseElapsed - this.delay[i];

			if (localElapsed <= 0) {
				this.x[i] = this.startX[i];
				this.y[i] = this.startY[i];
				continue;
			}

			const rawProgress = localElapsed / Math.max(0.01, this.duration[i]);

			if (rawProgress >= 1) {
				fixed.lock(this.targetCell[i], this.color[i]);
				this.removeAt(i);
				continue;
			}

			const eased = applyCurve(this.curve, rawProgress);
			const arc = Math.sin(eased * Math.PI);
			const wobble = Math.sin(eased * Math.PI * 2 + this.phase[i]) * this.waveAmp[i] * arc;

			this.x[i] = this.startX[i] + (this.targetX[i] - this.startX[i]) * eased + wobble;
			this.y[i] = this.startY[i] + (this.targetY[i] - this.startY[i]) * eased - arc * arcHeight;
		}
	}

	public drainTo(outX: number[], outY: number[], outColor: number[]): void {
		for (let i = 0; i < this.count; i++) {
			outX.push(this.x[i]);
			outY.push(this.y[i]);
			outColor.push(this.color[i]);
		}

		this.count = 0;
	}

	public flushTo(fixed: FixedGrid): void {
		for (let i = 0; i < this.count; i++) {
			fixed.lock(this.targetCell[i], this.color[i]);
		}

		this.count = 0;
	}

	private removeAt(i: number): void {
		const last = --this.count;
		if (i === last) return;

		this.x[i] = this.x[last];
		this.y[i] = this.y[last];
		this.color[i] = this.color[last];
		this.startX[i] = this.startX[last];
		this.startY[i] = this.startY[last];
		this.targetX[i] = this.targetX[last];
		this.targetY[i] = this.targetY[last];
		this.targetCell[i] = this.targetCell[last];
		this.delay[i] = this.delay[last];
		this.duration[i] = this.duration[last];
		this.waveAmp[i] = this.waveAmp[last];
		this.phase[i] = this.phase[last];
	}
}
