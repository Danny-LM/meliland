import type { GlobalConfig } from './config';
import type { ResolvedSong, SongDocument } from './song';
import type { SequencerSnapshot } from './sequencer';

export interface SandTextEngineOptions {
	song?: SongDocument | ResolvedSong | unknown;
	globalConfig?: Partial<GlobalConfig>;
	maxDpr?: number;
	autoPlay?: boolean;
}

export interface SandTextEngineState {
	ready: boolean;
	songTitle: string;
	songArtist: string;
	fragmentCount: number;
	sequencer: SequencerSnapshot;
}

export type SandTextEngineListener = (state: SandTextEngineState) => void;
