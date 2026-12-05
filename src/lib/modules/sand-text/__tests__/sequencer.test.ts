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

describe('Sequencer (synced) with an irregular external clock', () => {
	const synced = { syncMode: 'synced', loop: false };
	const long = [frag('a', { hold: 30 })];

	function run(seq: Sequencer, frames: number, audioAt: (frame: number) => number) {
		let bumps = 0;
		let last = seq.getSnapshot().cycle;
		let maxAhead = 0;

		for (let i = 0; i < frames; i++) {
			seq.update(1 / 60);
			const audio = audioAt(i);
			seq.setSyncTime(audio);
			const snap = seq.getSnapshot();

			if (snap.cycle !== last) {
				bumps++;
				last = snap.cycle;
			}

			maxAhead = Math.max(maxAhead, snap.totalElapsed - audio);
		}

		return { bumps, maxAhead };
	}

	it('frozen audio while the state is "playing": no flickering or running ahead', () => {
		const seq = make(long, synced);
		seq.setSyncTime(2);
		seq.play();
		const { bumps, maxAhead } = run(seq, 300, () => 2);
		expect(bumps).toBe(0);
		expect(maxAhead).toBeLessThanOrEqual(0.5 + 1e-6);
	});

	it('when audio resumes, it corrects itself without re-shuffling the text', () => {
		const seq = make(long, synced);
		seq.setSyncTime(2);
		seq.play();
		run(seq, 120, () => 2);
		const before = seq.getSnapshot().cycle;
		seq.setSyncTime(2.05);
		seq.update(1 / 60);
		expect(seq.getSnapshot().cycle).toBe(before);
		expect(seq.getSnapshot().totalElapsed).toBeCloseTo(2.05, 1);
	});

	it('a slow source (timeupdate ~4 Hz) does not cause freezing or stuttering', () => {
		const seq = make(long, synced);
		seq.setSyncTime(0);
		seq.play();
		const { bumps, maxAhead } = run(seq, 600, (f) => Math.floor(f / 60 / 0.25) * 0.25);
		expect(bumps).toBe(0);
		expect(maxAhead).toBeLessThan(0.5);
		expect(seq.getSnapshot().totalElapsed).toBeGreaterThan(9.5);
	});

	it('a small backward jump within the same phase does not re-shuffle', () => {
		const seq = make(long, synced);
		seq.setSyncTime(5);
		const before = seq.getSnapshot().cycle;
		seq.setSyncTime(4.7);
		expect(seq.getSnapshot().cycle).toBe(before);
	});

	it('a large backward jump within the same fragment does re-shuffle', () => {
		const seq = make(long, synced);
		seq.setSyncTime(10);
		const before = seq.getSnapshot().cycle;
		seq.setSyncTime(3);
		expect(seq.getSnapshot().cycle).toBeGreaterThan(before);
	});

	it('switching modes resets the external clock state', () => {
		const seq = make(long, synced);
		seq.setSyncTime(2);
		seq.play();
		seq.setSyncMode('sequential');
		seq.setSyncMode('synced');
		seq.update(1 / 60);
		expect(seq.getSnapshot().totalElapsed).toBeGreaterThan(2);
	});
});
