import type { MovementCurve } from '../types/config';

export function clamp01(value: number): number {
	return Math.max(0, Math.min(1, value));
}

export function randRange(min: number, max: number): number {
	return min + Math.random() * (max - min);
}

export function randInt(min: number, max: number): number {
	return Math.floor(min + Math.random() * (max - min + 1));
}

export function shuffleInPlace<T>(items: T[]): T[] {
	for (let i = items.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		const tmp = items[i];
		items[i] = items[j];
		items[j] = tmp;
	}
	return items;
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
