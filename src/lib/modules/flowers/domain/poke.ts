export type PokeDirection = 1 | -1;

export const COMBO_WINDOW_MS = 650;
export const MAX_AMPLITUDE_FACTOR = 2;

const SWING = [
	{ offset: 0.14, k: 1 },
	{ offset: 0.34, k: -0.62 },
	{ offset: 0.54, k: 0.36 },
	{ offset: 0.72, k: -0.18 },
	{ offset: 0.88, k: 0.07 }
] as const;

export type PokeKeyframe = {
	offset: number;
	rotate: string;
	easing: string;
};

export function pokeDirection(clientX: number, rectLeft: number, rectWidth: number): PokeDirection {
	const center = rectLeft + rectWidth / 2;

	return clientX <= center ? 1 : -1;
}

export function nextCombo(previous: number, lastAt: number, now: number): number {
	return now - lastAt <= COMBO_WINDOW_MS ? previous + 1 : 0;
}

export function pokeAmplitude(baseDeg: number, combo: number): number {
	return baseDeg * Math.min(1 + combo * 0.35, MAX_AMPLITUDE_FACTOR);
}

export function pokeKeyframes(
	amplitudeDeg: number,
	direction: PokeDirection,
	fromDeg = 0
): PokeKeyframe[] {
	const sign = direction;
	const frames: PokeKeyframe[] = [{ offset: 0, rotate: `${fromDeg}deg`, easing: 'ease-out' }];

	for (const { offset, k } of SWING) {
		frames.push({
			offset,
			rotate: `${round(sign * amplitudeDeg * k)}deg`,
			easing: 'ease-in-out'
		});
	}

	frames.push({ offset: 1, rotate: '0deg', easing: 'ease-in-out' });

	return frames;
}

function round(n: number): number {
	return Math.round(n * 100) / 100;
}
