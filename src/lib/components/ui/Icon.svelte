<script lang="ts">
	import { getIcon, scopeIconIds } from '$lib/modules/icons';

	interface Props {
		name: string;
		size?: number | string;
		label?: string;
		class?: string;
		fallback?: boolean;
	}

	let { name, size = 24, label, class: className = '', fallback = true }: Props = $props();

	const uid = $props.id();

	let icon = $derived(getIcon(name));
	let body = $derived(icon ? (icon.hasInternalIds ? scopeIconIds(icon.body, uid) : icon.body) : '');
</script>

{#if icon}
	<svg
		class={className}
		width={size}
		height={size}
		viewBox={icon.viewBox}
		xmlns="http://www.w3.org/2000/svg"
		{...icon.attrs}
		role={label ? 'img' : undefined}
		aria-label={label}
		aria-hidden={label ? undefined : 'true'}
		focusable="false"
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- Validated body in parse.ts -->
		{@html body}
	</svg>
{:else if fallback}
	<svg
		class={className}
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="currentColor"
		xmlns="http://www.w3.org/2000/svg"
		role={label ? 'img' : undefined}
		aria-label={label}
		aria-hidden={label ? undefined : 'true'}
		focusable="false"
	>
		<path
			d="M11.741 17.966C11.4849 17.8973 11.2665 17.7297 11.134 17.5C10.695 16.74 11.424 15.81 12.261 16.034C12.515 16.102 12.736 16.272 12.868 16.5C13.307 17.26 12.578 18.19 11.741 17.966ZM11.007 13.632C11.084 12.803 11.605 12.137 12.335 11.759C12.775 11.532 13.127 11.404 13.395 10.955C14.14 9.707 12.965 8.177 11.568 8.56C10.95 8.73 10.478 9.269 10.392 9.903C10.354 10.187 10.374 10.431 10.206 10.682C10.1193 10.8078 10.0052 10.9124 9.87226 10.9877C9.73932 11.0631 9.59101 11.1073 9.43851 11.117C9.28602 11.1267 9.1333 11.1017 8.99186 11.0439C8.85043 10.986 8.72397 10.8968 8.622 10.783C8.163 10.258 8.427 9.228 8.688 8.655C9.426 7.03 11.298 6.123 13.026 6.649C15.283 7.336 16.362 10.01 15.079 12.036C14.7448 12.5732 14.2764 13.014 13.72 13.315C13.54 13.41 13.217 13.498 13.074 13.663C12.97 13.783 13.012 13.819 13 14C12.976 14.36 12.822 14.68 12.5 14.866C12.3863 14.9317 12.2607 14.9743 12.1304 14.9915C12.0002 15.0087 11.8679 15 11.741 14.966C11.122 14.8 10.954 14.201 11.007 13.632ZM11.258 21.972C9.508 21.853 7.812 21.241 6.363 20.26C1.054 16.668 0.537999 9.075 5.166 4.701C6.07772 3.83932 7.14639 3.16071 8.314 2.702C9.72183 2.15204 11.2343 1.92182 12.742 2.028C14.492 2.147 16.188 2.759 17.637 3.74C22.946 7.332 23.462 14.925 18.834 19.299C17.9223 20.1607 16.8536 20.8393 15.686 21.298C14.2782 21.848 12.7657 22.0782 11.258 21.972ZM11.374 4.025C9.77421 4.1506 8.24917 4.75442 6.997 5.758C2.03 9.744 3.51 17.709 9.585 19.629C10.8401 20.026 12.1738 20.1071 13.4678 19.8651C14.7618 19.6232 15.9761 19.0657 17.003 18.242C21.97 14.257 20.49 6.291 14.415 4.371C13.4325 4.06346 12.4004 3.94604 11.374 4.025Z"
		/>
	</svg>
{/if}
