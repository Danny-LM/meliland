export class Emitter<T> {
	private readonly listeners = new Set<(value: T) => void>();

	public subscribe(listener: (value: T) => void): () => void {
		this.listeners.add(listener);

		return () => {
			this.listeners.delete(listener);
		};
	}

	public emit(value: T): void {
		for (const listener of this.listeners) {
			try {
				listener(value);
			} catch (error) {
				console.error('[sand-text] listener error', error);
			}
		}
	}

	public clear(): void {
		this.listeners.clear();
	}

	public get size(): number {
		return this.listeners.size;
	}
}
