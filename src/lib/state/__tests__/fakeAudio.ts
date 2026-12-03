export class FakeAudio extends EventTarget {
	paused = true;
	loop = false;
	currentTime = 0;
	duration = Number.NaN;
	readyState = 0;
	attrs = new Map<string, string>();
	playImpl: () => Promise<void> = () => Promise.resolve();
	playCalls = 0;
	loads = 0;

	get src(): string {
		return this.attrs.get('src') ?? '';
	}
	set src(value: string) {
		this.attrs.set('src', value);
		this.loads++;
	}
	getAttribute(name: string) {
		return this.attrs.get(name) ?? null;
	}
	hasAttribute(name: string) {
		return this.attrs.has(name);
	}
	removeAttribute(name: string) {
		this.attrs.delete(name);
	}
	load() {
		this.loads++;
	}
	play(): Promise<void> {
		this.playCalls++;
		this.paused = false;

		return this.playImpl();
	}
	pause() {
		if (this.paused) return;
		this.paused = true;
		this.emit('pause');
	}
	emit(type: string) {
		this.dispatchEvent(new Event(type));
	}
	asElement(): HTMLAudioElement {
		return this as unknown as HTMLAudioElement;
	}
}
