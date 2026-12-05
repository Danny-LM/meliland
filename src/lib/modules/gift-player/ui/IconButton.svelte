<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		onclick: () => void;
		disabled?: boolean;
		pressed?: boolean;
		class?: string;
		children: Snippet;
	}

	let {
		label,
		onclick,
		disabled = false,
		pressed,
		class: className = '',
		children
	}: Props = $props();
</script>

<button
	type="button"
	{onclick}
	{disabled}
	aria-label={label}
	aria-pressed={pressed}
	class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--gp-muted) transition hover:text-(--gp-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--gp-pink) active:scale-90 disabled:cursor-default disabled:opacity-40 disabled:hover:text-(--gp-muted) disabled:active:scale-100 {className}"
>
	{@render children()}
</button>
