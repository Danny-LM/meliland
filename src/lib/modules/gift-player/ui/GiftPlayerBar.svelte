<script lang="ts">
	import { formatTime } from '../audio/format';
	import type { GiftAudioConfig } from '../types';
	import PlayerIcon from './PlayerIcon.svelte';
	import Scrubber from './Scrubber.svelte';

	interface Props {
		audio: GiftAudioConfig;
		playing: boolean;
		buffering?: boolean;
		failed?: boolean;
		currentTime: number;
		duration: number;
		canSeek: boolean;
		stepSeconds?: number;
		isLetterOpen: boolean;
		onTogglePlay: () => void;
		onScrub: (seconds: number) => void;
		onCommit: (seconds: number) => void;
		onCancelScrub?: () => void;
		onStepBack: () => void;
		onStepForward: () => void;
		onToggleLetter: () => void;
	}

	let {
		audio,
		playing,
		buffering = false,
		failed = false,
		currentTime,
		duration,
		canSeek,
		stepSeconds = 10,
		isLetterOpen,
		onTogglePlay,
		onScrub,
		onCommit,
		onCancelScrub,
		onStepBack,
		onStepForward,
		onToggleLetter
	}: Props = $props();

	const focusRing =
		'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-300';
</script>

<div
	class="w-full max-w-xl rounded-3xl border border-pink-300/20 bg-[#171122]/85 p-3.5 text-pink-50 shadow-2xl shadow-purple-950/50 backdrop-blur-xl sm:p-4"
>
	<div class="flex items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-3">
			{#if audio.coverImage}
				<img
					src={audio.coverImage}
					alt=""
					class="h-11 w-11 shrink-0 rounded-2xl border border-pink-300/25 object-cover"
				/>
			{:else}
				<div
					class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-pink-300/25 bg-linear-to-br from-pink-400/25 via-fuchsia-400/20 to-purple-500/30 text-sm font-semibold text-pink-200 shadow-inner"
					aria-hidden="true"
				>
					♪
				</div>
			{/if}

			<div class="min-w-0">
				<p class="truncate text-sm font-semibold tracking-tight text-pink-50 sm:text-base">
					{audio.songName}
				</p>
				<p class="truncate text-xs text-purple-200/75">{audio.artist}</p>
			</div>
		</div>

		<button
			type="button"
			onclick={onToggleLetter}
			aria-haspopup="dialog"
			aria-expanded={isLetterOpen}
			class="min-h-9 shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all active:scale-95 {focusRing} {isLetterOpen
				? 'border-pink-300/50 bg-pink-300/20 text-pink-100 shadow-sm shadow-pink-500/20'
				: 'border-purple-300/25 bg-purple-400/10 text-purple-100 hover:border-pink-300/40 hover:bg-pink-400/15'}"
		>
			{isLetterOpen ? 'Close letter' : 'Open letter'}
		</button>
	</div>

	<div class="mt-2 flex items-center gap-2.5">
		<span class="w-10 text-right text-[11px] text-purple-200/70 tabular-nums">
			{formatTime(currentTime)}
		</span>

		<div class="flex-1">
			<Scrubber
				value={currentTime}
				max={duration}
				disabled={!canSeek}
				{onScrub}
				{onCommit}
				onCancel={onCancelScrub}
			/>
		</div>

		<span class="w-10 text-[11px] text-purple-200/70 tabular-nums">{formatTime(duration)}</span>
	</div>

	{#if failed}
		<p role="alert" class="mt-1 text-center text-xs text-rose-300">
			The song couldn't be loaded. Check your connection and try again
		</p>
	{/if}

	<div class="mt-1.5 flex items-center justify-center gap-5">
		<button
			type="button"
			onclick={onStepBack}
			disabled={!canSeek}
			aria-label="Skip back {stepSeconds} seconds"
			class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-purple-200/80 transition hover:bg-purple-400/15 hover:text-pink-100 active:scale-90 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent {focusRing}"
		>
			<PlayerIcon name="back" glyph="«10" size={18} class="text-xs tracking-tighter" />
		</button>

		<button
			type="button"
			onclick={onTogglePlay}
			aria-label={playing ? 'Pause song' : 'Play song'}
			aria-busy={buffering}
			class="relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-linear-to-tr from-pink-400 to-purple-400 text-[#160f24] shadow-lg shadow-pink-500/25 transition hover:brightness-105 active:scale-95 {focusRing}"
		>
			{#if buffering}
				<span
					class="pointer-events-none absolute inset-0 rounded-full border-2 border-white/80 border-t-transparent motion-safe:animate-spin"
					aria-hidden="true"
				></span>
			{/if}

			{#if playing}
				<PlayerIcon name="pause" glyph="❚❚" size={22} class="text-sm" />
			{:else}
				<PlayerIcon name="play" glyph="►" size={22} class="translate-x-0.5 text-sm" />
			{/if}
		</button>

		<button
			type="button"
			onclick={onStepForward}
			disabled={!canSeek}
			aria-label="Skip forward {stepSeconds} seconds"
			class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-purple-200/80 transition hover:bg-purple-400/15 hover:text-pink-100 active:scale-90 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent {focusRing}"
		>
			<PlayerIcon name="forward" glyph="10»" size={18} class="text-xs tracking-tighter" />
		</button>
	</div>
</div>
