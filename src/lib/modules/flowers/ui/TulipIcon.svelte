<script lang="ts">
	import TulipGlyph from './TulipGlyph.svelte';

	let { class: className = 'h-12', animated = true }: { class?: string; animated?: boolean } =
		$props();
</script>

<span class="inline-block aspect-25/48 origin-bottom {className}" class:sway={animated}>
	<TulipGlyph class="h-full w-full" />
</span>

<style>
	.sway {
		animation: sway 3s ease-in-out infinite alternate;
	}

	@keyframes sway {
		from {
			rotate: -5deg;
		}
		to {
			rotate: 5deg;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sway {
			animation: none;
		}
	}
</style>
