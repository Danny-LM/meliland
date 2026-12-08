<script lang="ts">
	import { resolve } from '$app/paths';
	import tulip from '$lib/assets/tulip.svg';
	import { FlowersScene } from '$lib/modules/flowers';
</script>

<svelte:head>
	<title>Your Flowers</title>
	<link rel="icon" href={tulip} />
</svelte:head>

<FlowersScene backHref={resolve('/')} />
