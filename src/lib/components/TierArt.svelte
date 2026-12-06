<!-- Table Ready — small original line illustrations for each tier | Version: 0.2.0 | Updated: 2026-12-06 10:15 EST -->
<script>
	let { tier = 1, size = 72 } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" class="art">
	<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
		{#if tier === 1}
			<!-- a single d20 -->
			<path d="M40 10 66 25v30L40 70 14 55V25Z" />
			<path d="M40 22 56 49H24Z" />
			<path d="M40 10v12M66 25 40 22M66 25 56 49M66 55 56 49M40 70 56 49M40 70 24 49M14 55 24 49M14 25 24 49M14 25 40 22" opacity="0.55" />
		{:else if tier === 2}
			<!-- shield and sword -->
			<path d="M40 12 60 19v17c0 14-9 24-20 30-11-6-20-16-20-30V19Z" />
			<path d="M40 22v34" opacity="0.5" />
			<path d="M26 32h28" opacity="0.5" />
			<path d="M62 8 30 52" />
			<path d="M26 48l8 8M24 58l4-4" />
			<path d="M62 8l-2 7 -5-2z" />
		{:else if tier === 3}
			<!-- open spellbook with sparkles -->
			<path d="M10 26c10-4 20-4 30 2 10-6 20-6 30-2v34c-10-4-20-4-30 2-10-6-20-6-30-2Z" />
			<path d="M40 28v34" />
			<path d="M17 34c6-1 11 0 16 2M17 41c6-1 11 0 16 2M47 36c5-2 10-3 16-2M47 43c5-2 10-3 16-2" opacity="0.5" />
			<path d="M40 6v8M36 10h8M58 10l3 3M61 10l-3 3M22 12l2 2M24 12l-2 2" />
		{:else}
			<!-- map with compass rose -->
			<path d="M8 18l20-6 24 6 20-6v50l-20 6-24-6-20 6Z" />
			<path d="M28 12v50M52 18v50" opacity="0.45" />
			<circle cx="40" cy="40" r="10" />
			<path d="M40 26v28M26 40h28" opacity="0.6" />
			<path d="M40 30l3 10-3 10-3-10Z" />
		{/if}
	</g>
</svg>

<style>
	.art { color: var(--gold); flex: none; }
</style>
