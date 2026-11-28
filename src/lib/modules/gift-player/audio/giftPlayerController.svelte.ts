import { browser } from '$app/environment';
import { onMount } from 'svelte';
import { globalAudio } from '$lib/state/audio.svelte';
import type { SyncMode } from '$lib/modules/sand-text';
import type { AudioTrack } from '$lib/types';

export interface GiftPlayerControllerOptions {
	track: AudioTrack;
	initialSyncMode?: SyncMode;
	fallbackDuration?: number;
}

export function createGiftPlayerController(options: GiftPlayerControllerOptions) {
	let syncMode = $state<SyncMode>(options.initialSyncMode ?? 'sequential');
	let currentTime = $state(0);
	let duration = $state(options.fallbackDuration ?? 0);
	let isSeeking = $state(false);
	let hasStarted = $state(false);

	let playing = $derived(globalAudio.isPlaying);

	function getAudioEl(): HTMLAudioElement | null {
		return globalAudio.audioElement ?? null;
	}

	function ensureAudioSource(el: HTMLAudioElement | null, track: AudioTrack) {
		if (!el || !track.audioFile) return;
		const currentSrc = el.getAttribute('src') ?? '';
		if (currentSrc !== track.audioFile) {
			el.src = track.audioFile;
			el.load();
		}
	}

	function play() {
		hasStarted = true;
		const el = getAudioEl();

		if (globalAudio.currentTrack?.audioFile !== options.track.audioFile) {
			globalAudio.currentTrack = options.track;
		}

		if (el && options.track.audioFile) {
			ensureAudioSource(el, options.track);
			globalAudio.isPlaying = true;
			el.play().catch(() => {
				globalAudio.isPlaying = true;
			});
		} else {
			globalAudio.isPlaying = true;
		}
	}

	function pause() {
		const el = getAudioEl();
		if (el && !el.paused) {
			el.pause();
		}
		globalAudio.isPlaying = false;
	}

	function togglePlay() {
		if (playing) {
			pause();
		} else {
			play();
		}
	}

	function seekTo(seconds: number) {
		if (!Number.isFinite(seconds)) return;
		const maxBound = duration > 0 ? duration : Number.POSITIVE_INFINITY;
		const clamped = Math.max(0, Math.min(seconds, maxBound));

		currentTime = clamped;

		const el = getAudioEl();
		if (el && Number.isFinite(el.duration) && el.duration > 0) {
			el.currentTime = Math.min(clamped, el.duration);
		}
	}

	function stepBy(deltaSeconds: number) {
		seekTo(currentTime + deltaSeconds);
	}

	function setSeeking(seeking: boolean) {
		isSeeking = seeking;
	}

	function setSyncMode(mode: SyncMode) {
		syncMode = mode;
	}

	function attachLifecycle() {
		onMount(() => {
			if (!browser) return;

			if (globalAudio.currentTrack?.audioFile !== options.track.audioFile) {
				globalAudio.currentTrack = options.track;
			}

			let lastFrameTime = performance.now();
			let rafId = 0;

			const tick = (now: number) => {
				const dt = Math.max(0, (now - lastFrameTime) / 1000);
				lastFrameTime = now;

				const el = getAudioEl();

				if (el) {
					if (Number.isFinite(el.duration) && el.duration > 0) {
						duration = el.duration;
					}

					if (!isSeeking) {
						if (!el.paused && el.readyState >= 1) {
							currentTime = el.currentTime || 0;
						} else if (globalAudio.isPlaying && (!el.src || el.error)) {
							currentTime += dt;
							if (duration > 0 && currentTime >= duration) {
								currentTime = 0;
								globalAudio.isPlaying = false;
							}
						}
					}
				} else if (!isSeeking && globalAudio.isPlaying) {
					currentTime += dt;
					if (duration > 0 && currentTime >= duration) {
						currentTime = 0;
						globalAudio.isPlaying = false;
					}
				}

				rafId = requestAnimationFrame(tick);
			};

			rafId = requestAnimationFrame(tick);

			return () => {
				cancelAnimationFrame(rafId);
			};
		});
	}

	return {
		get playing() {
			return playing;
		},
		get currentTime() {
			return currentTime;
		},
		get duration() {
			return duration;
		},
		get isSeeking() {
			return isSeeking;
		},
		get hasStarted() {
			return hasStarted;
		},
		get syncMode() {
			return syncMode;
		},
		play,
		pause,
		togglePlay,
		seekTo,
		stepBy,
		setSeeking,
		setSyncMode,
		attachLifecycle
	};
}
