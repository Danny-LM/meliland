<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';
	import SandText from '$lib/modules/sand-text/ui/SandText.svelte';
	import { createGiftAudio } from '../audio/giftAudio.svelte';
	import { createLiked } from '../audio/liked.svelte';
	import type { GiftSongConfig } from '../types';
	import GiftPlayerBar from './GiftPlayerBar.svelte';
	import LetterDialog from './LetterDialog.svelte';

	interface Props {
		config: GiftSongConfig;
		persistOnLeave?: boolean;
	}

	let { config, persistOnLeave }: Props = $props();

	let isLetterOpen = $state(false);

	const audio = createGiftAudio({
		audio: () => config.audio,
		loop: () => config.loop ?? false,
		persistOnLeave: () => persistOnLeave ?? config.persistOnLeave ?? false
	});

	const like = createLiked(() => config.id);

	let audioFailed = $derived(audio.failed);
	let syncMode = $derived(audioFailed ? 'sequential' : (config.syncMode ?? 'sequential'));
	let sandPlaying = $derived(audio.playing || audioFailed);
</script>

<main
	class="gift-player relative flex h-dvh w-full flex-col overflow-hidden overscroll-none bg-(--gp-bg) text-(--gp-text) select-none"
>
	<section
		class="relative z-10 m-2 min-h-0 flex-1 overflow-hidden rounded-2xl border border-(--gp-purple)/30 bg-linear-to-b from-(--gp-stage-top) via-(--gp-stage-mid) to-(--gp-bg) md:m-3"
	>
		{#if audio.hasStarted}
			<SandText
				song={config.song}
				maxParticles={config.maxParticles}
				playing={sandPlaying}
				{syncMode}
				currentTime={syncMode === 'synced' ? audio.currentTime : undefined}
			/>
		{:else}
			<p
				class="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-6 text-center text-sm text-(--gp-muted) motion-safe:animate-pulse"
			>
				Press
				<span
					class="inline-flex h-7 w-7 items-center justify-center rounded-full bg-(--gp-pink) text-(--gp-bg)"
					aria-label="play"
				>
					<Icon name="play" size={16} />
				</span>
				to start
			</p>
		{/if}
	</section>

	<footer
		class="relative z-20 w-full border-t border-(--gp-purple)/30 bg-(--gp-bg) px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6"
	>
		<GiftPlayerBar
			audio={config.audio}
			playing={audio.playing}
			buffering={audio.buffering}
			failed={audio.failed}
			currentTime={audio.currentTime}
			duration={audio.duration}
			canSeek={audio.canSeek}
			stepSeconds={audio.stepSeconds}
			liked={like.liked}
			{isLetterOpen}
			onTogglePlay={audio.toggle}
			onScrub={audio.scrub}
			onCommit={audio.commitScrub}
			onCancelScrub={audio.cancelScrub}
			onRestart={() => audio.seekTo(0)}
			onStepBack={() => audio.stepBy(-audio.stepSeconds)}
			onStepForward={() => audio.stepBy(audio.stepSeconds)}
			onToggleLike={like.toggle}
			onOpenLetter={() => (isLetterOpen = true)}
		/>
	</footer>

	<LetterDialog letter={config.letter} open={isLetterOpen} onclose={() => (isLetterOpen = false)} />
</main>

<style>
	.gift-player {
		--gp-bg: #09090b;
		--gp-surface: #131218;
		--gp-pink: #ffb6d9;
		--gp-purple: #683287;
		--gp-text: #ffffff;
		--gp-muted: #b7a9c2;
		--gp-track: #4a3a57;
		--gp-stage-top: #381e49;
		--gp-stage-mid: #1b1023;
	}
</style>
