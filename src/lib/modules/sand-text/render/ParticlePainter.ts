import type { ParticleBuffers } from '../types/render';

export class ParticlePainter {
	private counts = new Uint32Array(0);

	public draw(
		ctx: CanvasRenderingContext2D,
		buffers: readonly ParticleBuffers[],
		colors: readonly string[],
		size: number
	): void {
		if (colors.length === 0) return;
		if (this.counts.length < colors.length) this.counts = new Uint32Array(colors.length);

		const counts = this.counts;
		counts.fill(0);

		for (const buf of buffers) {
			for (let i = 0; i < buf.count; i++) {
				const c = buf.color[i];
				if (c < colors.length) counts[c]++;
			}
		}

		for (let c = 0; c < colors.length; c++) {
			if (counts[c] === 0) continue;

			ctx.beginPath();
			for (const buf of buffers) {
				for (let i = 0; i < buf.count; i++) {
					if (buf.color[i] === c) ctx.rect(buf.x[i], buf.y[i], size, size);
				}
			}
			ctx.fillStyle = colors[c];
			ctx.fill();
		}
	}
}
