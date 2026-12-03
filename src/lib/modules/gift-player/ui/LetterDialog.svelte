<script lang="ts">
	import type { GiftLetter } from '../types';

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
	class="mx-auto mt-auto mb-[max(0.75rem,env(safe-area-inset-bottom))] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden rounded-3xl border border-pink-200/30 bg-linear-to-b from-[#261938] to-[#150e22] p-0 text-pink-50 shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-xs sm:my-auto"
>
	<div class="flex items-start justify-between gap-3 border-b border-pink-200/15 px-5 py-4">
		<div class="min-w-0">
			<h2 id={titleId} class="text-base font-semibold text-pink-100 sm:text-lg">{letter.title}</h2>
			{#if letter.subtitle}
				<p class="mt-0.5 text-xs text-purple-200/75">{letter.subtitle}</p>
			{/if}
		</div>

		<button
			type="button"
			onclick={onclose}
			class="min-h-9 shrink-0 cursor-pointer rounded-full border border-pink-200/20 bg-pink-300/10 px-4 py-1.5 text-xs text-pink-100 transition hover:bg-pink-300/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-300"
		>
			Close
		</button>
	</div>

	<div
		class="max-h-[55dvh] space-y-3 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-pink-50/90"
	>
		{#each letter.paragraphs as paragraph, i (i)}
			<p>{paragraph}</p>
		{/each}

		{#if letter.signOff}
			<p class="pt-2 text-right text-xs font-medium text-pink-200 italic">{letter.signOff}</p>
		{/if}
	</div>
</dialog>
