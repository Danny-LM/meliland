import type { TextAlignment } from '../types/config';

export function getAlignedX(
	lineWidth: number,
	viewportWidth: number,
	alignment: TextAlignment
): number {
	const margin = viewportWidth * 0.06;
	switch (alignment) {
		case 'left':
			return margin;
		case 'right':
			return viewportWidth - margin - lineWidth;
		case 'center':
		default:
			return (viewportWidth - lineWidth) / 2;
	}
}
