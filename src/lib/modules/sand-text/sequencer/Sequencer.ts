import type { ResolvedFragmentConfig, SyncMode } from '../types/config';
import type { ResolvedSong } from '../types/song';
import type { SequencePhase, SequencerListener, SequencerSnapshot } from '../types/sequencer';

const ACTIVE_PHASES: readonly Exclude<SequencePhase, 'idle' | 'ended'>[] = [
	'build',
	'hold',
	'release',
	'transition'
];

export class Sequencer {
	private fragments: ResolvedFragmentConfig[] = [];
	private syncMode: SyncMode = 'sequential';
	private loop = true;

	private isPlaying = false;
	private fragmentIndex = 0;
	private phase: SequencePhase = 'idle';
	private phaseElapsed = 0;
	private totalElapsed = 0;

	private listeners = new Set<SequencerListener>();

	constructor(song?: ResolvedSong) {
		if (song) {
			this.loadSong(song);
		}
	}

	public loadSong(song: ResolvedSong): void {
		this.fragments = song.fragments;
		this.syncMode = song.syncMode;
		this.loop = song.loop;
		this.reset(false);
	}

	public setSyncMode(mode: SyncMode): void {
		if (this.syncMode === mode) return;

		this.syncMode = mode;

		if (mode === 'synced') {
			this.applySyncedTime(this.totalElapsed);
		}

		this.emit();
	}

	public setLoop(loop: boolean): void {
		this.loop = loop;
		this.emit();
	}

	public subscribe(listener: SequencerListener): () => void {
		this.listeners.add(listener);
		listener(this.getSnapshot());

		return () => {
			this.listeners.delete(listener);
		};
	}

	public play(): void {
		if (this.fragments.length === 0) return;
		if (this.phase === 'idle' || this.phase === 'ended') {
			this.reset(false);
		}

		this.isPlaying = true;
		this.emit();
	}

	public pause(): void {
		if (!this.isPlaying) return;

		this.isPlaying = false;
		this.emit();
	}

	public toggle(): void {
		if (this.isPlaying) {
			this.pause();
		} else {
			this.play();
		}
	}

	public reset(autoPlay = this.isPlaying): void {
		this.totalElapsed = 0;
		this.phaseElapsed = 0;

		if (this.fragments.length === 0) {
			this.fragmentIndex = 0;
			this.phase = 'idle';
			this.isPlaying = false;
			this.emit();
			return;
		}

		this.fragmentIndex = 0;
		this.phase = this.syncMode === 'synced' ? this.resolveSyncedInitialPhase(0) : 'build';
		this.isPlaying = autoPlay;

		if (this.syncMode === 'synced') {
			this.applySyncedTime(0);
		}

		this.emit();
	}

	public jumpToFragment(index: number): void {
		if (this.fragments.length === 0) return;

		const clamped = Math.max(0, Math.min(this.fragments.length - 1, Math.floor(index)));
		this.fragmentIndex = clamped;
		this.phase = 'build';
		this.phaseElapsed = 0;

		if (this.syncMode === 'synced') {
			const startAt = this.fragments[clamped]?.timing.startAt;

			if (typeof startAt === 'number') {
				this.totalElapsed = startAt;
				this.applySyncedTime(startAt);

				return;
			}
		}

		this.emit();
	}

	public setSyncTime(timeSeconds: number): void {
		if (this.fragments.length === 0) return;

		const safeTime = Math.max(0, Number.isFinite(timeSeconds) ? timeSeconds : 0);
		this.totalElapsed = safeTime;

		if (this.syncMode === 'synced') {
			this.applySyncedTime(safeTime);
			this.emit();
		}
	}

	public update(dtSeconds: number): void {
		if (!this.isPlaying || this.fragments.length === 0) return;
		if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;

		this.totalElapsed += dtSeconds;

		if (this.syncMode === 'synced') {
			this.applySyncedTime(this.totalElapsed);
			this.emit();
			return;
		}

		this.advanceSequential(dtSeconds);
		this.emit();
	}

	public getSnapshot(): SequencerSnapshot {
		const fragment = this.fragments[this.fragmentIndex] ?? null;
		const phaseDuration = fragment ? this.getPhaseDuration(fragment, this.phase) : 0;
		const phaseProgress =
			phaseDuration > 0 ? Math.max(0, Math.min(1, this.phaseElapsed / phaseDuration)) : 1;

		return {
			isPlaying: this.isPlaying,
			syncMode: this.syncMode,
			loop: this.loop,
			fragmentIndex: this.fragmentIndex,
			fragment,
			phase: this.phase,
			phaseElapsed: this.phaseElapsed,
			phaseDuration,
			phaseProgress,
			totalElapsed: this.totalElapsed
		};
	}

	private getPhaseDuration(fragment: ResolvedFragmentConfig, phase: SequencePhase): number {
		switch (phase) {
			case 'build':
				return fragment.timing.build;
			case 'hold':
				return fragment.timing.hold;
			case 'release':
				return fragment.timing.release;
			case 'transition':
				return fragment.timing.transition;
			default:
				return 0;
		}
	}

	private advanceSequential(dt: number): void {
		let remaining = dt;

		while (remaining > 0 && this.isPlaying) {
			const current = this.fragments[this.fragmentIndex];
			if (!current) {
				this.phase = 'ended';
				this.isPlaying = false;
				break;
			}

			if (this.phase === 'idle' || this.phase === 'ended') {
				this.phase = 'build';
				this.phaseElapsed = 0;
			}

			const duration = this.getPhaseDuration(current, this.phase);

			if (this.phaseElapsed + remaining < duration) {
				this.phaseElapsed += remaining;
				remaining = 0;
			} else {
				const consumed = Math.max(0, duration - this.phaseElapsed);
				remaining -= consumed;
				this.moveToNextPhaseOrFragment();
			}
		}
	}

	private moveToNextPhaseOrFragment(): void {
		const currentIdx = ACTIVE_PHASES.indexOf(
			this.phase as Exclude<SequencePhase, 'idle' | 'ended'>
		);

		if (currentIdx >= 0 && currentIdx < ACTIVE_PHASES.length - 1) {
			this.phase = ACTIVE_PHASES[currentIdx + 1];
			this.phaseElapsed = 0;
			return;
		}

		const nextIndex = this.fragmentIndex + 1;
		if (nextIndex < this.fragments.length) {
			this.fragmentIndex = nextIndex;
			this.phase = 'build';
			this.phaseElapsed = 0;
			return;
		}

		if (this.loop) {
			this.fragmentIndex = 0;
			this.phase = 'build';
			this.phaseElapsed = 0;
		} else {
			this.phase = 'ended';
			this.phaseElapsed = 0;
			this.isPlaying = false;
		}
	}

	private resolveSyncedInitialPhase(_time: number): SequencePhase {
		return 'transition';
	}

	private applySyncedTime(time: number): void {
		let cursor = 0;
		let activeIndex = 0;
		let activePhase: SequencePhase = 'transition';
		let activePhaseElapsed = 0;

		for (let i = 0; i < this.fragments.length; i++) {
			const frag = this.fragments[i];
			const start = typeof frag.timing.startAt === 'number' ? frag.timing.startAt : cursor;
			const totalFragDuration =
				frag.timing.build + frag.timing.hold + frag.timing.release + frag.timing.transition;

			if (time < start) {
				activeIndex = i;
				activePhase = 'transition';
				activePhaseElapsed = 0;
				break;
			}

			const local = time - start;
			if (local < totalFragDuration || i === this.fragments.length - 1) {
				activeIndex = i;
				const { build, hold, release } = frag.timing;

				if (local < build) {
					activePhase = 'build';
					activePhaseElapsed = local;
				} else if (local < build + hold) {
					activePhase = 'hold';
					activePhaseElapsed = local - build;
				} else if (local < build + hold + release) {
					activePhase = 'release';
					activePhaseElapsed = local - build - hold;
				} else {
					activePhase = 'transition';
					activePhaseElapsed = Math.min(frag.timing.transition, local - build - hold - release);
				}

				break;
			}

			cursor = start + totalFragDuration;
		}

		this.fragmentIndex = activeIndex;
		this.phase = activePhase;
		this.phaseElapsed = activePhaseElapsed;
	}

	private emit(): void {
		const snap = this.getSnapshot();
		for (const listener of this.listeners) {
			listener(snap);
		}
	}
}
