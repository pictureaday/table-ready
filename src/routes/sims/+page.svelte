<!-- Table Ready — sims hub | Version: 0.1.1 | Updated: 2026-12-06 11:00 EST -->
<script>
	const sims = [
		{ href: '/sims/dice', title: 'Dice roller', text: 'Roll any dice, with Advantage or Disadvantage, and see what a natural 20 or 1 means.', tier: 2 },
		{ href: '/sims/turn', title: 'Turn planner', text: 'Spend your movement, Action, Bonus Action and Reaction, and catch common mistakes as you go.', tier: 2 },
		{ href: '/sims/death-saves', title: 'Death saves', text: 'Drop to 0 HP and play it out: saving throws, hits while down, healing and stabilizing.', tier: 2 },
		{ href: '/sims/concentration', title: 'Concentration check', text: 'Take damage while holding a spell. Find the DC and roll your Constitution save.', tier: 3 }
	];
</script>

<svelte:head><title>Sims · Table Ready</title></svelte:head>

<h1>Interactive sims</h1>
<p class="muted">Try a rule out for yourself to see how it works.</p>
<div class="grid cols-2">
	{#each sims as s}
		<a class="card sim" href={s.href}>
			<span class="tag">Tier {s.tier}</span>
			<h2>{s.title}</h2>
			<p class="muted">{s.text}</p>
		</a>
	{/each}
</div>

<style>
	.sim { text-decoration: none; color: inherit; }
	.sim:hover { border-color: var(--gold); color: inherit; }
	.sim h2 { margin: 0.2rem 0 0.4rem; color: var(--accent); }
</style>
