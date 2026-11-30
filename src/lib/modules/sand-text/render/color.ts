const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([0x0a0b0c0d]).buffer)[0] === 0x0d;

let probe: CanvasRenderingContext2D | null | undefined;
const cache = new Map<string, number>();

function getProbe(): CanvasRenderingContext2D | null {
	if (probe !== undefined) return probe;

	if (typeof document === 'undefined') {
		probe = null;
		return null;
	}

	const canvas = document.createElement('canvas');
	canvas.width = 1;
	canvas.height = 1;
	probe = canvas.getContext('2d', { willReadFrequently: true });

	return probe;
}

function pack(r: number, g: number, b: number, a: number): number {
	return LITTLE_ENDIAN
		? ((a << 24) | (b << 16) | (g << 8) | r) >>> 0
		: ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;
}

export function cssColorToUint32(color: string): number {
	const cached = cache.get(color);
	if (cached !== undefined) return cached;

	let packed = pack(255, 255, 255, 255);
	const ctx = getProbe();

	if (ctx) {
		ctx.clearRect(0, 0, 1, 1);
		ctx.fillStyle = '#ffffff';
		ctx.fillStyle = color;
		ctx.fillRect(0, 0, 1, 1);
		const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
		packed = pack(r, g, b, a || 255);
	}

	cache.set(color, packed);

	return packed;
}
