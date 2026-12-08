<script lang="ts">
	import type { Snippet } from 'svelte';
	import { FLOWERS_COPY } from '../data/copy';
	import { ambientBlades, clickBlades, type Blade } from '../domain/grass';
	import type { GrassGarden } from '../state/grass.svelte';

	interface Props {
		garden: GrassGarden;
		el?: HTMLElement | null;
		children?: Snippet;
	}

	let { garden, el = $bindable(null), children }: Props = $props();

	const ambient = ambientBlades();

	function grow(event: MouseEvent) {
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const x = event.detail === 0 ? Math.random() : (event.clientX - rect.left) / rect.width;
		garden.add(x);
	}
</script>

{#snippet blade(b: Blade, animated: boolean)}
	<i
		class="blade tone-{b.tone}"
		class:growing={animated}
		style:left="{b.x}%"
		style:--h="{b.h}px"
		style:--w="{b.w}px"
		style:--lean="{b.lean}deg"
		style:--delay="{b.delay}ms"
	></i>
{/snippet}

<div
	bind:this={el}
	class="from-meadow-grass to-meadow-grass-dark relative h-24 w-full shrink-0 bg-linear-to-b"
>
	<div class="wind" aria-hidden="true">
		{#each ambient as b, i (i)}
			{@render blade(b, false)}
		{/each}
		{#each garden.clicks as click (click.id)}
			{#each clickBlades(click) as b, i (i)}
				{@render blade(b, click.fresh)}
			{/each}
		{/each}
	</div>

	<button type="button" class="hit" aria-label={FLOWERS_COPY.grassLabel} onclick={grow}></button>

	{@render children?.()}
</div>

<style>
	.wind {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 0;
		transform-origin: 50% 0;
		pointer-events: none;
		animation: wind 7s ease-in-out infinite alternate;
	}

	.blade {
		position: absolute;
		bottom: -4px;
		width: var(--w);
		height: calc(var(--h) + 4px);
		margin-left: calc(var(--w) / -2);
		transform-origin: 50% 100%;
		rotate: var(--lean);
		clip-path: polygon(0% 100%, 34% 38%, 68% 0%, 100% 100%);
	}

	.tone-0 {
		background: var(--color-meadow-grass-light);
	}
	.tone-1 {
		background: var(--color-meadow-grass);
	}
	.tone-2 {
		background: var(--color-meadow-grass-dark);
	}

	.blade.growing {
		animation: blade-grow 0.6s var(--delay) cubic-bezier(0.34, 1.56, 0.64, 1) backwards;
	}

	.hit {
		position: absolute;
		inset: -14px 0 0;
		display: block;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: inherit;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.hit:focus-visible {
		outline: 3px solid var(--color-tulip-light);
		outline-offset: -3px;
	}

	@keyframes blade-grow {
		from {
			scale: 1 0;
		}
		to {
			scale: 1 1;
		}
	}

	@keyframes wind {
		from {
			transform: skewX(-1.6deg);
		}
		to {
			transform: skewX(1.6deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wind,
		.blade.growing {
			animation: none;
		}
	}
</style>
