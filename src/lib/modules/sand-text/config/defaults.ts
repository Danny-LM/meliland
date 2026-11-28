import type { GlobalConfig } from '../types/config';

export const DEFAULT_GLOBAL_CONFIG: GlobalConfig = {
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
		textAlignment: 'center'
	}
};

export interface NumericRange {
	min: number;
	max: number;
}

export const PARAMETER_RANGES = {
	timing: {
		build: { min: 0.05, max: 30 },
		hold: { min: 0, max: 60 },
		release: { min: 0.05, max: 30 },
		transition: { min: 0, max: 30 },
		startAt: { min: 0, max: 3600 }
	},
	physics: {
		gravity: { min: -2000, max: 5000 },
		airResistance: { min: 0.8, max: 1 },
		dispersion: { min: 0, max: 10 },
		wind: { min: -500, max: 500 },
		settleSpeed: { min: 0, max: 30 }
	},
	formation: {
		buildSpeed: { min: 0.1, max: 10 },
		flightDuration: { min: 0.1, max: 15 },
		waveIntensity: { min: 0, max: 200 }
	},
	appearance: {
		particleSize: { min: 1, max: 20 },
		fontSize: { min: 8, max: 400 }
	}
} as const;
