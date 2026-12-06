<!-- Table Ready — practice scenarios for a topic (?resume = only ones not yet answered correctly) | Version: 0.1.1 | Updated: 2026-12-06 12:10 EST -->
<script>
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import PracticeSession from '$lib/components/PracticeSession.svelte';
	import { progress, done } from '$lib/progress.svelte.js';
	let { data } = $props();

	const resuming = $derived(page.url.searchParams.has('resume'));

	// Progress only exists in the browser. When resuming, take ONE snapshot of the unfinished scenarios once
	// progress has loaded. It must not shrink as you answer, or the session would restart mid-run.
	let snapshot = $state(null); // { key, list }
	const key = $derived(`${data.topic.id}:${resuming}`);
	$effect(() => {
		if (!resuming || !progress.ready) return;
		const k = key;
		untrack(() => {
			if (snapshot?.key === k) return;
			const left = data.scenarios.filter((s) => !done(`scenario:${s.id}`));
			snapshot = { key: k, list: left.length ? left : data.scenarios, partial: left.length > 0 && left.length < data.scenarios.length };
		});
	});

	const ready = $derived(!resuming || snapshot?.key === key);
	const list = $derived(resuming && snapshot?.key === key ? snapshot.list : data.scenarios);
</script>

<svelte:head><title>Practice: {data.topic.title} · Table Ready</title></svelte:head>

<div class="narrow">
	<p><a href="/topic/{data.topic.id}">← Lesson: {data.topic.title}</a></p>
	<h1>Practice: {data.topic.title}</h1>
	{#if resuming && snapshot?.key === key && snapshot.partial}
		<p class="small muted">
			Picking up where you left off: {snapshot.list.length} of {data.scenarios.length} scenarios to go.
			<a href="/topic/{data.topic.id}/practice">Practice all {data.scenarios.length}</a>
		</p>
	{/if}
	{#if !ready}
		<p class="muted">Loading your progress…</p>
	{:else}
		{#key key}
			<PracticeSession
				scenarios={list}
				refTerms={data.refTerms}
				backHref="/tier/{data.topic.tier}"
				backLabel="Back to Tier {data.topic.tier}"
				next={data.next ? { href: `/topic/${data.next.id}`, label: `Next lesson: ${data.next.title}` } : null}
			/>
		{/key}
	{/if}
</div>

<style>
	.narrow { max-width: 760px; }
	.small { font-size: 0.9rem; }
</style>
