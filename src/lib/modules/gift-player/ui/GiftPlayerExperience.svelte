<script lang="ts">
	import SandText from '$lib/modules/sand-text/ui/SandText.svelte';
	import type { SyncMode } from '$lib/modules/sand-text';
	import { globalAudio } from '$lib/state/audio.svelte';
	import Envelope from '$lib/components/Envelope.svelte';
	import { createGiftAudioController } from '../audio/giftAudioBridge.svelte';
	import type { GiftSongConfig } from '../types';
	import GiftPlayerBar from './GiftPlayerBar.svelte';

	interface Props {
		config: GiftSongConfig;
	}

	let { config }: Props = $props();

	let audioEl: HTMLAudioElement | undefined = $state();
	/** Se activa en el primer play y permanece montado para no perder progreso ni reiniciar de golpe. */
	let hasStarted = $state(false);
	let isLetterOpen = $state(false);

	const audioController = createGiftAudioController({
		audioConfig: config.audio,
		initialSyncMode: config.syncMode ?? 'sequential',
		get audioElement() {
			return audioEl ?? null;
		}
	});

	audioController.attachLifecycle();

	let activeSyncMode = $derived<SyncMode>(audioController.syncMode);

	function handleTogglePlay() {
		if (!hasStarted && !audioController.playing) {
			hasStarted = true;
		}
		audioController.selectOrToggle();
	}

	function handleStepBack() {
		audioController.seekTo(audioController.currentTime - 10);
	}

	function handleStepForward() {
		audioController.seekTo(audioController.currentTime + 10);
	}

	function handleToggleLetter() {
		isLetterOpen = !isLetterOpen;
	}

	function handleCloseLetter() {
		isLetterOpen = false;
	}
</script>

<!-- Elemento de audio local enlazado a globalAudio -->
<audio
	bind:this={audioEl}
	preload="metadata"
	onplay={() => {
		hasStarted = true;
		globalAudio.isPlaying = true;
	}}
	onpause={() => {
		globalAudio.isPlaying = false;
	}}
	onended={() => {
		globalAudio.isPlaying = false;
		audioController.seekTo(0);
	}}
></audio>

<main
	class="relative flex h-dvh w-full flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,_#2b1644_0%,_#150c24_55%,_#0c0714_100%)] text-pink-50 select-none"
>
	<!-- Resplandor ambiental sutil rosa pastel y morado -->
	<div
		class="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-pink-400/15 blur-3xl sm:h-96 sm:w-96"
		aria-hidden="true"
	></div>

	<!-- Centro: vacío/limpio antes del primer play; canvas montado desde el primer play -->
	<section class="relative z-10 min-h-0 w-full flex-1">
		{#if hasStarted}
			<SandText
				song={config.song as never}
				playing={audioController.playing}
				syncMode={activeSyncMode}
				currentTime={activeSyncMode === 'synced' ? audioController.currentTime : undefined}
			/>
		{/if}

		<!-- Sobre interactivo en esquina discreta para abrir la carta -->
		<div class="fixed top-4 right-4 z-30 origin-top-right scale-65 sm:top-6 sm:right-6 sm:scale-75">
            <Envelope
                heartColor="#f472b6"
                outlineColor="#e879f9"
                bodyColor="#fce7f3"
                onclick={handleToggleLetter}
            />
		</div>
	</section>

	<!-- Reproductor inferior visible desde el inicio (en pausa) -->
	<footer class="relative z-20 flex w-full justify-center px-3 pt-1 pb-3 sm:px-6 sm:pb-5">
		<GiftPlayerBar
			audio={config.audio}
			playing={audioController.playing}
			currentTime={audioController.currentTime}
			duration={audioController.duration}
			{isLetterOpen}
			onTogglePlay={handleTogglePlay}
			onSeek={(sec) => audioController.seekTo(sec)}
			onSeekStart={() => audioController.setSeeking(true)}
			onSeekEnd={() => audioController.setSeeking(false)}
			onStepBack={handleStepBack}
			onStepForward={handleStepForward}
			onToggleLetter={handleToggleLetter}
		/>
	</footer>

	<!-- Carta / significado desplegada al abrir el sobre o el botón -->
	{#if isLetterOpen}
		<div
			class="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-xs sm:items-center sm:p-6"
			role="dialog"
			aria-modal="true"
			aria-label={config.letter.title}
			onclick={(e) => {
				if (e.target === e.currentTarget) handleCloseLetter();
			}}
		>
			<div
				class="w-full max-w-lg overflow-hidden rounded-3xl border border-pink-200/30 bg-gradient-to-b from-[#261938] to-[#150e22] text-pink-50 shadow-2xl"
			>
				<div class="flex items-start justify-between gap-3 border-b border-pink-200/15 px-5 py-4">
					<div class="min-w-0">
						<h2 class="text-base font-semibold text-pink-100 sm:text-lg">
							{config.letter.title}
						</h2>
						{#if config.letter.subtitle}
							<p class="mt-0.5 text-xs text-purple-200/75">
								{config.letter.subtitle}
							</p>
						{/if}
					</div>

					<button
						type="button"
						onclick={handleCloseLetter}
						class="shrink-0 cursor-pointer rounded-full border border-pink-200/20 bg-pink-300/10 px-3 py-1 text-xs text-pink-100 transition hover:bg-pink-300/20"
					>
						Cerrar
					</button>
				</div>

				<div
					class="max-h-[55dvh] space-y-3 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-pink-50/90"
				>
					{#each config.letter.paragraphs as paragraph}
						<p>{paragraph}</p>
					{/each}

					{#if config.letter.signOff}
						<p class="pt-2 text-right text-xs font-medium text-pink-200 italic">
							{config.letter.signOff}
						</p>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</main>
