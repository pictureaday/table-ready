<!-- Table Ready — mixed review page | Version: 0.1.0 | Updated: 2026-12-05 17:05 EST -->
<script>
	import PracticeSession from '$lib/components/PracticeSession.svelte';
	let { data } = $props();
</script>

<svelte:head><title>Mixed review: Tier {data.tier.n} · Table Ready</title></svelte:head>

<div class="narrow">
	<p><a href="/tier/{data.tier.n}">← Tier {data.tier.n}: {data.tier.title}</a></p>
	<h1>Mixed review: Tier {data.tier.n}</h1>
	<p class="muted">{data.scenarios.length} random scenarios from across the tier. Reload the page for a new set.</p>
	<PracticeSession scenarios={data.scenarios} refTerms={data.refTerms} backHref="/tier/{data.tier.n}" backLabel="Back to Tier {data.tier.n}" />
</div>

<style>
	.narrow { max-width: 760px; }
</style>
