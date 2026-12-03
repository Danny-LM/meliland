import { describe, expect, it } from 'vitest';
import { resolveSong } from '../resolver';
import { frag } from './helpers';

describe('resolveSong · metadata.duration', () => {
	it('accepts duration without warnings (it is used by the audio player, not the engine)', () => {
		for (const duration of [289, '4:48']) {
			const song = resolveSong(
				{ metadata: { title: 'T', duration }, sequence: [frag('a')] },
				{ emitWarnings: false }
			);
			expect(song.issues.filter((i) => i.path.startsWith('metadata'))).toEqual([]);
			expect(song.metadata.title).toBe('T');
		}
	});

	it('still reports warnings for unknown metadata keys', () => {
		const song = resolveSong(
			{ metadata: { title: 'T', nope: 1 }, sequence: [frag('a')] },
			{ emitWarnings: false }
		);
		expect(song.issues.some((i) => i.path === 'metadata.nope')).toBe(true);
	});
});
