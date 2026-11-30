export interface NumericRange {
	readonly min: number;
	readonly max: number;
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
		fontSize: { min: 8, max: 400 },
		verticalPosition: { min: 0.1, max: 0.9 }
	}
} as const satisfies Record<string, Record<string, NumericRange>>;

export const INPUT_LIMITS = {
	maxFragments: 500,
	maxTextLength: 300,
	maxFontFamilyLength: 200,
	maxPaletteNameLength: 64
} as const;
