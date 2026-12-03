<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { SandTextEngine } from '../engine/SandTextEngine';
	import type { GlobalConfigInput, SyncMode } from '../types/config';
	import type { SandTextDebugInfo, SandTextEngineState } from '../types/engine';
	import type { SongInput, ValidationIssue } from '../types/song';
	import SandTextDebug from './SandTextDebug.svelte';
	import { attachInteraction } from './interaction';

	interface Props {
		song?: SongInput;
		currentTime?: number;
		syncMode?: SyncMode;
		playing?: boolean;
		globalConfig?: GlobalConfigInput;
		maxDpr?: number;
		reducedMotion?: boolean;
		adaptiveQuality?: boolean;
		maxParticles?: number;
		seed?: number;
		blow?: boolean;
		tapToScatter?: boolean;
		tilt?: boolean;
		announce?: boolean;
		label?: string;
		debug?: boolean;
		class?: string;
		style?: string;
		onStateChange?: (state: SandTextEngineState) => void;
	}

	let {
		song,
		currentTime,
		syncMode,
		playing = true,
		globalConfig,
		maxDpr,
		reducedMotion,
		adaptiveQuality = true,
		maxParticles,
		seed,
		blow = true,
		tapToScatter = true,
		tilt = false,
		announce = true,
		label = 'Texto animado con arena',
		debug = false,
		class: className = '',
		style = '',
		onStateChange
	}: Props = $props();

	let hostEl: HTMLDivElement;
	let canvasEl: HTMLCanvasElement;

	let engine = $state.raw<SandTextEngine | null>(null);
	let currentText = $state('');
	let debugInfo = $state.raw<SandTextDebugInfo | null>(null);
	let issues = $state.raw<readonly ValidationIssue[]>([]);

	let loadedSong: unknown = undefined;

	export function play(): void {
		engine?.play();
	}

	export function pause(): void {
		engine?.pause();
	}

	export function toggle(): void {
		engine?.toggle();
	}

	export function reset(autoPlay = true): void {
		engine?.reset(autoPlay);
	}

	export function jumpToFragment(index: number): void {
		engine?.jumpToFragment(index);
	}

	export function syncToTime(seconds: number): void {
		engine?.syncToTime(seconds);
	}

	export function scatter(): void {
		engine?.scatter();
	}

	export function resize(): void {
		engine?.resize();
	}

	onMount(() => {
		const initial = untrack(() => ({
			song,
			globalConfig,
			maxDpr,
			reducedMotion,
			adaptiveQuality,
			maxParticles,
			seed,
			playing,
			syncMode,
			currentTime
		}));

		const instance = new SandTextEngine(canvasEl, {
			song: initial.song,
			globalConfig: initial.globalConfig,
			maxDpr: initial.maxDpr,
			reducedMotion: initial.reducedMotion,
			adaptiveQuality: initial.adaptiveQuality,
			maxParticles: initial.maxParticles,
			seed: initial.seed,
			autoPlay: initial.playing
		});
		loadedSong = initial.song;

		if (initial.syncMode) instance.setSyncMode(initial.syncMode);
		if (typeof initial.currentTime === 'number' && Number.isFinite(initial.currentTime)) {
			instance.syncToTime(initial.currentTime);
		}

		const unsubscribe = instance.subscribe((next) => {
			currentText = next.currentText;
			issues = instance.getIssues();
			onStateChange?.(next);
		});

		const detach = attachInteraction(hostEl, instance, () => ({ blow, tapToScatter, tilt }));

		instance.startLoop();
		engine = instance;

		return () => {
			detach();
			unsubscribe();
			instance.destroy();
			engine = null;
		};
	});

	$effect(() => {
		const next = song;
		const current = engine;
		if (!current || next === undefined || next === loadedSong) return;

		loadedSong = next;
		untrack(() => {
			current.loadSong(next, playing);
			if (syncMode) current.setSyncMode(syncMode);
		});
	});

	$effect(() => {
		const mode = syncMode;
		if (engine && mode) engine.setSyncMode(mode);
	});

	$effect(() => {
		const isPlaying = playing;
		if (!engine) return;
		if (isPlaying) engine.play();
		else engine.pause();
	});

	$effect(() => {
		const time = currentTime;
		if (engine && typeof time === 'number' && Number.isFinite(time)) engine.syncToTime(time);
	});

	$effect(() => {
		const value = maxParticles;
		if (engine) engine.setMaxParticles(value);
	});

	$effect(() => {
		const value = reducedMotion;
		if (engine && value !== undefined) engine.setReducedMotion(value);
	});

	$effect(() => {
		const value = adaptiveQuality;
		if (engine) engine.setAdaptiveQuality(value);
	});

	$effect(() => {
		const current = engine;
		if (!debug || !current) {
			debugInfo = null;
			return;
		}

		const refresh = () => {
			debugInfo = current.getDebugInfo();
		};
		refresh();
		const id = setInterval(refresh, 400);

		return () => clearInterval(id);
	});
</script>

<div bind:this={hostEl} class="sand-text-host {className}" {style} role="group" aria-label={label}>
	<canvas bind:this={canvasEl} class="sand-text-canvas" aria-hidden="true"></canvas>

	{#if announce}
		<p class="sand-text-sr" aria-live="polite" aria-atomic="true">{currentText}</p>
	{/if}

	{#if debug}
		<SandTextDebug info={debugInfo} {issues} />
	{/if}
</div>

<style>
	.sand-text-host {
		position: relative;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
	}

	.sand-text-canvas {
		position: absolute;
		top: 0;
		left: 0;
		display: block;
	}

	.sand-text-sr {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
</style>
