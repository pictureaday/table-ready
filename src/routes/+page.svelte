<!-- Table Ready — home: the tiers | Version: 0.1.2 | Updated: 2026-12-06 10:15 EST -->
<script>
	import TierArt from '$lib/components/TierArt.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import GuestBanner from '$lib/components/GuestBanner.svelte';
	import { progress, tierStats, topicStats } from '$lib/progress.svelte.js';

	let { data } = $props();

	function nextTopic(tier) {
		return tier.topics.find((t) => topicStats(t).pct < 100) || tier.topics[0];
	}
</script>

<svelte:head><title>Table Ready · Learn the 5e rules</title></svelte:head>

<section class="hero">
	<h1>Learn the rules, one tier at a time</h1>
	<p class="lead">
		Never played? Start with Tier 1: First Steps. Then learn what happens at every table and work toward the rare stuff. Each topic has a short lesson and scenarios
		where you decide what to do on your turn.
	</p>
</section>

{#if progress.ready && !progress.signedIn}
	<GuestBanner />
{/if}

<div class="grid cols-2 tiers">
	{#each data.tiers as tier}
		{@const stats = tierStats(tier.topics)}
		{@const next = nextTopic(tier)}
		<article class="card tier">
			<div class="head">
				<TierArt tier={tier.n} size={60} />
				<div>
					<span class="tag">Tier {tier.n}</span>
					<h2>{tier.title}</h2>
				</div>
			</div>
			<p class="muted">{tier.tagline}</p>
			<p class="small">{tier.topics.length} topics · {tier.topics.reduce((a, t) => a + t.scenarioIds.length, 0)} scenarios</p>
			<ProgressBar pct={stats.pct} label="Tier {tier.n} progress" />
			<p class="small muted">{stats.pct}% complete</p>
			<div class="row">
				<a class="btn" href="/tier/{tier.n}">Open tier</a>
				{#if next && stats.pct > 0 && stats.pct < 100}
					<a class="btn secondary" href="/topic/{next.id}">Continue</a>
				{/if}
			</div>
		</article>
	{/each}
</div>

<section class="extras grid cols-2">
	<a class="card link" href="/reference">
		<h3>Quick reference</h3>
		<p class="muted">Search any rule in a couple of taps. Handy at the table.</p>
	</a>
	<a class="card link" href="/sims">
		<h3>Interactive sims</h3>
		<p class="muted">Roll dice with Advantage, run death saves, plan a turn and check Concentration.</p>
	</a>
</section>

<style>
	.hero { margin: 0.5rem 0 1rem; }
	.lead { font-size: 1.1rem; max-width: 60ch; color: var(--muted); }
	.tiers { margin-top: 1rem; }
	.tier { display: flex; flex-direction: column; gap: 0.25rem; }
	.tier .head { display: flex; gap: 0.75rem; align-items: center; }
	.tier h2 { margin: 0.1rem 0 0; }
	.tier .row { margin-top: auto; padding-top: 0.5rem; }
	.small { font-size: 0.9rem; margin: 0.25rem 0; }
	.extras { margin-top: 1.5rem; }
	.link { text-decoration: none; color: inherit; }
	.link:hover { border-color: var(--gold); color: inherit; }
	.link h3 { margin-top: 0; color: var(--accent); }
</style>
