import type {
	AppearanceConfig,
	FormationConfig,
	FormationPattern,
	GlobalConfig,
	MovementCurve,
	ParticleColorMode,
	PhysicsConfig,
	ResolvedFragmentConfig,
	SyncMode,
	TextAlignment,
	TimingConfig
} from '../types/config';
import type { ResolvedSong, SongDocument, SongFragment, ValidationIssue } from '../types/song';
import { DEFAULT_GLOBAL_CONFIG, PARAMETER_RANGES } from './defaults';
import { PALETTES } from './palettes';

const ALLOWED_DOC_KEYS = new Set(['version', 'metadata', 'settings', 'sequence']);
const ALLOWED_METADATA_KEYS = new Set(['title', 'artist', 'description']);
const ALLOWED_SONG_SETTINGS_KEYS = new Set([
	'syncMode',
	'loop',
	'timing',
	'physics',
	'formation',
	'appearance'
]);
const ALLOWED_FRAGMENT_KEYS = new Set(['text', 'timing', 'settings']);
const ALLOWED_TIMING_KEYS = new Set(['build', 'hold', 'release', 'transition', 'startAt']);
const ALLOWED_PHYSICS_KEYS = new Set([
	'gravity',
	'airResistance',
	'dispersion',
	'wind',
	'settleSpeed'
]);
const ALLOWED_FORMATION_KEYS = new Set([
	'buildSpeed',
	'flightDuration',
	'pattern',
	'movementCurve',
	'waveIntensity'
]);
const ALLOWED_APPEARANCE_KEYS = new Set([
	'palette',
	'particleColor',
	'particleColorMode',
	'particleSize',
	'fontFamily',
	'fontWeight',
	'fontSize',
	'textAlignment'
]);

const SYNC_MODES = new Set<SyncMode>(['sequential', 'synced']);
const PATTERNS = new Set<FormationPattern>(['sequential', 'random', 'wave', 'center-out']);
const CURVES = new Set<MovementCurve>(['linear', 'easeInOutCubic', 'easeOutCubic', 'easeInCubic']);
const ALIGNMENTS = new Set<TextAlignment>(['left', 'center', 'right']);
const COLOR_MODES = new Set<ParticleColorMode>(['palette', 'fixed']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function addWarning(issues: ValidationIssue[], path: string, message: string): void {
	issues.push({ severity: 'warning', path, message });
}

function addError(issues: ValidationIssue[], path: string, message: string): void {
	issues.push({ severity: 'error', path, message });
}

function warnUnknownKeys(
	obj: Record<string, unknown>,
	allowed: Set<string>,
	basePath: string,
	issues: ValidationIssue[]
): void {
	for (const key of Object.keys(obj)) {
		if (!allowed.has(key)) {
			addWarning(issues, `${basePath}.${key}`, `Unknown parameter "${key}" was ignored`);
		}
	}
}

function clampNumber(
	value: unknown,
	fallback: number,
	range: { min: number; max: number },
	path: string,
	issues: ValidationIssue[]
): number {
	if (value === undefined) return fallback;

	if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
		addWarning(issues, path, `Expected a number; using the default value (${fallback})`);
		return fallback;
	}

	if (value < range.min || value > range.max) {
		const clamped = Math.max(range.min, Math.min(range.max, value));
		addWarning(
			issues,
			path,
			`Value ${value} is outside the allowed range [${range.min}, ${range.max}]. Clamped to ${clamped}`
		);
		return clamped;
	}

	return value;
}

function resolveEnum<T extends string>(
	value: unknown,
	allowed: Set<T>,
	fallback: T,
	path: string,
	issues: ValidationIssue[]
): T {
	if (value === undefined) return fallback;

	if (typeof value === 'string' && allowed.has(value as T)) {
		return value as T;
	}

	addWarning(
		issues,
		path,
		`Invalid value "${String(value)}". Using the default value "${fallback}"`
	);
	return fallback;
}

function mergeTiming(
	base: TimingConfig,
	songOverride: Record<string, unknown> | undefined,
	fragOverride: Record<string, unknown> | undefined,
	pathPrefix: string,
	issues: ValidationIssue[]
): TimingConfig {
	if (songOverride)
		warnUnknownKeys(songOverride, ALLOWED_TIMING_KEYS, `${pathPrefix}.song`, issues);

	if (fragOverride) {
		warnUnknownKeys(fragOverride, ALLOWED_TIMING_KEYS, `${pathPrefix}.fragment`, issues);
	}

	const rawStartAt = fragOverride?.startAt ?? songOverride?.startAt ?? base.startAt;
	const startAt =
		rawStartAt === undefined
			? undefined
			: clampNumber(
					rawStartAt,
					base.startAt ?? 0,
					PARAMETER_RANGES.timing.startAt,
					`${pathPrefix}.startAt`,
					issues
				);

	return {
		build: clampNumber(
			fragOverride?.build ?? songOverride?.build ?? base.build,
			base.build,
			PARAMETER_RANGES.timing.build,
			`${pathPrefix}.build`,
			issues
		),
		hold: clampNumber(
			fragOverride?.hold ?? songOverride?.hold ?? base.hold,
			base.hold,
			PARAMETER_RANGES.timing.hold,
			`${pathPrefix}.hold`,
			issues
		),
		release: clampNumber(
			fragOverride?.release ?? songOverride?.release ?? base.release,
			base.release,
			PARAMETER_RANGES.timing.release,
			`${pathPrefix}.release`,
			issues
		),
		transition: clampNumber(
			fragOverride?.transition ?? songOverride?.transition ?? base.transition,
			base.transition,
			PARAMETER_RANGES.timing.transition,
			`${pathPrefix}.transition`,
			issues
		),
		startAt
	};
}

function mergePhysics(
	base: PhysicsConfig,
	songOverride: Record<string, unknown> | undefined,
	fragOverride: Record<string, unknown> | undefined,
	pathPrefix: string,
	issues: ValidationIssue[]
): PhysicsConfig {
	if (songOverride)
		warnUnknownKeys(songOverride, ALLOWED_PHYSICS_KEYS, `${pathPrefix}.song`, issues);

	if (fragOverride)
		warnUnknownKeys(fragOverride, ALLOWED_PHYSICS_KEYS, `${pathPrefix}.fragment`, issues);

	return {
		gravity: clampNumber(
			fragOverride?.gravity ?? songOverride?.gravity ?? base.gravity,
			base.gravity,
			PARAMETER_RANGES.physics.gravity,
			`${pathPrefix}.gravity`,
			issues
		),
		airResistance: clampNumber(
			fragOverride?.airResistance ?? songOverride?.airResistance ?? base.airResistance,
			base.airResistance,
			PARAMETER_RANGES.physics.airResistance,
			`${pathPrefix}.airResistance`,
			issues
		),
		dispersion: clampNumber(
			fragOverride?.dispersion ?? songOverride?.dispersion ?? base.dispersion,
			base.dispersion,
			PARAMETER_RANGES.physics.dispersion,
			`${pathPrefix}.dispersion`,
			issues
		),
		wind: clampNumber(
			fragOverride?.wind ?? songOverride?.wind ?? base.wind,
			base.wind,
			PARAMETER_RANGES.physics.wind,
			`${pathPrefix}.wind`,
			issues
		),
		settleSpeed: clampNumber(
			fragOverride?.settleSpeed ?? songOverride?.settleSpeed ?? base.settleSpeed,
			base.settleSpeed,
			PARAMETER_RANGES.physics.settleSpeed,
			`${pathPrefix}.settleSpeed`,
			issues
		)
	};
}

function mergeFormation(
	base: FormationConfig,
	songOverride: Record<string, unknown> | undefined,
	fragOverride: Record<string, unknown> | undefined,
	pathPrefix: string,
	issues: ValidationIssue[]
): FormationConfig {
	if (songOverride)
		warnUnknownKeys(songOverride, ALLOWED_FORMATION_KEYS, `${pathPrefix}.song`, issues);

	if (fragOverride)
		warnUnknownKeys(fragOverride, ALLOWED_FORMATION_KEYS, `${pathPrefix}.fragment`, issues);

	return {
		buildSpeed: clampNumber(
			fragOverride?.buildSpeed ?? songOverride?.buildSpeed ?? base.buildSpeed,
			base.buildSpeed,
			PARAMETER_RANGES.formation.buildSpeed,
			`${pathPrefix}.buildSpeed`,
			issues
		),
		flightDuration: clampNumber(
			fragOverride?.flightDuration ?? songOverride?.flightDuration ?? base.flightDuration,
			base.flightDuration,
			PARAMETER_RANGES.formation.flightDuration,
			`${pathPrefix}.flightDuration`,
			issues
		),
		pattern: resolveEnum(
			fragOverride?.pattern ?? songOverride?.pattern ?? base.pattern,
			PATTERNS,
			base.pattern,
			`${pathPrefix}.pattern`,
			issues
		),
		movementCurve: resolveEnum(
			fragOverride?.movementCurve ?? songOverride?.movementCurve ?? base.movementCurve,
			CURVES,
			base.movementCurve,
			`${pathPrefix}.movementCurve`,
			issues
		),
		waveIntensity: clampNumber(
			fragOverride?.waveIntensity ?? songOverride?.waveIntensity ?? base.waveIntensity,
			base.waveIntensity,
			PARAMETER_RANGES.formation.waveIntensity,
			`${pathPrefix}.waveIntensity`,
			issues
		)
	};
}

function mergeAppearance(
	base: AppearanceConfig,
	songOverride: Record<string, unknown> | undefined,
	fragOverride: Record<string, unknown> | undefined,
	pathPrefix: string,
	issues: ValidationIssue[]
): AppearanceConfig {
	if (songOverride)
		warnUnknownKeys(songOverride, ALLOWED_APPEARANCE_KEYS, `${pathPrefix}.song`, issues);

	if (fragOverride)
		warnUnknownKeys(fragOverride, ALLOWED_APPEARANCE_KEYS, `${pathPrefix}.fragment`, issues);

	const rawPalette = fragOverride?.palette ?? songOverride?.palette ?? base.palette;
	let palette = base.palette;
	if (typeof rawPalette === 'string' && rawPalette.trim().length > 0) {
		palette = rawPalette.trim();

		if (!PALETTES[palette]) {
			addWarning(
				issues,
				`${pathPrefix}.palette`,
				`Palette "${palette}" not found. Falling back to "${base.palette}"`
			);
		}
	} else {
		addWarning(issues, `${pathPrefix}.palette`, `Invalid palette. Keeping "${base.palette}"`);
	}

	const rawColor = fragOverride?.particleColor ?? songOverride?.particleColor ?? base.particleColor;
	const particleColor =
		typeof rawColor === 'string' && rawColor.trim().length > 0 ? rawColor.trim() : undefined;

	const rawColorMode =
		fragOverride?.particleColorMode ??
		songOverride?.particleColor ??
		(particleColor ? 'fixed' : base.particleColor);
	const particleColorMode = resolveEnum(
		rawColorMode,
		COLOR_MODES,
		base.particleColorMode,
		`${pathPrefix}.particleColorMode`,
		issues
	);

	const rawFontFamily = fragOverride?.fontFamily ?? songOverride?.fontFamily ?? base.fontFamily;
	const fontFamily =
		typeof rawFontFamily === 'string' && rawFontFamily.trim().length > 0
			? rawFontFamily.trim()
			: base.fontFamily;

	const rawFontWeight = fragOverride?.fontWeight ?? songOverride?.fontWeight ?? base.fontWeight;
	const fontWeight =
		typeof rawFontWeight === 'number' || typeof rawFontWeight === 'string'
			? rawFontWeight
			: base.fontWeight;

	const rawFontSize = fragOverride?.fontSize ?? songOverride?.fontSize ?? base.fontSize;
	const fontSize =
		rawFontSize === undefined
			? undefined
			: clampNumber(
					rawFontSize,
					100,
					PARAMETER_RANGES.appearance.fontSize,
					`${pathPrefix}.fontSize`,
					issues
				);

	return {
		palette,
		particleColor,
		particleColorMode,
		particleSize: clampNumber(
			fragOverride?.particleSize ?? songOverride?.particleSize ?? base.particleSize,
			base.particleSize,
			PARAMETER_RANGES.appearance.particleSize,
			`${pathPrefix}.particleSize`,
			issues
		),
		fontFamily,
		fontWeight,
		fontSize,
		textAlignment: resolveEnum(
			fragOverride?.textAlignment ?? songOverride?.textAlignment ?? base.textAlignment,
			ALIGNMENTS,
			base.textAlignment,
			`${pathPrefix}.textAlignment`,
			issues
		)
	};
}

export interface ResolveSongOptions {
	globalConfig?: Partial<GlobalConfig>;
	emitWarnings?: boolean;
}

export function resolveSong(input: unknown, options: ResolveSongOptions = {}): ResolvedSong {
	const { globalConfig, emitWarnings = true } = options;
	const issues: ValidationIssue[] = [];

	const global: GlobalConfig = {
		...DEFAULT_GLOBAL_CONFIG,
		...globalConfig,
		timing: { ...DEFAULT_GLOBAL_CONFIG.timing, ...globalConfig?.timing },
		physics: { ...DEFAULT_GLOBAL_CONFIG.physics, ...globalConfig?.physics },
		formation: { ...DEFAULT_GLOBAL_CONFIG.formation, ...globalConfig?.formation },
		appearance: { ...DEFAULT_GLOBAL_CONFIG.appearance, ...globalConfig?.appearance }
	};

	if (!isPlainObject(input)) {
		addError(issues, 'root', `The song JSON must be an object`);
		return {
			version: 1,
			metadata: { title: 'Untitled', artist: '', description: '' },
			syncMode: global.syncMode,
			loop: global.loop,
			fragments: [],
			issues
		};
	}

	warnUnknownKeys(input, ALLOWED_DOC_KEYS, 'song', issues);

	const doc = input as Partial<SongDocument>;
	const version = typeof doc.version === 'number' ? doc.version : 1;

	const rawMeta = isPlainObject(doc.metadata) ? doc.metadata : {};
	if (doc.metadata !== undefined && !isPlainObject(doc.metadata)) {
		addWarning(issues, 'song.metadata', 'metadata must be an object');
	} else if (isPlainObject(doc.metadata)) {
		warnUnknownKeys(rawMeta, ALLOWED_METADATA_KEYS, 'song.metadata', issues);
	}

	const metadata = {
		title:
			typeof rawMeta.title === 'string' && rawMeta.title.trim() ? rawMeta.title.trim() : 'Untitled',
		artist: typeof rawMeta.artist === 'string' ? rawMeta.artist.trim() : '',
		description: typeof rawMeta.description === 'string' ? rawMeta.description.trim() : ''
	};

	const songSettings = isPlainObject(doc.settings) ? doc.settings : {};
	if (doc.settings !== undefined && !isPlainObject(doc.settings)) {
		addWarning(issues, 'song.settings', 'settings must be an object');
	} else if (isPlainObject(doc.settings)) {
		warnUnknownKeys(songSettings, ALLOWED_SONG_SETTINGS_KEYS, 'song.settings', issues);
	}

	const syncMode = resolveEnum(
		songSettings.syncMode,
		SYNC_MODES,
		global.syncMode,
		'song.settings.syncMode',
		issues
	);

	const loop = typeof songSettings.loop === 'boolean' ? songSettings.loop : global.loop;

	const songTiming = isPlainObject(songSettings.timing) ? songSettings.timing : undefined;
	const songPhysics = isPlainObject(songSettings.physics) ? songSettings.physics : undefined;
	const songFormation = isPlainObject(songSettings.formation) ? songSettings.formation : undefined;
	const songAppearance = isPlainObject(songSettings.appearance)
		? songSettings.appearance
		: undefined;
	const rawSequence = Array.isArray(doc.sequence) ? doc.sequence : [];

	if (!Array.isArray(doc.sequence)) {
		addError(issues, 'song.sequence', 'sequence must be an array of fragments');
	}

	const fragments: ResolvedFragmentConfig[] = [];

	rawSequence.forEach((rawFrag, idx) => {
		const path = `sequence[${idx}]`;

		if (!isPlainObject(rawFrag)) {
			addWarning(issues, path, 'Fragment ignored because it is not a valid object');
			return;
		}

		warnUnknownKeys(rawFrag, ALLOWED_FRAGMENT_KEYS, path, issues);
		const frag = rawFrag as Partial<SongFragment>;

		if (typeof frag.text !== 'string' || frag.text.trim().length === 0) {
			addWarning(
				issues,
				`${path}.text`,
				'Fragment has no valid text. Skipping it to avoid empty entries'
			);
			return;
		}

		const fragSettingsObj = isPlainObject(frag.settings) ? frag.settings : {};

		if (frag.settings !== undefined && !isPlainObject(frag.settings)) {
			addWarning(issues, `${path}.settings`, 'Fragment settings must be an object');
		}

		const fragTimingObj = isPlainObject(frag.timing)
			? frag.timing
			: isPlainObject(fragSettingsObj.timing)
				? fragSettingsObj.timing
				: undefined;

		const fragPhysicsObj = isPlainObject(fragSettingsObj.physics)
			? fragSettingsObj.physics
			: undefined;
		const fragFormationObj = isPlainObject(fragSettingsObj.formation)
			? fragSettingsObj.formation
			: undefined;
		const fragAppearanceObj = isPlainObject(fragSettingsObj.appearance)
			? fragSettingsObj.appearance
			: undefined;

		fragments.push({
			index: idx,
			text: frag.text.trim(),
			timing: mergeTiming(global.timing, songTiming, fragTimingObj, `${path}.timing`, issues),
			physics: mergePhysics(global.physics, songPhysics, fragPhysicsObj, `${path}.physics`, issues),
			formation: mergeFormation(
				global.formation,
				songFormation,
				fragFormationObj,
				`${path}.formation`,
				issues
			),
			appearance: mergeAppearance(
				global.appearance,
				songAppearance,
				fragAppearanceObj,
				`${path}.appearance`,
				issues
			)
		});
	});

	if (emitWarnings && issues.length > 0) {
		for (const issue of issues) {
			if (issue.severity === 'error') {
				console.error(`[sand-text] (${issue.path}) ${issue.message}`);
			} else {
				console.warn(`[sand-text] (${issue.path}) ${issue.message}`);
			}
		}
	}

	return {
		version,
		metadata,
		syncMode,
		loop,
		fragments,
		issues
	};
}
