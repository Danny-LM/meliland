import type { SceneTiming } from '../config';

export type SceneState = 'idle' | 'falling' | 'growing' | 'ready';

export interface SceneOptions {
	replayIntro: boolean;
	timing: SceneTiming;
	reducedMotion?: () => boolean;
}

export function createFlowerScene(options: SceneOptions) {
	let state = $state<SceneState>(options.replayIntro ? 'idle' : 'ready');
	let timer: ReturnType<typeof setTimeout> | undefined;

	function clear() {
		if (timer !== undefined) clearTimeout(timer);
		timer = undefined;
	}

	function plant() {
		if (state !== 'idle') return;

		if (options.reducedMotion?.()) {
			state = 'ready';
			return;
		}

		state = 'falling';
		timer = setTimeout(() => {
			state = 'growing';
			timer = setTimeout(() => {
				state = 'ready';
				timer = undefined;
			}, options.timing.growMs);
		}, options.timing.fallMs);
	}

	return {
		get state() {
			return state;
		},
		get showSeed() {
			return state === 'idle' || state === 'falling';
		},
		get showTulip() {
			return state === 'growing' || state === 'ready';
		},
		get isReady() {
			return state === 'ready';
		},
		plant,
		dispose: clear
	};
}

export type FlowerScene = ReturnType<typeof createFlowerScene>;
