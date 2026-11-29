<script lang="ts">
    import Icon from '$lib/components/ui/Icon.svelte';
</script>

<div
	class="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#080311] p-6 text-center text-pink-100 select-none"
>
    <div class="fixed top-4 left-4 z-9999 flex gap-6 rounded-xl bg-pink-50 p-6 shadow-2xl">
        <Icon name="heart" size={128} class="text-purple-600"/>
        <Icon name="pixelHeart" size={128} class="text-purple-600"/>
        <Icon name="home" size={128} class="text-purple-600"/>
        <Icon name="home" size={128} class="text-purple-600" fallback={false}/>
    </div>
</div>
