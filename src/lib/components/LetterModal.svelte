<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { fade, fly } from 'svelte/transition';
	import Icon from '$lib/components/ui/Icon.svelte';
	import type { Letter } from '$lib/types';
	import { formatFullDate } from '$lib/utils/dateFormatter';

	interface Props {
		letter: Letter;
		onClose: () => void;
	}

	let { letter, onClose }: Props = $props();

	const titleId = $props.id();

	let dialog = $state<HTMLElement | null>(null);

	const FOCUSABLE =
		'a[href], button:not([disabled]):not([tabindex="-1"]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

	$effect(() => {
		const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		dialog?.focus();

		return () => opener?.focus?.();
	});

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onClose();
			return;
		}

		if (event.key === 'Tab' && dialog) {
			const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];

			if (items.length === 0) {
				event.preventDefault();
				return;
			}

			const first = items[0];
			const last = items[items.length - 1];
			const active = document.activeElement;

			if (event.shiftKey && (active === first || active === dialog)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div
	class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
	transition:fade={{ duration: 300 }}
>
	<button
		type="button"
		class="absolute inset-0 h-full w-full cursor-pointer border-none bg-transparent"
		aria-label="Cerrar carta"
		tabindex="-1"
		onclick={onClose}
	></button>

	<div
		bind:this={dialog}
		role="dialog"
		aria-modal="true"
		aria-labelledby={titleId}
		tabindex="-1"
		class="paper bg-paper relative flex h-[85dvh] w-full max-w-lg flex-col rounded-sm border border-paper-edge p-6 outline-none md:p-8"
		in:fly={{ y: 150, duration: 600, easing: cubicOut }}
		out:fade={{ duration: 200 }}
	>
		<button
			type="button"
			onclick={onClose}
			aria-label="Cerrar carta"
			class="absolute top-4 right-4 z-10 cursor-pointer rounded-sm p-2 text-paper-muted transition-colors hover:text-paper-title focus-visible:text-paper-title focus-visible:outline-2 focus-visible:outline-paper-muted"
		>
			<Icon name="close" size={24} />
		</button>

		<div class="shrink-0 border-b border-paper-line pb-4 text-center">
			<h2 id={titleId} class="mb-1 font-serif text-2xl font-bold text-paper-title md:text-3xl">
				{letter.title}
			</h2>
			<p class="text-sm tracking-widest text-paper-muted uppercase">
				{formatFullDate(letter.date)}
			</p>
		</div>

		<div class="paper-scroll mt-5 flex-1 overflow-y-auto pr-3">
			<div
				class="flex max-w-none flex-col gap-4 font-serif text-base leading-relaxed text-paper-ink md:text-lg"
			>
				{#each letter.content as block, i (i)}
					{#if block.type === 'text'}
						<p class="m-0 whitespace-pre-wrap">{block.text}</p>
					{:else if block.type === 'image'}
						<div
							class="flex w-full"
							class:justify-start={block.align === 'left'}
							class:justify-center={!block.align || block.align === 'center'}
							class:justify-end={block.align === 'right'}
						>
							<img
								src={block.src}
								alt={block.alt || 'Imagen adjunta'}
								class="border-paper-frame max-h-64 rounded-sm border-4 object-cover shadow-sm sepia-20 transition-all duration-500 hover:sepia-0"
							/>
						</div>
					{:else if block.type === 'heading'}
						<h3 class="mt-4 mb-0 font-serif text-lg font-bold text-paper-title md:text-xl">
							{block.text}
						</h3>
					{:else if block.type === 'video'}
						<div
							class="flex w-full"
							class:justify-start={block.align === 'left'}
							class:justify-center={!block.align || block.align === 'center'}
							class:justify-end={block.align === 'right'}
						>
							<video
								src={block.src}
								controls
								class="border-paper-frame max-h-64 rounded-sm border-4 object-cover shadow-sm"
								><track kind="captions" /></video
							>
						</div>
					{/if}
				{/each}
			</div>
		</div>

		<div class="mt-5 shrink-0 border-t border-paper-line pt-4 text-center">
			<button
				type="button"
				onclick={onClose}
				class="cursor-pointer rounded-sm border border-paper-muted px-6 py-2 font-serif text-paper-title italic transition-colors hover:bg-paper-hover focus-visible:bg-paper-hover"
			>
				Guardar :D
			</button>
		</div>
	</div>
</div>

<style>
	.paper {
		box-shadow:
			inset 0 0 40px rgb(139 115 85 / 0.1),
			0 25px 50px -12px rgb(0 0 0 / 0.5);
	}

	.paper-scroll {
		scrollbar-width: thin;
		scrollbar-color: var(--color-paper-line) transparent;
	}
	.paper-scroll:focus-visible {
		outline: 2px solid var(--color-paper-line-strong);
		outline-offset: 4px;
		border-radius: 2px;
	}
	.paper-scroll::-webkit-scrollbar {
		width: 6px;
	}
	.paper-scroll::-webkit-scrollbar-track {
		background: transparent;
	}
	.paper-scroll::-webkit-scrollbar-thumb {
		background-color: var(--color-paper-line);
		border-radius: 10px;
	}
	.paper-scroll::-webkit-scrollbar-thumb:hover {
		background-color: var(--color-paper-line-strong);
	}
</style>
