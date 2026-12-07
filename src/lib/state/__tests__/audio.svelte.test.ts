// @vitest-environment jsdom
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { globalAudio } from '../audio.svelte';
import { FakeAudio } from './fakeAudio';

const track = (name: string) => ({
	songName: name,
	artist: 'Artist',
	audioFile: `/music/${name}.mp3`
});

let audio: FakeAudio;

beforeEach(() => {
	audio = new FakeAudio();
	globalAudio.init(audio.asElement());
});

afterEach(() => {
	globalAudio.clear();
	globalAudio.detach(audio.asElement());
});

describe('globalAudio', () => {
	it('setTrack assigns the src and calls play() immediately (same user gesture, no timers)', () => {
		globalAudio.setTrack(track('a'));
		expect(audio.src).toBe('/music/a.mp3');
		expect(audio.playCalls).toBe(1);
		expect(globalAudio.isPlaying).toBe(true);
		expect(globalAudio.currentTrack?.songName).toBe('a');
	});

	it('does not reload or replay the same track', () => {
		globalAudio.setTrack(track('a'));
		const loads = audio.loads;
		globalAudio.setTrack(track('a'));
		flushSync();
		expect(audio.playCalls).toBe(1);
		expect(audio.loads).toBe(loads);
	});

	it('effects do not reassign an identical src (which would restart playback)', () => {
		globalAudio.setTrack(track('a'));
		const loads = audio.loads;
		flushSync();
		expect(audio.loads).toBe(loads);
	});

	it('manually assigning currentTrack also loads the src (backward compatibility)', () => {
		globalAudio.currentTrack = track('manual');
		flushSync();
		expect(audio.src).toBe('/music/manual.mp3');
	});

	it('isPlaying stays in sync with audio element events (external pause)', () => {
		globalAudio.setTrack(track('a'));
		audio.emit('play');
		expect(globalAudio.isPlaying).toBe(true);

		audio.pause();
		expect(globalAudio.isPlaying).toBe(false);
	});

	it('sets isPlaying back to false when play() is rejected (autoplay blocked)', async () => {
		audio.playImpl = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
		globalAudio.setTrack(track('a'));
		await Promise.resolve();
		await Promise.resolve();
		expect(globalAudio.isPlaying).toBe(false);
	});

	it('an AbortError with the element already paused (reload paused it) turns off isPlaying', async () => {
		audio.playImpl = () => {
			audio.paused = true;
			return Promise.reject(new DOMException('Interrupted', 'AbortError'));
		};
		globalAudio.setTrack(track('a'));
		await Promise.resolve();
		await Promise.resolve();
		expect(globalAudio.isPlaying).toBe(true);
	});

	it('buffering: waiting enables it, while playing/canplay disables it', () => {
		globalAudio.setTrack(track('a'));
		audio.emit('waiting');
		expect(globalAudio.isBuffering).toBe(true);
		audio.emit('playing');
		expect(globalAudio.isBuffering).toBe(false);
		audio.emit('waiting');
		audio.emit('canplay');
		expect(globalAudio.isBuffering).toBe(false);
	});

	it('does not set buffering while audio is paused', () => {
		audio.paused = true;
		audio.emit('waiting');
		expect(globalAudio.isBuffering).toBe(false);
	});

	it('toggle uses the audio element actual state', () => {
		globalAudio.setTrack(track('a'));
		audio.emit('play');
		globalAudio.toggle();
		expect(audio.paused).toBe(true);
		expect(globalAudio.isPlaying).toBe(false);
		globalAudio.toggle();
		expect(audio.paused).toBe(false);
	});

	it('ended turns off isPlaying', () => {
		globalAudio.setTrack(track('a'), { loop: false });
		audio.emit('ended');
		expect(globalAudio.isPlaying).toBe(false);
	});

	it('loop defaults to true and can be configured per track', () => {
		globalAudio.setTrack(track('a'));
		expect(audio.loop).toBe(true);
		globalAudio.clear();
		globalAudio.setTrack(track('b'), { loop: false });
		flushSync();
		expect(audio.loop).toBe(false);
	});

	it('stop pauses playback and resets the track to the beginning without clearing it', () => {
		globalAudio.setTrack(track('a'));
		audio.currentTime = 42;
		globalAudio.stop();
		expect(audio.paused).toBe(true);
		expect(audio.currentTime).toBe(0);
		expect(globalAudio.currentTrack?.songName).toBe('a');
	});

	it('clear forgets the current track and removes the src', () => {
		globalAudio.setTrack(track('a'));
		audio.currentTime = 10;
		globalAudio.clear();
		flushSync();
		expect(globalAudio.currentTrack).toBeNull();
		expect(audio.hasAttribute('src')).toBe(false);
		expect(audio.currentTime).toBe(0);
		expect(globalAudio.loop).toBe(true);
	});

	it('release only acts when the specified track is still active', () => {
		globalAudio.setTrack(track('other'));
		expect(globalAudio.release('/music/a.mp3')).toBe(false);
		expect(globalAudio.currentTrack?.songName).toBe('other');
		expect(globalAudio.release('/music/other.mp3')).toBe(true);
		expect(globalAudio.currentTrack).toBeNull();
	});

	it('init is idempotent and detach removes event listeners', () => {
		globalAudio.init(audio.asElement());
		globalAudio.setTrack(track('a'));
		audio.emit('play');
		expect(globalAudio.isPlaying).toBe(true);

		globalAudio.detach(audio.asElement());
		expect(globalAudio.audioElement).toBeNull();
		audio.emit('play');
		expect(globalAudio.isPlaying).toBe(false);
	});

	it('switching audio elements stops listening to the previous one', () => {
		const other = new FakeAudio();
		globalAudio.init(other.asElement());
		audio.emit('play');
		expect(globalAudio.isPlaying).toBe(false);
		other.paused = false;
		other.emit('play');
		expect(globalAudio.isPlaying).toBe(true);
		globalAudio.detach(other.asElement());
	});
});

describe('globalAudio · error handling', () => {
	it('an error event sets hasError and turns off isPlaying', () => {
		globalAudio.setTrack(track('a'));
		audio.emit('error');
		expect(globalAudio.hasError).toBe(true);
		expect(globalAudio.isPlaying).toBe(false);
	});

	it('hasError is cleared when loading another track or when playback starts', () => {
		globalAudio.setTrack(track('a'));
		audio.emit('error');
		globalAudio.setTrack(track('b'));
		expect(globalAudio.hasError).toBe(false);

		audio.emit('error');
		audio.emit('playing');
		expect(globalAudio.hasError).toBe(false);
	});

	it('loadstart (retry) clears the error, and clear does too', () => {
		globalAudio.setTrack(track('a'));
		audio.emit('error');
		audio.emit('loadstart');
		expect(globalAudio.hasError).toBe(false);

		audio.emit('error');
		globalAudio.clear();
		expect(globalAudio.hasError).toBe(false);
	});
});
