<script lang="ts">
	import { onMount } from 'svelte';
	import {
		SandTextEngine,
		type GlobalConfig,
		type ResolvedSong,
		type SandTextEngineState,
		type SongDocument,
		type SyncMode
	} from '../index';

	interface Props {
		song?: SongDocument | ResolvedSong | unknown;
		currentTime?: number;
		syncMode?: SyncMode;
		playing?: boolean;
		globalConfig?: Partial<GlobalConfig>;
		maxDpr?: number;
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
		class: className = '',
		style = '',
		onStateChange
	}: Props = $props();

	let canvasEl: HTMLCanvasElement;
	let engine: SandTextEngine | null = null;
	let mounted = false;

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

	export function resize(): void {
		engine?.resize();
	}

	onMount(() => {
		const instance = new SandTextEngine(canvasEl, {
			song,
			globalConfig,
			maxDpr,
			autoPlay: playing
		});

		if (syncMode) {
			instance.setSyncMode(syncMode);
		}

		if (typeof currentTime === 'number' && Number.isFinite(currentTime)) {
			instance.syncToTime(currentTime);
		}

		const unsubscribe = instance.subscribe((nextState) => {
			onStateChange?.(nextState);
		});

		instance.startLoop();
		engine = instance;
		mounted = true;

		return () => {
			mounted = false;
			unsubscribe();
			instance.destroy();
			engine = null;
		};
	});

	$effect(() => {
		if (!mounted || !engine || song === undefined) return;
		engine.loadSong(song, playing);
		if (syncMode) {
			engine.setSyncMode(syncMode);
		}
	});

	$effect(() => {
		if (!mounted || !engine || !syncMode) return;
		engine.setSyncMode(syncMode);
	});

	$effect(() => {
		if (!mounted || !engine) return;
		if (playing) {
			engine.play();
		} else {
			engine.pause();
		}
	});

	$effect(() => {
		if (!mounted || !engine) return;
		if (typeof currentTime === 'number' && Number.isFinite(currentTime)) {
			engine.syncToTime(currentTime);
		}
	});
</script>

<div class="sand-text-host {className}" {style}>
	<canvas bind:this={canvasEl} class="sand-text-canvas"></canvas>
</div>

<style>
	.sand-text-host {
		position: relative;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}

	.sand-text-canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
