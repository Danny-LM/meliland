import { mulberry32 } from './rng';

const GOLDEN = 0.6180339887498949;

export const MINI_LEFT_MIN = 6;
export const MINI_LEFT_MAX = 94;
export const MINI_BOTTOM_MIN = 18;
export const MINI_BOTTOM_MAX = 62;

export interface MiniPlacement {
	left: number;
	bottom: number;
	depth: number;
	scale: number;
	z: number;
	growDelay: number;
	swayDelay: number;
	swayDuration: number;
}

export function miniPlacement(index: number): MiniPlacement {
	const rand = mulberry32(index * 7919 + 13);
	const frac = (0.17 + index * GOLDEN) % 1;
	const depth = rand();

	return {
		left: MINI_LEFT_MIN + frac * (MINI_LEFT_MAX - MINI_LEFT_MIN),
		bottom: Math.round(MINI_BOTTOM_MIN + depth * (MINI_BOTTOM_MAX - MINI_BOTTOM_MIN)),
		depth,
		scale: 1 - depth * 0.22,
		z: Math.round((1 - depth) * 100),
		growDelay: Math.min(index * 0.1, 1.6) + rand() * 0.25,
		swayDelay: -rand() * 3,
		swayDuration: 2.6 + rand() * 1.2
	};
}
