import { DEFAULT_GLOBAL_CONFIG } from '../config/defaults';
import { INPUT_LIMITS } from '../config/ranges';
import type {
	AppearanceConfig,
	FormationConfig,
	GlobalConfig,
	GlobalConfigInput,
	PhysicsConfig,
	ResolvedFragmentConfig,
	TimingConfig
} from '../types/config';
import type { ResolvedSong, ValidationIssue } from '../types/song';
import {
	ALLOWED_DOC_KEYS,
	ALLOWED_FRAGMENT_KEYS,
	ALLOWED_FRAGMENT_SETTINGS_KEYS,
	ALLOWED_METADATA_KEYS,
	ALLOWED_SONG_SETTINGS_KEYS,
	allowedKeysOf
} from './allowedKeys';
import { addError, addWarning, isPlainObject, logIssues, warnUnknownKeys } from './issues';
import { resolveSection, type SectionLayer } from './resolveSection';
import { SECTION_NAMES, SECTION_SPECS, SYNC_MODES, type SectionName } from './specs';
import { resolveEnumValue } from './resolveEnumValue';

export interface ResolveSongOptions {
	globalConfig?: GlobalConfigInput;
	emitWarnings?: boolean;
}

const MAX_METADATA_LENGTH = 200;

function mergeGlobal(input: GlobalConfigInput | undefined): GlobalConfig {
	const d = DEFAULT_GLOBAL_CONFIG;

	return {
		syncMode: input?.syncMode ?? d.syncMode,
		loop: input?.loop ?? d.loop,
		timing: { ...d.timing, ...input?.timing },
		physics: { ...d.physics, ...input?.physics },
		formation: { ...d.formation, ...input?.formation },
		appearance: { ...d.appearance, ...input?.appearance }
	};
}

function readText(value: unknown, fallback: string, maxLength: number): string {
	if (typeof value !== 'string') return fallback;
	const text = value.normalize('NFC').trim();

	return text.length > 0 ? text.slice(0, maxLength) : fallback;
}

function objectOrUndefined(value: unknown): Record<string, unknown> | undefined {
	return isPlainObject(value) ? value : undefined;
}

function emptySong(global: GlobalConfig, issues: ValidationIssue[]): ResolvedSong {
	return {
		version: 1,
		metadata: { title: 'Untitled', artist: '', description: '' },
		syncMode: global.syncMode,
		loop: global.loop,
		fragments: [],
		issues
	};
}

function resolveAppearance(
	base: AppearanceConfig,
	layers: readonly SectionLayer[],
	issues: ValidationIssue[],
	path: string
): AppearanceConfig {
	const { value, explicit } = resolveSection(base, SECTION_SPECS.appearance, layers, issues);

	if (!explicit.has('particleColorMode') && explicit.has('particleColor')) {
		value.particleColorMode = 'fixed';
	}

	if (value.particleColorMode === 'fixed' && !value.particleColor) {
		addWarning(
			issues,
			`${path}.particleColor`,
			'Fixed color mode without a color; using the palette'
		);
		value.particleColorMode = 'palette';
	}

	return value;
}

export function resolveSong(input: unknown, options: ResolveSongOptions = {}): ResolvedSong {
	const { globalConfig, emitWarnings = true } = options;
	const issues: ValidationIssue[] = [];
	const global = mergeGlobal(globalConfig);

	if (!isPlainObject(input)) {
		addError(issues, 'root', 'The song JSON must be an object');
		if (emitWarnings) logIssues(issues);

		return emptySong(global, issues);
	}

	warnUnknownKeys(input, ALLOWED_DOC_KEYS, 'song', issues);

	const version = typeof input.version === 'number' ? input.version : 1;

	let rawMeta: Record<string, unknown> = {};
	if (input.metadata !== undefined) {
		if (isPlainObject(input.metadata)) {
			rawMeta = input.metadata;
			warnUnknownKeys(rawMeta, ALLOWED_METADATA_KEYS, 'metadata', issues);
		} else {
			addWarning(issues, 'metadata', 'metadata must be an object');
		}
	}

	const metadata = {
		title: readText(rawMeta.title, 'Untitled', MAX_METADATA_LENGTH),
		artist: readText(rawMeta.artist, '', MAX_METADATA_LENGTH),
		description: readText(rawMeta.description, '', MAX_METADATA_LENGTH * 3)
	};

	let songSettings: Record<string, unknown> = {};
	if (input.settings !== undefined) {
		if (isPlainObject(input.settings)) {
			songSettings = input.settings;
			warnUnknownKeys(songSettings, ALLOWED_SONG_SETTINGS_KEYS, 'settings', issues);
		} else {
			addWarning(issues, 'settings', 'settings must be an object');
		}
	}

	const songSections: Record<SectionName, Record<string, unknown> | undefined> = {
		timing: undefined,
		physics: undefined,
		formation: undefined,
		appearance: undefined
	};

	for (const name of SECTION_NAMES) {
		const raw = songSettings[name];
		if (raw === undefined) continue;

		if (!isPlainObject(raw)) {
			addWarning(issues, `settings.${name}`, `${name} must be an object`);
			continue;
		}
		songSections[name] = raw;
		warnUnknownKeys(raw, allowedKeysOf(name), `settings.${name}`, issues);
	}

	const syncMode = resolveEnumValue(
		songSettings.syncMode,
		SYNC_MODES,
		global.syncMode,
		'settings.syncMode',
		issues
	);
	const loop = typeof songSettings.loop === 'boolean' ? songSettings.loop : global.loop;

	if (!Array.isArray(input.sequence)) {
		addError(issues, 'sequence', 'sequence must be an array of fragments');
	}

	let rawSequence: unknown[] = Array.isArray(input.sequence) ? input.sequence : [];
	if (rawSequence.length > INPUT_LIMITS.maxFragments) {
		addWarning(
			issues,
			'sequence',
			`Too many fragments (${rawSequence.length}). Only the first ${INPUT_LIMITS.maxFragments} are used`
		);
		rawSequence = rawSequence.slice(0, INPUT_LIMITS.maxFragments);
	}

	const fragments: ResolvedFragmentConfig[] = [];

	rawSequence.forEach((rawFrag, idx) => {
		const path = `sequence[${idx}]`;

		if (!isPlainObject(rawFrag)) {
			addWarning(issues, path, 'Fragment ignored because it is not a valid object');
			return;
		}

		warnUnknownKeys(rawFrag, ALLOWED_FRAGMENT_KEYS, path, issues);

		if (typeof rawFrag.text !== 'string' || rawFrag.text.trim().length === 0) {
			addWarning(issues, `${path}.text`, 'Fragment has no valid text. Skipping it');
			return;
		}

		let text = rawFrag.text.normalize('NFC').trim();
		if (text.length > INPUT_LIMITS.maxTextLength) {
			addWarning(
				issues,
				`${path}.text`,
				`Text is longer than ${INPUT_LIMITS.maxTextLength} characters and was truncated`
			);
			text = text.slice(0, INPUT_LIMITS.maxTextLength);
		}

		let fragSettings: Record<string, unknown> | undefined;
		if (rawFrag.settings !== undefined) {
			if (isPlainObject(rawFrag.settings)) {
				fragSettings = rawFrag.settings;
				warnUnknownKeys(fragSettings, ALLOWED_FRAGMENT_SETTINGS_KEYS, `${path}.settings`, issues);
			} else {
				addWarning(issues, `${path}.settings`, 'Fragment settings must be an object');
			}
		}

		const layersFor = (name: SectionName): SectionLayer[] => {
			const layers: SectionLayer[] = [];

			if (name === 'timing') {
				const direct = objectOrUndefined(rawFrag.timing);
				if (rawFrag.timing !== undefined && !direct) {
					addWarning(issues, `${path}.timing`, 'timing must be an object');
				}
				if (direct) {
					warnUnknownKeys(direct, allowedKeysOf(name), `${path}.timing`, issues);
					layers.push({ data: direct, path: `${path}.timing` });
				}
			}

			const raw = fragSettings?.[name];
			if (raw !== undefined) {
				if (isPlainObject(raw)) {
					warnUnknownKeys(raw, allowedKeysOf(name), `${path}.settings.${name}`, issues);
					layers.push({ data: raw, path: `${path}.settings.${name}` });
				} else {
					addWarning(issues, `${path}.settings.${name}`, `${name} must be an object`);
				}
			}

			layers.push({ data: songSections[name], path: `settings.${name}` });

			return layers;
		};

		const timing = resolveSection<TimingConfig>(
			global.timing,
			SECTION_SPECS.timing,
			layersFor('timing'),
			issues
		).value;
		const physics = resolveSection<PhysicsConfig>(
			global.physics,
			SECTION_SPECS.physics,
			layersFor('physics'),
			issues
		).value;
		const formation = resolveSection<FormationConfig>(
			global.formation,
			SECTION_SPECS.formation,
			layersFor('formation'),
			issues
		).value;
		const appearance = resolveAppearance(
			global.appearance,
			layersFor('appearance'),
			issues,
			`${path}.settings.appearance`
		);

		fragments.push({ index: fragments.length, text, timing, physics, formation, appearance });
	});

	if (emitWarnings && issues.length > 0) logIssues(issues);

	return { version, metadata, syncMode, loop, fragments, issues };
}
