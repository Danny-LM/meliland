export type SyncMode = 'sequential' | 'synced';
export type FormationPattern = 'sequential' | 'random' | 'wave' | 'center-out';
export type MovementCurve = 'linear' | 'easeInOutCubic' | 'easeOutCubic' | 'easeInCubic';
export type TextAlignment = 'left' | 'center' | 'right';
export type ParticleColorMode = 'palette' | 'fixed';

export interface TimingConfig {
	build: number;
	hold: number;
	release: number;
	transition: number;
	startAt?: number;
}

export interface PhysicsConfig {
	gravity: number;
	airResistance: number;
	dispersion: number;
	wind: number;
	settleSpeed: number;
}

export interface FormationConfig {
	buildSpeed: number;
	flightDuration: number;
	pattern: FormationPattern;
	movementCurve: MovementCurve;
	waveIntensity: number;
}

export interface AppearanceConfig {
	palette: string;
	particleColor?: string;
	particleColorMode: ParticleColorMode;
	particleSize: number;
	fontFamily: string;
	fontWeight: number | string;
	fontSize?: number;
	textAlignment: TextAlignment;
	verticalPosition: number;
}

export interface EngineSettings {
	timing: TimingConfig;
	physics: PhysicsConfig;
	formation: FormationConfig;
	appearance: AppearanceConfig;
}

export type PartialTimingConfig = Partial<TimingConfig>;
export type PartialPhysicsConfig = Partial<PhysicsConfig>;
export type PartialFormationConfig = Partial<FormationConfig>;
export type PartialAppearanceConfig = Partial<AppearanceConfig>;

export interface PartialEngineSettings {
	timing?: PartialTimingConfig;
	physics?: PartialPhysicsConfig;
	formation?: PartialFormationConfig;
	appearance?: PartialAppearanceConfig;
}

export interface GlobalConfig extends EngineSettings {
	syncMode: SyncMode;
	loop: boolean;
}

export interface SongSettingsOverride extends PartialEngineSettings {
	syncMode?: SyncMode;
	loop?: boolean;
}

export interface FragmentOverride {
	timing?: PartialTimingConfig;
	settings?: PartialEngineSettings;
}

export interface ResolvedFragmentConfig extends EngineSettings {
	index: number;
	text: string;
}

export interface GlobalConfigInput extends PartialEngineSettings {
	syncMode?: SyncMode;
	loop?: boolean;
}
