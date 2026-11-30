export type FrameCallback = (dtSeconds: number, frameMs: number) => void;

const MAX_DT = 0.033;

export class FrameLoop {
	private rafId: number | null = null;
	private lastTime = 0;
	private running = false;
	private documentVisible = true;
	private inView = true;
	private observer: IntersectionObserver | null = null;
	private errorCount = 0;

	constructor(
		private readonly step: FrameCallback,
		private readonly onError: (error: unknown) => void = (e) => console.error('[sand-text]', e)
	) {
		if (typeof document !== 'undefined') {
			this.documentVisible = document.visibilityState !== 'hidden';
			document.addEventListener('visibilitychange', this.handleVisibility);
		}
	}

	public get isRunning(): boolean {
		return this.running;
	}

	public observe(element: Element): void {
		if (typeof IntersectionObserver === 'undefined') return;

		this.observer?.disconnect();
		this.observer = new IntersectionObserver((entries) => {
			const last = entries[entries.length - 1];
			if (!last) return;
			this.inView = last.isIntersecting;
			this.sync();
		});
		this.observer.observe(element);
	}

	public start(): void {
		this.running = true;
		this.sync();
	}

	public stop(): void {
		this.running = false;
		this.cancel();
	}

	public destroy(): void {
		this.stop();
		this.observer?.disconnect();
		this.observer = null;
		if (typeof document !== 'undefined') {
			document.removeEventListener('visibilitychange', this.handleVisibility);
		}
	}

	private readonly handleVisibility = (): void => {
		this.documentVisible = document.visibilityState !== 'hidden';
		this.sync();
	};

	private shouldRun(): boolean {
		return this.running && this.documentVisible && this.inView;
	}

	private sync(): void {
		if (this.shouldRun()) {
			if (this.rafId === null) {
				this.lastTime = performance.now();
				this.rafId = requestAnimationFrame(this.tick);
			}
		} else {
			this.cancel();
		}
	}

	private cancel(): void {
		if (this.rafId !== null) {
			cancelAnimationFrame(this.rafId);
			this.rafId = null;
		}
	}

	private readonly tick = (now: number): void => {
		this.rafId = null;
		if (!this.shouldRun()) return;

		this.rafId = requestAnimationFrame(this.tick);

		const frameMs = now - this.lastTime;
		this.lastTime = now;
		const dt = Math.max(0, Math.min(frameMs / 1000, MAX_DT));

		try {
			this.step(dt, frameMs);
			this.errorCount = 0;
		} catch (error) {
			this.errorCount++;
			this.onError(error);

			if (this.errorCount >= 30) this.stop();
		}
	};
}
