import type { ValidationIssue } from '../types/song';

export function addWarning(issues: ValidationIssue[], path: string, message: string): void {
	issues.push({ severity: 'warning', path, message });
}

export function addError(issues: ValidationIssue[], path: string, message: string): void {
	issues.push({ severity: 'error', path, message });
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function warnUnknownKeys(
	obj: Record<string, unknown>,
	allowed: ReadonlySet<string>,
	basePath: string,
	issues: ValidationIssue[]
): void {
	for (const key of Object.keys(obj)) {
		if (!allowed.has(key)) {
			addWarning(issues, `${basePath}.${key}`, `Unknown parameter "${key}" was ignored`);
		}
	}
}

export function logIssues(issues: readonly ValidationIssue[]): void {
	for (const issue of issues) {
		const line = `[sand-text] (${issue.path}) ${issue.message}`;
		if (issue.severity === 'error') console.error(line);
		else console.warn(line);
	}
}
