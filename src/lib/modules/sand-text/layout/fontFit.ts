import { formatFont } from './font';
import { wrapText } from './wrap';

export const LINE_HEIGHT_RATIO = 1.18;

export interface FontFitInput {
	ctx: CanvasRenderingContext2D;
	text: string;
	width: number;
	height: number;
	fontFamily: string;
	fontWeight: number | string;
	explicitFontSize?: number;
	usableHeight?: number;
}

export interface FontFitResult {
	fontSize: number;
	lines: string[];
}

export function computeFontSize(input: FontFitInput): FontFitResult {
	const { ctx, text, width, height, fontFamily, fontWeight, explicitFontSize } = input;

	const maxWidth = width * 0.88;
	const maxHeight = (input.usableHeight ?? height) * 0.56;
	const minFontSize = width < 600 ? 14 : 20;
	const measure = (value: string): number => ctx.measureText(value).width;

	if (typeof explicitFontSize === 'number') {
		ctx.font = formatFont(fontWeight, explicitFontSize, fontFamily);

		return { fontSize: explicitFontSize, lines: wrapText(text, maxWidth, measure) };
	}

	let fontSize = Math.min(height * 0.18, 150);
	let lines: string[] = [];

	for (let attempt = 0; attempt < 60; attempt++) {
		ctx.font = formatFont(fontWeight, fontSize, fontFamily);
		lines = wrapText(text, maxWidth, measure);

		const tooWide = lines.some((line) => measure(line) > maxWidth);
		const tooTall = lines.length * fontSize * LINE_HEIGHT_RATIO > maxHeight;

		if ((!tooWide && !tooTall) || fontSize <= minFontSize) break;
		fontSize = Math.max(minFontSize, fontSize * 0.92);
	}

	return { fontSize, lines };
}
