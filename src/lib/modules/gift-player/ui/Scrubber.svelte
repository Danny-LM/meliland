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
		label = 'Song Progress',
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
	aria-valuetext={max > 0 ? `${formatSpoken(value)} de ${formatSpoken(max)}` : 'Unknown Duration'}
	style="--progress: {percent}%"
	class="scrubber"
	oninput={(e) => onScrub(Number(e.currentTarget.value))}
	onchange={(e) => onCommit(Number(e.currentTarget.value))}
	onpointercancel={() => onCancel?.()}
	onblur={() => onCancel?.()}
/>

<style>
	.scrubber {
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
	.scrubber:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.scrubber:focus-visible {
		outline: 2px solid #f9a8d4;
		outline-offset: 2px;
	}

	.scrubber::-webkit-slider-runnable-track {
		height: 6px;
		border-radius: 9999px;
		background: linear-gradient(
			to right,
			#f9a8d4 0%,
			#c084fc var(--progress),
			rgba(216, 180, 254, 0.2) var(--progress),
			rgba(216, 180, 254, 0.2) 100%
		);
	}
	.scrubber::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 14px;
		height: 14px;
		margin-top: -4px;
		border-radius: 9999px;
		background: #fdf2f8;
		box-shadow: 0 0 0 3px rgba(244, 114, 182, 0.35);
	}

	.scrubber::-moz-range-track {
		height: 6px;
		border-radius: 9999px;
		background: rgba(216, 180, 254, 0.2);
	}
	.scrubber::-moz-range-progress {
		height: 6px;
		border-radius: 9999px;
		background: linear-gradient(to right, #f9a8d4, #c084fc);
	}
	.scrubber::-moz-range-thumb {
		width: 14px;
		height: 14px;
		border: none;
		border-radius: 9999px;
		background: #fdf2f8;
		box-shadow: 0 0 0 3px rgba(244, 114, 182, 0.35);
	}

	@media (prefers-reduced-motion: no-preference) {
		.scrubber::-webkit-slider-thumb {
			transition: transform 120ms;
		}
		.scrubber:active::-webkit-slider-thumb {
			transform: scale(1.25);
		}
	}
</style>
