export interface Rng {
	next(): number;
	range(min: number, max: number): number;
	int(min: number, max: number): number;
	shuffle<T>(items: T[]): T[];
}

export function randomSeed(): number {
	return (Math.random() * 0xffffffff) >>> 0;
}

export function createRng(seed: number = randomSeed()): Rng {
	let state = seed >>> 0;

	const next = (): number => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};

	return {
		next,
		range: (min, max) => min + next() * (max - min),
		int: (min, max) => Math.floor(min + next() * (max - min + 1)),
		shuffle: (items) => {
			for (let i = items.length - 1; i > 0; i--) {
				const j = Math.floor(next() * (i + 1));
				const tmp = items[i];
				items[i] = items[j];
				items[j] = tmp;
			}

			return items;
		}
	};
}
