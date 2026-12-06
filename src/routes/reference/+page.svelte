<!-- Table Ready — searchable quick reference | Version: 0.1.1 | Updated: 2026-12-06 09:30 EST -->
<script>
	import { onMount } from 'svelte';
	let { data } = $props();

	let q = $state('');
	let tier = $state(null); // null = all tiers (0 is a real tier)

	const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s]/g, ' ');
	const index = $derived(data.entries.map((e) => ({ e, hay: norm([e.term, ...e.aliases, e.text].join(' ')), head: norm([e.term, ...e.aliases].join(' ')) })));

	const results = $derived.by(() => {
		const words = norm(q).split(/\s+/).filter(Boolean);
		return index
			.filter((x) => (tier === null || x.e.tier === tier) && words.every((w) => x.hay.includes(w)))
			.map((x) => ({ ...x, score: words.reduce((a, w) => a + (x.head.includes(w) ? 2 : 0), 0) }))
			.sort((a, b) => b.score - a.score || a.e.term.localeCompare(b.e.term))
			.map((x) => x.e);
	});

	// Deep links like /reference#grappled: show that entry even if filtered, and scroll to it.
	onMount(() => {
		const id = location.hash.slice(1);
		if (id) {
			const el = document.getElementById(id);
			el?.scrollIntoView({ block: 'center' });
			el?.classList.add('flash');
		}
	});
</script>

<svelte:head><title>Quick reference · Table Ready</title></svelte:head>

<h1>Quick reference</h1>
<div class="controls card">
	<label for="q" class="sr-only">Search rules</label>
	<input id="q" type="search" placeholder="Search rules, like grapple, prone or concentration" bind:value={q} autocomplete="off" />
	<div class="row filters" role="group" aria-label="Filter by tier">
		{#each [null, ...data.tierNumbers] as t}
			<button class="btn small {tier === t ? '' : 'ghost'}" aria-pressed={tier === t} onclick={() => (tier = t)}>{t === null ? 'All' : `Tier ${t}`}</button>
		{/each}
		<span class="muted small" aria-live="polite">{results.length} entries</span>
	</div>
</div>

<dl class="entries">
	{#each results as e (e.id)}
		<div class="entry card" id={e.id}>
			<dt>
				<span>{e.term}</span>
				<span class="tag">Tier {e.tier}</span>
			</dt>
			<dd>
				{@html e.html}
				<a class="small" href="/topic/{e.topic}">Lesson: {e.topicTitle} →</a>
			</dd>
		</div>
	{:else}
		<p class="muted">Nothing matches "{q}". Try a shorter word.</p>
	{/each}
</dl>

<style>
	.controls { position: sticky; top: 64px; z-index: 2; padding: 0.75rem; }
	.filters { margin-top: 0.5rem; }
	.entries { display: grid; gap: 0.6rem; margin-top: 1rem; }
	.entry { padding: 0.8rem 1rem; scroll-margin-top: 180px; }
	dt { display: flex; justify-content: space-between; gap: 1rem; font-family: var(--font-head); font-size: 1.05rem; color: var(--accent); }
	dd { margin: 0.3rem 0 0; }
	dd :global(p) { margin: 0 0 0.4rem; }
	.small { font-size: 0.88rem; }
	:global(.entry.flash) { border-color: var(--gold); box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 35%, transparent); }
	@media (max-width: 560px) { .controls { top: 100px; } }
</style>
