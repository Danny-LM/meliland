import { resolveSong } from '../config/resolver';
import { buildTextLayout } from '../layout/textLayout';
import { SandSimulation } from '../physics/SandSimulation';
import { CanvasRenderer } from '../render/CanvasRenderer';
import { Sequencer } from '../sequencer/Sequencer';
import type { GlobalConfig, SyncMode } from '../types/config';
import type {
	SandTextEngineListener,
	SandTextEngineOptions,
	SandTextEngineState
} from '../types/engine';
import type { TextLayoutResult } from '../types/layout';
import type { SequencerSnapshot } from '../types/sequencer';
import type { ResolvedSong } from '../types/song';

export class SandTextEngine {
	private readonly canvas: HTMLCanvasElement;
	private readonly renderer: CanvasRenderer;
	private readonly sequencer: Sequencer;
	private readonly simulation: SandSimulation;
	private readonly globalConfig?: Partial<GlobalConfig>;

	private song: ResolvedSong | null = null;
	private layoutCache = new Map<string, TextLayoutResult>();
	private lastFormedKey = '';
	private rafId: number | null = null;
	private lastFrameTime = 0;
	private destroyed = false;

	private listeners = new Set<SandTextEngineListener>();

	constructor(canvas: HTMLCanvasElement, options: SandTextEngineOptions = {}) {
		this.canvas = canvas;
		this.globalConfig = options.globalConfig;

		this.sequencer = new Sequencer();
		this.simulation = new SandSimulation();

		this.renderer = new CanvasRenderer(this.canvas, {
			maxDpr: options.maxDpr,
			onResize: () => {
				if (this.destroyed) return;
				const metrics = this.renderer.getMetrics();
				this.simulation.setViewport(metrics.width, metrics.height, metrics.cellSize);
				this.layoutCache.clear();
				this.lastFormedKey = '';
				this.ensureFormationPrepared(this.sequencer.getSnapshot());
			}
		});

		this.sequencer.subscribe(() => {
			this.emitState();
		});

		if (options.song !== undefined) {
			this.loadSong(options.song, options.autoPlay ?? true);
		}
	}

	public startLoop(): void {
		if (this.destroyed || this.rafId !== null) return;
		this.lastFrameTime = performance.now();

		const tick = (now: number) => {
			if (this.destroyed) return;
			const rawDt = (now - this.lastFrameTime) / 1000;
			this.lastFrameTime = now;
			const dt = Math.max(0, Math.min(rawDt, 0.033));

			this.stepFrame(dt);
			this.rafId = requestAnimationFrame(tick);
		};

		this.rafId = requestAnimationFrame(tick);
	}

	public stopLoop(): void {
		if (this.rafId !== null) {
			cancelAnimationFrame(this.rafId);
			this.rafId = null;
		}
	}

	public loadSong(input: unknown, autoPlay = true): ResolvedSong {
		const resolved = this.isAlreadyResolvedSong(input)
			? input
			: resolveSong(input, { globalConfig: this.globalConfig });

		this.song = resolved;
		this.layoutCache.clear();
		this.lastFormedKey = '';
		this.simulation.clearAll();
		this.sequencer.loadSong(resolved);

		const metrics = this.renderer.getMetrics();
		this.simulation.setViewport(metrics.width, metrics.height, metrics.cellSize);

		if (autoPlay && resolved.fragments.length > 0) {
			this.sequencer.play();
		}

		this.ensureFormationPrepared(this.sequencer.getSnapshot());
		this.emitState();
		return resolved;
	}

	public subscribe(listener: SandTextEngineListener): () => void {
		this.listeners.add(listener);
		listener(this.getState());
		return () => {
			this.listeners.delete(listener);
		};
	}

	public getState(): SandTextEngineState {
		const seqSnap: SequencerSnapshot = this.sequencer.getSnapshot();
		return {
			ready: !this.destroyed && this.song !== null,
			songTitle: this.song?.metadata.title ?? '',
			songArtist: this.song?.metadata.artist ?? '',
			fragmentCount: this.song?.fragments.length ?? 0,
			sequencer: seqSnap
		};
	}

	public play(): void {
		this.sequencer.play();
	}

	public pause(): void {
		this.sequencer.pause();
	}

	public toggle(): void {
		this.sequencer.toggle();
	}

	public reset(autoPlay = true): void {
		this.lastFormedKey = '';
		this.simulation.clearAll();
		this.sequencer.reset(autoPlay);
		this.ensureFormationPrepared(this.sequencer.getSnapshot());
	}

	public jumpToFragment(index: number): void {
		this.lastFormedKey = '';
		this.sequencer.jumpToFragment(index);
		this.ensureFormationPrepared(this.sequencer.getSnapshot());
	}

	public setSyncMode(mode: SyncMode): void {
		this.sequencer.setSyncMode(mode);
		this.ensureFormationPrepared(this.sequencer.getSnapshot());
	}

	public setLoop(loop: boolean): void {
		this.sequencer.setLoop(loop);
	}

	public syncToTime(seconds: number): void {
		this.sequencer.setSyncTime(seconds);
		this.ensureFormationPrepared(this.sequencer.getSnapshot());
	}

	public resize(): void {
		const particleSize = this.sequencer.getSnapshot().fragment?.appearance.particleSize ?? 3;
		this.renderer.resize(particleSize, true);
	}

	public destroy(): void {
		if (this.destroyed) return;
		this.destroyed = true;
		this.stopLoop();
		this.listeners.clear();
		this.renderer.destroy();
	}

	private stepFrame(dt: number): void {
		this.sequencer.update(dt);
		const snap = this.sequencer.getSnapshot();

		this.ensureFormationPrepared(snap);
		this.simulation.step(dt, snap.phase, snap.phaseElapsed, snap.fragment);

		const simState = this.simulation.getRenderState();
		const frag = snap.fragment;

		this.renderer.render({
			particleSize: frag?.appearance.particleSize ?? 3,
			paletteName: frag?.appearance.palette ?? 'default',
			colorMode: frag?.appearance.particleColorMode ?? 'palette',
			fixedColor: frag?.appearance.particleColor,
			grids: [simState.pileGrid, simState.fixedGrid],
			particles: simState.particles
		});
	}

	private ensureFormationPrepared(snap: SequencerSnapshot): void {
		const frag = snap.fragment;
		if (!frag) return;

		const metrics = this.renderer.getMetrics();
		this.simulation.setViewport(metrics.width, metrics.height, metrics.cellSize);

		const shouldPrepare =
			snap.phase === 'build' ||
			(snap.phase === 'hold' && this.lastFormedKey === '') ||
			(snap.phase === 'release' && this.lastFormedKey === '');

		if (!shouldPrepare) return;

		const key = `${snap.fragmentIndex}:${metrics.width}x${metrics.height}@${metrics.cellSize}`;
		if (this.lastFormedKey === key) return;

		this.lastFormedKey = key;

		let layout = this.layoutCache.get(key);
		if (!layout) {
			layout = buildTextLayout(frag, {
				width: metrics.width,
				height: metrics.height,
				cellSize: metrics.cellSize
			});
			this.layoutCache.set(key, layout);
		}

		this.simulation.beginFragmentFormation(key, frag, layout);
	}

	private isAlreadyResolvedSong(value: unknown): value is ResolvedSong {
		if (typeof value !== 'object' || value === null) return false;
		const candidate = value as Partial<ResolvedSong>;
		return Array.isArray(candidate.fragments) && Array.isArray(candidate.issues);
	}

	private emitState(): void {
		if (this.destroyed) return;
		const state = this.getState();
		for (const listener of this.listeners) {
			listener(state);
		}
	}
}
