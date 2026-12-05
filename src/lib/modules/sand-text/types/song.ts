import type { FragmentOverride, ResolvedFragmentConfig, SongSettingsOverride } from './config';

export interface SongMetadata {
	title?: string;
	artist?: string;
	description?: string;
	duration?: number | string;
}

export interface SongFragment extends FragmentOverride {
	text: string;
}

export interface SongDocument {
	version: number;
	metadata?: SongMetadata;
	settings?: SongSettingsOverride;
	sequence: SongFragment[];
}

export type ValidationSeverity = 'warning' | 'error';

export interface ValidationIssue {
	severity: ValidationSeverity;
	path: string;
	message: string;
}

export interface ResolvedSong {
	version: number;
	metadata: Required<Omit<SongMetadata, 'duration'>>;
	syncMode: 'sequential' | 'synced';
	loop: boolean;
	fragments: ResolvedFragmentConfig[];
	issues: ValidationIssue[];
}

export type SongInput = SongDocument | ResolvedSong | Record<string, unknown>;
