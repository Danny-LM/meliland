import type { ResolvedFragmentConfig } from '../types/config';
import type { SequencePhase, TimelineEntry } from '../types/sequencer';

export interface Timeline {
	entries: TimelineEntry[];
	end: number;
}

export interface TimelinePosition {
	index: number;
	phase: SequencePhase;
	elapsed: number;
	finished: boolean;
}

export const PHASE_ORDER: Record<SequencePhase, number> = {
	idle: -1,
	build: 0,
	hold: 1,
	release: 2,
	transition: 3,
	ended: 4
};

export const EMPTY_TIMELINE: Timeline = { entries: [], end: 0 };

export function fragmentDuration(fragment: ResolvedFragmentConfig): number {
	const { build, hold, release, transition } = fragment.timing;

	return build + hold + release + transition;
}

export function buildTimeline(fragments: readonly ResolvedFragmentConfig[]): Timeline {
	const entries: TimelineEntry[] = [];
	let cursor = 0;

	for (let i = 0; i < fragments.length; i++) {
		const frag = fragments[i];
		const wanted = typeof frag.timing.startAt === 'number' ? frag.timing.startAt : cursor;
		const start = Math.max(wanted, cursor);
		const end = start + fragmentDuration(frag);

		entries.push({ index: i, start, end });
		cursor = end;
	}

	return { entries, end: cursor };
}

export function locateInTimeline(
	timeline: Timeline,
	fragments: readonly ResolvedFragmentConfig[],
	time: number
): TimelinePosition {
	const { entries } = timeline;
	const n = entries.length;

	if (n === 0) return { index: 0, phase: 'transition', elapsed: 0, finished: false };

	let lo = 0;
	let hi = n;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (entries[mid].end > time) hi = mid;
		else lo = mid + 1;
	}

	if (lo === n) {
		const last = entries[n - 1];
		const frag = fragments[last.index];

		return {
			index: last.index,
			phase: 'transition',
			elapsed: frag.timing.transition,
			finished: true
		};
	}

	const entry = entries[lo];

	if (time < entry.start) {
		return { index: entry.index, phase: 'transition', elapsed: 0, finished: false };
	}

	const { build, hold, release, transition } = fragments[entry.index].timing;
	const local = time - entry.start;

	if (local < build) {
		return { index: entry.index, phase: 'build', elapsed: local, finished: false };
	}
	if (local < build + hold) {
		return { index: entry.index, phase: 'hold', elapsed: local - build, finished: false };
	}
	if (local < build + hold + release) {
		return { index: entry.index, phase: 'release', elapsed: local - build - hold, finished: false };
	}

	return {
		index: entry.index,
		phase: 'transition',
		elapsed: Math.min(transition, local - build - hold - release),
		finished: false
	};
}
