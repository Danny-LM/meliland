import { describe, expect, it } from 'vitest';
import { monthsElapsed } from '../months';

const START = new Date('2026-06-28T03:20:00-06:00');

describe('monthsElapsed', () => {
	it('counts a full month once the monthly anniversary date arrives', () => {
		expect(monthsElapsed(START, 28, new Date(2026, 6, 28))).toBe(1);
	});

	it('does not count the current month before the monthly anniversary date', () => {
		expect(monthsElapsed(START, 28, new Date(2026, 6, 27))).toBe(0);
		expect(monthsElapsed(START, 28, new Date(2026, 11, 8))).toBe(5);
	});

	it('handles year boundaries correctly', () => {
		expect(monthsElapsed(START, 28, new Date(2027, 0, 28))).toBe(7);
	});

	it('never returns a negative value when the current date is before the start date', () => {
		expect(monthsElapsed(START, 28, new Date(2026, 0, 1))).toBe(0);
	});
});
