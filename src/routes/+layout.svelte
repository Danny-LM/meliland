<script lang="ts">
	import './layout.css';
	import { globalAudio } from '$lib/state/audio.svelte';

	let { children } = $props();
	let audioEl = $state<HTMLAudioElement | null>(null);

	$effect(() => {
		const el = audioEl;
		if (!el) return;

		globalAudio.init(el);

		return () => globalAudio.detach(el);
	});
</script>

<audio bind:this={audioEl} preload="auto"></audio>

{@render children()}
