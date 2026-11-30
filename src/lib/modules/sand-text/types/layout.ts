import type { TextAlignment } from './config';

export interface TargetPoint {
	col: number;
	row: number;
	x: number;
	y: number;
	order: number;
}

export interface TextLayoutResult {
	lines: string[];
	fontSize: number;
	lineHeight: number;
	startY: number;
	alignment: TextAlignment;
	targets: TargetPoint[];
	charCount: number;
}

export interface LayoutViewport {
	width: number;
	height: number;
	cellSize: number;
	safeTop?: number;
	safeBottom?: number;
}
