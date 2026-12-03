import type { ResolvedFragmentConfig, SyncMode } from '../types/config';
import type { SequencePhase, SequencerListener, SequencerSnapshot } from '../types/sequencer';
import type { ResolvedSong } from '../types/song';
import {
	EMPTY_TIMELINE,
	PHASE_ORDER,
	buildTimeline,
	locateInTimeline,
	type Timeline
} from './timeline';

const ACTIVE_PHASES: readonly Exclude<SequencePhase, 'idle' | 'ended'>[] = [
	'build',
	'hold',
	'release',
	'transition'
];

export const SYNC_TOLERANCE_SECONDS = 0.15;

export const STALL_AFTER_SECONDS = 0.5;

export const REWIND_TOLERANCE_SECONDS = 0.75;

export class Sequencer {
	private fragments: ResolvedFragmentConfig[] = [];
	private timeline: Timeline = EMPTY_TIMELINE;
	private syncMode: SyncMode = 'sequential';
	private loop = true;

	private isPlaying = false;
	private fragmentIndex = 0;
	private phase: SequencePhase = 'idle';
	private phaseElapsed = 0;
	private totalElapsed = 0;
	private cycle = 0;

	private externalTime = 0;
	private hasExternalClock = false;
	private lastAppliedTime = 0;

	private listeners = new Set<SequencerListener>();
	private lastEmittedKey = '';

	constructor(song?: ResolvedSong) {
		if (song) this.loadSong(song);
	}

	public loadSong(song: ResolvedSong): void {
		this.fragments = song.fragments;
		this.timeline = buildTimeline(song.fragments);
		this.syncMode = song.syncMode;
		this.loop = song.loop;
		this.reset(false);
	}

	public setSyncMode(mode: SyncMode): void {
		if (this.syncMode === mode) return;

		this.syncMode = mode;
		this.hasExternalClock = false;
		if (mode === 'synced') this.applySyncedTime(this.totalElapsed);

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
		if (this.phase === 'idle' || this.phase === 'ended') this.reset(false);

		this.isPlaying = true;
		this.emit();
	}

	public pause(): void {
		if (!this.isPlaying) return;

		this.isPlaying = false;
		this.emit();
	}

	public toggle(): void {
		if (this.isPlaying) this.pause();
		else this.play();
	}

	public reset(autoPlay = this.isPlaying): void {
		this.totalElapsed = 0;
		this.phaseElapsed = 0;
		this.lastAppliedTime = 0;
		this.hasExternalClock = false;
		this.cycle++;

		if (this.fragments.length === 0) {
			this.fragmentIndex = 0;
			this.phase = 'idle';
			this.isPlaying = false;
			this.emit();
			return;
		}

		this.fragmentIndex = 0;
		this.phase = 'build';
		this.isPlaying = autoPlay;

		if (this.syncMode === 'synced') this.applySyncedTime(0);

		this.emit();
	}

	public jumpToFragment(index: number): void {
		if (this.fragments.length === 0) return;

		const clamped = Math.max(0, Math.min(this.fragments.length - 1, Math.floor(index)));
		this.cycle++;

		if (this.syncMode === 'synced') {
			const start = this.timeline.entries[clamped]?.start ?? 0;
			this.totalElapsed = start;
			this.applySyncedTime(start);
		} else {
			this.fragmentIndex = clamped;
			this.phase = 'build';
			this.phaseElapsed = 0;
		}

		this.emit();
	}

	public setSyncTime(timeSeconds: number): void {
		if (this.fragments.length === 0) return;

		const safeTime = Math.max(0, Number.isFinite(timeSeconds) ? timeSeconds : 0);

		if (this.syncMode !== 'synced') {
			this.totalElapsed = safeTime;
			return;
		}

		const clockMoved = !this.hasExternalClock || Math.abs(safeTime - this.externalTime) > 1e-3;
		this.externalTime = safeTime;
		this.hasExternalClock = true;

		if (this.isPlaying && !clockMoved) return;

		const drift = Math.abs(safeTime - this.totalElapsed);
		if (this.isPlaying && drift < SYNC_TOLERANCE_SECONDS) return;

		this.totalElapsed = safeTime;
		this.applySyncedTime(safeTime);
		this.emit();
	}

	public update(dtSeconds: number): void {
		if (!this.isPlaying || this.fragments.length === 0) return;
		if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;

		let step = dtSeconds;

		if (this.syncMode === 'synced' && this.hasExternalClock) {
			const room = this.externalTime + STALL_AFTER_SECONDS - this.totalElapsed;
			step = Math.max(0, Math.min(step, room));
			if (step === 0) return;
		}

		this.totalElapsed += step;

		if (this.syncMode === 'synced') {
			this.applySyncedTime(this.totalElapsed);
		} else {
			this.advanceSequential(dtSeconds);
		}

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
			cycle: this.cycle,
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
				remaining -= Math.max(0, duration - this.phaseElapsed);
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
			this.startFragment(nextIndex);
		} else if (this.loop) {
			this.startFragment(0);
		} else {
			this.phase = 'ended';
			this.phaseElapsed = 0;
			this.isPlaying = false;
		}
	}

	private startFragment(index: number): void {
		this.fragmentIndex = index;
		this.phase = 'build';
		this.phaseElapsed = 0;
		this.cycle++;
	}

	private applySyncedTime(time: number): void {
		const prevIndex = this.fragmentIndex;
		const prevPhase = this.phase;

		let t = time;
		if (this.loop && this.timeline.end > 0 && time >= this.timeline.end) {
			t = time - Math.floor(time / this.timeline.end) * this.timeline.end;
		}

		const position = locateInTimeline(this.timeline, this.fragments, t);

		this.fragmentIndex = position.index;
		if (position.finished) {
			this.phase = 'ended';
			this.phaseElapsed = 0;
		} else {
			this.phase = position.phase;
			this.phaseElapsed = position.elapsed;
		}

		const regress = this.lastAppliedTime - t;
		const phaseRegressed = PHASE_ORDER[this.phase] < PHASE_ORDER[prevPhase];
		const rewound =
			position.index !== prevIndex ||
			regress > REWIND_TOLERANCE_SECONDS ||
			(phaseRegressed && regress > SYNC_TOLERANCE_SECONDS);

		this.lastAppliedTime = t;
		if (rewound) this.cycle++;
	}

	private emit(): void {
		const key = `${this.isPlaying}|${this.syncMode}|${this.loop}|${this.fragmentIndex}|${this.cycle}|${this.phase}`;
		if (key === this.lastEmittedKey) return;
		this.lastEmittedKey = key;

		const snapshot = this.getSnapshot();
		for (const listener of this.listeners) listener(snapshot);
	}
}
