import type { FormationPattern } from '../types/config';
import type { Rng } from '../physics/rng';

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

export interface OrderContext {
	cols: number;
	rows: number;
	totalChars: number;
	rng: Rng;
}

export function computeNormalizedOrder(
	pattern: FormationPattern,
	col: number,
	row: number,
	charIndex: number,
	ctx: OrderContext
): number {
	const { cols, rows, totalChars, rng } = ctx;

	switch (pattern) {
		case 'random':
			return rng.next();

		case 'wave': {
			const nx = cols > 1 ? col / (cols - 1) : 0;
			const ny = rows > 1 ? row / (rows - 1) : 0;

			return clamp01(nx * 0.7 + ny * 0.3);
		}

		case 'center-out': {
			const cx = (cols - 1) / 2;
			const cy = (rows - 1) / 2;
			const maxDist = Math.hypot(cx || 1, cy || 1);

			return clamp01(Math.hypot(col - cx, row - cy) / maxDist);
		}

		case 'sequential':
		default:
			return totalChars <= 1 ? 0 : clamp01(charIndex / (totalChars - 1));
	}
}
