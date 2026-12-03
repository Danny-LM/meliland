export interface MediaSessionHandlers {
	play: () => void;
	pause: () => void;
	seekBy: (deltaSeconds: number) => void;
	seekTo: (seconds: number) => void;
}

export interface MediaSessionInfo {
	title: string;
	artist: string;
	coverImage?: string;
}

const ACTIONS: MediaSessionAction[] = ['play', 'pause', 'seekbackward', 'seekforward', 'seekto'];

export function attachMediaSession(
	info: MediaSessionInfo,
	handlers: MediaSessionHandlers
): () => void {
	if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return () => {};
	const session = navigator.mediaSession;

	try {
		session.metadata = new MediaMetadata({
			title: info.title,
			artist: info.artist,
			artwork: info.coverImage ? [{ src: info.coverImage }] : []
		});
	} catch {
		//
	}

	const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
		try {
			session.setActionHandler(action, handler);
		} catch {
			//
		}
	};

	set('play', () => handlers.play());
	set('pause', () => handlers.pause());
	set('seekbackward', (d) => handlers.seekBy(-(d.seekOffset ?? 10)));
	set('seekforward', (d) => handlers.seekBy(d.seekOffset ?? 10));
	set('seekto', (d) => {
		if (typeof d.seekTime === 'number') handlers.seekTo(d.seekTime);
	});

	return () => {
		for (const action of ACTIONS) set(action, null);
		try {
			session.metadata = null;
		} catch {
			//
		}
	};
}
