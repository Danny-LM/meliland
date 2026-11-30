export type Raster2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Raster {
	ctx: Raster2D;
	prepare(width: number, height: number): void;
	read(width: number, height: number): Uint8ClampedArray;
}

let shared: Raster | null | undefined;

function createCanvas(): HTMLCanvasElement | OffscreenCanvas | null {
	if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(1, 1);
	if (typeof document !== 'undefined') return document.createElement('canvas');

	return null;
}

export function getRaster(): Raster | null {
	if (shared !== undefined) return shared;

	const canvas = createCanvas();
	const ctx = canvas?.getContext('2d', { willReadFrequently: true }) as Raster2D | null | undefined;

	if (!canvas || !ctx) {
		shared = null;

		return null;
	}

	shared = {
		ctx,
		prepare(width, height) {
			if (canvas.width !== width) canvas.width = width;
			if (canvas.height !== height) canvas.height = height;
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, width, height);
		},
		read(width, height) {
			return ctx.getImageData(0, 0, width, height).data;
		}
	};

	return shared;
}
