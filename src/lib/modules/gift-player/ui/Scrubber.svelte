<script lang="ts">
	import { formatSpoken, progressPercent } from '../audio/format';

	interface Props {
		value: number;
		max: number;
		disabled?: boolean;
		label?: string;
		onScrub: (seconds: number) => void;
		onCommit: (seconds: number) => void;
		onCancel?: () => void;
	}

	let {
		value,
		max,
		disabled = false,
		label = 'Song progress',
		onScrub,
		onCommit,
		onCancel
	}: Props = $props();

	let percent = $derived(progressPercent(value, max));
</script>

<input
	type="range"
	min="0"
	max={max > 0 ? max : 1}
	step="1"
	{value}
	{disabled}
	aria-label={label}
	aria-valuetext={max > 0 ? `${formatSpoken(value)} de ${formatSpoken(max)}` : 'Unknown duration'}
	style="--progress: {percent}%"
	class="scrubber"
	oninput={(e) => onScrub(Number(e.currentTarget.value))}
	onchange={(e) => onCommit(Number(e.currentTarget.value))}
	onpointercancel={() => onCancel?.()}
	onblur={() => onCancel?.()}
/>

<style>
	.scrubber {
		--fill: var(--gp-text, #fff);
		--track: var(--gp-track, #4a3a57);
		--thumb-scale: 0;

		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 1.5rem;
		margin: 0;
		background: transparent;
		cursor: pointer;
		touch-action: pan-y;
		border-radius: 9999px;
	}

	.scrubber:hover,
	.scrubber:focus-visible,
	.scrubber:active {
		--fill: var(--gp-pink, #ffb6d9);
		--thumb-scale: 1;
	}

	@media (hover: none) {
		.scrubber {
			--thumb-scale: 1;
		}
	}

	.scrubber:disabled {
		cursor: default;
		opacity: 0.5;
		--thumb-scale: 0;
		--fill: var(--gp-text, #fff);
	}

	.scrubber:focus-visible {
		outline: 2px solid var(--gp-pink, #ffb6d9);
		outline-offset: 2px;
	}

	.scrubber::-webkit-slider-runnable-track {
		height: 4px;
		border-radius: 9999px;
		background: linear-gradient(
			to right,
			var(--fill) 0%,
			var(--fill) var(--progress),
			var(--track) var(--progress),
			var(--track) 100%
		);
	}
	.scrubber::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 12px;
		height: 12px;
		margin-top: -4px;
		border: none;
		border-radius: 9999px;
		background: var(--gp-text, #fff);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.5);
		transform: scale(var(--thumb-scale));
	}

	.scrubber::-moz-range-track {
		height: 4px;
		border-radius: 9999px;
		background: var(--track);
	}
	.scrubber::-moz-range-progress {
		height: 4px;
		border-radius: 9999px;
		background: var(--fill);
	}
	.scrubber::-moz-range-thumb {
		width: 12px;
		height: 12px;
		border: none;
		border-radius: 9999px;
		background: var(--gp-text, #fff);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.5);
		transform: scale(var(--thumb-scale));
	}

	@media (prefers-reduced-motion: no-preference) {
		.scrubber::-webkit-slider-thumb {
			transition: transform 120ms;
		}
		.scrubber::-moz-range-thumb {
			transition: transform 120ms;
		}
	}
</style>
