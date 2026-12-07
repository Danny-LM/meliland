<script lang="ts">
	import { GIFT_SONG } from '$lib/modules/gift-player';
	import GiftPlayerExperience from '$lib/modules/gift-player/ui/GiftPlayerExperience.svelte';
	import sand from '$lib/assets/sand.svg';
</script>

<svelte:head>
	<title>Your Sand Player · {GIFT_SONG.audio.songName}</title>
	<link rel="icon" href={sand} />
</svelte:head>

<GiftPlayerExperience config={GIFT_SONG} />
