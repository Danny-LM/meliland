import { untrack } from 'svelte';
import type { AudioTrack } from '$lib/types';

export interface SetTrackOptions {
	loop?: boolean;
}

const MEDIA_EVENTS = [
	'play',
	'playing',
	'pause',
	'ended',
	'waiting',
	'canplay',
	'emptied',
	'loadstart',
	'error'
] as const;

class AudioState {
	currentTrack = $state<AudioTrack | null>(null);
	isPlaying = $state(false);
	isBuffering = $state(false);
	hasError = $state(false);
	loop = $state(true);
	audioElement = $state<HTMLAudioElement | null>(null);

	#removeListeners: (() => void) | null = null;
	#stopEffects: (() => void) | null = null;

	init(audioEl: HTMLAudioElement): void {
		if (this.audioElement === audioEl && this.#removeListeners) return;
		this.#teardown();

		this.audioElement = audioEl;
		this.isPlaying = !audioEl.paused;
		this.isBuffering = false;

		const onEvent = (event: Event) => this.#handleMediaEvent(event.type, audioEl);
		for (const name of MEDIA_EVENTS) audioEl.addEventListener(name, onEvent);
		this.#removeListeners = () => {
			for (const name of MEDIA_EVENTS) audioEl.removeEventListener(name, onEvent);
		};

		this.#stopEffects = $effect.root(() => {
			$effect(() => {
				const file = this.currentTrack?.audioFile ?? null;
				untrack(() => this.#applySource(audioEl, file));
			});
			$effect(() => {
				audioEl.loop = this.loop;
			});
		});
	}

	detach(audioEl: HTMLAudioElement): void {
		if (this.audioElement !== audioEl) return;
		this.#teardown();
		this.audioElement = null;
		this.isPlaying = false;
		this.isBuffering = false;
	}

	setTrack(track: AudioTrack, options: SetTrackOptions = {}): void {
		if (this.currentTrack?.audioFile === track.audioFile) return;

		this.loop = options.loop ?? true;
		this.hasError = false;
		this.currentTrack = track;

		const el = this.audioElement;
		if (!el) return;

		el.loop = this.loop;
		this.#applySource(el, track.audioFile);
		void this.#play(el);
	}

	play(): Promise<void> {
		const el = this.audioElement;

		return el ? this.#play(el) : Promise.resolve();
	}

	toggle(): void {
		const el = this.audioElement;
		if (!el) return;

		if (el.paused) void this.#play(el);
		else this.pause();
	}

	pause(): void {
		const el = this.audioElement;
		if (!el) return;

		el.pause();
		this.isPlaying = false;
		this.isBuffering = false;
	}

	stop(): void {
		this.pause();
		const el = this.audioElement;
		if (el) el.currentTime = 0;
	}

	clear(): void {
		this.stop();
		this.currentTrack = null;
		this.hasError = false;
		this.loop = true;

		const el = this.audioElement;
		if (el) this.#applySource(el, null);
	}

	release(audioFile: string): boolean {
		if (this.currentTrack?.audioFile !== audioFile) return false;
		this.clear();

		return true;
	}

	seek(seconds: number): void {
		const el = this.audioElement;
		if (el && Number.isFinite(seconds)) el.currentTime = Math.max(0, seconds);
	}

	async #play(el: HTMLAudioElement): Promise<void> {
		this.isPlaying = true;
		try {
			await el.play();
		} catch (error) {
			const aborted = error instanceof DOMException && error.name === 'AbortError';

			if (aborted) {
				this.isPlaying = !el.paused;
			} else {
				this.isPlaying = false;
				this.isBuffering = false;
			}
		}
	}

	#handleMediaEvent(type: string, el: HTMLAudioElement): void {
		switch (type) {
			case 'play':
				this.isPlaying = true;
				break;
			case 'playing':
				this.isPlaying = true;
				this.isBuffering = false;
				this.hasError = false;
				break;
			case 'waiting':
				this.isBuffering = !el.paused;
				break;
			case 'canplay':
			case 'emptied':
				this.isBuffering = false;
				break;
			case 'loadstart':
				this.hasError = false;
				break;
			case 'pause':
			case 'ended':
				this.isPlaying = false;
				this.isBuffering = false;
				break;
			case 'error':
				this.hasError = true;
				this.isPlaying = false;
				this.isBuffering = false;
				break;
		}
	}

	#applySource(el: HTMLAudioElement, file: string | null): void {
		if (file) {
			if (el.getAttribute('src') !== file) el.src = file;
		} else if (el.hasAttribute('src')) {
			el.removeAttribute('src');
			el.load();
		}
	}

	#teardown(): void {
		this.#removeListeners?.();
		this.#removeListeners = null;
		this.#stopEffects?.();
		this.#stopEffects = null;
	}
}

export const globalAudio = new AudioState();
