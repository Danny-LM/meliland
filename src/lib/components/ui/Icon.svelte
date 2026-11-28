<script lang="ts">
	import type { IconDefinition } from '$lib/modules/icons';

	interface Props {
		icon: IconDefinition;
		size?: number;
	}

	let { icon, size = 18 }: Props = $props();
</script>

{#if icon.body}
	<svg
		class="shrink-0"
		viewBox={icon.viewBox}
		width={size}
		height={size}
		fill="currentColor"
		aria-hidden="true"
	>
		{@html icon.body}
	</svg>
{:else}
	<span
		class="shrink-0 rounded-xs bg-current"
		style:width={`${size * 0.75}px`}
		style:height={`${size * 0.75}px`}
		aria-hidden="true"
	></span>
{/if}
