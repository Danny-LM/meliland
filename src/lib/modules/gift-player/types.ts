import type { ResolvedSong, SongDocument, SyncMode } from '$lib/modules/sand-text';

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
}

export interface GiftSongConfig {
	id: string;
	audio: GiftAudioConfig;
	song: SongDocument | ResolvedSong | unknown;
	syncMode?: SyncMode;
	letter: GiftLetter;
}
