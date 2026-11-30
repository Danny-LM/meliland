import type { ResolvedFragmentConfig } from '../types/config';
import type { LayoutViewport, TargetPoint, TextLayoutResult } from '../types/layout';
import type { Rng } from '../physics/rng';
import { getAlignedX } from './alignment';
import { formatFont } from './font';
import { LINE_HEIGHT_RATIO, computeFontSize } from './fontFit';
import { isBlankGrapheme, splitGraphemes } from './graphemes';
import { computeNormalizedOrder } from './ordering';
import { getRaster, type Raster2D } from './rasterize';

const ALPHA_THRESHOLD = 40;

interface CharBound {
	left: number;
	right: number;
	order: number;
}

interface LineMetrics {
	topY: number;
	bottomY: number;
	bounds: CharBound[];
}

function emptyLayout(fragment: ResolvedFragmentConfig, height: number): TextLayoutResult {
	return {
		lines: [fragment.text],
		fontSize: 32,
		lineHeight: 38,
		startY: height * 0.35,
		alignment: fragment.appearance.textAlignment,
		targets: [],
		charCount: 0
	};
}

function measureBounds(
	ctx: Raster2D,
	graphemes: readonly string[],
	startX: number,
	orderStart: number
): { bounds: CharBound[]; visible: number } {
	const bounds: CharBound[] = [];
	let prefix = '';
	let previousWidth = 0;
	let order = orderStart;

	for (const grapheme of graphemes) {
		prefix += grapheme;
		const width = ctx.measureText(prefix).width;

		if (!isBlankGrapheme(grapheme)) {
			bounds.push({ left: startX + previousWidth, right: startX + width, order: order++ });
		}
		previousWidth = width;
	}

	return { bounds, visible: order - orderStart };
}

function findCharOrder(line: LineMetrics | undefined, x: number): number {
	if (!line || line.bounds.length === 0) return 0;

	for (const bound of line.bounds) {
		if (x >= bound.left && x <= bound.right) return bound.order;
	}

	const first = line.bounds[0];
	const last = line.bounds[line.bounds.length - 1];

	return x < first.left ? first.order : last.order;
}

export function buildTextLayout(
	fragment: ResolvedFragmentConfig,
	viewport: LayoutViewport,
	rng: Rng
): TextLayoutResult {
	const width = Math.max(1, Math.floor(viewport.width));
	const height = Math.max(1, Math.floor(viewport.height));
	const cellSize = Math.max(1, Math.round(viewport.cellSize));
	const safeTop = Math.max(0, viewport.safeTop ?? 0);
	const safeBottom = Math.max(0, viewport.safeBottom ?? 0);

	const cols = Math.ceil(width / cellSize);
	const rows = Math.ceil(height / cellSize);

	const raster = getRaster();
	if (!raster) return emptyLayout(fragment, height);

	const { ctx } = raster;
	const { fontFamily, fontWeight, fontSize: explicitFontSize, textAlignment } = fragment.appearance;
	const usableHeight = Math.max(1, height - safeTop - safeBottom);

	raster.prepare(1, 1);
	const { fontSize, lines } = computeFontSize({
		ctx: ctx as CanvasRenderingContext2D,
		text: fragment.text,
		width,
		height,
		usableHeight,
		fontFamily,
		fontWeight,
		explicitFontSize
	});

	const lineHeight = fontSize * LINE_HEIGHT_RATIO;
	const blockHeight = lines.length * lineHeight;

	const centerY = safeTop + usableHeight * fragment.appearance.verticalPosition;
	const minStart = safeTop;
	const maxStart = Math.max(minStart, height - safeBottom - blockHeight);
	const startY = Math.max(
		minStart,
		Math.min(maxStart, centerY - ((lines.length - 1) * lineHeight) / 2)
	);

	ctx.font = formatFont(fontWeight, fontSize, fontFamily);
	ctx.textBaseline = 'top';
	ctx.textAlign = 'left';

	const lineWidths = lines.map((line) => ctx.measureText(line).width);
	const lineStartX = lineWidths.map((w) => getAlignedX(w, width, textAlignment));

	const pad = Math.ceil(fontSize * 0.35 + cellSize * 2);
	const minX = Math.max(0, Math.floor(Math.min(...lineStartX) - pad));
	const maxX = Math.min(
		width,
		Math.ceil(Math.max(...lineStartX.map((x, i) => x + lineWidths[i])) + pad)
	);
	const minY = Math.max(0, Math.floor(startY - pad));
	const maxY = Math.min(height, Math.ceil(startY + blockHeight + pad));

	const boxW = Math.max(1, maxX - minX);
	const boxH = Math.max(1, maxY - minY);

	raster.prepare(boxW, boxH);
	ctx.font = formatFont(fontWeight, fontSize, fontFamily);
	ctx.fillStyle = '#ffffff';
	ctx.textBaseline = 'top';
	ctx.textAlign = 'left';

	const metrics: LineMetrics[] = [];
	let visibleCharCount = 0;

	lines.forEach((line, i) => {
		const topY = startY + i * lineHeight;
		ctx.fillText(line, lineStartX[i] - minX, topY - minY);

		const { bounds, visible } = measureBounds(
			ctx,
			splitGraphemes(line),
			lineStartX[i],
			visibleCharCount
		);
		visibleCharCount += visible;
		metrics.push({ topY, bottomY: topY + lineHeight, bounds });
	});

	const pixels = raster.read(boxW, boxH);
	const totalChars = Math.max(1, visibleCharCount);
	const orderCtx = { cols, rows, totalChars, rng };

	const firstCol = Math.max(0, Math.floor(minX / cellSize));
	const lastCol = Math.min(cols - 1, Math.floor((maxX - 1) / cellSize));
	const firstRow = Math.max(0, Math.floor(minY / cellSize));
	const lastRow = Math.min(rows - 1, Math.floor((maxY - 1) / cellSize));

	const targets: TargetPoint[] = [];
	const tolerance = lineHeight * 0.25;

	for (let row = firstRow; row <= lastRow; row++) {
		const sampleY = Math.min(height - 1, Math.floor(row * cellSize + cellSize / 2));
		const localY = sampleY - minY;
		if (localY < 0 || localY >= boxH) continue;

		const lineIndex = metrics.findIndex(
			(lm) => sampleY >= lm.topY - tolerance && sampleY <= lm.bottomY + tolerance
		);
		const line = metrics[lineIndex >= 0 ? lineIndex : 0];

		for (let col = firstCol; col <= lastCol; col++) {
			const sampleX = Math.min(width - 1, Math.floor(col * cellSize + cellSize / 2));
			const localX = sampleX - minX;
			if (localX < 0 || localX >= boxW) continue;

			if (pixels[(localY * boxW + localX) * 4 + 3] <= ALPHA_THRESHOLD) continue;

			const order = computeNormalizedOrder(
				fragment.formation.pattern,
				col,
				row,
				findCharOrder(line, sampleX),
				orderCtx
			);

			targets.push({ col, row, x: col * cellSize, y: row * cellSize, order });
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
