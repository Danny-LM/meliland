import { buildIconList } from './parse';
import type { IconDefinition } from './types';

const rawIcons = import.meta.glob<string>('../../assets/icons/**/*.svg', {
	query: '?raw',
	import: 'default',
	eager: true
});

const entries = Object.entries(rawIcons);

if (import.meta.env?.DEV && entries.length === 0) {
	console.warn(
		'[icons] No SVG files found in src/lib/assets/icons/. ' +
			'If your icons are currently in src/lib/assets/, move the ones you want to expose into this directory.'
	);
}

export const ICONS: readonly IconDefinition[] = Object.freeze(
	buildIconList(entries, (message) => console.warn(message))
);

const ICON_MAP: ReadonlyMap<string, IconDefinition> = new Map(ICONS.map((icon) => [icon.id, icon]));

export const ICON_IDS: readonly string[] = Object.freeze(ICONS.map((icon) => icon.id));

export function getIcon(id: string): IconDefinition | undefined {
	return ICON_MAP.get(id);
}

export function hasIcon(id: string): boolean {
	return ICON_MAP.has(id);
}
