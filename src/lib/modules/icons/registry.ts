import type { IconDefinition } from './types';

const DEFAULT_VIEW_BOX = '0 0 24 24';

const SVG_OPEN_TAG = /<svg\b[^>]*>/i;
const VIEW_BOX_ATTRIBUTE = /viewBox\s*=\s*["']([^"']+)["']/i;
const FILE_NAME = /([^/\\]+)\.svg$/i;

const rawIcons = import.meta.glob<string>('../../assets/icons/*.svg', {
	query: '?raw',
	import: 'default',
	eager: true
});

function toLabel(id: string): string {
	const text = id.replace(/[-_]+/g, ' ').trim();

	return text.charAt(0).toUpperCase() + text.slice(1);
}

function parseIcon(path: string, raw: string): IconDefinition | null {
	const id = FILE_NAME.exec(path)?.[1];
	const openTag = SVG_OPEN_TAG.exec(raw);
	const closeIndex = raw.lastIndexOf('</svg>');

	if (!id || !openTag || closeIndex === -1) return null;

	const bodyStart = openTag.index + openTag[0].length;

	return {
		id,
		label: toLabel(id),
		viewBox: VIEW_BOX_ATTRIBUTE.exec(openTag[0])?.[1] ?? DEFAULT_VIEW_BOX,
		body: raw.slice(bodyStart, closeIndex).trim()
	};
}

export const ICONS: readonly IconDefinition[] = Object.entries(rawIcons)
	.map(([path, raw]) => parseIcon(path, raw))
	.filter((icon): icon is IconDefinition => icon !== null)
	.sort((a, b) => a.id.localeCompare(b.id));

export function getIcon(id: string): IconDefinition | undefined {
	return ICONS.find((icon) => icon.id === id);
}
