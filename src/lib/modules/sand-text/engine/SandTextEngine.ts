import { DEFAULT_GLOBAL_CONFIG } from '../config/defaults';
import { LayoutCache } from '../layout/LayoutCache';
import { buildTextLayout } from '../layout/buildTextLayout';
import { isFontReady, loadFonts } from '../layout/font';
import { createRng, randomSeed, type Rng } from '../physics/rng';
import { SandSimulation } from '../physics/SandSimulation';
import { CanvasRenderer } from '../render/CanvasRenderer';
import { isResolvedSong, resolveSong } from '../resolver';
import { Sequencer } from '../sequencer/Sequencer';
import type { ResolvedFragmentConfig, SyncMode } from '../types/config';
import type {
	SandTextDebugInfo,
	SandTextEngineListener,
	SandTextEngineOptions,
	SandTextEngineState
} from '../types/engine';
import type { SequencerSnapshot } from '../types/sequencer';
import type { ResolvedSong } from '../types/song';
import { Emitter } from './Emitter';
import { FrameLoop } from './FrameLoop';
import { QualityController } from './QualityController';

const FONT_WAIT_MS = 1500;

type IdleHandle = { cancel: () => void };

function scheduleIdle(task: () => void): IdleHandle {
	if (typeof requestIdleCallback === 'function') {
		const id = requestIdleCallback(task, { timeout: 500 });

		return { cancel: () => cancelIdleCallback(id) };
	}

	const id = setTimeout(task, 50);

	return { cancel: () => clearTimeout(id) };
}

export class SandTextEngine {
	private readonly canvas: HTMLCanvasElement;
	private readonly renderer: CanvasRenderer;
	private readonly sequencer = new Sequencer();
	private readonly simulation: SandSimulation;
	private readonly frameLoop: FrameLoop;
	private readonly quality: QualityController;
	private readonly layoutCache = new LayoutCache(4);
	private readonly layoutRng: Rng;
	private readonly emitter = new Emitter<SandTextEngineState>();
	private readonly globalConfig: SandTextEngineOptions['globalConfig'];

	private song: ResolvedSong | null = null;
	private lastFormedKey = '';
	private prefetchedKey = '';
	private prefetchHandle: IdleHandle | null = null;
	private loadToken = 0;
	private destroyed = false;
	private reducedMotion: boolean;
	private reducedMotionQuery: MediaQueryList | null = null;
	private readonly reducedMotionExplicit: boolean;
	private lastSequencerKey = '';

	constructor(canvas: HTMLCanvasElement, options: SandTextEngineOptions = {}) {
		this.canvas = canvas;
		this.globalConfig = options.globalConfig;

		const seed = options.seed ?? randomSeed();
		this.layoutRng = createRng(seed ^ 0x9e3779b9);

		this.reducedMotionExplicit = options.reducedMotion !== undefined;
		this.reducedMotion = options.reducedMotion ?? this.readReducedMotionPreference();
		this.simulation = new SandSimulation({
			seed,
			reducedMotion: this.reducedMotion,
			maxParticles: options.maxParticles
		});
		this.watchReducedMotionPreference();

		this.quality = new QualityController({
			onChange: (level) => this.renderer.setQualityLevel(level)
		});
		this.quality.setEnabled(options.adaptiveQuality ?? true);

		this.renderer = new CanvasRenderer(canvas, {
			maxDpr: options.maxDpr,
			onResize: () => this.handleViewportChange()
		});

		this.frameLoop = new FrameLoop((dt, frameMs) => this.stepFrame(dt, frameMs));

		this.sequencer.subscribe((snapshot) => {
			const key = `${snapshot.isPlaying}|${snapshot.fragmentIndex}|${snapshot.cycle}|${snapshot.phase}`;
			if (key === this.lastSequencerKey) return;
			this.lastSequencerKey = key;
			this.emitState();
		});

		if (options.song !== undefined) {
			this.loadSong(options.song, options.autoPlay ?? true);
		}
	}

	public startLoop(): void {
		if (this.destroyed) return;
		this.frameLoop.observe(this.canvas);
		this.frameLoop.start();
	}

	public stopLoop(): void {
		this.frameLoop.stop();
	}

	public destroy(): void {
		if (this.destroyed) return;
		this.destroyed = true;
		this.loadToken++;

		this.frameLoop.destroy();
		this.prefetchHandle?.cancel();
		this.emitter.clear();
		this.renderer.destroy();
		this.reducedMotionQuery?.removeEventListener('change', this.handleReducedMotionChange);
	}

	public loadSong(input: unknown, autoPlay = true): ResolvedSong {
		const resolved = isResolvedSong(input)
			? input
			: resolveSong(input, { globalConfig: this.globalConfig });

		const token = ++this.loadToken;

		this.song = resolved;
		this.layoutCache.clear();
		this.lastFormedKey = '';
		this.prefetchedKey = '';
		this.prefetchHandle?.cancel();
		this.simulation.clearAll();
		this.sequencer.loadSong(resolved);

		const preferred =
			resolved.fragments[0]?.appearance.particleSize ??
			this.globalConfig?.appearance?.particleSize ??
			DEFAULT_GLOBAL_CONFIG.appearance.particleSize;
		this.renderer.setPreferredParticleSize(preferred);
		this.syncSimulationViewport();

		const hasFragments = resolved.fragments.length > 0;
		const fontsReady = this.areFontsReady(resolved);

		if (fontsReady) {
			if (autoPlay && hasFragments) this.sequencer.play();
			this.ensureFormationPrepared(this.sequencer.getSnapshot());
		} else {
			void this.waitForFonts(resolved, token, autoPlay && hasFragments);
		}

		this.emitState();

		return resolved;
	}

	public subscribe(listener: SandTextEngineListener): () => void {
		const unsubscribe = this.emitter.subscribe(listener);
		listener(this.getState());

		return unsubscribe;
	}

	public getState(): SandTextEngineState {
		const sequencer: SequencerSnapshot = this.sequencer.getSnapshot();

		return {
			ready: !this.destroyed && this.song !== null,
			songTitle: this.song?.metadata.title ?? '',
			songArtist: this.song?.metadata.artist ?? '',
			fragmentCount: this.song?.fragments.length ?? 0,
			currentText: sequencer.fragment?.text ?? '',
			sequencer
		};
	}

	public getDebugInfo(): SandTextDebugInfo {
		const stats = this.simulation.getStats();
		const frameMs = this.quality.averageFrameMs;

		return {
			fps: frameMs > 0 ? Math.round(1000 / frameMs) : 0,
			frameMs: Math.round(frameMs * 10) / 10,
			...stats,
			cellSize: this.renderer.getMetrics().cellSize,
			qualityLevel: this.quality.currentLevel,
			maxParticles: this.simulation.maxParticles
		};
	}

	public getIssues(): ResolvedSong['issues'] {
		return this.song?.issues ?? [];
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
		this.renderer.resize(true);
	}

	public setReducedMotion(value: boolean): void {
		if (this.reducedMotion === value) return;
		this.reducedMotion = value;
		this.simulation.setReducedMotion(value);
		this.lastFormedKey = '';
		this.simulation.clearAll();
		this.ensureFormationPrepared(this.sequencer.getSnapshot());
	}

	public setAdaptiveQuality(enabled: boolean): void {
		this.quality.setEnabled(enabled);
	}

	public setMaxParticles(value: number | undefined): void {
		this.simulation.setMaxParticles(value);
	}

	public blowAt(x: number, y: number, forceX: number, forceY = 0, radius = 90): void {
		this.simulation.disturb({ x, y, radius, forceX, forceY });
	}

	public scatter(): void {
		this.simulation.scatter();
	}

	public setExternalWind(value: number): void {
		this.simulation.setExternalWind(value);
	}

	private stepFrame(dt: number, frameMs: number): void {
		this.quality.sample(frameMs);

		this.sequencer.update(dt);
		const snap = this.sequencer.getSnapshot();

		this.ensureFormationPrepared(snap);
		this.schedulePrefetch(snap);
		this.simulation.step(dt, snap.phase, snap.phaseElapsed, snap.fragment);

		const state = this.simulation.getRenderState();
		const particleSize = Math.max(
			1,
			Math.round(snap.fragment?.appearance.particleSize ?? this.renderer.getMetrics().cellSize)
		);

		this.renderer.render({
			particleSize,
			colors: this.simulation.colors.colors,
			grids: [state.pileGrid, state.fixedGrid],
			particles: [state.reforming, state.falling]
		});
	}

	private ensureFormationPrepared(snap: SequencerSnapshot): void {
		const frag = snap.fragment;
		if (!frag || this.destroyed) return;

		this.syncSimulationViewport();

		const preparable = snap.phase === 'build' || snap.phase === 'hold' || snap.phase === 'release';
		if (!preparable) return;

		const layoutKey = this.layoutKeyFor(snap.fragmentIndex);
		const formationKey = `${snap.cycle}:${layoutKey}`;
		if (formationKey === this.lastFormedKey) return;
		this.lastFormedKey = formationKey;

		const layout = this.getOrBuildLayout(layoutKey, frag);
		this.simulation.beginFragmentFormation(formationKey, frag, layout);
	}

	private layoutKeyFor(fragmentIndex: number): string {
		const m = this.renderer.getMetrics();
		const insets = this.renderer.getSafeInsets();

		return `${fragmentIndex}:${m.width}x${m.height}@${m.cellSize}:${Math.round(insets.top)}/${Math.round(insets.bottom)}`;
	}

	private getOrBuildLayout(layoutKey: string, fragment: ResolvedFragmentConfig) {
		let layout = this.layoutCache.get(layoutKey);
		if (layout) return layout;

		const m = this.renderer.getMetrics();
		const insets = this.renderer.getSafeInsets();
		layout = buildTextLayout(
			fragment,
			{
				width: m.width,
				height: m.height,
				cellSize: m.cellSize,
				safeTop: insets.top,
				safeBottom: insets.bottom
			},
			this.layoutRng
		);
		this.layoutCache.set(layoutKey, layout);

		return layout;
	}

	private schedulePrefetch(snap: SequencerSnapshot): void {
		if (snap.phase !== 'hold' || !this.song) return;

		const fragments = this.song.fragments;
		const nextIndex =
			snap.fragmentIndex + 1 < fragments.length ? snap.fragmentIndex + 1 : snap.loop ? 0 : -1;
		if (nextIndex < 0 || nextIndex === snap.fragmentIndex) return;

		const layoutKey = this.layoutKeyFor(nextIndex);
		if (this.prefetchedKey === layoutKey || this.layoutCache.has(layoutKey)) return;
		this.prefetchedKey = layoutKey;

		const next = fragments[nextIndex];
		this.prefetchHandle?.cancel();
		this.prefetchHandle = scheduleIdle(() => {
			if (this.destroyed || this.layoutCache.has(layoutKey)) return;
			this.getOrBuildLayout(layoutKey, next);
		});
	}

	private handleViewportChange(): void {
		if (this.destroyed) return;

		this.syncSimulationViewport();
		this.layoutCache.clear();
		this.lastFormedKey = '';
		this.prefetchedKey = '';
		this.ensureFormationPrepared(this.sequencer.getSnapshot());
	}

	private syncSimulationViewport(): void {
		const m = this.renderer.getMetrics();
		this.simulation.setViewport(m.width, m.height, m.cellSize);
	}

	private fontSpecs(song: ResolvedSong) {
		return song.fragments.map((f) => ({
			fontWeight: f.appearance.fontWeight,
			fontFamily: f.appearance.fontFamily,
			sample: f.text.slice(0, 24)
		}));
	}

	private areFontsReady(song: ResolvedSong): boolean {
		return this.fontSpecs(song).every((s) => isFontReady(s.fontWeight, s.fontFamily, s.sample));
	}

	private async waitForFonts(
		song: ResolvedSong,
		token: number,
		startPlaying: boolean
	): Promise<void> {
		await loadFonts(this.fontSpecs(song), FONT_WAIT_MS);
		if (this.destroyed || token !== this.loadToken) return;

		this.layoutCache.clear();
		this.lastFormedKey = '';
		if (startPlaying) this.sequencer.play();
		this.ensureFormationPrepared(this.sequencer.getSnapshot());
	}

	private readReducedMotionPreference(): boolean {
		return (
			typeof window !== 'undefined' &&
			!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
		);
	}

	private watchReducedMotionPreference(): void {
		if (this.reducedMotionExplicit || typeof window === 'undefined' || !window.matchMedia) return;

		this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		this.reducedMotionQuery.addEventListener('change', this.handleReducedMotionChange);
	}

	private readonly handleReducedMotionChange = (event: MediaQueryListEvent): void => {
		this.setReducedMotion(event.matches);
	};

	private emitState(): void {
		if (this.destroyed) return;
		this.emitter.emit(this.getState());
	}
}
