<script lang="ts">
	interface Props {
		video: string;
		title?: string;
		privacyEnhanced?: boolean;
		autoplay?: boolean;
		muted?: boolean;
		loop?: boolean;
		controls?: boolean;
		start?: number;
		end?: number;
		showRelated?: boolean;
		playsInline?: boolean;
		origin?: string;
		aspectRatio?: string;
		class?: string;
		style?: string;
	}

	let {
		video,
		title = 'Reproductor de YouTube',
		privacyEnhanced = true,
		autoplay = false,
		muted = false,
		loop = false,
		controls = true,
		start,
		end,
		showRelated = false,
		playsInline = true,
		origin,
		aspectRatio = '16 / 9',
		class: className = '',
		style = ''
	}: Props = $props();

	let reloadNonce = $state(0);

	function extractVideoId(input: string): string {
		const trimmed = input.trim();
		if (!trimmed) return '';

		if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
			return trimmed;
		}

		try {
			const url = new URL(trimmed);
			if (url.hostname.includes('youtu.be')) {
				const id = url.pathname.replace(/^\/+/, '').split('/')[0];
				return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
			}

			const vParam = url.searchParams.get('v');
			if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
				return vParam;
			}

			const embedMatch = url.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
			if (embedMatch?.[1]) {
				return embedMatch[1];
			}
		} catch {
			const match = trimmed.match(
				/(?:v=|\/embed\/|\/shorts\/|\/live\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/
			);
			if (match?.[1]) return match[1];
		}

		return '';
	}

	let videoId = $derived(extractVideoId(video));

	let embedUrl = $derived.by(() => {
		if (!videoId) return '';

		const host = privacyEnhanced ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';

		const params = new URLSearchParams();
		params.set('autoplay', autoplay ? '1' : '0');
		params.set('mute', muted ? '1' : '0');
		params.set('controls', controls ? '1' : '0');
		params.set('rel', showRelated ? '1' : '0');
		params.set('playsinline', playsInline ? '1' : '0');
		params.set('modestbranding', '1');

		if (loop) {
			params.set('loop', '1');
			params.set('playlist', videoId);
		}

		if (typeof start === 'number' && Number.isFinite(start) && start >= 0) {
			params.set('start', String(Math.floor(start)));
		}

		if (typeof end === 'number' && Number.isFinite(end) && end > 0) {
			params.set('end', String(Math.floor(end)));
		}

		if (origin && origin.trim().length > 0) {
			params.set('origin', origin.trim());
		}

		return `${host}/embed/${videoId}?${params.toString()}`;
	});

	export function reload(): void {
		reloadNonce += 1;
	}

	export function getEmbedUrl(): string {
		return embedUrl;
	}
</script>

<div class="yt-embed-shell {className}" style="aspect-ratio: {aspectRatio}; {style}">
	{#if embedUrl}
		{#key `${embedUrl}-${reloadNonce}`}
			<iframe
				class="yt-embed-frame"
				src={embedUrl}
				{title}
				loading="lazy"
				allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
				referrerpolicy="strict-origin-when-cross-origin"
				allowfullscreen
			></iframe>
		{/key}
	{:else}
		<div class="yt-embed-fallback">
			<span>ID o URL de YouTube no válido</span>
		</div>
	{/if}
</div>

<style>
	.yt-embed-shell {
		position: relative;
		width: 100%;
		max-width: 100%;
		overflow: hidden;
		border-radius: 12px;
		background: #090b0e;
	}

	.yt-embed-frame {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
		display: block;
	}

	.yt-embed-fallback {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		color: rgba(255, 255, 255, 0.7);
		font-size: 0.875rem;
		text-align: center;
	}
</style>
