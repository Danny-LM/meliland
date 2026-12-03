<script lang="ts">
	import Envelope from '$lib/components/Envelope.svelte';
	import SandText from '$lib/modules/sand-text/ui/SandText.svelte';
	import { createGiftAudio } from '../audio/giftAudio.svelte';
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

	let syncMode = $derived(config.syncMode ?? 'sequential');
</script>

<main
	class="relative flex h-dvh w-full flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,#2b1644_0%,#150c24_55%,#0c0714_100%)] text-pink-50 select-none"
>
	<div
		class="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-pink-400/15 blur-3xl sm:h-96 sm:w-96"
		aria-hidden="true"
	></div>

	<section class="relative z-10 min-h-0 w-full flex-1">
		{#if audio.hasStarted}
			<SandText
				song={config.song}
				maxParticles={config.maxParticles}
				playing={audio.playing}
				{syncMode}
				currentTime={syncMode === 'synced' ? audio.currentTime : undefined}
			/>
		{:else}
			<p
				class="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center text-sm text-purple-200/60 motion-safe:animate-pulse"
			>
				Press ► to start
			</p>
		{/if}

		<div
			class="fixed top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] z-30 origin-top-right scale-50 sm:top-4 sm:right-4 sm:scale-75"
		>
			<Envelope
				heartColor="#f472b6"
				outlineColor="#e879f9"
				bodyColor="#fce7f3"
				label="Open letter"
				open={isLetterOpen}
				onclick={() => (isLetterOpen = true)}
			/>
		</div>
	</section>

	<footer
		class="relative z-20 flex w-full justify-center px-3 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5"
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
			{isLetterOpen}
			onTogglePlay={audio.toggle}
			onScrub={audio.scrub}
			onCommit={audio.commitScrub}
			onCancelScrub={audio.cancelScrub}
			onStepBack={() => audio.stepBy(-audio.stepSeconds)}
			onStepForward={() => audio.stepBy(audio.stepSeconds)}
			onToggleLetter={() => (isLetterOpen = !isLetterOpen)}
		/>
	</footer>

	<LetterDialog letter={config.letter} open={isLetterOpen} onclose={() => (isLetterOpen = false)} />
</main>
