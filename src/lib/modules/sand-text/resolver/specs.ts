import { PARAMETER_RANGES } from '../config/ranges';
import type { FormationPattern, MovementCurve, SyncMode, TextAlignment } from '../types/config';
import type { FieldSpec } from './fields';

export type SectionSpec = Readonly<Record<string, FieldSpec>>;

export const SYNC_MODES: ReadonlySet<SyncMode> = new Set(['sequential', 'synced']);
export const PATTERNS: ReadonlySet<FormationPattern> = new Set([
	'sequential',
	'random',
	'wave',
	'center-out'
]);
export const CURVES: ReadonlySet<MovementCurve> = new Set([
	'linear',
	'easeInOutCubic',
	'easeOutCubic',
	'easeInCubic'
]);
export const ALIGNMENTS: ReadonlySet<TextAlignment> = new Set(['left', 'center', 'right']);
export const COLOR_MODES: ReadonlySet<string> = new Set(['palette', 'fixed']);

const num = (range: { min: number; max: number }): FieldSpec => ({ kind: 'number', range });
const oneOf = (allowed: ReadonlySet<string>): FieldSpec => ({ kind: 'enum', allowed });

export const TIMING_SPEC: SectionSpec = {
	build: num(PARAMETER_RANGES.timing.build),
	hold: num(PARAMETER_RANGES.timing.hold),
	release: num(PARAMETER_RANGES.timing.release),
	transition: num(PARAMETER_RANGES.timing.transition),
	startAt: num(PARAMETER_RANGES.timing.startAt)
};

export const PHYSICS_SPEC: SectionSpec = {
	gravity: num(PARAMETER_RANGES.physics.gravity),
	airResistance: num(PARAMETER_RANGES.physics.airResistance),
	dispersion: num(PARAMETER_RANGES.physics.dispersion),
	wind: num(PARAMETER_RANGES.physics.wind),
	settleSpeed: num(PARAMETER_RANGES.physics.settleSpeed)
};

export const FORMATION_SPEC: SectionSpec = {
	buildSpeed: num(PARAMETER_RANGES.formation.buildSpeed),
	flightDuration: num(PARAMETER_RANGES.formation.flightDuration),
	pattern: oneOf(PATTERNS),
	movementCurve: oneOf(CURVES),
	waveIntensity: num(PARAMETER_RANGES.formation.waveIntensity)
};

export const APPEARANCE_SPEC: SectionSpec = {
	palette: { kind: 'palette' },
	particleColor: { kind: 'color' },
	particleColorMode: oneOf(COLOR_MODES),
	particleSize: num(PARAMETER_RANGES.appearance.particleSize),
	fontFamily: { kind: 'fontFamily' },
	fontWeight: { kind: 'fontWeight' },
	fontSize: num(PARAMETER_RANGES.appearance.fontSize),
	textAlignment: oneOf(ALIGNMENTS),
	verticalPosition: num(PARAMETER_RANGES.appearance.verticalPosition)
};

export const SECTION_NAMES = ['timing', 'physics', 'formation', 'appearance'] as const;
export type SectionName = (typeof SECTION_NAMES)[number];

export const SECTION_SPECS: Readonly<Record<SectionName, SectionSpec>> = {
	timing: TIMING_SPEC,
	physics: PHYSICS_SPEC,
	formation: FORMATION_SPEC,
	appearance: APPEARANCE_SPEC
};
