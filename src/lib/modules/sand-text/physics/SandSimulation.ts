import { getPaletteColors } from '../config/palettes';
import type { ResolvedFragmentConfig } from '../types/config';
import type { TextLayoutResult } from '../types/layout';
import type { FallingParticle, ReformingParticle, SimulationRenderState } from '../types/physics';
import type { RenderableGrid, RenderableParticle } from '../types/render';
import type { SequencePhase } from '../types/sequencer';
import { applyCurve, clamp01, randInt, randRange, shuffleInPlace } from './easing';
import { PileGrid } from './PileGrid';

export class SandSimulation {
	private width = 1;
	private height = 1;
	private cellSize = 3;
	private cols = 1;
	private rows = 1;

	private fixedCells: Uint8Array = new Uint8Array(0);
	private fixedCellIndices: number[] = [];
	private looseReleaseQueue: number[] = [];

	private pile = new PileGrid();
	private reforming: ReformingParticle[] = [];
	private falling: FallingParticle[] = [];

	private activeFragment: ResolvedFragmentConfig | null = null;
	private activeFragmentKey = '';
	private releaseAccumulator = 0;

	public setViewport(width: number, height: number, cellSize: number): void {
		const nextW = Math.max(1, Math.floor(width));
		const nextH = Math.max(1, Math.floor(height));
		const nextCell = Math.max(1, cellSize);

		const changed = nextW !== this.width || nextH !== this.height || nextCell !== this.cellSize;

		this.width = nextW;
		this.height = nextH;
		this.cellSize = nextCell;
		this.cols = Math.ceil(this.width / this.cellSize);
		this.rows = Math.ceil(this.height / this.cellSize);

		if (changed) {
			this.fixedCells = new Uint8Array(this.cols * this.rows);
			this.fixedCellIndices = [];
			this.looseReleaseQueue = [];
			this.reforming = [];
			this.falling = [];
			this.pile.resize(this.cols, this.rows, this.cellSize);
			this.activeFragmentKey = '';
		}
	}

	public clearAll(): void {
		this.fixedCells.fill(0);
		this.fixedCellIndices = [];
		this.looseReleaseQueue = [];
		this.reforming = [];
		this.falling = [];
		this.pile.clear();
		this.activeFragmentKey = '';
	}

	public beginFragmentFormation(
		fragmentKey: string,
		fragment: ResolvedFragmentConfig,
		layout: TextLayoutResult
	): void {
		if (this.activeFragmentKey === fragmentKey && this.reforming.length > 0) {
			return;
		}

		this.activeFragmentKey = fragmentKey;
		this.activeFragment = fragment;

		this.releaseAllFixedToFalling(fragment);

		const paletteLength = Math.max(1, getPaletteColors(fragment.appearance.palette).length);
		const pickColorIndex = (): number => {
			if (fragment.appearance.particleColorMode === 'fixed' && fragment.appearance.particleColor) {
				return 0;
			}
			return randInt(0, paletteLength - 1);
		};

		const validTargets = layout.targets.filter(
			(pt) => pt.col >= 0 && pt.col < this.cols && pt.row >= 0 && pt.row < this.rows
		);

		const reclaimed = this.pile.reclaimGrains(validTargets.length);
		shuffleInPlace(reclaimed);

		const useFromPile = new Uint8Array(validTargets.length);
		const targetOrderIndices = validTargets.map((_, i) => i);
		shuffleInPlace(targetOrderIndices);
		for (let i = 0; i < reclaimed.length; i++) {
			useFromPile[targetOrderIndices[i]] = 1;
		}

		const totalBuildWindow = Math.max(0.05, fragment.timing.build);
		const speedFactor = Math.max(0.1, fragment.formation.buildSpeed);
		const flightDuration = Math.max(
			0.08,
			Math.min(totalBuildWindow, fragment.formation.flightDuration / speedFactor)
		);
		const maxStagger = Math.max(0, (totalBuildWindow - flightDuration) * 0.9);
		const waveAmp = fragment.formation.waveIntensity;
		const curve = fragment.formation.movementCurve;

		this.reforming = [];
		let reclaimedCursor = 0;

		for (let i = 0; i < validTargets.length; i++) {
			const target = validTargets[i];
			const targetCellIndex = target.row * this.cols + target.col;

			let startX: number;
			let startY: number;
			let colorIndex: number;

			if (useFromPile[i] && reclaimedCursor < reclaimed.length) {
				const grain = reclaimed[reclaimedCursor++];
				startX = grain.col * this.cellSize;
				startY = grain.row * this.cellSize;
				colorIndex = grain.colorIndex;
			} else {
				startX = randRange(0, Math.max(1, this.width - this.cellSize));
				startY = -randRange(this.cellSize * 2, Math.min(140, this.height * 0.25));
				colorIndex = pickColorIndex();
			}

			const delay = clamp01(target.order) * maxStagger + randRange(0, 0.08);

			this.reforming.push({
				startX,
				startY,
				targetX: target.x,
				targetY: target.y,
				targetCellIndex,
				x: startX,
				y: startY,
				colorIndex,
				delay,
				duration: flightDuration * randRange(0.85, 1.15),
				waveAmplitude: waveAmp * randRange(-1, 1),
				phaseOffset: randRange(0, Math.PI * 2),
				curve
			});
		}

		this.releaseAccumulator = 0;
	}

	public step(
		dt: number,
		phase: SequencePhase,
		phaseElapsed: number,
		fragment: ResolvedFragmentConfig | null
	): void {
		const activeFrag = fragment ?? this.activeFragment;
		if (!activeFrag) {
			this.updateFallingParticles(dt, 850, 0.992, 0, 1);
			this.pile.stepSettle(5);
			return;
		}

		this.activeFragment = activeFrag;
		const { gravity, airResistance, dispersion, wind, settleSpeed } = activeFrag.physics;

		if (phase === 'build') {
			this.updateReformingParticles(phaseElapsed);
		} else if (phase === 'hold') {
			this.flushRemainingReformingToFixed();
		} else if (phase === 'release') {
			this.flushRemainingReformingToFixed();
			this.prepareReleaseQueueIfNeeded();
			this.stepControlledRelease(dt, activeFrag.timing.release, dispersion);
		} else if (phase === 'transition') {
			this.flushRemainingReformingToFixed();
			this.prepareReleaseQueueIfNeeded();
			this.stepControlledRelease(dt, Math.max(0.05, activeFrag.timing.transition), dispersion);
		} else if (phase === 'idle' || phase === 'ended') {
			this.flushRemainingReformingToFixed();
		}

		this.updateFallingParticles(dt, gravity, airResistance, wind, dispersion);

		if (phase !== 'hold') {
			this.pile.stepSettle(settleSpeed);
		}
	}

	public getRenderState(): SimulationRenderState {
		const fixedGrid: RenderableGrid = {
			cols: this.cols,
			rows: this.rows,
			cellSize: this.cellSize,
			cells: this.fixedCells
		};

		const particles: RenderableParticle[] = [];

		for (const p of this.falling) {
			particles.push({
				x: p.x,
				y: p.y,
				colorIndex: p.colorIndex
			});
		}

		for (const p of this.reforming) {
			particles.push({
				x: p.x,
				y: p.y,
				colorIndex: p.colorIndex
			});
		}

		return {
			pileGrid: this.pile.toRenderableGrid(),
			fixedGrid,
			particles
		};
	}

	private updateReformingParticles(phaseElapsed: number): void {
		const stillFlying: ReformingParticle[] = [];

		for (const p of this.reforming) {
			const localElapsed = phaseElapsed - p.delay;
			if (localElapsed <= 0) {
				p.x = p.startX;
				p.y = p.startY;
				stillFlying.push(p);
				continue;
			}

			const rawProgress = localElapsed / Math.max(0.01, p.duration);
			if (rawProgress >= 1) {
				this.lockParticleIntoFixed(p);
				continue;
			}

			const eased = applyCurve(p.curve, rawProgress);
			const arc = Math.sin(eased * Math.PI);
			const wobble = Math.sin(eased * Math.PI * 2 + p.phaseOffset) * p.waveAmplitude * arc;

			p.x = p.startX + (p.targetX - p.startX) * eased + wobble;
			p.y = p.startY + (p.targetY - p.startY) * eased - arc * this.height * 0.045;
			stillFlying.push(p);
		}

		this.reforming = stillFlying;
	}

	private flushRemainingReformingToFixed(): void {
		if (this.reforming.length === 0) return;
		for (const p of this.reforming) {
			this.lockParticleIntoFixed(p);
		}
		this.reforming = [];
	}

	private lockParticleIntoFixed(p: ReformingParticle): void {
		if (p.targetCellIndex < 0 || p.targetCellIndex >= this.fixedCells.length) return;
		if (this.fixedCells[p.targetCellIndex] === 0) {
			this.fixedCells[p.targetCellIndex] = p.colorIndex + 1;
			this.fixedCellIndices.push(p.targetCellIndex);
		}
	}

	private prepareReleaseQueueIfNeeded(): void {
		if (this.looseReleaseQueue.length === 0 && this.fixedCellIndices.length > 0) {
			this.looseReleaseQueue = this.fixedCellIndices.slice();
			shuffleInPlace(this.looseReleaseQueue);
		}
	}

	private stepControlledRelease(dt: number, releaseDuration: number, dispersion: number): void {
		if (this.looseReleaseQueue.length === 0) return;

		const safeDuration = Math.max(0.05, releaseDuration);
		const ratePerSecond = this.looseReleaseQueue.length / safeDuration;
		this.releaseAccumulator += ratePerSecond * dt;

		const countToRelease = Math.min(
			this.looseReleaseQueue.length,
			Math.floor(this.releaseAccumulator)
		);
		this.releaseAccumulator -= countToRelease;

		for (let i = 0; i < countToRelease; i++) {
			const cellIndex = this.looseReleaseQueue.pop();
			if (cellIndex === undefined) break;
			this.releaseCellAt(cellIndex, dispersion);
		}
	}

	private releaseAllFixedToFalling(fragment: ResolvedFragmentConfig): void {
		if (this.fixedCellIndices.length === 0) return;
		const indices = this.fixedCellIndices.slice();
		this.fixedCellIndices = [];
		this.looseReleaseQueue = [];
		for (const idx of indices) {
			this.releaseCellAt(idx, fragment.physics.dispersion);
		}
	}

	private releaseCellAt(cellIndex: number, dispersion: number): void {
		const rawVal = this.fixedCells[cellIndex];
		if (rawVal === 0) return;

		this.fixedCells[cellIndex] = 0;
		const colorIndex = Math.max(0, rawVal - 1);

		const col = cellIndex % this.cols;
		const row = Math.floor(cellIndex / this.cols);

		const disp = Math.max(0, dispersion);

		this.falling.push({
			x: col * this.cellSize,
			y: row * this.cellSize,
			vx: randRange(-35, 35) * disp,
			vy: randRange(20, 130) * Math.max(0.3, Math.sqrt(disp)),
			colorIndex,
			drift: randRange(-50, 50) * disp,
			driftTarget: randRange(-90, 90) * disp,
			driftTimer: randRange(0.2, 0.9)
		});
	}

	private updateFallingParticles(
		dt: number,
		gravity: number,
		airResistance: number,
		wind: number,
		dispersion: number
	): void {
		const dragFactor = Math.pow(Math.max(0.8, Math.min(1, airResistance)), dt * 60);
		const disp = Math.max(0, dispersion);

		for (let i = this.falling.length - 1; i >= 0; i--) {
			const p = this.falling[i];

			p.driftTimer -= dt;
			if (p.driftTimer <= 0) {
				p.driftTarget = randRange(-85, 85) * disp;
				p.driftTimer = randRange(0.25, 1.1);
			}

			p.drift += (p.driftTarget - p.drift) * dt * 2.5;

			p.vx += (p.drift + wind) * dt;
			p.vy += gravity * dt;

			p.vx *= dragFactor;
			p.vy *= dragFactor;

			p.x += p.vx * dt;
			p.y += p.vy * dt;

			if (p.x < 0) {
				p.x = 0;
				p.vx = Math.abs(p.vx) * 0.3;
			} else if (p.x > this.width - this.cellSize) {
				p.x = Math.max(0, this.width - this.cellSize);
				p.vx = -Math.abs(p.vx) * 0.3;
			}

			const col = Math.max(0, Math.min(this.cols - 1, Math.floor(p.x / this.cellSize)));
			const nextRow = Math.floor((p.y + this.cellSize) / this.cellSize);

			if (nextRow >= this.rows || this.pile.isSolid(col, nextRow)) {
				this.pile.depositAt(p.x, p.y, p.colorIndex);
				this.falling.splice(i, 1);
			}
		}
	}
}
