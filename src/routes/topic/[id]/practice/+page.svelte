<!-- Table Ready — practice scenarios for a topic | Version: 0.1.0 | Updated: 2026-12-05 17:05 EST -->
<script>
	import PracticeSession from '$lib/components/PracticeSession.svelte';
	let { data } = $props();
</script>

<svelte:head><title>Practice: {data.topic.title} · Table Ready</title></svelte:head>

<div class="narrow">
	<p><a href="/topic/{data.topic.id}">← Lesson: {data.topic.title}</a></p>
	<h1>Practice: {data.topic.title}</h1>
	{#key data.topic.id}
		<PracticeSession
			scenarios={data.scenarios}
			refTerms={data.refTerms}
			backHref="/tier/{data.topic.tier}"
			backLabel="Back to Tier {data.topic.tier}"
			next={data.next ? { href: `/topic/${data.next.id}`, label: `Next lesson: ${data.next.title}` } : null}
		/>
	{/key}
</div>

<style>
	.narrow { max-width: 760px; }
</style>
