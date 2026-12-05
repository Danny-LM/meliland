// @vitest-environment jsdom
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FakeAudio } from '$lib/state/__tests__/fakeAudio';
import { globalAudio } from '$lib/state/audio.svelte';
import { createGiftAudio } from '../audio/giftAudio.svelte';
import type { GiftAudioConfig } from '../types';

const CONFIG: GiftAudioConfig = { audioFile: '/music/gift.mp3', songName: 'Gift', artist: 'Yo' };

let audio: FakeAudio;
let cleanup: (() => void) | null = null;

function mount(opts: { persist?: boolean; loop?: boolean; config?: GiftAudioConfig } = {}) {
	let controller!: ReturnType<typeof createGiftAudio>;
	cleanup = $effect.root(() => {
		controller = createGiftAudio({
			audio: () => opts.config ?? CONFIG,
			loop: () => opts.loop ?? false,
			persistOnLeave: () => opts.persist ?? false
		});
	});
	flushSync();
	return controller;
}

function unmount() {
	flushSync();
	cleanup?.();
	cleanup = null;
	flushSync();
}

beforeEach(() => {
	audio = new FakeAudio();
	audio.duration = 200;
	globalAudio.init(audio.asElement());
});

afterEach(() => {
	unmount();
	globalAudio.clear();
	globalAudio.detach(audio.asElement());
});

describe('createGiftAudio', () => {
	it('starts stopped, with no canvas and the configured duration if available', () => {
		const gift = mount({ config: { ...CONFIG, duration: 123 } });
		expect(gift.playing).toBe(false);
		expect(gift.hasStarted).toBe(false);
		expect(gift.canSeek).toBe(false);
		expect(gift.duration).toBe(123);
	});

	it('first toggle selects the track, plays it, and activates the canvas; loop defaults to false', () => {
		const gift = mount();
		gift.toggle();
		flushSync();
		expect(globalAudio.currentTrack?.audioFile).toBe(CONFIG.audioFile);
		expect(audio.loop).toBe(false);
		expect(audio.playCalls).toBe(1);
		expect(gift.playing).toBe(true);
		expect(gift.hasStarted).toBe(true);
	});

	it('passes only songName/artist/audioFile to globalAudio (no extra fields)', () => {
		const gift = mount({ config: { ...CONFIG, coverImage: '/c.png', duration: 9 } });
		gift.toggle();
		expect(Object.keys(globalAudio.currentTrack ?? {}).sort()).toEqual([
			'artist',
			'audioFile',
			'songName'
		]);
	});

	it('subsequent toggles pause and resume playback', () => {
		const gift = mount();
		gift.toggle();
		audio.emit('play');
		gift.toggle();
		expect(audio.paused).toBe(true);
		expect(gift.playing).toBe(false);
		gift.toggle();
		expect(audio.paused).toBe(false);
	});

	it('the clock follows the element and duration comes from the audio', () => {
		const gift = mount();
		gift.toggle();
		audio.currentTime = 12.5;
		audio.emit('timeupdate');
		flushSync();
		expect(gift.currentTime).toBe(12.5);
		expect(gift.duration).toBe(200);
		expect(gift.canSeek).toBe(true);
	});

	it('seekTo and stepBy clamp values to [0, duration] and update the audio', () => {
		const gift = mount();
		gift.toggle();
		audio.emit('loadedmetadata');
		flushSync();
		gift.seekTo(50);
		expect(audio.currentTime).toBe(50);
		gift.stepBy(10);
		expect(audio.currentTime).toBe(60);
		gift.stepBy(-1000);
		expect(audio.currentTime).toBe(0);
		gift.stepBy(5000);
		expect(audio.currentTime).toBe(200);
	});

	it('seeking when it is not the current track does nothing', () => {
		const gift = mount();
		gift.seekTo(30);
		expect(audio.currentTime).toBe(0);
	});

	it('dragging the bar does not move the audio until released, nor is it overwritten by the clock', () => {
		const gift = mount();
		gift.toggle();
		audio.emit('loadedmetadata');
		flushSync();

		gift.scrub(80);
		expect(gift.currentTime).toBe(80);
		expect(audio.currentTime).toBe(0);

		audio.currentTime = 3;
		audio.emit('timeupdate');
		expect(gift.currentTime).toBe(80);

		gift.commitScrub(90);
		expect(audio.currentTime).toBe(90);
		expect(gift.currentTime).toBe(90);
	});

	it('canceling the drag resumes following the audio', () => {
		const gift = mount();
		gift.toggle();
		audio.emit('loadedmetadata');
		flushSync();
		gift.scrub(80);
		audio.currentTime = 7;
		gift.cancelScrub();
		expect(gift.currentTime).toBe(7);
	});

	it('if another track takes control, this player stops at 0', () => {
		const gift = mount();
		gift.toggle();
		audio.currentTime = 20;
		audio.emit('timeupdate');
		flushSync();

		globalAudio.setTrack({ songName: 'Another', artist: 'X', audioFile: '/music/otra.mp3' });
		flushSync();
		expect(gift.playing).toBe(false);
		expect(gift.currentTime).toBe(0);
		expect(gift.canSeek).toBe(false);
	});

	it('reflects buffering and errors only for its own track', () => {
		const gift = mount();
		gift.toggle();
		audio.emit('waiting');
		expect(gift.buffering).toBe(true);
		audio.emit('error');
		expect(gift.failed).toBe(true);
	});

	it('when playback ends, it starts playing again from the beginning', () => {
		const gift = mount();
		gift.toggle();
		audio.emit('play');
		audio.currentTime = 200;
		audio.paused = true;
		audio.emit('ended');
		flushSync();
		expect(gift.playing).toBe(false);
		(audio as unknown as { ended: boolean }).ended = true;
		gift.toggle();
		expect(audio.currentTime).toBe(0);
		expect(audio.paused).toBe(false);
	});

	it('initial state on return: if the track was already playing, the canvas and time are restored', () => {
		globalAudio.setTrack({
			songName: CONFIG.songName,
			artist: CONFIG.artist,
			audioFile: CONFIG.audioFile
		});
		audio.currentTime = 42;
		const gift = mount();
		expect(gift.playing).toBe(true);
		expect(gift.hasStarted).toBe(true);
		expect(gift.currentTime).toBe(42);
	});
});

describe('createGiftAudio · leaving the page', () => {
	function startPlaying(gift: ReturnType<typeof createGiftAudio>) {
		gift.toggle();
		audio.emit('play');
		audio.currentTime = 55;
	}

	it('by default, stops playback, rewinds, and forgets the track', () => {
		const gift = mount();
		startPlaying(gift);
		unmount();
		expect(audio.paused).toBe(true);
		expect(audio.currentTime).toBe(0);
		expect(globalAudio.currentTrack).toBeNull();
		expect(audio.hasAttribute('src')).toBe(false);
	});

	it('with persistOnLeave enabled, the song keeps playing', () => {
		const gift = mount({ persist: true });
		startPlaying(gift);
		unmount();
		expect(audio.paused).toBe(false);
		expect(audio.currentTime).toBe(55);
		expect(globalAudio.currentTrack?.audioFile).toBe(CONFIG.audioFile);
	});

	it('does not stop a different song started by another page', () => {
		const gift = mount();
		startPlaying(gift);
		globalAudio.setTrack({ songName: 'Another', artist: 'X', audioFile: '/music/otra.mp3' });
		unmount();
		expect(globalAudio.currentTrack?.audioFile).toBe('/music/otra.mp3');
		expect(audio.paused).toBe(false);
	});

	it('persistOnLeave is read at the time of leaving (reactive prop)', () => {
		let persist = false;
		let gift!: ReturnType<typeof createGiftAudio>;
		cleanup = $effect.root(() => {
			gift = createGiftAudio({
				audio: () => CONFIG,
				loop: () => false,
				persistOnLeave: () => persist
			});
		});
		flushSync();
		startPlaying(gift);
		persist = true;
		unmount();
		expect(audio.paused).toBe(false);
	});
});
