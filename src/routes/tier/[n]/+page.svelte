<!-- Table Ready — one tier's topics | Version: 0.1.0 | Updated: 2026-12-05 16:55 EST -->
<script>
	import TierArt from '$lib/components/TierArt.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import { topicStats, tierStats } from '$lib/progress.svelte.js';

	let { data } = $props();
	const tier = $derived(data.tier);
</script>

<svelte:head><title>Tier {tier.n}: {tier.title} · Table Ready</title></svelte:head>

<p><a href="/">← All tiers</a></p>
<div class="title">
	<TierArt tier={tier.n} size={64} />
	<div>
		<span class="tag">Tier {tier.n}</span>
		<h1>{tier.title}</h1>
		<p class="muted">{tier.tagline}</p>
	</div>
</div>
<div class="row overall">
	<div class="grow"><ProgressBar pct={tierStats(tier.topics).pct} label="Tier progress" /></div>
	<a class="btn secondary small" href="/tier/{tier.n}/review">Mixed review</a>
</div>

<ol class="topics">
	{#each tier.topics as t, i}
		{@const st = topicStats(t)}
		<li class="card topic">
			<div class="num" aria-hidden="true">{i + 1}</div>
			<div class="body">
				<h2><a href="/topic/{t.id}">{t.title}</a></h2>
				<p class="muted">{t.summary}</p>
				<p class="status">
					<span class:done={st.lesson}>{st.lesson ? '✓ Lesson read' : 'Lesson not read'}</span>
					· <span class:done={st.correct === st.scenarios && st.scenarios > 0}>{st.correct}/{st.scenarios} scenarios correct</span>
				</p>
				<div class="row">
					<a class="btn small" href="/topic/{t.id}">{st.lesson ? 'Review lesson' : 'Read lesson'}</a>
					{#if st.scenarios}<a class="btn secondary small" href="/topic/{t.id}/practice">Practice</a>{/if}
				</div>
			</div>
		</li>
	{/each}
</ol>

<style>
	.title { display: flex; gap: 1rem; align-items: center; }
	.title h1 { margin: 0.1rem 0; }
	.title p { margin: 0; }
	.overall { margin: 1rem 0; }
	.grow { flex: 1; min-width: 160px; }
	.topics { list-style: none; padding: 0; display: grid; gap: 0.9rem; }
	.topic { display: flex; gap: 1rem; }
	.num { font-family: var(--font-head); font-size: 1.4rem; color: var(--gold); width: 1.8rem; flex: none; text-align: center; }
	.topic h2 { margin: 0 0 0.2rem; font-size: 1.2rem; }
	.topic h2 a { color: var(--ink); text-decoration: none; }
	.topic h2 a:hover { color: var(--accent); }
	.status { font-size: 0.9rem; color: var(--muted); }
	.status .done { color: var(--ok); font-weight: 600; }
	.body { flex: 1; min-width: 0; }
</style>
