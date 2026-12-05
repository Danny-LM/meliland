<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';
	import { formatDuration, formatTime } from '../audio/format';
	import type { GiftAudioConfig } from '../types';
	import IconButton from './IconButton.svelte';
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
		liked: boolean;
		isLetterOpen: boolean;
		onTogglePlay: () => void;
		onScrub: (seconds: number) => void;
		onCommit: (seconds: number) => void;
		onCancelScrub?: () => void;
		onRestart: () => void;
		onStepBack: () => void;
		onStepForward: () => void;
		onToggleLike: () => void;
		onOpenLetter: () => void;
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
		liked,
		isLetterOpen,
		onTogglePlay,
		onScrub,
		onCommit,
		onCancelScrub,
		onRestart,
		onStepBack,
		onStepForward,
		onToggleLike,
		onOpenLetter
	}: Props = $props();
</script>

<div
	class="mx-auto grid w-full max-w-350 grid-cols-1 items-center gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] md:gap-6"
>
	<!-- SONG -->
	<div class="flex min-w-0 items-center gap-3">
		<div class="hidden md:block">
			{#if audio.coverImage}
				<img
					src={audio.coverImage}
					alt=""
					class="h-14 w-14 shrink-0 rounded-md object-cover shadow-lg shadow-black/40"
				/>
			{:else}
				<div
					class="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-linear-to-br from-(--gp-purple) to-(--gp-pink) text-(--gp-bg) shadow-lg shadow-black/40"
					aria-hidden="true"
				>
					<Icon name="music-note" size={26} />
				</div>
			{/if}
		</div>

		<div class="min-w-0 flex-1 md:flex-initial">
			<p
				class="truncate text-xl font-bold tracking-tight text-(--gp-text) md:text-sm md:font-semibold"
			>
				{audio.songName}
			</p>
			<p class="truncate text-sm text-(--gp-muted) md:text-xs">{audio.artist}</p>
		</div>

		<IconButton
			label={liked ? 'Quitar de me gusta' : 'Me gusta'}
			pressed={liked}
			onclick={onToggleLike}
			class={liked ? 'text-(--gp-pink)! hover:brightness-110' : ''}
		>
			<Icon name={liked ? 'heart-filled' : 'heart'} size={24} />
		</IconButton>
	</div>

	<!-- CONTROLS -->
	<div class="flex min-w-0 flex-col-reverse gap-2 md:flex-col md:gap-1">
		<div class="flex items-center justify-center gap-1 sm:gap-3">
			<IconButton label="Volver al inicio" onclick={onRestart} disabled={!canSeek}>
				<Icon name="skip-back" size={24} />
			</IconButton>

			<IconButton
				label="Retroceder {stepSeconds} segundos"
				onclick={onStepBack}
				disabled={!canSeek}
			>
				<Icon name="rewind-10" size={28} />
			</IconButton>

			<button
				type="button"
				onclick={onTogglePlay}
				aria-label={playing ? 'Pausar canción' : 'Reproducir canción'}
				aria-busy={buffering}
				class="relative mx-1 flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-full bg-(--gp-pink) text-(--gp-bg) shadow-(--gp-purple)/40 shadow-lg transition hover:scale-105 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--gp-pink) active:scale-95 md:h-12 md:w-12"
			>
				{#if buffering}
					<span
						class="pointer-events-none absolute -inset-1 rounded-full border-2 border-(--gp-text)/80 border-t-transparent motion-safe:animate-spin"
						aria-hidden="true"
					></span>
				{/if}

				<Icon name={playing ? 'pause' : 'play'} size={30} class="md:h-6 md:w-6" />
			</button>

			<IconButton
				label="Adelantar {stepSeconds} segundos"
				onclick={onStepForward}
				disabled={!canSeek}
			>
				<Icon name="forward-10" size={28} />
			</IconButton>

			<span class="h-11 w-11 shrink-0" aria-hidden="true"></span>
		</div>

		<div class="grid grid-cols-2 items-center gap-x-3 md:grid-cols-[auto_minmax(0,1fr)_auto]">
			<div class="col-span-2 md:col-span-1 md:col-start-2 md:row-start-1">
				<Scrubber
					value={currentTime}
					max={duration}
					disabled={!canSeek}
					{onScrub}
					{onCommit}
					onCancel={onCancelScrub}
				/>
			</div>

			<span
				class="row-start-2 text-xs text-(--gp-muted) tabular-nums md:col-start-1 md:row-start-1 md:w-10 md:text-right"
			>
				{formatTime(currentTime)}
			</span>
			<span
				class="col-start-2 row-start-2 text-right text-xs text-(--gp-muted) tabular-nums md:col-start-3 md:row-start-1 md:w-10 md:text-left"
			>
				{formatDuration(duration)}
			</span>
		</div>

		{#if failed}
			<p
				role="alert"
				class="flex items-center justify-center gap-1.5 text-center text-xs text-(--gp-pink)"
			>
				<Icon name="alert-circle" size={16} class="shrink-0" />
				No se pudo cargar la canción. Revisa tu conexión e inténtalo otra vez.
			</p>
		{/if}
	</div>

	<!-- LETTER -->
	<div class="flex md:justify-end">
		<button
			type="button"
			onclick={onOpenLetter}
			aria-haspopup="dialog"
			aria-expanded={isLetterOpen}
			class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold text-(--gp-text) transition hover:border-(--gp-pink)/70 hover:bg-(--gp-purple)/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--gp-pink) active:scale-95 md:w-auto {isLetterOpen
				? 'border-(--gp-pink)/70 bg-(--gp-purple)/25'
				: 'border-(--gp-purple)/60 bg-(--gp-purple)/10'}"
		>
			<Icon name="mail" size={20} class="text-(--gp-pink)" />
			Abrir carta
		</button>
	</div>
</div>
