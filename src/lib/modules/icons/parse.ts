import { hasInternalIds } from './scope';
import { findUnsafeSvg } from './security';
import type { IconDefinition, ParseResult } from './types';

export const DEFAULT_VIEW_BOX = '0 0 24 24';

const SVG_OPEN_TAG = /<svg\b[^>]*>/i;
const VIEW_BOX_ATTRIBUTE = /viewBox\s*=\s*["']([^"']+)["']/i;
const FILE_NAME = /([^/\\]+)\.svg$/i;
const ATTRIBUTE = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

const PRESENTATION_ATTRIBUTES: ReadonlySet<string> = new Set([
	'fill',
	'fill-opacity',
	'fill-rule',
	'clip-rule',
	'stroke',
	'stroke-width',
	'stroke-linecap',
	'stroke-linejoin',
	'stroke-miterlimit',
	'stroke-opacity',
	'stroke-dasharray',
	'stroke-dashoffset',
	'opacity'
]);

export function toLabel(id: string): string {
	const text = id.replace(/[-_]+/g, ' ').trim();

	return text.charAt(0).toUpperCase() + text.slice(1);
}

export function parseRootAttributes(openTag: string): Record<string, string> {
	const attrs: Record<string, string> = {};

	for (const match of openTag.matchAll(ATTRIBUTE)) {
		const name = match[1].toLowerCase();
		if (!PRESENTATION_ATTRIBUTES.has(name)) continue;
		attrs[name] = match[2] ?? match[3] ?? '';
	}

	return attrs;
}

export function parseIcon(path: string, raw: string): ParseResult {
	const id = FILE_NAME.exec(path)?.[1];
	const openTag = SVG_OPEN_TAG.exec(raw);
	const closeIndex = raw.lastIndexOf('</svg>');

	if (!id) return { ok: false, reason: 'invalid file name' };
	if (!openTag || closeIndex === -1) return { ok: false, reason: 'not a valid SVG' };

	const unsafe = findUnsafeSvg(raw);
	if (unsafe.length > 0) return { ok: false, reason: `unsafe content: ${unsafe.join(', ')}` };

	const body = raw.slice(openTag.index + openTag[0].length, closeIndex).trim();

	return {
		ok: true,
		icon: {
			id,
			label: toLabel(id),
			viewBox: VIEW_BOX_ATTRIBUTE.exec(openTag[0])?.[1] ?? DEFAULT_VIEW_BOX,
			attrs: Object.freeze(parseRootAttributes(openTag[0])),
			body,
			hasInternalIds: hasInternalIds(body)
		}
	};
}

export function buildIconList(
	entries: ReadonlyArray<readonly [path: string, raw: string]>,
	warn: (message: string) => void = () => {}
): IconDefinition[] {
	const byId = new Map<string, IconDefinition>();
	const sorted = [...entries].sort(([a], [b]) => a.localeCompare(b));

	for (const [path, raw] of sorted) {
		const result = parseIcon(path, raw);

		if (!result.ok) {
			warn(`[icons] "${path}" skipped: ${result.reason}`);
			continue;
		}

		if (byId.has(result.icon.id)) {
			warn(`[icons] duplicate ID "${result.icon.id}" in "${path}"; keeping the first occurrence`);
			continue;
		}

		byId.set(result.icon.id, result.icon);
	}

	return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}
