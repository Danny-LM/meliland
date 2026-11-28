export const PALETTES: Record<string, readonly string[]> = {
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

export function getPaletteColors(paletteName: string): readonly string[] {
	return PALETTES[paletteName] ?? PALETTES.default;
}
