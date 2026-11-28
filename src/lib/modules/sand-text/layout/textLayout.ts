import type { FormationPattern, TextAlignment } from '../types/config';
import type { ResolvedFragmentConfig } from '../types/config';
import type { LayoutViewport, TargetPoint, TextLayoutResult } from '../types/layout';

function wrapLine(ctx: CanvasRenderingContext2D, line: string, maxWidth: number): string[] {
	const words = line.trim().split(/\s+/).filter(Boolean);
	if (words.length <= 1) return words;

	const result: string[] = [];
	let current = '';

	for (const word of words) {
		const candidate = current ? `${current} ${word}` : word;
		if (ctx.measureText(candidate).width <= maxWidth || !current) {
			current = candidate;
		} else {
			result.push(current);
			current = word;
		}
	}

	if (current) result.push(current);
	return result;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
	const rawParagraphs = text.split(/\r?\n/);
	const lines: string[] = [];

	for (const paragraph of rawParagraphs) {
		if (!paragraph.trim()) continue;
		const wrapped = wrapLine(ctx, paragraph, maxWidth);
		lines.push(...wrapped);
	}

	return lines.length > 0 ? lines : [text.trim()];
}

function formatFont(fontWeight: number | string, fontSize: number, fontFamily: string): string {
	return `${fontWeight} ${Math.round(fontSize)}px ${fontFamily}`;
}

function computeFontSize(
	ctx: CanvasRenderingContext2D,
	text: string,
	viewport: LayoutViewport,
	fontFamily: string,
	fontWeight: number | string,
	explicitFontSize?: number
): { fontSize: number; lines: string[] } {
	const maxWidth = viewport.width * 0.88;
	const maxHeight = viewport.height * 0.56;
	const minFontSize = viewport.width < 600 ? 14 : 20;

	if (typeof explicitFontSize === 'number') {
		ctx.font = formatFont(fontWeight, explicitFontSize, fontFamily);
		const lines = wrapText(ctx, text, maxWidth);
		return { fontSize: explicitFontSize, lines };
	}

	let fontSize = Math.min(viewport.height * 0.18, 150);
	let lines: string[] = [];

	while (true) {
		ctx.font = formatFont(fontWeight, fontSize, fontFamily);
		lines = wrapText(ctx, text, maxWidth);

		const tooWide = lines.some((line) => ctx.measureText(line).width > maxWidth);
		const tooTall = lines.length * fontSize * 1.18 > maxHeight;

		if ((!tooWide && !tooTall) || fontSize <= minFontSize) {
			break;
		}

		fontSize = Math.max(minFontSize, fontSize * 0.92);
	}

	return { fontSize, lines };
}

function getAlignedX(lineWidth: number, viewportWidth: number, alignment: TextAlignment): number {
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

function computeNormalizedOrder(
	pattern: FormationPattern,
	col: number,
	row: number,
	cols: number,
	rows: number,
	charIndex: number,
	totalChars: number
): number {
	switch (pattern) {
		case 'random':
			return Math.random();

		case 'wave': {
			const nx = cols > 1 ? col / (cols - 1) : 0;
			const ny = rows > 1 ? row / (rows - 1) : 0;
			return Math.max(0, Math.min(1, nx * 0.7 + ny * 0.3));
		}

		case 'center-out': {
			const cx = (cols - 1) / 2;
			const cy = (rows - 1) / 2;
			const maxDist = Math.hypot(cx || 1, cy || 1);
			const dist = Math.hypot(col - cx, row - cy);
			return Math.max(0, Math.min(1, dist / maxDist));
		}

		case 'sequential':
		default: {
			if (totalChars <= 1) return 0;
			return Math.max(0, Math.min(1, charIndex / (totalChars - 1)));
		}
	}
}

export function buildTextLayout(
	fragment: ResolvedFragmentConfig,
	viewport: LayoutViewport
): TextLayoutResult {
	const width = Math.max(1, Math.floor(viewport.width));
	const height = Math.max(1, Math.floor(viewport.height));
	const cellSize = Math.max(1, viewport.cellSize);

	const cols = Math.ceil(width / cellSize);
	const rows = Math.ceil(height / cellSize);

	const { fontFamily, fontWeight, fontSize: explicitFontSize, textAlignment } = fragment.appearance;

	const maskCanvas = document.createElement('canvas');
	maskCanvas.width = width;
	maskCanvas.height = height;

	const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
	if (!mctx) {
		return {
			lines: [fragment.text],
			fontSize: 32,
			lineHeight: 38,
			startY: height * 0.35,
			alignment: textAlignment,
			targets: [],
			charCount: fragment.text.length
		};
	}

	const { fontSize, lines } = computeFontSize(
		mctx,
		fragment.text,
		{ width, height, cellSize },
		fontFamily,
		fontWeight,
		explicitFontSize
	);

	const lineHeight = fontSize * 1.18;
	const centerY = height * 0.36;
	const startY = centerY - ((lines.length - 1) * lineHeight) / 2;

	mctx.clearRect(0, 0, width, height);
	mctx.fillStyle = '#ffffff';
	mctx.textBaseline = 'top';
	mctx.textAlign = 'left';
	mctx.font = formatFont(fontWeight, fontSize, fontFamily);

	interface LineMetrics {
		line: string;
		startX: number;
		topY: number;
		bottomY: number;
		charBounds: Array<{ left: number; right: number; charOrder: number }>;
	}

	const lineMetrics: LineMetrics[] = [];
	let globalCharOrder = 0;
	let visibleCharCount = 0;

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const lineWidth = mctx.measureText(line).width;
		const startX = getAlignedX(lineWidth, width, textAlignment);
		const topY = startY + i * lineHeight;
		const bottomY = topY + lineHeight;

		mctx.fillText(line, startX, topY);

		const charBounds: Array<{ left: number; right: number; charOrder: number }> = [];
		for (let c = 0; c < line.length; c++) {
			const left = startX + mctx.measureText(line.slice(0, c)).width;
			const right = startX + mctx.measureText(line.slice(0, c + 1)).width;
			if (line[c] !== ' ') {
				charBounds.push({ left, right, charOrder: globalCharOrder++ });
				visibleCharCount++;
			}
		}

		lineMetrics.push({
			line,
			startX,
			topY,
			bottomY,
			charBounds
		});
	}

	const imageData = mctx.getImageData(0, 0, width, height).data;
	const targets: TargetPoint[] = [];
	const totalChars = Math.max(1, visibleCharCount);

	for (let row = 0; row < rows; row++) {
		const sampleY = Math.min(height - 1, Math.floor(row * cellSize + cellSize / 2));

		for (let col = 0; col < cols; col++) {
			const sampleX = Math.min(width - 1, Math.floor(col * cellSize + cellSize / 2));
			const alpha = imageData[(sampleY * width + sampleX) * 4 + 3];

			if (alpha <= 40) continue;

			let matchedLine = lineMetrics[0];
			for (const lm of lineMetrics) {
				if (sampleY >= lm.topY - lineHeight * 0.25 && sampleY <= lm.bottomY + lineHeight * 0.25) {
					matchedLine = lm;
					break;
				}
			}

			let charOrder = 0;
			if (matchedLine && matchedLine.charBounds.length > 0) {
				let found = false;
				for (const cb of matchedLine.charBounds) {
					if (sampleX >= cb.left && sampleX <= cb.right) {
						charOrder = cb.charOrder;
						found = true;
						break;
					}
				}
				if (!found) {
					const first = matchedLine.charBounds[0];
					const last = matchedLine.charBounds[matchedLine.charBounds.length - 1];
					charOrder = sampleX < first.left ? first.charOrder : last.charOrder;
				}
			}

			const order = computeNormalizedOrder(
				fragment.formation.pattern,
				col,
				row,
				cols,
				rows,
				charOrder,
				totalChars
			);

			targets.push({
				col,
				row,
				x: col * cellSize,
				y: row * cellSize,
				order
			});
		}
	}

	return {
		lines,
		fontSize,
		lineHeight,
		startY,
		alignment: textAlignment,
		targets,
		charCount: visibleCharCount
	};
}
