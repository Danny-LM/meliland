import type { MovementCurve } from '../types/config';

export function clamp01(value: number): number {
	return Math.max(0, Math.min(1, value));
}

export function applyCurve(curve: MovementCurve, rawT: number): number {
	const t = clamp01(rawT);
	switch (curve) {
		case 'linear':
			return t;
		case 'easeInCubic':
			return t * t * t;
		case 'easeOutCubic':
			return 1 - Math.pow(1 - t, 3);
		case 'easeInOutCubic':
		default:
			return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
	}
}
