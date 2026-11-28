import { onMount } from 'svelte';
import { globalAudio } from '$lib/state/audio.svelte';
import type { SyncMode } from '$lib/modules/sand-text';
import type { GiftAudioConfig } from '../types';

export interface UseGiftAudioOptions {
	audioConfig: GiftAudioConfig;
	initialSyncMode?: SyncMode;
	audioElement?: HTMLAudioElement | null;
}

export function createGiftAudioController(options: UseGiftAudioOptions) {
	let syncMode = $state<SyncMode>(options.initialSyncMode ?? 'sequential');
	let currentTime = $state(0);
	let duration = $state(0);
	let isSeeking = $state(false);

	let playing = $derived(globalAudio.isPlaying);

	function getElement(): HTMLAudioElement | null {
		return globalAudio.audioElement ?? options.audioElement ?? null;
	}

	function selectOrToggle() {
		const isSameTrack = globalAudio.currentTrack?.audioFile === options.audioConfig.audioFile;

		if (!isSameTrack) {
			globalAudio.setTrack({
				songName: options.audioConfig.songName,
				artist: options.audioConfig.artist,
				audioFile: options.audioConfig.audioFile
			} as never);
			return;
		}

		globalAudio.toggle();
	}

	function pause() {
		globalAudio.pause();
	}

	function seekTo(seconds: number) {
		if (!Number.isFinite(seconds) || seconds < 0) return;
		const clamped = duration > 0 ? Math.min(seconds, duration) : seconds;
		currentTime = clamped;

		const el = getElement();
		if (el) {
			el.currentTime = clamped;
		}
	}

	function setSeeking(seeking: boolean) {
		isSeeking = seeking;
	}

	function setSyncMode(mode: SyncMode) {
		syncMode = mode;
	}

	function attachLifecycle() {
		onMount(() => {
			const el = options.audioElement;
			if (el && !globalAudio.audioElement) {
				globalAudio.init(el);
			}

			let rafId = 0;

			const tick = () => {
				const activeEl = getElement();
				if (activeEl) {
					if (!isSeeking) {
						currentTime = activeEl.currentTime || 0;
					}
					if (Number.isFinite(activeEl.duration) && activeEl.duration > 0) {
						duration = activeEl.duration;
					}
					if (!activeEl.paused && !globalAudio.isPlaying) {
						globalAudio.isPlaying = true;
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
		get syncMode() {
			return syncMode;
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
		get playing() {
			return playing;
		},
		selectOrToggle,
		pause,
		seekTo,
		setSeeking,
		setSyncMode,
		attachLifecycle
	};
}

