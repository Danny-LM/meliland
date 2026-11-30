import { MAX_PALETTE_COLORS } from '../config/palettes';

export class ColorTable {
	private readonly list: string[] = [];
	private readonly lookup = new Map<string, number>();

	public get colors(): readonly string[] {
		return this.list;
	}

	public intern(color: string): number {
		const existing = this.lookup.get(color);
		if (existing !== undefined) return existing;

		if (this.list.length >= MAX_PALETTE_COLORS) {
			let hash = 0;
			for (let i = 0; i < color.length; i++) hash = (hash * 31 + color.charCodeAt(i)) | 0;

			return Math.abs(hash) % this.list.length;
		}

		const index = this.list.length;
		this.list.push(color);
		this.lookup.set(color, index);

		return index;
	}

	public clear(): void {
		this.list.length = 0;
		this.lookup.clear();
	}
}
