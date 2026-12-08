import { randomSeed } from '../domain/rng';
import {
	GRASS_STORAGE_KEY,
	MAX_CLICKS,
	parseClicks,
	pushClick,
	serializeClicks,
	type GrassClick
} from '../domain/grass';

export interface GrassStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem(key: string): void;
}

export interface GardenClick extends GrassClick {
	id: number;
	fresh: boolean;
}

function browserStorage(): GrassStorage | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}

export interface GardenOptions {
	storage?: () => GrassStorage | null;
	random?: () => number;
	max?: number;
}

export function createGrassGarden(options: GardenOptions = {}) {
	const getStorage = options.storage ?? browserStorage;
	const random = options.random ?? Math.random;
	const max = options.max ?? MAX_CLICKS;

	let clicks = $state<GardenClick[]>([]);
	let nextId = 0;

	function persist() {
		try {
			getStorage()?.setItem(GRASS_STORAGE_KEY, serializeClicks(clicks));
		} catch {
			//
		}
	}

	function load() {
		let raw: string | null = null;

		try {
			raw = getStorage()?.getItem(GRASS_STORAGE_KEY) ?? null;
		} catch {
			raw = null;
		}

		clicks = parseClicks(raw, max).map((c) => ({ ...c, id: nextId++, fresh: false }));
	}

	function add(x: number) {
		const click: GardenClick = {
			x: Math.min(1, Math.max(0, x)),
			seed: randomSeed(random),
			id: nextId++,
			fresh: true
		};
		clicks = pushClick(clicks, click, max);
		persist();
	}

	function clear() {
		clicks = [];
		try {
			getStorage()?.removeItem(GRASS_STORAGE_KEY);
		} catch {
			//
		}
	}

	return {
		get clicks() {
			return clicks;
		},
		load,
		add,
		clear
	};
}

export type GrassGarden = ReturnType<typeof createGrassGarden>;
