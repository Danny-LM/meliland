export const MONTHSARY_DAY = 28;

export const START_DATE = new Date('2026-06-28T03:20:00-06:00');

export const REPLAY_INTRO = true;

export const SCENE_TIMING = {
	fallMs: 850,
	growMs: 2600
} as const;

export type SceneTiming = { readonly fallMs: number; readonly growMs: number };
