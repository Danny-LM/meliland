import { describe, expect, it } from 'vitest';
import { clampTime, formatSpoken, formatTime, progressPercent } from '../audio/format';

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
