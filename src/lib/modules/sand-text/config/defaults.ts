import type { GlobalConfig } from '../types/config';

function deepFreeze<T extends object>(value: T): Readonly<T> {
	for (const key of Object.keys(value) as Array<keyof T>) {
		const child = value[key];
		if (typeof child === 'object' && child !== null && !Object.isFrozen(child)) {
			deepFreeze(child as object);
		}
	}

	return Object.freeze(value);
}

export const DEFAULT_GLOBAL_CONFIG: Readonly<GlobalConfig> = deepFreeze({
	syncMode: 'sequential',
	loop: true,
	timing: {
		build: 1.5,
		hold: 2.5,
		release: 1.2,
		transition: 0.5,
		startAt: undefined
	},
	physics: {
		gravity: 850,
		airResistance: 0.992,
		dispersion: 1,
		wind: 0,
		settleSpeed: 5
	},
	formation: {
		buildSpeed: 1,
		flightDuration: 1.1,
		pattern: 'sequential',
		movementCurve: 'easeInOutCubic',
		waveIntensity: 18
	},
	appearance: {
		palette: 'default',
		particleColor: undefined,
		particleColorMode: 'palette',
		particleSize: 3,
		fontFamily: 'system-ui, -apple-system, sans-serif',
		fontWeight: 900,
		fontSize: undefined,
		textAlignment: 'center',
		verticalPosition: 0.36
	}
} satisfies GlobalConfig);
