<script lang="ts">
	import type { SandTextDebugInfo } from '../types/engine';
	import type { ValidationIssue } from '../types/song';

	interface Props {
		info: SandTextDebugInfo | null;
		issues?: readonly ValidationIssue[];
	}

	let { info, issues = [] }: Props = $props();
</script>

<aside class="sand-debug" aria-label="Debug information">
	{#if info}
		<dl>
			<dt>FPS</dt>
			<dd>{info.fps} <small>({info.frameMs} ms)</small></dd>
			<dt>Falling</dt>
			<dd>{info.falling}</dd>
			<dt>Reforming</dt>
			<dd>{info.reforming}</dd>
			<dt>Text</dt>
			<dd>{info.fixed}</dd>
			<dt>Stack</dt>
			<dd>{info.pile}</dd>
			<dt>Cap</dt>
			<dd>{info.maxParticles}</dd>
			<dt>Cell</dt>
			<dd>{info.cellSize}px <small>(quality {info.qualityLevel})</small></dd>
		</dl>
	{/if}

	{#if issues.length > 0}
		<ul class="issues">
			{#each issues.slice(0, 8) as issue, i (i)}
				<li class={issue.severity}>
					<code>{issue.path}</code>
					{issue.message}
				</li>
			{/each}
			{#if issues.length > 8}
				<li class="more">+{issues.length - 8} more…</li>
			{/if}
		</ul>
	{/if}
</aside>

<style>
	.sand-debug {
		position: absolute;
		top: 8px;
		left: 8px;
		max-width: min(360px, calc(100% - 16px));
		padding: 8px 10px;
		border-radius: 8px;
		background: rgb(0 0 0 / 0.72);
		color: #e8e8e8;
		font:
			11px/1.4 ui-monospace,
			SFMono-Regular,
			Menlo,
			monospace;
		pointer-events: none;
		z-index: 2;
	}

	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0 10px;
		margin: 0;
	}

	dt {
		opacity: 0.65;
	}

	dd {
		margin: 0;
	}

	small {
		opacity: 0.6;
	}

	.issues {
		margin: 6px 0 0;
		padding: 6px 0 0 14px;
		border-top: 1px solid rgb(255 255 255 / 0.18);
	}

	.warning {
		color: #ffd166;
	}

	.error {
		color: #ff6b6b;
	}

	.more {
		opacity: 0.6;
		list-style: none;
		margin-left: -14px;
	}
</style>
