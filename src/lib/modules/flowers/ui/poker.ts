import {
	nextCombo,
	pokeAmplitude,
	pokeDirection,
	pokeKeyframes,
	type PokeDirection
} from '../domain/poke';

export interface PokerOptions {
	layer: () => HTMLElement | null | undefined;
	amplitudeDeg: number;
	durationMs: number;
	mirrored?: () => boolean;
	reducedMotion?: () => boolean;
}

export function createPoker(options: PokerOptions) {
	let combo = 0;
	let lastAt = -Infinity;
	let alternate: PokeDirection = 1;
	let animation: Animation | undefined;

	function hit(event: MouseEvent) {
		const layer = options.layer();
		if (!layer || typeof layer.animate !== 'function') return;
		if (options.reducedMotion?.()) return;

		const now = performance.now();
		combo = nextCombo(combo, lastAt, now);
		lastAt = now;

		let direction: PokeDirection;

		if (event.detail === 0) {
			alternate = alternate === 1 ? -1 : 1;
			direction = alternate;
		} else {
			const rect = layer.getBoundingClientRect();
			direction = pokeDirection(event.clientX, rect.left, rect.width);
		}

		if (options.mirrored?.()) direction = (direction * -1) as PokeDirection;

		const from = currentAngle(layer);
		animation?.cancel();
		animation = layer.animate(
			pokeKeyframes(pokeAmplitude(options.amplitudeDeg, combo), direction, from),
			{ duration: options.durationMs }
		);
	}

	function destroy() {
		animation?.cancel();
		animation = undefined;
	}

	return { hit, destroy };
}

function currentAngle(el: HTMLElement): number {
	const value = getComputedStyle(el).rotate;
	const n = parseFloat(value);

	return value && value !== 'none' && Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}
