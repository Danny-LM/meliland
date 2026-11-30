import { describe, expect, it } from 'vitest';
import { INPUT_LIMITS } from '../config/ranges';
import { isValidColor } from '../resolver/fields';
import { isResolvedSong } from '../resolver';
import { frag, song } from './helpers';

describe('resolveSong', () => {
	it('does not throw on invalid inputs and returns an error', () => {
		for (const input of [null, undefined, 42, 'x', []]) {
			const result = song(input);
			expect(result.fragments).toEqual([]);
			expect(result.issues.some((i) => i.severity === 'error')).toBe(true);
		}
	});

	it('1.3: song-level particleColor enables fixed color mode', () => {
		const result = song({
			settings: { appearance: { particleColor: '#ff0000' } },
			sequence: [frag('hello')]
		});
		const { appearance } = result.fragments[0];
		expect(appearance.particleColorMode).toBe('fixed');
		expect(appearance.particleColor).toBe('#ff0000');
		expect(result.issues.filter((i) => i.path.includes('particleColorMode'))).toHaveLength(0);
	});

	it('1.3: falls back to the default palette when the specified palette does not exist', () => {
		const result = song({
			settings: { appearance: { palette: 'nonexistent' } },
			sequence: [frag('hello')]
		});
		expect(result.fragments[0].appearance.palette).toBe('default');
		expect(result.issues.some((i) => i.path.endsWith('.palette'))).toBe(true);
	});

	it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])(
		'1.4: palette "%s" does not exist',
		(name) => {
			const result = song({
				sequence: [{ ...frag('x'), settings: { appearance: { palette: name } } }]
			});
			expect(result.fragments[0].appearance.palette).toBe('default');
		}
	);

	it('falls back from fragment to song to global settings when the fragment value is invalid', () => {
		const result = song({
			settings: { timing: { hold: 7 } },
			sequence: [{ text: 'a', timing: { hold: 'too much' } }]
		});
		expect(result.fragments[0].timing.hold).toBe(7);
	});

	it('fragment-level values take precedence over song-level values', () => {
		const result = song({
			settings: { timing: { hold: 7 } },
			sequence: [{ text: 'a', timing: { hold: 3 } }]
		});
		expect(result.fragments[0].timing.hold).toBe(3);
	});

	it('clamps out-of-range numbers', () => {
		const result = song({ sequence: [{ text: 'a', timing: { build: 9999 } }] });
		expect(result.fragments[0].timing.build).toBe(30);
		expect(result.issues.length).toBeGreaterThan(0);
	});

	it('unknown song-level keys generate only one warning', () => {
		const result = song({
			settings: { timing: { unknownSetting: 1 } },
			sequence: [frag('a'), frag('b'), frag('c')]
		});
		const warnings = result.issues.filter((i) => i.message.includes('unknownSetting'));
		expect(warnings).toHaveLength(1);
		expect(warnings[0].path).toBe('settings.timing.unknownSetting');
	});

	it('enforces input limits (fragment count and text length)', () => {
		const many = Array.from({ length: INPUT_LIMITS.maxFragments + 25 }, (_, i) => frag(`f${i}`));
		expect(song({ sequence: many }).fragments).toHaveLength(INPUT_LIMITS.maxFragments);

		const long = 'a'.repeat(INPUT_LIMITS.maxTextLength + 50);
		expect(song({ sequence: [frag(long)] }).fragments[0].text).toHaveLength(
			INPUT_LIMITS.maxTextLength
		);
	});

	it('normalizes text to NFC', () => {
		const decomposed = 'é';
		expect(song({ sequence: [frag(decomposed)] }).fragments[0].text).toBe('é');
	});

	it('rejects invalid colors, fonts, and font weights, using fallbacks', () => {
		const result = song({
			sequence: [
				{
					text: 'a',
					settings: {
						appearance: {
							particleColor: 'red; background:url(x)',
							fontFamily: 'Arial; } body { display:none',
							fontWeight: 'too-bold'
						}
					}
				}
			]
		});
		const { appearance } = result.fragments[0];
		expect(appearance.particleColor).toBeUndefined();
		expect(appearance.fontFamily).toContain('system-ui');
		expect(appearance.fontWeight).toBe(900);
	});

	it('assigns consecutive fragment indices even when invalid entries are skipped', () => {
		const result = song({ sequence: [frag('a'), { text: '   ' }, 7, frag('b')] });
		expect(result.fragments.map((f) => f.index)).toEqual([0, 1]);
	});
});

describe('isValidColor', () => {
	it.each(['#fff', '#ff00aa', 'red', 'rgb(1, 2, 3)', 'hsl(120 50% 50%)'])('accepts %s', (c) => {
		expect(isValidColor(c)).toBe(true);
	});

	it.each(['', 'red;', 'url(x)', '<b>', 'a'.repeat(100)])('rejects %j', (c) => {
		expect(isValidColor(c)).toBe(false);
	});
});

describe('isResolvedSong', () => {
	it('distinguishes a resolved song from raw JSON', () => {
		const resolved = song({ sequence: [frag('a')] });
		expect(isResolvedSong(resolved)).toBe(true);
		expect(isResolvedSong({ sequence: [frag('a')] })).toBe(false);
		expect(isResolvedSong({ fragments: [], issues: [] })).toBe(false);
	});
});
