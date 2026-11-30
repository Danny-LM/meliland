import type { ValidationIssue } from '../types/song';
import { addWarning } from './issues';

export function resolveEnumValue<T extends string>(
	value: unknown,
	allowed: ReadonlySet<T>,
	fallback: T,
	path: string,
	issues: ValidationIssue[]
): T {
	if (value === undefined) return fallback;
	if (typeof value === 'string' && allowed.has(value as T)) return value as T;

	addWarning(issues, path, `Invalid value "${String(value)}". Using the default "${fallback}"`);

	return fallback;
}
