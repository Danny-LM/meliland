import { resolveSong } from '../resolver';
import type { ResolvedSong } from '../types/song';

export function song(input: unknown): ResolvedSong {
	return resolveSong(input, { emitWarnings: false });
}

export function frag(text: string, timing: Record<string, number> = {}) {
	return { text, timing: { build: 1, hold: 1, release: 1, transition: 1, ...timing } };
}
