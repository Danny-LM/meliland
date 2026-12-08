export function isUnlocked(day: number, today: Date = new Date()): boolean {
	return today.getDate() >= day;
}

/**
 * @deprecated Now lives in the flowers module. Kept as a re-export to avoid breaking existing imports.
 */
export { monthsElapsed } from '$lib/modules/flowers/domain/months';
