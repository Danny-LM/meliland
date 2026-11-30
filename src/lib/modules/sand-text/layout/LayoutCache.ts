import type { TextLayoutResult } from '../types/layout';

export class LayoutCache {
	private readonly entries = new Map<string, TextLayoutResult>();

	constructor(private readonly capacity = 4) {}

	public get(key: string): TextLayoutResult | undefined {
		const value = this.entries.get(key);
		if (value === undefined) return undefined;

		this.entries.delete(key);
		this.entries.set(key, value);
		return value;
	}

	public has(key: string): boolean {
		return this.entries.has(key);
	}

	public set(key: string, value: TextLayoutResult): void {
		this.entries.delete(key);
		this.entries.set(key, value);

		while (this.entries.size > this.capacity) {
			const oldest = this.entries.keys().next().value;
			if (oldest === undefined) break;
			this.entries.delete(oldest);
		}
	}

	public clear(): void {
		this.entries.clear();
	}

	public get size(): number {
		return this.entries.size;
	}
}
