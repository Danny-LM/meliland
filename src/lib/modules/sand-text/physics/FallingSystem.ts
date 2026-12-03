import type { ParticleBuffers } from '../types/render';
import type { PileGrid } from './PileGrid';
import type { Rng } from './rng';

export interface FallingParams {
	gravity: number;
	airResistance: number;
	wind: number;
	dispersion: number;
}

export interface Disturbance {
	x: number;
	y: number;
	radius: number;
	forceX: number;
	forceY: number;
}

const INITIAL_CAPACITY = 1024;
const MAX_SUBSTEPS = 16;

export class FallingSystem implements ParticleBuffers {
	public x = new Float32Array(INITIAL_CAPACITY);
	public y = new Float32Array(INITIAL_CAPACITY);
	public color = new Uint8Array(INITIAL_CAPACITY);
	public count = 0;

	private vx = new Float32Array(INITIAL_CAPACITY);
	private vy = new Float32Array(INITIAL_CAPACITY);
	private drift = new Float32Array(INITIAL_CAPACITY);
	private driftTarget = new Float32Array(INITIAL_CAPACITY);
	private driftTimer = new Float32Array(INITIAL_CAPACITY);

	constructor(private readonly rng: Rng) {}

	public clear(): void {
		this.count = 0;
	}

	public drop(n: number): number {
		const removed = Math.min(this.count, Math.max(0, Math.floor(n)));
		this.count -= removed;

		return removed;
	}

	public takeRandom(n: number, outX: number[], outY: number[], outColor: number[]): number {
		const taken = Math.min(this.count, Math.max(0, Math.floor(n)));

		for (let k = 0; k < taken; k++) {
			const i = this.rng.int(0, this.count - 1);
			outX.push(this.x[i]);
			outY.push(this.y[i]);
			outColor.push(this.color[i]);
			this.removeAt(i);
		}

		return taken;
	}

	public disperse(spread: number, brakeMin: number): void {
		const s = Math.max(0, spread);
		const b = Math.min(1, Math.max(0, brakeMin));
		
		for (let i = 0; i < this.count; i++) {
			this.vx[i] += this.rng.range(-s, s);
			this.vy[i] *= this.rng.range(b, 1);
		}
	}

	public spawn(x: number, y: number, colorIndex: number, dispersion: number, driftX = 0): void {
		if (this.count >= this.x.length) this.grow();

		const disp = Math.max(0, dispersion);
		const i = this.count++;
		const r = this.rng;

		this.x[i] = x;
		this.y[i] = y;
		this.color[i] = colorIndex;
		this.vx[i] = r.range(-35, 35) * disp + driftX;
		this.vy[i] = r.range(20, 130) * Math.max(0.3, Math.sqrt(disp));
		this.drift[i] = r.range(-50, 50) * disp;
		this.driftTarget[i] = r.range(-90, 90) * disp;
		this.driftTimer[i] = r.range(0.2, 0.9);
	}

	public disturb(d: Disturbance): void {
		const r2 = d.radius * d.radius;

		for (let i = 0; i < this.count; i++) {
			const dx = this.x[i] - d.x;
			const dy = this.y[i] - d.y;
			const dist2 = dx * dx + dy * dy;
			if (dist2 > r2) continue;

			const falloff = 1 - Math.sqrt(dist2) / d.radius;
			this.vx[i] += d.forceX * falloff;
			this.vy[i] += d.forceY * falloff;
		}
	}

	public update(
		dt: number,
		params: FallingParams,
		pile: PileGrid,
		width: number,
		height: number,
		cellSize: number,
		onLanded?: () => void
	): void {
		if (dt <= 0 || this.count === 0) return;

		const { gravity, wind, dispersion } = params;
		const drag = Math.pow(Math.max(0.8, Math.min(1, params.airResistance)), dt * 60);
		const disp = Math.max(0, dispersion);
		const maxX = Math.max(0, width - cellSize);
		const cols = pile.cols;
		const rows = pile.rows;
		const rng = this.rng;

		for (let i = this.count - 1; i >= 0; i--) {
			this.driftTimer[i] -= dt;

			if (this.driftTimer[i] <= 0) {
				this.driftTarget[i] = rng.range(-85, 85) * disp;
				this.driftTimer[i] = rng.range(0.25, 1.1);
			}

			this.drift[i] += (this.driftTarget[i] - this.drift[i]) * dt * 2.5;

			let vx = this.vx[i] + (this.drift[i] + wind) * dt;
			let vy = this.vy[i] + gravity * dt;
			vx *= drag;
			vy *= drag;

			const prevX = this.x[i];
			const prevY = this.y[i];
			let nextX = prevX + vx * dt;
			const nextY = prevY + vy * dt;

			if (nextX < 0) {
				nextX = 0;
				vx = Math.abs(vx) * 0.3;
			} else if (nextX > maxX) {
				nextX = maxX;
				vx = -Math.abs(vx) * 0.3;
			}

			this.vx[i] = vx;
			this.vy[i] = vy;

			if (nextY < -height) {
				this.removeAt(i);
				continue;
			}

			const dx = nextX - prevX;
			const dy = nextY - prevY;
			const substeps = Math.min(
				MAX_SUBSTEPS,
				Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / cellSize))
			);

			let landed = false;

			for (let s = 1; s <= substeps; s++) {
				const t = s / substeps;
				const px = prevX + dx * t;
				const py = prevY + dy * t;
				const col = Math.max(0, Math.min(cols - 1, Math.floor(px / cellSize)));
				const nextRow = Math.floor((py + cellSize) / cellSize);

				if (nextRow >= rows || pile.isSolid(col, nextRow)) {
					pile.depositAt(px, py, this.color[i]);
					landed = true;
					break;
				}
			}

			if (landed) {
				this.removeAt(i);
				onLanded?.();
			} else {
				this.x[i] = nextX;
				this.y[i] = nextY;
			}
		}
	}

	private removeAt(i: number): void {
		const last = --this.count;

		if (i !== last) {
			this.x[i] = this.x[last];
			this.y[i] = this.y[last];
			this.color[i] = this.color[last];
			this.vx[i] = this.vx[last];
			this.vy[i] = this.vy[last];
			this.drift[i] = this.drift[last];
			this.driftTarget[i] = this.driftTarget[last];
			this.driftTimer[i] = this.driftTimer[last];
		}
	}

	private grow(): void {
		const capacity = this.x.length * 2;
		this.x = growFloat(this.x, capacity);
		this.y = growFloat(this.y, capacity);
		this.vx = growFloat(this.vx, capacity);
		this.vy = growFloat(this.vy, capacity);
		this.drift = growFloat(this.drift, capacity);
		this.driftTarget = growFloat(this.driftTarget, capacity);
		this.driftTimer = growFloat(this.driftTimer, capacity);

		const color = new Uint8Array(capacity);
		color.set(this.color);
		this.color = color;
	}
}

function growFloat(source: Float32Array, capacity: number) {
	const next = new Float32Array(capacity);
	next.set(source);

	return next;
}
