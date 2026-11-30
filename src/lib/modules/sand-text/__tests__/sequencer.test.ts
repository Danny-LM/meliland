import { describe, expect, it } from 'vitest';
import { Sequencer, SYNC_TOLERANCE_SECONDS } from '../sequencer/Sequencer';
import { buildTimeline, locateInTimeline } from '../sequencer/timeline';
import { frag, song } from './helpers';

const t = { build: 1, hold: 1, release: 1, transition: 1 };

function make(fragments: unknown[], extra: Record<string, unknown> = {}) {
	const seq = new Sequencer(song({ settings: extra, sequence: fragments }));
	return seq;
}

describe('Sequencer (sequential)', () => {
	it('advances through phases in order', () => {
		const seq = make([frag('a')]);
		seq.play();
		const phases: string[] = [];
		for (let i = 0; i < 8; i++) {
			seq.update(0.5);
			phases.push(seq.getSnapshot().phase);
		}
		expect(phases).toEqual([
			'build',
			'hold',
			'hold',
			'release',
			'release',
			'transition',
			'transition',
			'build'
		]);
	});

	it('pausing and resuming does not reset progress', () => {
		const seq = make([frag('a')]);
		seq.play();
		seq.update(1.5);
		const before = seq.getSnapshot();
		seq.pause();
		seq.update(10);
		seq.play();
		const after = seq.getSnapshot();
		expect(after.phase).toBe(before.phase);
		expect(after.phaseElapsed).toBeCloseTo(before.phaseElapsed);
	});

	it('1.2: with a single fragment and looping enabled, the cycle advances even when the index stays the same', () => {
		const seq = make([frag('solo')], { loop: true });
		seq.play();
		const first = seq.getSnapshot();
		seq.update(4.2);
		const second = seq.getSnapshot();
		expect(second.fragmentIndex).toBe(first.fragmentIndex);
		expect(second.cycle).toBeGreaterThan(first.cycle);
	});

	it('ends in the "ended" phase when looping is disabled', () => {
		const seq = make([frag('a')], { loop: false });
		seq.play();
		seq.update(4.5);
		expect(seq.getSnapshot().phase).toBe('ended');
		expect(seq.getSnapshot().isPlaying).toBe(false);
	});

	it('a large dt advances through multiple fragments without getting stuck', () => {
		const seq = make([frag('a'), frag('b'), frag('c')], { loop: false });
		seq.play();
		seq.update(9);
		expect(seq.getSnapshot().fragmentIndex).toBe(2);
	});

	it('ignores invalid dt values', () => {
		const seq = make([frag('a')]);
		seq.play();
		seq.update(Number.NaN);
		seq.update(-1);
		expect(seq.getSnapshot().totalElapsed).toBe(0);
	});
});

describe('Sequencer (synced)', () => {
	const synced = { syncMode: 'synced', loop: false };

	it('1.2: seeking backward increments the cycle and sets the correct phase', () => {
		const seq = make([frag('a'), frag('b')], synced);
		seq.setSyncTime(4.5);
		const forward = seq.getSnapshot();
		expect(forward.fragmentIndex).toBe(1);
		expect(forward.phase).toBe('build');

		seq.setSyncTime(1.5);
		const back = seq.getSnapshot();
		expect(back.fragmentIndex).toBe(0);
		expect(back.phase).toBe('hold');
		expect(back.cycle).toBeGreaterThan(forward.cycle);
	});

	it('tolerates small timing differences during audio playback (without sudden jumps)', () => {
		const seq = make([frag('a')], synced);
		seq.play();
		seq.update(1);
		const before = seq.getSnapshot();
		seq.setSyncTime(1 + SYNC_TOLERANCE_SECONDS / 2);
		expect(seq.getSnapshot().totalElapsed).toBeCloseTo(before.totalElapsed);

		seq.setSyncTime(3);
		expect(seq.getSnapshot().totalElapsed).toBeCloseTo(3);
	});

	it('1.8: the last fragment reaches "ended" when looping is disabled', () => {
		const seq = make([frag('a')], synced);
		seq.setSyncTime(99);
		expect(seq.getSnapshot().phase).toBe('ended');
	});

	it('1.8: time wraps around when looping is enabled', () => {
		const seq = make([frag('a'), frag('b')], { syncMode: 'synced', loop: true });
		seq.setSyncTime(8 + 1.5);
		const snap = seq.getSnapshot();
		expect(snap.fragmentIndex).toBe(0);
		expect(snap.phase).toBe('hold');
	});

	it('1.8: jumpToFragment notifies subscribers in synced mode', () => {
		const seq = make([frag('a'), frag('b')], synced);
		let last = -1;
		seq.subscribe((s) => (last = s.fragmentIndex));
		seq.jumpToFragment(1);
		expect(last).toBe(1);
	});
});

describe('timeline', () => {
	const fragments = song({
		sequence: [
			{ text: 'a', timing: { ...t } },
			{ text: 'b', timing: { ...t, startAt: 10 } },
			{ text: 'c', timing: { ...t, startAt: 11 } }
		]
	}).fragments;

	it('respects startAt and prevents overlaps', () => {
		const { entries, end } = buildTimeline(fragments);
		expect(entries.map((e) => [e.start, e.end])).toEqual([
			[0, 4],
			[10, 14],
			[14, 18]
		]);
		expect(end).toBe(18);
	});

	it('gaps remain in the "transition" phase with the next fragment', () => {
		const timeline = buildTimeline(fragments);
		const pos = locateInTimeline(timeline, fragments, 6);
		expect(pos).toMatchObject({ index: 1, phase: 'transition', elapsed: 0 });
	});

	it('binary search matches the linear calculation', () => {
		const timeline = buildTimeline(fragments);
		expect(locateInTimeline(timeline, fragments, 10.5)).toMatchObject({ index: 1, phase: 'build' });
		expect(locateInTimeline(timeline, fragments, 12.5)).toMatchObject({
			index: 1,
			phase: 'release'
		});
		expect(locateInTimeline(timeline, fragments, 17.9)).toMatchObject({
			index: 2,
			phase: 'transition'
		});
	});
});
