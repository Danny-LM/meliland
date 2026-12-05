import type { ValidationIssue } from '../types/song';
import { validateField } from './fields';
import type { SectionSpec } from './specs';

export interface SectionLayer {
	data: Record<string, unknown> | undefined;
	path: string;
}

export interface SectionResult<T> {
	value: T;
	explicit: ReadonlySet<string>;
}

export function resolveSection<T extends object>(
	base: T,
	spec: SectionSpec,
	layers: readonly SectionLayer[],
	issues: ValidationIssue[]
): SectionResult<T> {
	const out = { ...base } as Record<string, unknown>;
	const explicit = new Set<string>();

	for (const key of Object.keys(spec)) {
		const fieldSpec = spec[key];

		for (const layer of layers) {
			const data = layer.data;
			if (!data || !Object.hasOwn(data, key)) continue;

			const raw = data[key];
			if (raw === undefined) continue;

			const value = validateField(raw, fieldSpec, `${layer.path}.${key}`, issues);
			if (value !== undefined) {
				out[key] = value;
				explicit.add(key);
				break;
			}
		}
	}

	return { value: out as T, explicit };
}
