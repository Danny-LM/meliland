const DEFAULT_NAME = 'default';

const BUILT_IN: Record<string, readonly string[]> = {
	default: [
		'#ff4d6d',
		'#ff7b00',
		'#ffd23f',
		'#7ae582',
		'#2ec4b6',
		'#4cc9f0',
		'#4361ee',
		'#9b5de5',
		'#f15bb5',
		'#ffffff'
	],
	romantic: ['#ff4d8d', '#ff758f', '#ffb3c1', '#c9184a', '#ffccd5', '#f72585', '#fff0f3'],
	sunset: ['#ff5400', '#ff6d00', '#ff8500', '#ff9e00', '#ffd000', '#ff4d6d', '#ffb703']
};

const registry = new Map<string, readonly string[]>(Object.entries(BUILT_IN));

export const MAX_PALETTE_COLORS = 254;

export function hasPalette(name: string): boolean {
	return registry.has(name);
}

export function getPaletteColors(name: string): readonly string[] {
	return registry.get(name) ?? (registry.get(DEFAULT_NAME) as readonly string[]);
}

export function listPalettes(): string[] {
	return [...registry.keys()];
}

export function registerPalette(name: string, colors: readonly string[]): boolean {
	const trimmed = name.trim();
	if (!trimmed || colors.length === 0 || colors.length > MAX_PALETTE_COLORS) return false;
	registry.set(trimmed, Object.freeze([...colors]));

	return true;
}
