import type { SongInput, SyncMode } from '$lib/modules/sand-text';

export interface GiftLetter {
	title: string;
	subtitle?: string;
	paragraphs: readonly string[];
	signOff?: string;
}

export interface GiftAudioConfig {
	audioFile: string;
	songName: string;
	artist: string;
	coverImage?: string;
	duration?: number;
}

export interface GiftSongConfig {
	id: string;
	audio: GiftAudioConfig;
	song: SongInput;
	syncMode?: SyncMode;
	maxParticles?: number;
	loop?: boolean;
	persistOnLeave?: boolean;
	letter: GiftLetter;
}
