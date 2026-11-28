<script lang="ts">
	// TODO(icons): Descomentar cuando los SVGs (play, pause, back, forward) estén en assets/icons/
	// import { getIcon } from '$lib/modules/icons';
	// import Icon from '$lib/components/Icon.svelte'; // Ajusta la ruta si tu Icon.svelte vive en otra carpeta
	import type { GiftAudioConfig } from '../types';

	interface Props {
		audio: GiftAudioConfig;
		playing: boolean;
		currentTime: number;
		duration: number;
		isLetterOpen: boolean;
		onTogglePlay: () => void;
		onSeek: (seconds: number) => void;
		onSeekStart?: () => void;
		onSeekEnd?: () => void;
		onStepBack?: () => void;
		onStepForward?: () => void;
		onToggleLetter: () => void;
	}

	let {
		audio,
		playing,
		currentTime,
		duration,
		isLetterOpen,
		onTogglePlay,
		onSeek,
		onSeekStart,
		onSeekEnd,
		onStepBack,
		onStepForward,
		onToggleLetter
	}: Props = $props();

	// TODO(icons): Descomentar cuando acomodes tus SVGs en Figma
	// const backIcon = getIcon('back');
	// const forwardIcon = getIcon('forward');
	// const playIcon = getIcon('play');
	// const pauseIcon = getIcon('pause');

	let progressPercent = $derived(
		duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
	);

	function formatTime(seconds: number): string {
		if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
		const mins = Math.floor(seconds / 60);
		const secs = Math.floor(seconds % 60);
		return `${mins}:${String(secs).padStart(2, '0')}`;
	}

	function handleRangeInput(e: Event) {
		const target = e.currentTarget as HTMLInputElement;
		onSeek(Number(target.value));
	}
</script>

<div
	class="w-full max-w-xl rounded-3xl border border-pink-300/20 bg-[#171122]/85 p-3.5 text-pink-50 shadow-2xl shadow-purple-950/50 backdrop-blur-xl sm:p-4"
>
	<!-- Fila superior: info de canción + botón carta -->
	<div class="flex items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-3">
			<div
				class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-pink-300/25 bg-gradient-to-br from-pink-400/25 via-fuchsia-400/20 to-purple-500/30 text-sm font-semibold text-pink-200 shadow-inner"
				aria-hidden="true"
			>
				♪
			</div>

			<div class="min-w-0">
				<p class="truncate text-sm font-semibold tracking-tight text-pink-50 sm:text-base">
					{audio.songName}
				</p>
				<p class="truncate text-xs text-purple-200/75">
					{audio.artist}
				</p>
			</div>
		</div>

		<button
			type="button"
			onclick={onToggleLetter}
			aria-expanded={isLetterOpen}
			class="shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all active:scale-95 {isLetterOpen
				? 'border-pink-300/50 bg-pink-300/20 text-pink-100 shadow-sm shadow-pink-500/20'
				: 'border-purple-300/25 bg-purple-400/10 text-purple-100 hover:border-pink-300/40 hover:bg-pink-400/15'}"
		>
			{isLetterOpen ? 'Cerrar carta' : 'Abrir carta'}
		</button>
	</div>

	<!-- Barra de progreso -->
	<div class="mt-3 flex items-center gap-2.5">
		<span class="w-9 text-right text-[11px] text-purple-200/70 tabular-nums">
			{formatTime(currentTime)}
		</span>

		<div class="relative flex flex-1 items-center">
			<input
				type="range"
				min="0"
				max={duration > 0 ? duration : 100}
				step="0.05"
				value={currentTime}
				aria-label="Progreso de la canción"
				onpointerdown={() => onSeekStart?.()}
				onpointerup={() => onSeekEnd?.()}
				onchange={() => onSeekEnd?.()}
				oninput={handleRangeInput}
				style="--progress: {progressPercent}%"
				class="gift-scrubber h-1.5 w-full cursor-pointer appearance-none rounded-full bg-purple-300/20 outline-none"
			/>
		</div>

		<span class="w-9 text-[11px] text-purple-200/70 tabular-nums">
			{formatTime(duration)}
		</span>
	</div>

	<!-- Controles centrales: back / play-pause / forward -->
	<div class="mt-2.5 flex items-center justify-center gap-5">
		<button
			type="button"
			onclick={() => onStepBack?.()}
			aria-label="Retroceder 10 segundos"
			class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-purple-200/80 transition hover:bg-purple-400/15 hover:text-pink-100 active:scale-90"
		>
			<!-- TODO(icons): reemplazar placeholder por <Icon icon={backIcon} size={18} /> -->
			<!-- {#if backIcon}<Icon icon={backIcon} size={18} />{/if} -->
			<span class="text-xs font-semibold tracking-tighter" aria-hidden="true">«10</span>
		</button>

		<button
			type="button"
			onclick={onTogglePlay}
			aria-label={playing ? 'Pausar canción' : 'Reproducir canción'}
			class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-gradient-to-tr from-pink-400 to-purple-400 text-[#160f24] shadow-lg shadow-pink-500/25 transition hover:brightness-105 active:scale-95"
		>
			{#if playing}
				<!-- TODO(icons): reemplazar placeholder por <Icon icon={pauseIcon} size={20} /> -->
				<!-- {#if pauseIcon}<Icon icon={pauseIcon} size={20} />{/if} -->
				<span class="text-sm font-bold" aria-hidden="true">❚❚</span>
			{:else}
				<!-- TODO(icons): reemplazar placeholder por <Icon icon={playIcon} size={20} /> -->
				<!-- {#if playIcon}<Icon icon={playIcon} size={20} />{/if} -->
				<span class="translate-x-0.5 text-sm font-bold" aria-hidden="true">►</span>
			{/if}
		</button>

		<button
			type="button"
			onclick={() => onStepForward?.()}
			aria-label="Adelantar 10 segundos"
			class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-purple-200/80 transition hover:bg-purple-400/15 hover:text-pink-100 active:scale-90"
		>
			<!-- TODO(icons): reemplazar placeholder por <Icon icon={forwardIcon} size={18} /> -->
			<!-- {#if forwardIcon}<Icon icon={forwardIcon} size={18} />{/if} -->
			<span class="text-xs font-semibold tracking-tighter" aria-hidden="true">10»</span>
		</button>
	</div>
</div>

<style>
	.gift-scrubber {
		background: linear-gradient(
			to right,
			#f9a8d4 0%,
			#c084fc var(--progress),
			rgba(216, 180, 254, 0.2) var(--progress),
			rgba(216, 180, 254, 0.2) 100%
		);
	}

	.gift-scrubber::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 12px;
		height: 12px;
		border-radius: 9999px;
		background: #fdf2f8;
		box-shadow: 0 0 0 3px rgba(244, 114, 182, 0.35);
	}

	.gift-scrubber::-moz-range-thumb {
		width: 12px;
		height: 12px;
		border: none;
		border-radius: 9999px;
		background: #fdf2f8;
		box-shadow: 0 0 0 3px rgba(244, 114, 182, 0.35);
	}
</style>
