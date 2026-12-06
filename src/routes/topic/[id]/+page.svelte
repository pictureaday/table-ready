<!-- Table Ready — lesson page | Version: 0.1.1 | Updated: 2026-12-06 11:10 EST -->
<script>
	import { record, done } from '$lib/progress.svelte.js';
	import ReportProblem from '$lib/components/ReportProblem.svelte';
	let { data } = $props();
	const t = $derived(data.topic);
	const read = $derived(done(`lesson:${t.id}`));
</script>

<svelte:head><title>{t.title} · Table Ready</title></svelte:head>

<div class="narrow">
	<p><a href="/tier/{t.tier}">← Tier {t.tier}: {t.tierTitle}</a></p>
	<span class="tag">Lesson</span>
	<h1>{t.title}</h1>
	<p class="lead muted">{t.summary}</p>

	<article class="card prose">
		{@html t.html}
	</article>
	{#key t.id}
		<ReportProblem kind="lesson" targetId={t.id} label="Report a problem with this lesson" />
	{/key}

	{#if data.refs.length}
		<p class="small muted refs">
			In the reference: {#each data.refs as r, i}<a href="/reference#{r.id}">{r.term}</a>{i < data.refs.length - 1 ? ' · ' : ''}{/each}
		</p>
	{/if}

	<div class="card next">
		{#if read}
			<p class="ok">✓ You've finished this lesson.</p>
		{:else}
			<p>Finished reading?</p>
		{/if}
		<div class="row">
			{#if !read}
				<button class="btn" onclick={() => record(`lesson:${t.id}`)}>Mark lesson complete</button>
			{/if}
			{#if t.scenarioCount}
				<a class="btn {read ? '' : 'secondary'}" href="/topic/{t.id}/practice" onclick={() => !read && record(`lesson:${t.id}`)}
					>Practice {t.scenarioCount} scenarios →</a
				>
			{/if}
			{#if data.next}
				<a class="btn ghost" href="/topic/{data.next.id}">Next: {data.next.title}</a>
			{/if}
		</div>
	</div>
</div>

<style>
	.narrow { max-width: 760px; }
	.lead { font-size: 1.08rem; }
	.refs { margin-top: 0.75rem; }
	.next { margin-top: 1rem; }
	.next p { margin-top: 0; font-weight: 600; }
	.ok { color: var(--ok); }
	.small { font-size: 0.9rem; }
</style>
