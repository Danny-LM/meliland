<script lang="ts">
	import { asset } from '$app/paths';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import Envelope from '$lib/components/Envelope.svelte';
	import LetterModal from '$lib/components/LetterModal.svelte';
	import type { Letter } from '$lib/types';
	import {
		MONTHSARY_DAY,
		REPLAY_INTRO,
		SCENE_TIMING,
		START_DATE,
		type SceneTiming
	} from '../config';
	import { FLOWERS_COPY } from '../data/copy';
	import { FLOWER_LETTER } from '../data/letter';
	import { monthsElapsed } from '../domain/months';
	import { createGrassGarden } from '../state/grass.svelte';
	import { createFlowerScene } from '../state/scene.svelte';
	import Grass from './Grass.svelte';
	import Seed from './Seed.svelte';
	import Tulip from './Tulip.svelte';
	import TulipMini from './TulipMini.svelte';

	interface Props {
		backHref: string;
		backLabel?: string;
		letter?: Letter;
		minis?: number;
		replayIntro?: boolean;
		timing?: SceneTiming;
	}

	let {
		backHref,
		backLabel = FLOWERS_COPY.backLabel,
		letter = FLOWER_LETTER,
		minis,
		replayIntro = REPLAY_INTRO,
		timing = SCENE_TIMING
	}: Props = $props();

	const scene = createFlowerScene({
		get replayIntro() {
			return replayIntro;
		},
		get timing() {
			return timing;
		},
		reducedMotion: () => prefersReducedMotion.current
	});
	const garden = createGrassGarden();

	let isLetterOpen = $state(false);
	let totalMinis = $derived(minis ?? monthsElapsed(START_DATE, MONTHSARY_DAY));
	let miniIndexes = $derived(Array.from({ length: totalMinis }, (_, i) => i));

	let grassEl = $state<HTMLElement | null>(null);
	let seedBox = $state<HTMLElement | null>(null);
	let fallDistance = $state(0);

	const cursor = `url(${asset('/icon/tulip-cursor.svg')}) 12 12, auto`;

	const ms = (value: number) => (prefersReducedMotion.current ? 0 : value);

	function plant() {
		if (grassEl && seedBox) {
			const distance = grassEl.getBoundingClientRect().top - seedBox.getBoundingClientRect().bottom;
			fallDistance = Math.max(0, Math.round(distance + 6));
		}
		scene.plant();
	}

	$effect(() => {
		garden.load();
		return () => scene.dispose();
	});

	$effect(() => {
		const root = document.documentElement;
		const body = document.body;
		const previous = {
			rootOverflow: root.style.overflow,
			rootOverscroll: root.style.overscrollBehavior,
			bodyOverflow: body.style.overflow
		};
		root.style.overflow = 'hidden';
		root.style.overscrollBehavior = 'none';
		body.style.overflow = 'hidden';
		return () => {
			root.style.overflow = previous.rootOverflow;
			root.style.overscrollBehavior = previous.rootOverscroll;
			body.style.overflow = previous.bodyOverflow;
		};
	});
</script>

<div
	class="scene bg-meadow-cream relative flex h-dvh w-full flex-col overflow-hidden text-meadow-ink"
	class:paused={isLetterOpen}
	style:cursor
>
	<a
		href={backHref}
		class="absolute top-6 left-6 z-50 inline-block cursor-pointer text-xs font-semibold tracking-widest text-paper-muted/70 uppercase transition-colors hover:text-paper-title focus-visible:text-paper-title sm:text-sm"
	>
		&larr; {backLabel}
	</a>

	<!-- TITLE -->
	<div class="short:pt-3 z-40 flex shrink-0 flex-col items-center px-4 pt-16 sm:pt-12">
		{#if scene.isReady}
			<div
				in:fly={{ y: -30, duration: ms(1000), delay: ms(200) }}
				class="pointer-events-none flex flex-col items-center gap-1 text-center"
			>
				<h1 class="short:text-xl text-2xl font-bold tracking-tight sm:text-4xl">
					{FLOWERS_COPY.title}
				</h1>
				<p class="text-xs font-medium opacity-75 sm:text-base">{FLOWERS_COPY.subtitle}</p>
			</div>
		{/if}
	</div>

	<div class="short:flex-row z-20 flex min-h-0 w-full flex-1 flex-col">
		<!-- LETTER -->
		<div class="relative flex min-h-0 flex-1 items-center justify-center">
			{#if scene.isReady}
				<div
					in:fly={{ y: 20, duration: ms(800), delay: ms(500) }}
					class="short:scale-[0.5] pointer-events-auto scale-[0.70] sm:scale-85 md:scale-100"
				>
					<Envelope
						onclick={() => (isLetterOpen = true)}
						label={FLOWERS_COPY.letterLabel}
						heartColor="var(--color-tulip-gold)"
						outlineColor="var(--color-tulip-light)"
						bodyColor="var(--color-meadow-cream)"
					/>
				</div>
			{/if}
		</div>

		<!-- TULIP -->
		<div class="relative flex min-h-0 flex-[1.3] items-end justify-center">
			{#if scene.showTulip}
				<div
					class="short:translate-y-4 origin-bottom translate-y-8 scale-[0.75] sm:scale-[0.80] md:scale-[0.85]"
				>
					<Tulip animate={replayIntro} growMs={timing.growMs} />
				</div>
			{/if}
		</div>
	</div>

	<!-- GRASS -->
	<div class="relative z-30">
		<Grass {garden} bind:el={grassEl}>
			{#if scene.isReady}
				<div class="pointer-events-none absolute inset-0">
					{#each miniIndexes as index (index)}
						<TulipMini {index} />
					{/each}
				</div>
			{/if}
		</Grass>
	</div>

	<!-- SEED -->
	{#if scene.showSeed}
		<div class="pointer-events-none absolute inset-0 z-50 flex items-center justify-center pb-24">
			<div bind:this={seedBox} class="pointer-events-auto inline-block">
				<Seed
					isFalling={scene.state === 'falling'}
					onPlant={plant}
					{fallDistance}
					fallMs={timing.fallMs}
				/>
			</div>
		</div>
	{/if}
</div>

{#if isLetterOpen}
	<LetterModal {letter} onClose={() => (isLetterOpen = false)} />
{/if}

<style>
	.paused :global(*) {
		animation-play-state: paused !important;
	}
</style>
