import type { GlobalConfigInput } from './config';
import type { SequencerSnapshot } from './sequencer';
import type { SongInput } from './song';

export interface SandTextEngineOptions {
	song?: SongInput;
	globalConfig?: GlobalConfigInput;
	maxDpr?: number;
	autoPlay?: boolean;
	seed?: number;
	reducedMotion?: boolean;
	adaptiveQuality?: boolean;
	maxParticles?: number;
}

export interface SandTextEngineState {
	ready: boolean;
	songTitle: string;
	songArtist: string;
	fragmentCount: number;
	currentText: string;
	sequencer: SequencerSnapshot;
}

export interface SandTextDebugInfo {
	fps: number;
	frameMs: number;
	falling: number;
	reforming: number;
	fixed: number;
	pile: number;
	cellSize: number;
	qualityLevel: number;
	maxParticles: number;
}

export type SandTextEngineListener = (state: SandTextEngineState) => void;
