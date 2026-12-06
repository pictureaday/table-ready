<!-- Table Ready — one tier's topics (finished topics collapse to one line) | Version: 0.2.0 | Updated: 2026-12-06 12:10 EST -->
<script>
	import TierArt from '$lib/components/TierArt.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import { progress, topicStats, tierStats, resumeTarget } from '$lib/progress.svelte.js';

	let { data } = $props();
	const tier = $derived(data.tier);
	const overall = $derived(tierStats(tier.topics));
	// Progress loads in the browser after hydration; until then show everything expanded and no Resume button.
	const resume = $derived(progress.ready ? resumeTarget(tier) : null);
	const complete = $derived(progress.ready && overall.total > 0 && overall.have === overall.total);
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
	<div class="grow"><ProgressBar pct={overall.pct} label="Tier progress" /></div>
	{#if resume}
		<a class="btn small" href={resume.href} title={resume.detail}>{resume.label} →</a>
	{/if}
	<a class="btn secondary small" href="/tier/{tier.n}/review">Mixed review</a>
</div>
{#if resume}
	<p class="small muted next">Next up: {resume.detail}</p>
{:else if complete}
	<p class="small next done">✓ You've finished every topic in this tier. Try a mixed review to keep it fresh.</p>
{/if}

<ol class="topics">
	{#each tier.topics as t, i (t.id)}
		{@const st = topicStats(t)}
		<li>
			{#if progress.ready && st.pct === 100}
				<details class="card topic doneline">
					<summary>
						<span class="check" aria-hidden="true">✓</span>
						<span class="num small-num" aria-hidden="true">{i + 1}</span>
						<span class="name">{t.title}</span>
						<span class="score muted">{st.correct}/{st.scenarios}<span class="sr-only"> scenarios correct, complete</span></span>
					</summary>
					<div class="body expanded">
						<p class="muted">{t.summary}</p>
						<div class="row">
							<a class="btn small ghost" href="/topic/{t.id}">Review lesson</a>
							{#if st.scenarios}<a class="btn small ghost" href="/topic/{t.id}/practice">Practice again</a>{/if}
						</div>
					</div>
				</details>
			{:else}
				<div class="card topic">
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
							{#if st.scenarios}
								<a class="btn secondary small" href="/topic/{t.id}/practice{st.correct > 0 ? '?resume' : ''}">
									{st.correct > 0 ? 'Continue practice' : 'Practice'}
								</a>
							{/if}
						</div>
					</div>
				</div>
			{/if}
		</li>
	{/each}
</ol>

<style>
	.title { display: flex; gap: 1rem; align-items: center; }
	.title h1 { margin: 0.1rem 0; }
	.title p { margin: 0; }
	.overall { margin: 1rem 0 0.25rem; }
	.next { margin: 0 0 1rem; }
	.next.done { color: var(--ok); font-weight: 600; }
	.small { font-size: 0.9rem; }
	.grow { flex: 1; min-width: 160px; }
	.topics { list-style: none; padding: 0; display: grid; gap: 0.6rem; }
	.topic { display: flex; gap: 1rem; }
	.num { font-family: var(--font-head); font-size: 1.4rem; color: var(--gold); width: 1.8rem; flex: none; text-align: center; }
	.topic h2 { margin: 0 0 0.2rem; font-size: 1.2rem; }
	.topic h2 a { color: var(--ink); text-decoration: none; }
	.topic h2 a:hover { color: var(--accent); }
	.status { font-size: 0.9rem; color: var(--muted); }
	.status .done { color: var(--ok); font-weight: 600; }
	.body { flex: 1; min-width: 0; }

	/* Finished topics: one line, expandable */
	.doneline { display: block; padding: 0; box-shadow: none; }
	.doneline summary {
		display: flex; align-items: center; gap: 0.75rem; padding: 0.55rem 1rem; min-height: 44px;
		cursor: pointer; list-style: none;
	}
	.doneline summary::-webkit-details-marker { display: none; }
	.doneline summary::after { content: '▸'; color: var(--muted); margin-left: 0.25rem; transition: transform 0.15s; }
	.doneline[open] summary::after { transform: rotate(90deg); }
	.doneline summary:hover .name { color: var(--accent); }
	.check { color: var(--ok); font-weight: 700; width: 1.8rem; text-align: center; flex: none; }
	.small-num { font-size: 1rem; width: auto; }
	.name { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.score { font-size: 0.88rem; flex: none; }
	.expanded { padding: 0 1rem 0.9rem 3.55rem; }
	.expanded p { margin-top: 0; }
	@media (max-width: 560px) { .expanded { padding-left: 1rem; } }
</style>
