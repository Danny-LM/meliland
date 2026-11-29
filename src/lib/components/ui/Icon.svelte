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
			d="M12 1C5.925 1 1 5.925 1 12C1 18.075 5.925 23 12 23C18.075 23 23 18.075 23 12C23 5.925 18.075 1 12 1ZM10.892 8.935C11.122 8.482 11.292 8.267 11.433 8.155C11.539 8.071 11.683 8 12 8C12.7877 8 13.3214 8.94762 12.798 9.57C12.3213 10.1365 11.6137 10.5083 11 10.912C11 11.682 10.679 13.0932 11.2929 13.7071C11.4804 13.8946 11.7348 14 12 14C12.2652 14 12.5196 13.8946 12.7071 13.7071C13.1423 13.2719 13 12.5399 13 11.983C13.542 11.609 13.997 11.251 14.327 10.859C14.804 10.293 15 9.689 15 8.978C15 7.508 13.867 6 12 6C11.316 6 10.711 6.176 10.192 6.587C9.708 6.97 9.378 7.497 9.108 8.032C8.91669 8.39018 8.96498 8.8409 9.22783 9.15042C9.40023 9.35344 9.65407 9.48192 9.91975 9.50065C10.3248 9.5292 10.7166 9.30125 10.892 8.935ZM13 16.5C13 16.2348 12.8946 15.9804 12.7071 15.7929C12.5196 15.6054 12.2652 15.5 12 15.5C11.7348 15.5 11.4804 15.6054 11.2929 15.7929C11.1054 15.9804 11 16.2348 11 16.5V17C11 17.2652 11.1054 17.5196 11.2929 17.7071C11.4804 17.8946 11.7348 18 12 18C12.2652 18 12.5196 17.8946 12.7071 17.7071C12.8946 17.5196 13 17.2652 13 17V16.5Z"
			fill-rule="evenodd"
			clip-rule="evenodd"
		/>
	</svg>
{/if}
