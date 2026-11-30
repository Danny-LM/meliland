import type { ResolvedFragmentConfig, SyncMode } from './config';

export type SequencePhase = 'idle' | 'build' | 'hold' | 'release' | 'transition' | 'ended';

export interface SequencerSnapshot {
	isPlaying: boolean;
	syncMode: SyncMode;
	loop: boolean;
	fragmentIndex: number;
	cycle: number;
	fragment: ResolvedFragmentConfig | null;
	phase: SequencePhase;
	phaseElapsed: number;
	phaseDuration: number;
	phaseProgress: number;
	totalElapsed: number;
}

export type SequencerListener = (snapshot: SequencerSnapshot) => void;

export interface TimelineEntry {
	index: number;
	start: number;
	end: number;
}
