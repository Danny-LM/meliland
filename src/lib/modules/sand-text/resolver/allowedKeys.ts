import { SECTION_SPECS, type SectionName, type SectionSpec } from './specs';

export const ALLOWED_DOC_KEYS: ReadonlySet<string> = new Set([
	'version',
	'metadata',
	'settings',
	'sequence'
]);
export const ALLOWED_METADATA_KEYS: ReadonlySet<string> = new Set([
	'title',
	'artist',
	'description',
	'duration'
]);
export const ALLOWED_SONG_SETTINGS_KEYS: ReadonlySet<string> = new Set([
	'syncMode',
	'loop',
	'timing',
	'physics',
	'formation',
	'appearance'
]);
export const ALLOWED_FRAGMENT_KEYS: ReadonlySet<string> = new Set(['text', 'timing', 'settings']);
export const ALLOWED_FRAGMENT_SETTINGS_KEYS: ReadonlySet<string> = new Set([
	'timing',
	'physics',
	'formation',
	'appearance'
]);

const cache = new Map<SectionSpec, ReadonlySet<string>>();

export function allowedKeysOf(section: SectionName): ReadonlySet<string> {
	const spec = SECTION_SPECS[section];
	let keys = cache.get(spec);
	if (!keys) {
		keys = new Set(Object.keys(spec));
		cache.set(spec, keys);
	}

	return keys;
}
