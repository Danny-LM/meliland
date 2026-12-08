<script lang="ts">
	import { FLOWERS_COPY } from '../data/copy';
	import { miniPlacement } from '../domain/placement';
	import { prefersReducedMotion } from 'svelte/motion';
	import { createPoker } from './poker';
	import TulipGlyph from './TulipGlyph.svelte';

	let { index }: { index: number } = $props();

	const p = $derived(miniPlacement(index));

	let pokeLayer = $state<HTMLElement | null>(null);

	const poker = createPoker({
		layer: () => pokeLayer,
		amplitudeDeg: 16,
		durationMs: 620,
		reducedMotion: () => prefersReducedMotion.current
	});

	$effect(() => () => poker.destroy());
</script>

<div
	class="mini"
	style:left="{p.left}%"
	style:bottom="{p.bottom}px"
	style:z-index={p.z}
	style:--mini-scale={p.scale}
	style:--grow-delay="{p.growDelay}s"
	style:--sway-delay="{p.swayDelay}s"
	style:--sway-duration="{p.swayDuration}s"
>
	<button
		type="button"
		class="clip"
		aria-label={FLOWERS_COPY.miniLabel(index + 1)}
		onclick={(e) => poker.hit(e)}
	>
		<span class="layer poke" bind:this={pokeLayer}>
			<span class="layer grow">
				<span class="layer sway">
					<TulipGlyph class="block h-full w-full" />
				</span>
			</span>
		</span>
	</button>

	<svg class="tuft" viewBox="0 0 44 18" aria-hidden="true" focusable="false">
		<path class="fill-meadow-grass-dark" d="M3 18 Q4 9 1 3 Q9 8 12 18Z" />
		<path class="fill-meadow-grass" d="M9 18 Q10 6 8 0 Q16 6 17 18Z" />
		<path class="fill-meadow-grass-light" d="M16 18 Q19 8 18 2 Q25 8 24 18Z" />
		<path class="fill-meadow-grass-dark" d="M22 18 Q27 9 29 3 Q32 10 30 18Z" />
		<path class="fill-meadow-grass" d="M28 18 Q34 7 37 1 Q39 9 35 18Z" />
		<path class="fill-meadow-grass-light" d="M34 18 Q39 11 43 6 Q43 12 41 18Z" />
	</svg>
</div>

<style>
	.mini {
		position: absolute;
		width: 25px;
		height: 48px;
		scale: var(--mini-scale);
		transform-origin: 50% 100%;
		pointer-events: none;
	}

	@media (min-width: 640px) {
		.mini {
			width: 29px;
			height: 56px;
		}
	}

	.clip {
		position: absolute;
		inset: 0;
		display: block;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: inherit;
		pointer-events: auto;
		clip-path: inset(-80px -40px 0 -40px);
		-webkit-tap-highlight-color: transparent;
	}

	.clip::after {
		content: '';
		position: absolute;
		inset: -6px -10px 0;
	}

	.clip:focus-visible {
		outline: 2px solid var(--color-tulip-gold);
		outline-offset: 2px;
		border-radius: 4px;
	}

	.layer {
		display: block;
		width: 100%;
		height: 100%;
		transform-origin: 50% 100%;
		pointer-events: none;
	}

	.grow {
		animation: sprout 0.95s var(--grow-delay) cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}

	.sway {
		animation: sway var(--sway-duration) var(--sway-delay) ease-in-out infinite alternate;
	}

	.tuft {
		position: absolute;
		left: 50%;
		bottom: -3px;
		width: 44px;
		height: 18px;
		translate: -50% 0;
		transform-origin: 50% 100%;
		pointer-events: none;
		animation: tuft-in 0.5s calc(var(--grow-delay) - 0.1s) ease-out both;
	}

	@keyframes sprout {
		from {
			scale: 0.45 0.05;
			translate: 0 14px;
		}
		to {
			scale: 1 1;
			translate: 0 0;
		}
	}

	@keyframes tuft-in {
		from {
			scale: 1 0;
		}
		to {
			scale: 1 1;
		}
	}

	@keyframes sway {
		from {
			rotate: -4deg;
		}
		to {
			rotate: 4deg;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.grow,
		.sway,
		.tuft {
			animation: none;
		}
	}
</style>
