const PREFIX = 'gift-player:liked:';

export interface LikedStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem(key: string): void;
}

export function likedStorageKey(songId: string): string {
	return `${PREFIX}${songId}`;
}

export function readLiked(storage: LikedStorage | null | undefined, songId: string): boolean {
	try {
		return storage?.getItem(likedStorageKey(songId)) === '1';
	} catch {
		return false;
	}
}

export function writeLiked(
	storage: LikedStorage | null | undefined,
	songId: string,
	liked: boolean
): void {
	try {
		if (liked) storage?.setItem(likedStorageKey(songId), '1');
		else storage?.removeItem(likedStorageKey(songId));
	} catch {
		//
	}
}

function browserStorage(): LikedStorage | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}

export function createLiked(
	songId: () => string,
	storage: () => LikedStorage | null = browserStorage
) {
	let liked = $derived(false);

	$effect(() => {
		liked = readLiked(storage(), songId());
	});

	function toggle() {
		liked = !liked;
		writeLiked(storage(), songId(), liked);
	}

	return {
		get liked() {
			return liked;
		},
		toggle
	};
}

export type GiftLiked = ReturnType<typeof createLiked>;
