import { mulberry32 } from './rng';

export const GRASS_STORAGE_KEY = 'flowers:grass:v1';
export const MAX_CLICKS = 80;
export const BLADES_PER_CLICK = 5;

export interface GrassClick {
	x: number;
	seed: number;
}

export type BladeTone = 0 | 1 | 2;

export interface Blade {
	x: number;
	h: number;
	w: number;
	lean: number;
	tone: BladeTone;
	delay: number;
}

function tone(rand: () => number): BladeTone {
	const r = rand();
	return r < 0.34 ? 0 : r < 0.72 ? 1 : 2;
}

export function ambientBlades(count = 130, seed = 20260628): Blade[] {
	const rand = mulberry32(seed);
	const blades: Blade[] = [];

	for (let i = 0; i < count; i++) {
		blades.push({
			x: (i + rand() * 0.9) * (100 / count),
			h: 9 + rand() * 12,
			w: 7 + rand() * 4,
			lean: (rand() - 0.5) * 26,
			tone: tone(rand),
			delay: 0
		});
	}

	return blades;
}

export function clickBlades(click: GrassClick): Blade[] {
	const rand = mulberry32(click.seed);
	const blades: Blade[] = [];

	for (let i = 0; i < BLADES_PER_CLICK; i++) {
		const offset = (i - (BLADES_PER_CLICK - 1) / 2) * 1.4 + (rand() - 0.5) * 1.2;
		const x = Math.min(99, Math.max(1, click.x * 100 + offset));
		const centerBoost = 1 - Math.abs(i - (BLADES_PER_CLICK - 1) / 2) / BLADES_PER_CLICK;
		blades.push({
			x,
			h: 20 + rand() * 14 + centerBoost * 14,
			w: 8 + rand() * 4,
			lean: (rand() - 0.5) * 34 + (i - (BLADES_PER_CLICK - 1) / 2) * 5,
			tone: tone(rand),
			delay: Math.round(i * 35 + rand() * 40)
		});
	}

	return blades;
}

export function parseClicks(raw: string | null | undefined, max = MAX_CLICKS): GrassClick[] {
	if (!raw) return [];
	let data: unknown;

	try {
		data = JSON.parse(raw);
	} catch {
		return [];
	}

	if (!Array.isArray(data)) return [];

	const clicks: GrassClick[] = [];

	for (const item of data) {
		if (!Array.isArray(item) || item.length < 2) continue;
		const [x, seed] = item;
		if (typeof x !== 'number' || typeof seed !== 'number') continue;
		if (!Number.isFinite(x) || !Number.isFinite(seed)) continue;
		clicks.push({ x: Math.min(1, Math.max(0, x)), seed: seed >>> 0 });
	}

	return clicks.slice(-max);
}

export function serializeClicks(clicks: readonly GrassClick[]): string {
	return JSON.stringify(clicks.map((c) => [Math.round(c.x * 1000) / 1000, c.seed >>> 0]));
}

export function pushClick<T>(clicks: readonly T[], click: T, max = MAX_CLICKS): T[] {
	const next = [...clicks, click];

	return next.length > max ? next.slice(next.length - max) : next;
}
