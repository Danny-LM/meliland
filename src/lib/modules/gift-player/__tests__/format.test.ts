import { describe, expect, it } from 'vitest';
import {
	clampTime,
	formatDuration,
	formatSpoken,
	formatTime,
	parseDuration,
	progressPercent
} from '../audio/format';

describe('formatTime', () => {
	it('formats m:ss', () => {
		expect(formatTime(0)).toBe('0:00');
		expect(formatTime(5.9)).toBe('0:05');
		expect(formatTime(83.4)).toBe('1:23');
		expect(formatTime(289.9)).toBe('4:49');
	});
	it('supports hours', () => {
		expect(formatTime(3600)).toBe('1:00:00');
		expect(formatTime(3725)).toBe('1:02:05');
	});
	it('invalid values return 0:00', () => {
		for (const v of [-1, Number.NaN, Infinity, -Infinity]) expect(formatTime(v)).toBe('0:00');
	});
});

describe('formatSpoken', () => {
	it('singular and plural', () => {
		expect(formatSpoken(0)).toBe('0 seconds');
		expect(formatSpoken(1)).toBe('1 second');
		expect(formatSpoken(60)).toBe('1 minute');
		expect(formatSpoken(83)).toBe('1 minute 23 seconds');
		expect(formatSpoken(121)).toBe('2 minutes 1 second');
	});
	it('invalid values', () => {
		expect(formatSpoken(Number.NaN)).toBe('0 seconds');
	});
});

describe('clampTime', () => {
	it('clamps to [0, duration]', () => {
		expect(clampTime(-5, 100)).toBe(0);
		expect(clampTime(150, 100)).toBe(100);
		expect(clampTime(42, 100)).toBe(42);
	});
	it('unknown duration: minimum only', () => {
		expect(clampTime(9999, 0)).toBe(9999);
		expect(clampTime(9999, Number.NaN)).toBe(9999);
		expect(clampTime(-1, 0)).toBe(0);
	});
	it('non-finite values → 0', () => {
		expect(clampTime(Number.NaN, 100)).toBe(0);
		expect(clampTime(Infinity, 100)).toBe(0);
	});
});

describe('progressPercent', () => {
	it('calculates and clamps', () => {
		expect(progressPercent(50, 200)).toBe(25);
		expect(progressPercent(300, 200)).toBe(100);
		expect(progressPercent(-5, 200)).toBe(0);
	});
	it('no duration → 0', () => {
		expect(progressPercent(10, 0)).toBe(0);
		expect(progressPercent(Number.NaN, 100)).toBe(0);
	});
});

describe('formatDuration', () => {
	it('displays --:-- when the duration is unknown', () => {
		for (const v of [0, -1, Number.NaN, Infinity]) expect(formatDuration(v)).toBe('--:--');
	});

	it('formats valid durations as m:ss', () => {
		expect(formatDuration(289)).toBe('4:49');
		expect(formatDuration(20)).toBe('0:20');
	});
});

describe('parseDuration', () => {
	it('accepts seconds as a number or string', () => {
		expect(parseDuration(289)).toBe(289);
		expect(parseDuration(289.5)).toBe(289.5);
		expect(parseDuration('289')).toBe(289);
		expect(parseDuration(' 12.5 ')).toBe(12.5);
	});

	it('accepts m:ss and h:mm:ss formats', () => {
		expect(parseDuration('4:49')).toBe(289);
		expect(parseDuration('04:49')).toBe(289);
		expect(parseDuration('0:05')).toBe(5);
		expect(parseDuration('1:02:03')).toBe(3723);
		expect(parseDuration('4:49.5')).toBe(289.5);
	});

	it('returns undefined for missing or invalid values (the UI will display --:--)', () => {
		for (const v of [
			undefined,
			null,
			'',
			'abc',
			'4:5',
			'4:60',
			'1:75:00',
			'-3',
			0,
			-5,
			Number.NaN,
			Infinity,
			{},
			[],
			true
		]) {
			expect(parseDuration(v)).toBeUndefined();
		}
	});
});
