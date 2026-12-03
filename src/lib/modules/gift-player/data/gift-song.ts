import { base } from '$app/paths';
import eresTuSong from './eres-tu.json';
import type { GiftSongConfig } from '../types';
import { parseDuration } from '../audio/format';

export const GIFT_SONG: GiftSongConfig = {
	id: 'eres-tu-peint',
	audio: {
		songName: eresTuSong.metadata.title,
		artist: eresTuSong.metadata.artist,
		audioFile: `${base}/music/eres_tu-peint.mp3`,
		duration: parseDuration(eresTuSong.metadata.duration)
	},
	song: eresTuSong,
	syncMode: 'synced',
	loop: false,
	persistOnLeave: false,
	letter: {
		title: `"${eresTuSong.metadata.title}"`,
		subtitle: eresTuSong.metadata.description,
		paragraphs: [
			'Esta canción representa todo lo que eres para mi: wapa, linda, adorable, tierna, bonita, bella, prácticamente perfecta. Y sabes... eres todo eso y muchísimo más, y no solo lo digo yo, también lo demuestra tu manera de ser, de sentir y de hacer sentir a los demás, tus ganas, tus acciones, eres un amor de persona en serio',
			'Y quiero que nunca olvides lo especial que eres para mí ♥',
			'También quería agradecerte por compartir un poquito de tu tiempo conmigo, por hacerme reír, por simplemente ser tú y por haberte cruzado en mi camino, gracias por volver a hablarme y por permitirme compartir tantos momentos contigo. :D',
			'Waos, ya son 5 meses ehh... pero, cómo los has sentido tú? Porque para mí han sido muy bonitos, todos y cada uno de ellos, y espero que todavía nos queden muchísimos meses por compartir :D♥'
		],
		signOff: 'Para mi niña hermosa'
	}
};
