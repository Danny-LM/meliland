<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { FLOWERS_COPY } from '../data/copy';
	import { SCENE_TIMING } from '../config';
	import { createPoker } from './poker';

	interface Props {
		animate?: boolean;
		growMs?: number;
		mirrored?: boolean;
		label?: string;
	}

	let {
		animate = true,
		growMs = SCENE_TIMING.growMs,
		mirrored = false,
		label = FLOWERS_COPY.tulipLabel
	}: Props = $props();

	let pokeLayer = $state<HTMLElement | null>(null);

	const poker = createPoker({
		layer: () => pokeLayer,
		amplitudeDeg: 5,
		durationMs: 900,
		mirrored: () => mirrored,
		reducedMotion: () => prefersReducedMotion.current
	});

	$effect(() => () => poker.destroy());
</script>

<div
	class="short:w-[30dvh] short:sm:w-[30dvh] relative inline-block h-auto w-60 origin-bottom sm:w-70"
	class:mirrored
>
	<button
		type="button"
		class="tulip-button"
		class:static={!animate}
		style:--grow-ms="{growMs}ms"
		aria-label={label}
		onclick={(e) => poker.hit(e)}
	>
		<span class="poke" bind:this={pokeLayer}>
			<svg
				width="100%"
				height="100%"
				viewBox="0 0 281 460"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				class="block overflow-visible"
				aria-hidden="true"
				focusable="false"
			>
				<!-- LEFT LEAF -->
				<g class="leaf-grow leaf-grow-left">
					<g class="leaf-left">
						<path
							class="fill-leaf-light"
							d="M144.475 322.048C132.033 244.392 51.2169 206.293 1.10576 209.595C-3.92914 244.646 107.461 349.27 144.475 322.048Z"
						/>
						<path
							class="fill-leaf-dark"
							d="M144.475 322.048L1.10574 209.595C-3.92915 244.646 107.461 349.27 144.475 322.048Z"
						/>
					</g>
				</g>

				<!-- RIGHT LEAF -->
				<g class="leaf-grow leaf-grow-right">
					<g class="leaf-right">
						<path
							class="fill-leaf-light"
							d="M131.701 342.818C137.323 264.373 214.508 219.37 264.716 218.289C272.789 252.768 170.948 366.708 131.701 342.818Z"
						/>
						<path
							class="fill-leaf-dark"
							d="M131.701 342.818L264.716 218.289C272.789 252.768 170.948 366.708 131.701 342.818Z"
						/>
					</g>
				</g>

				<!-- STEM -->
				<path
					class="stem fill-stem"
					d="M64.9616 121.118C68.5617 119.307 75.4148 125.686 80.2761 135.346L140.068 254.16C140.094 254.211 140.118 254.263 140.143 254.314L181.359 142.448C185.098 132.3 191.186 125.187 194.967 126.58C198.734 127.968 198.76 137.333 195.021 147.481L149.038 272.291C147.2 277.279 146.166 284.086 145.143 289.55V437.406C145.143 449.889 141.884 460 137.868 460C133.838 460 130.584 449.889 130.584 437.406V283.795C130.584 279.817 130.915 276.078 131.495 272.828C130.22 268.612 128.799 264.157 127.062 260.705L67.2702 141.891C62.4089 132.231 61.3762 122.923 64.9616 121.118Z"
				/>

				<!-- FLOWERS -->
				<g class="heads-rise">
					<!-- LEFT FLOWER -->
					<g class="bloom bloom-left">
						<path
							class="petal petal-back-left fill-tulip-gold"
							d="M81.2114 140.188C160.705 125.617 62.1792 5.6744 52.495 7.44945C42.8107 9.22451 -4.24481 155.851 81.2114 140.188Z"
						/>
						<path
							class="petal petal-mid-left fill-tulip-yellow"
							d="M82.7244 140.219C24.5859 148.725 38.3709 33.7591 85.005 11.6673C122.747 48.1773 144.911 125.381 82.7244 140.219Z"
						/>
						<path
							class="petal petal-front-left fill-tulip-light"
							d="M74.286 141.765C131.662 129.099 77.9993 26.4958 26.5615 22.3794C4.22144 69.9018 10.8797 149.947 74.286 141.765Z"
						/>
					</g>

					<!-- RIGHT FLOWER -->
					<g class="bloom bloom-right">
						<path
							class="petal petal-back-right fill-tulip-gold"
							d="M186.6 142.179C110.279 115.598 226.024 12.1722 235.321 15.4106C244.619 18.6489 268.646 170.755 186.6 142.179Z"
						/>
						<path
							class="petal petal-mid-right fill-tulip-yellow"
							d="M185.1 141.978C241.248 159.294 245.246 43.5741 202.549 14.596C159.657 44.8901 125.923 117.784 185.1 141.978Z"
						/>
						<path
							class="petal petal-front-right fill-tulip-light"
							d="M193.202 144.8C138.445 123.489 207.199 30.3229 258.66 34.1388C273.453 84.5236 254.605 162.603 193.202 144.8Z"
						/>
					</g>
				</g>
			</svg>
		</span>
	</button>
</div>

<style>
	.mirrored {
		transform: scaleX(-1);
	}

	.tulip-button {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: inherit;
		pointer-events: none;
		-webkit-tap-highlight-color: transparent;
	}

	.tulip-button :global(path) {
		pointer-events: auto;
	}

	.tulip-button:focus-visible {
		outline: 2px solid var(--color-tulip-gold);
		outline-offset: 4px;
		border-radius: 8px;
	}

	.poke {
		display: block;
		transform-origin: 49% 100%;
	}

	.stem {
		transform-origin: 138px 460px;
		animation: stem-grow calc(var(--grow-ms) * 0.7) cubic-bezier(0.4, 0, 0.2, 1) both;
	}

	.heads-rise {
		animation: heads-rise calc(var(--grow-ms) * 0.7) cubic-bezier(0.4, 0, 0.2, 1) both;
	}

	.leaf-grow {
		animation: leaf-unfurl calc(var(--grow-ms) * 0.5) calc(var(--grow-ms) * 0.3)
			cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.leaf-grow-left {
		transform-origin: 144px 322px;
		--leaf-turn: -28deg;
	}
	.leaf-grow-right {
		transform-origin: 131px 342px;
		--leaf-turn: 28deg;
	}

	.bloom {
		animation: bloom calc(var(--grow-ms) * 0.38) calc(var(--grow-ms) * 0.62)
			cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	.bloom-left {
		transform-origin: 80px 140px;
	}
	.bloom-right {
		transform-origin: 185px 140px;
		animation-duration: calc(var(--grow-ms) * 0.32);
		animation-delay: calc(var(--grow-ms) * 0.68);
	}

	@keyframes stem-grow {
		from {
			transform: scaleY(0);
		}
		to {
			transform: scaleY(1);
		}
	}

	@keyframes heads-rise {
		from {
			transform: translateY(320px);
		}
		to {
			transform: translateY(0);
		}
	}

	@keyframes leaf-unfurl {
		from {
			transform: scale(0) rotate(var(--leaf-turn));
		}
		to {
			transform: scale(1) rotate(0deg);
		}
	}

	@keyframes bloom {
		from {
			transform: scale(0);
		}
		to {
			transform: scale(1);
		}
	}

	.static .stem,
	.static .heads-rise,
	.static .leaf-grow,
	.static .bloom {
		animation: none;
	}

	.leaf-left {
		transform-origin: 144px 322px;
		animation: swayLeafLeft 4s ease-in-out infinite -0.6s;
	}

	.leaf-right {
		transform-origin: 131px 342px;
		animation: swayLeafRight 4s ease-in-out infinite -1.8s;
	}

	.petal {
		animation-duration: 4s;
		animation-timing-function: ease-in-out;
		animation-iteration-count: infinite;
	}

	.petal-back-left {
		transform-origin: 80px 140px;
		animation-name: swaySoftLeft;
		animation-delay: 0s;
	}
	.petal-mid-left {
		transform-origin: 80px 140px;
		animation-name: swayMidLeft;
		animation-delay: -0.8s;
	}
	.petal-front-left {
		transform-origin: 80px 140px;
		animation-name: swayFrontLeft;
		animation-delay: -1.6s;
	}

	.petal-back-right {
		transform-origin: 185px 140px;
		animation-name: swaySoftRight;
		animation-delay: -0.4s;
	}
	.petal-mid-right {
		transform-origin: 185px 140px;
		animation-name: swayMidRight;
		animation-delay: -1.2s;
	}
	.petal-front-right {
		transform-origin: 185px 140px;
		animation-name: swayFrontRight;
		animation-delay: -2s;
	}

	@keyframes swaySoftLeft {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(-4deg);
		}
	}
	@keyframes swayMidLeft {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(5deg);
		}
	}
	@keyframes swayFrontLeft {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(-3deg);
		}
	}
	@keyframes swaySoftRight {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(4deg);
		}
	}
	@keyframes swayMidRight {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(-5deg);
		}
	}
	@keyframes swayFrontRight {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(3deg);
		}
	}
	@keyframes swayLeafLeft {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(-3deg);
		}
	}
	@keyframes swayLeafRight {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(4deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.stem,
		.heads-rise,
		.leaf-grow,
		.bloom,
		.leaf-left,
		.leaf-right,
		.petal {
			animation: none;
		}
	}
</style>
