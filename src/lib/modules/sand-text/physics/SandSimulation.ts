import { getPaletteColors } from '../config/palettes';
import type { ResolvedFragmentConfig } from '../types/config';
import type { TextLayoutResult } from '../types/layout';
import type { SimulationRenderState, SimulationStats } from '../types/physics';
import type { SequencePhase } from '../types/sequencer';
import { clamp01 } from './easing';
import { ColorTable } from './ColorTable';
import { FallingSystem, type Disturbance } from './FallingSystem';
import { FixedGrid } from './FixedGrid';
import { PileGrid } from './PileGrid';
import { ReformingSystem, type ReformingSeed } from './ReformingSystem';
import { ReleaseController } from './ReleaseController';
import { createRng, type Rng } from './rng';

const DEFAULT_PHYSICS = {
	gravity: 850,
	airResistance: 0.992,
	dispersion: 1,
	wind: 0,
	settleSpeed: 5
};
const MAX_SETTLE_STEPS_PER_FRAME = 30;

export const DEFAULT_MAX_FILL = 0.35;
const TRIM_FRACTION_PER_FRAME = 0.15;
const TRIM_MIN_PER_FRAME = 64;
const AIR_MAX_DELAY = 0.25;
const LEFTOVER_SPREAD = 70;
const LEFTOVER_BRAKE_MIN = 0.45;
const DUNE_MIN_COUNT = 3;
const DUNE_MAX_COUNT = 5;
const DUNE_PULL = 0.8;
const DUNE_MAX_DRIFT = 240;

export interface SandSimulationOptions {
	seed?: number;
	reducedMotion?: boolean;
	maxParticles?: number;
}

export class SandSimulation {
	public readonly colors = new ColorTable();

	private width = 1;
	private height = 1;
	private cellSize = 3;
	private cols = 1;
	private rows = 1;

	private readonly rng: Rng;
	private readonly pile: PileGrid;
	private readonly fixed = new FixedGrid();
	private readonly reforming = new ReformingSystem();
	private readonly falling: FallingSystem;
	private readonly release: ReleaseController;

	private activeFragment: ResolvedFragmentConfig | null = null;
	private activeFormationKey = '';
	private settleCarry = 0;
	private reducedMotion: boolean;
	private externalWind = 0;
	private maxParticlesOverride: number | undefined;
	private duneCenters: number[] = [];
	private readonly windParams = { gravity: 0, airResistance: 1, wind: 0, dispersion: 1 };

	constructor(options: SandSimulationOptions = {}) {
		this.rng = createRng(options.seed);
		this.reducedMotion = options.reducedMotion ?? false;
		this.maxParticlesOverride = sanitizeMax(options.maxParticles);
		this.pile = new PileGrid(this.rng);
		this.falling = new FallingSystem(this.rng);
		this.release = new ReleaseController(this.rng);
	}

	public setReducedMotion(value: boolean): void {
		this.reducedMotion = value;
	}

	public setMaxParticles(value: number | undefined): void {
		this.maxParticlesOverride = sanitizeMax(value);
	}

	public get maxParticles(): number {
		return this.maxParticlesOverride ?? Math.floor(this.cols * this.rows * DEFAULT_MAX_FILL);
	}

	public setExternalWind(value: number): void {
		this.externalWind = Number.isFinite(value) ? Math.max(-500, Math.min(500, value)) : 0;
	}

	public setViewport(width: number, height: number, cellSize: number): void {
		const nextW = Math.max(1, Math.floor(width));
		const nextH = Math.max(1, Math.floor(height));
		const nextCell = Math.max(1, Math.round(cellSize));

		const changed = nextW !== this.width || nextH !== this.height || nextCell !== this.cellSize;
		if (!changed && this.fixed.cells.length === this.cols * this.rows) return;

		this.width = nextW;
		this.height = nextH;
		this.cellSize = nextCell;
		this.cols = Math.ceil(this.width / this.cellSize);
		this.rows = Math.ceil(this.height / this.cellSize);

		this.fixed.resize(this.cols, this.rows, this.cellSize);
		this.pile.resize(this.cols, this.rows, this.cellSize);
		this.reforming.clear();
		this.falling.clear();
		this.release.reset();
		this.activeFormationKey = '';
		this.settleCarry = 0;
	}

	public clearAll(): void {
		this.fixed.clear();
		this.pile.clear();
		this.reforming.clear();
		this.falling.clear();
		this.release.reset();
		this.activeFormationKey = '';
		this.settleCarry = 0;
	}

	public getStats(): SimulationStats {
		return {
			falling: this.falling.count,
			reforming: this.reforming.count,
			fixed: this.fixed.count,
			pile: this.pile.grainCount
		};
	}

	public disturb(disturbance: Disturbance): void {
		if (this.reducedMotion) return;
		this.falling.disturb(disturbance);
	}

	public scatter(): void {
		if (this.reducedMotion) return;
		const dispersion = this.activeFragment?.physics.dispersion ?? 1;
		this.reforming.flushTo(this.fixed);
		this.release.releaseAll(this.fixed, (cell, color) =>
			this.spawnFalling(cell, color, dispersion)
		);
	}

	public beginFragmentFormation(
		formationKey: string,
		fragment: ResolvedFragmentConfig,
		layout: TextLayoutResult
	): void {
		if (this.activeFormationKey === formationKey) return;

		this.activeFormationKey = formationKey;
		this.activeFragment = fragment;
		this.pickDuneCenters();

		const palette = this.resolvePalette(fragment);
		const pickColor = (): number => palette[this.rng.int(0, palette.length - 1)];

		const validTargets = layout.targets.filter(
			(pt) => pt.col >= 0 && pt.col < this.cols && pt.row >= 0 && pt.row < this.rows
		);
		const total = validTargets.length;

		const airX: number[] = [];
		const airY: number[] = [];
		const airColor: number[] = [];

		if (this.reducedMotion) {
			this.reforming.clear();
			this.releaseAllFixed(fragment.physics.dispersion);
		} else {
			this.reforming.drainTo(airX, airY, airColor);
			this.releaseAllFixed(fragment.physics.dispersion);
			this.falling.takeRandom(total - airX.length, airX, airY, airColor);

			for (let i = total; i < airX.length; i++) {
				this.falling.spawn(airX[i], airY[i], airColor[i], fragment.physics.dispersion);
			}

			airX.length = Math.min(airX.length, total);

			this.falling.disperse(
				LEFTOVER_SPREAD * Math.max(0.5, fragment.physics.dispersion),
				LEFTOVER_BRAKE_MIN
			);
		}

		const reclaimed = this.reducedMotion ? [] : this.pile.reclaimRandomTops(total - airX.length);

		const byOrder = validTargets
			.map((_, i) => i)
			.sort((i, j) => validTargets[i].order - validTargets[j].order);
		const airOrder = airX.map((_, i) => i);
		this.rng.shuffle(airOrder);
		const rest = byOrder.slice(airX.length);
		this.rng.shuffle(rest);

		const source = new Int8Array(total).fill(0);
		const sourceIndex = new Int32Array(total);

		for (let k = 0; k < airOrder.length; k++) {
			source[byOrder[k]] = 2;
			sourceIndex[byOrder[k]] = airOrder[k];
		}

		for (let k = 0; k < reclaimed.length; k++) {
			source[rest[k]] = 1;
			sourceIndex[rest[k]] = k;
		}

		const totalBuildWindow = Math.max(0.05, fragment.timing.build);
		const speedFactor = Math.max(0.1, fragment.formation.buildSpeed);
		const flightDuration = Math.max(
			0.08,
			Math.min(totalBuildWindow, fragment.formation.flightDuration / speedFactor)
		);
		const maxStagger = Math.max(0, (totalBuildWindow - flightDuration) * 0.9);
		const waveAmp = fragment.formation.waveIntensity;
		const spawnDepth = Math.min(140, this.height * 0.25);

		const seeds: ReformingSeed[] = [];

		for (let i = 0; i < total; i++) {
			const target = validTargets[i];
			const from = source[i];

			let startX: number;
			let startY: number;
			let delay = clamp01(target.order) * maxStagger + this.rng.range(0, 0.08);

			if (from === 2) {
				const k = sourceIndex[i];
				startX = airX[k];
				startY = airY[k];
				delay = Math.min(delay, AIR_MAX_DELAY);
			} else if (from === 1) {
				const grain = reclaimed[sourceIndex[i]];
				startX = grain.col * this.cellSize;
				startY = grain.row * this.cellSize;
			} else {
				startX = this.rng.range(0, Math.max(1, this.width - this.cellSize));
				startY = -this.rng.range(this.cellSize * 2, Math.max(this.cellSize * 3, spawnDepth));
			}

			seeds.push({
				startX,
				startY,
				targetX: target.x,
				targetY: target.y,
				targetCellIndex: target.row * this.cols + target.col,
				colorIndex: pickColor(),
				delay,
				duration: flightDuration * this.rng.range(0.85, 1.15),
				waveAmplitude: waveAmp * this.rng.range(-1, 1),
				phaseOffset: this.rng.range(0, Math.PI * 2)
			});
		}

		this.reforming.load(seeds, fragment.formation.movementCurve);
		if (this.reducedMotion) this.reforming.flushTo(this.fixed);

		this.enforceParticleBudget(true);
	}

	public step(
		dt: number,
		phase: SequencePhase,
		phaseElapsed: number,
		fragment: ResolvedFragmentConfig | null
	): void {
		const frag = fragment ?? this.activeFragment;

		if (!frag) {
			this.updateFalling(dt, DEFAULT_PHYSICS);
			this.settle(dt, DEFAULT_PHYSICS.settleSpeed);

			return;
		}

		this.activeFragment = frag;
		const physics = frag.physics;

		switch (phase) {
			case 'build':
				if (this.reducedMotion) this.reforming.flushTo(this.fixed);
				else this.reforming.update(phaseElapsed, this.fixed, this.height);
				break;

			case 'hold':
				this.reforming.flushTo(this.fixed);
				break;

			case 'release':
				this.reforming.flushTo(this.fixed);
				this.stepRelease(dt, frag.timing.release, physics.dispersion);
				break;

			case 'transition':
				this.reforming.flushTo(this.fixed);
				this.stepRelease(dt, Math.max(0.05, frag.timing.transition), physics.dispersion);
				break;

			case 'ended':
			case 'idle':
				this.reforming.flushTo(this.fixed);
				this.releaseAllFixed(physics.dispersion);
				break;

			default:
				this.reforming.flushTo(this.fixed);
		}

		this.updateFalling(dt, physics);
		this.enforceParticleBudget();
		this.settle(dt, physics.settleSpeed);
	}

	public getRenderState(): SimulationRenderState {
		return {
			pileGrid: this.pile.toRenderableGrid(),
			fixedGrid: this.fixed.toRenderableGrid(),
			falling: this.falling,
			reforming: this.reforming
		};
	}

	private enforceParticleBudget(immediate = false): void {
		const alive =
			this.fixed.count + this.reforming.count + this.falling.count + this.pile.grainCount;
		const excess = alive - this.maxParticles;
		if (excess <= 0) return;

		let toRemove = Math.min(
			excess,
			Math.max(TRIM_MIN_PER_FRAME, Math.ceil(excess * TRIM_FRACTION_PER_FRAME))
		);
		if (immediate || this.reducedMotion) toRemove = excess;

		const fromPile = Math.min(toRemove, this.pile.grainCount);
		if (fromPile > 0) this.pile.reclaimGrains(fromPile);
		if (toRemove > fromPile) this.falling.drop(toRemove - fromPile);
	}

	private resolvePalette(fragment: ResolvedFragmentConfig): number[] {
		const { particleColorMode, particleColor, palette } = fragment.appearance;

		if (particleColorMode === 'fixed' && particleColor) {
			return [this.colors.intern(particleColor)];
		}

		return getPaletteColors(palette).map((color) => this.colors.intern(color));
	}

	private spawnFalling(cellIndex: number, colorIndex: number, dispersion: number): void {
		const col = cellIndex % this.cols;
		const row = Math.floor(cellIndex / this.cols);
		const x = col * this.cellSize;
		this.falling.spawn(x, row * this.cellSize, colorIndex, dispersion, this.duneDrift(x));
	}

	private duneDrift(x: number): number {
		const centers = this.duneCenters;
		if (centers.length === 0) return 0;

		let nearest = centers[0];

		for (let i = 1; i < centers.length; i++) {
			if (Math.abs(centers[i] - x) < Math.abs(nearest - x)) nearest = centers[i];
		}

		const pull = (nearest - x) * DUNE_PULL * this.rng.range(0.4, 1);
		return Math.max(-DUNE_MAX_DRIFT, Math.min(DUNE_MAX_DRIFT, pull));
	}

	private pickDuneCenters(): void {
		if (this.reducedMotion) {
			this.duneCenters = [];

			return;
		}

		const count = this.rng.int(DUNE_MIN_COUNT, DUNE_MAX_COUNT);
		const centers: number[] = [];

		for (let i = 0; i < count; i++) {
			centers.push(this.rng.range(this.width * 0.08, this.width * 0.92));
		}

		this.duneCenters = centers;
	}

	private releaseAllFixed(dispersion: number): void {
		if (this.reducedMotion) {
			this.fixed.clear();
			this.release.reset();

			return;
		}

		this.release.releaseAll(this.fixed, (cell, color) =>
			this.spawnFalling(cell, color, dispersion)
		);
	}

	private stepRelease(dt: number, duration: number, dispersion: number): void {
		if (this.reducedMotion) {
			this.fixed.clear();
			this.release.reset();

			return;
		}

		this.release.prepare(this.fixed);
		this.release.step(dt, duration, this.fixed, (cell, color) =>
			this.spawnFalling(cell, color, dispersion)
		);
	}

	private updateFalling(
		dt: number,
		physics: { gravity: number; airResistance: number; wind: number; dispersion: number }
	): void {
		const params = this.windParams;
		params.gravity = physics.gravity;
		params.airResistance = physics.airResistance;
		params.dispersion = physics.dispersion;
		params.wind = physics.wind + this.externalWind;

		this.falling.update(dt, params, this.pile, this.width, this.height, this.cellSize);
	}

	private settle(dt: number, settleSpeed: number): void {
		if (dt <= 0) return;

		this.settleCarry += Math.max(0, settleSpeed) * dt * 60;
		const steps = Math.min(MAX_SETTLE_STEPS_PER_FRAME, Math.floor(this.settleCarry));
		this.settleCarry -= Math.floor(this.settleCarry);

		if (steps > 0) this.pile.stepSettle(steps);
	}
}

function sanitizeMax(value: number | undefined): number | undefined {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0
		? Math.floor(value)
		: undefined;
}
