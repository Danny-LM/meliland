<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';
	import type { GiftLetter } from '../types';
	import IconButton from './IconButton.svelte';

	interface Props {
		letter: GiftLetter;
		open: boolean;
		onclose: () => void;
	}

	let { letter, open, onclose }: Props = $props();

	const uid = $props.id();
	const titleId = `${uid}-title`;

	let dialog: HTMLDialogElement | undefined = $state();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	aria-labelledby={titleId}
	{onclose}
	onclick={(e) => {
		if (e.target === e.currentTarget) onclose();
	}}
	class="letter-dialog mx-auto mt-auto mb-[max(0.75rem,env(safe-area-inset-bottom))] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden rounded-2xl border border-(--gp-purple)/60 bg-(--gp-surface) p-0 text-(--gp-text) shadow-2xl shadow-black/60 backdrop:bg-black/70 backdrop:backdrop-blur-xs sm:my-auto"
>
	<div class="h-1 bg-linear-to-r from-(--gp-purple) to-(--gp-pink)" aria-hidden="true"></div>

	<div class="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
		<div class="flex min-w-0 items-start gap-3">
			<span
				class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--gp-pink) text-(--gp-bg)"
				aria-hidden="true"
			>
				<Icon name="mail" size={20} />
			</span>
			<div class="min-w-0">
				<h2 id={titleId} class="text-lg leading-tight font-bold text-(--gp-text)">
					{letter.title}
				</h2>
				{#if letter.subtitle}
					<p class="mt-1 text-sm text-(--gp-muted)">{letter.subtitle}</p>
				{/if}
			</div>
		</div>

		<IconButton label="Close letter" onclick={onclose} class="-mt-1 -mr-2">
			<Icon name="close" size={22} />
		</IconButton>
	</div>

	<div
		class="max-h-[55dvh] space-y-3 overflow-y-auto px-5 pt-1 pb-5 text-[15px] leading-relaxed text-(--gp-text)/90"
	>
		{#each letter.paragraphs as paragraph, i (i)}
			<p>{paragraph}</p>
		{/each}

		{#if letter.signOff}
			<p class="pt-2 text-right text-sm font-semibold text-(--gp-pink) italic">
				{letter.signOff}
			</p>
		{/if}
	</div>
</dialog>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.letter-dialog[open] {
			animation: letter-in 180ms ease-out;
		}
		.letter-dialog[open]::backdrop {
			animation: letter-fade 180ms ease-out;
		}
	}

	@keyframes letter-in {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}

	@keyframes letter-fade {
		from {
			opacity: 0;
		}
	}
</style>
