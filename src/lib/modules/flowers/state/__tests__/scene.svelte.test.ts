import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFlowerScene } from '../scene.svelte';

const timing = { fallMs: 850, growMs: 2600 } as const;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('createFlowerScene', () => {
	it('starts in the idle state with the seed visible', () => {
		const scene = createFlowerScene({ replayIntro: true, timing });
		expect(scene.state).toBe('idle');
		expect(scene.showSeed).toBe(true);
		expect(scene.showTulip).toBe(false);
		expect(scene.isReady).toBe(false);
	});

	it('skips the intro and goes straight to the ready state', () => {
		const scene = createFlowerScene({ replayIntro: false, timing });
		expect(scene.state).toBe('ready');
		expect(scene.showSeed).toBe(false);
		expect(scene.showTulip).toBe(true);
	});

	it('transitions through falling → growing → ready using the configured timings', () => {
		const scene = createFlowerScene({ replayIntro: true, timing });
		scene.plant();
		expect(scene.state).toBe('falling');
		expect(scene.showSeed).toBe(true);

		vi.advanceTimersByTime(timing.fallMs - 1);
		expect(scene.state).toBe('falling');
		vi.advanceTimersByTime(1);
		expect(scene.state).toBe('growing');
		expect(scene.showSeed).toBe(false);
		expect(scene.showTulip).toBe(true);
		expect(scene.isReady).toBe(false);

		vi.advanceTimersByTime(timing.growMs - 1);
		expect(scene.state).toBe('growing');
		vi.advanceTimersByTime(1);
		expect(scene.state).toBe('ready');
		expect(scene.isReady).toBe(true);
	});

	it('calling plant() twice does not restart the animation or create duplicate timers', () => {
		const scene = createFlowerScene({ replayIntro: true, timing });
		scene.plant();
		vi.advanceTimersByTime(300);
		scene.plant();
		vi.advanceTimersByTime(timing.fallMs - 300);
		expect(scene.state).toBe('growing');
		expect(vi.getTimerCount()).toBe(1);
	});

	it('plant() does nothing if the scene is already ready', () => {
		const scene = createFlowerScene({ replayIntro: false, timing });
		scene.plant();
		expect(scene.state).toBe('ready');
		expect(vi.getTimerCount()).toBe(0);
	});

	it('dispose cancels pending timers (when leaving the page during the intro)', () => {
		const scene = createFlowerScene({ replayIntro: true, timing });
		scene.plant();
		scene.dispose();
		expect(vi.getTimerCount()).toBe(0);
		vi.advanceTimersByTime(10_000);
		expect(scene.state).toBe('falling');
	});

	it('skips the animation when reduced motion is enabled', () => {
		const scene = createFlowerScene({ replayIntro: true, timing, reducedMotion: () => true });
		scene.plant();
		expect(scene.state).toBe('ready');
		expect(vi.getTimerCount()).toBe(0);
	});
});
