import { hasPalette } from '../config/palettes';
import { INPUT_LIMITS, type NumericRange } from '../config/ranges';
import type { ValidationIssue } from '../types/song';
import { addWarning } from './issues';

export type FieldSpec =
	| { kind: 'number'; range: NumericRange }
	| { kind: 'enum'; allowed: ReadonlySet<string> }
	| { kind: 'palette' }
	| { kind: 'color' }
	| { kind: 'fontFamily' }
	| { kind: 'fontWeight' };

const COLOR_FALLBACK_PATTERN =
	/^(#[0-9a-f]{3,8}|[a-z]{3,30}|(?:rgb|hsl|hwb|oklch|oklab|lab|lch)a?\([0-9a-z\s.,%/+-]*\))$/i;
const FONT_FAMILY_PATTERN = /^[\p{L}\p{N}\s,'"_\-.]+$/u;
const FONT_WEIGHT_KEYWORDS = new Set(['normal', 'bold', 'lighter', 'bolder']);

export function isValidColor(value: string): boolean {
	const text = value.trim();
	if (text.length === 0 || text.length > 64) return false;
	if (/[;{}<>\\]/.test(text)) return false;

	if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
		return CSS.supports('color', text);
	}

	return COLOR_FALLBACK_PATTERN.test(text);
}

export function isValidFontFamily(value: string): boolean {
	const text = value.trim();

	return (
		text.length > 0 &&
		text.length <= INPUT_LIMITS.maxFontFamilyLength &&
		FONT_FAMILY_PATTERN.test(text)
	);
}

export function isValidFontWeight(value: unknown): value is number | string {
	if (typeof value === 'number') return Number.isFinite(value) && value >= 1 && value <= 1000;
	if (typeof value !== 'string') return false;
	const text = value.trim().toLowerCase();
	if (FONT_WEIGHT_KEYWORDS.has(text)) return true;
	const numeric = Number(text);

	return /^\d{1,4}$/.test(text) && numeric >= 1 && numeric <= 1000;
}

export function validateField(
	raw: unknown,
	spec: FieldSpec,
	path: string,
	issues: ValidationIssue[]
): number | string | undefined {
	switch (spec.kind) {
		case 'number': {
			if (typeof raw !== 'number' || !Number.isFinite(raw)) {
				addWarning(issues, path, 'Expected a finite number; trying the next level');
				return undefined;
			}
			const { min, max } = spec.range;
			if (raw < min || raw > max) {
				const clamped = Math.max(min, Math.min(max, raw));
				addWarning(
					issues,
					path,
					`Value ${raw} is outside the allowed range [${min}, ${max}]. Clamped to ${clamped}`
				);

				return clamped;
			}

			return raw;
		}

		case 'enum': {
			if (typeof raw === 'string' && spec.allowed.has(raw)) return raw;
			addWarning(issues, path, `Invalid value "${String(raw)}"; trying the next level`);
			return undefined;
		}

		case 'palette': {
			if (typeof raw === 'string') {
				const name = raw.trim();
				if (
					name.length > 0 &&
					name.length <= INPUT_LIMITS.maxPaletteNameLength &&
					hasPalette(name)
				) {
					return name;
				}
				addWarning(issues, path, `Palette "${name}" not found; trying the next level`);
				return undefined;
			}
			addWarning(issues, path, 'Invalid palette name; trying the next level');
			return undefined;
		}

		case 'color': {
			if (typeof raw === 'string' && isValidColor(raw)) return raw.trim();
			addWarning(issues, path, `Invalid CSS color "${String(raw)}"; trying the next level`);
			return undefined;
		}

		case 'fontFamily': {
			if (typeof raw === 'string' && isValidFontFamily(raw)) return raw.trim();
			addWarning(issues, path, 'Invalid font family; trying the next level');
			return undefined;
		}

		case 'fontWeight': {
			if (isValidFontWeight(raw)) return typeof raw === 'string' ? raw.trim() : raw;
			addWarning(issues, path, `Invalid font weight "${String(raw)}"; trying the next level`);
			return undefined;
		}
	}
}
