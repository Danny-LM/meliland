import type { ResolvedSong } from '../types/song';
import { resolveSong, type ResolveSongOptions } from './resolveSong';

export { resolveSong, type ResolveSongOptions } from './resolveSong';
export { isResolvedSong } from './isResolvedSong';
export type { ValidationIssue } from '../types/song';

export function parseSong(json: unknown, options?: ResolveSongOptions): ResolvedSong {
	return resolveSong(json, options);
}
