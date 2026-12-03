import { untrack } from 'svelte';
import { globalAudio } from '$lib/state/audio.svelte';
import type { GiftAudioConfig } from '../types';
import { clampTime } from './format';
import { attachMediaSession } from './mediaSession';

export interface GiftAudioOptions {
	audio: () => GiftAudioConfig;
	loop: () => boolean;
	persistOnLeave: () => boolean;
}

const CLOCK_EVENTS = [
	'timeupdate',
	'seeked',
	'loadedmetadata',
	'durationchange',
	'emptied'
] as const;
const STEP_SECONDS = 10;

export function createGiftAudio(options: GiftAudioOptions) {
	let currentTime = $state(0);
	let duration = $state(options.audio().duration ?? 0);
	let started = $state(false);
	let scrubbing = false;

	const isCurrent = $derived(globalAudio.currentTrack?.audioFile === options.audio().audioFile);
	const playing = $derived(isCurrent && globalAudio.isPlaying);
	const buffering = $derived(isCurrent && globalAudio.isBuffering);
	const failed = $derived(isCurrent && globalAudio.hasError);

	const hasStarted = $derived(started || playing);

	function readClock(el: HTMLAudioElement) {
		if (!scrubbing) currentTime = el.currentTime || 0;
		const d = el.duration;
		if (Number.isFinite(d) && d > 0) duration = d;
	}

	$effect(() => {
		const el = globalAudio.audioElement;

		if (!el || !isCurrent) {
			currentTime = 0;
			duration = options.audio().duration ?? 0;
			return;
		}

		const sync = () => readClock(el);
		sync();

		for (const name of CLOCK_EVENTS) el.addEventListener(name, sync);

		let raf = 0;

		if (playing) {
			const tick = () => {
				sync();
				raf = requestAnimationFrame(tick);
			};
			raf = requestAnimationFrame(tick);
		}

		return () => {
			cancelAnimationFrame(raf);
			for (const name of CLOCK_EVENTS) el.removeEventListener(name, sync);
		};
	});

	$effect(() => {
		if (playing) started = true;
	});

	$effect(() => {
		if (!isCurrent) return;
		const { songName, artist, coverImage } = options.audio();

		return attachMediaSession(
			{ title: songName, artist, coverImage },
			{
				play: () => void globalAudio.play(),
				pause: () => globalAudio.pause(),
				seekBy: (delta) => seekTo(untrack(() => currentTime) + delta),
				seekTo: (seconds) => seekTo(seconds)
			}
		);
	});

	$effect(() => {
		return () => {
			if (untrack(options.persistOnLeave)) return;
			globalAudio.release(untrack(() => options.audio().audioFile));
		};
	});

	function toggle() {
		started = true;

		if (!isCurrent) {
			const { songName, artist, audioFile } = options.audio();
			globalAudio.setTrack({ songName, artist, audioFile }, { loop: options.loop() });
			return;
		}

		if (globalAudio.audioElement?.ended) globalAudio.seek(0);
		globalAudio.toggle();
	}

	function seekTo(seconds: number) {
		if (!isCurrent) return;
		const target = clampTime(seconds, duration);
		currentTime = target;
		globalAudio.seek(target);
	}

	function stepBy(delta: number) {
		seekTo(currentTime + delta);
	}

	function scrub(seconds: number) {
		scrubbing = true;
		currentTime = clampTime(seconds, duration);
	}

	function commitScrub(seconds: number) {
		scrubbing = false;
		seekTo(seconds);
	}

	function cancelScrub() {
		if (!scrubbing) return;
		scrubbing = false;
		const el = globalAudio.audioElement;
		if (el && isCurrent) readClock(el);
	}

	return {
		get playing() {
			return playing;
		},
		get buffering() {
			return buffering;
		},
		get failed() {
			return failed;
		},
		get canSeek() {
			return isCurrent && duration > 0;
		},
		get hasStarted() {
			return hasStarted;
		},
		get currentTime() {
			return currentTime;
		},
		get duration() {
			return duration;
		},
		toggle,
		seekTo,
		stepBy,
		scrub,
		commitScrub,
		cancelScrub,
		stepSeconds: STEP_SECONDS
	};
}

export type GiftAudio = ReturnType<typeof createGiftAudio>;
