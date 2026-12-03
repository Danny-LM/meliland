<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';
	import { hasIcon } from '$lib/modules/icons';

	interface Props {
		name: string;
		glyph: string;
		size?: number;
		class?: string;
	}

	let { name, glyph, size = 20, class: className = '' }: Props = $props();
</script>

{#if hasIcon(name)}
	<Icon {name} {size} class={className} />
{:else}
	<span class="leading-none font-bold {className}" aria-hidden="true">{glyph}</span>
{/if}
