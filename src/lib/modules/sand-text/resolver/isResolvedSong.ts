import type { ResolvedSong } from "../types/song";
import { isPlainObject } from "./issues";

export function isResolvedSong(value: unknown): value is ResolvedSong {
	if (!isPlainObject(value)) return false;

	const { fragments, issues, metadata, syncMode } = value;
	if (!Array.isArray(fragments) || !Array.isArray(issues) || !isPlainObject(metadata)) return false;
	if (syncMode !== 'sequential' && syncMode !== 'synced') return false;

	return fragments.every(
		(fragment) =>
			isPlainObject(fragment) &&
			typeof fragment.text === 'string' &&
			isPlainObject(fragment.timing) &&
			isPlainObject(fragment.appearance)
	);
}
