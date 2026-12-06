<!-- Table Ready — concentration check sim | Version: 0.1.0 | Updated: 2026-12-05 17:55 EST -->
<script>
	import { d20 } from '$lib/dice.js';

	let conMod = $state(2);
	let prof = $state(false);
	let pb = $state(2);
	let damage = $state(14);
	let mode = $state('none');
	let holding = $state(true);
	let log = $state([]);

	const dc = (dmg) => Math.min(30, Math.max(10, Math.floor(dmg / 2)));
	const bonus = $derived(Number(conMod) + (prof ? Number(pb) : 0));

	function hit() {
		if (!holding) return;
		const d = Math.max(1, Math.floor(Number(damage) || 1));
		const target = dc(d);
		const r = d20(mode);
		const total = r.kept + bonus;
		const ok = total >= target;
		if (!ok) holding = false;
		log = [
			{
				d,
				target,
				rolls: r.rolls,
				kept: r.kept,
				total,
				ok,
				why: Math.floor(d / 2) > 10 ? `Half of ${d} is ${Math.floor(d / 2)}${Math.floor(d / 2) > 30 ? ', capped at 30' : ''}.` : `Half of ${d} is ${Math.floor(d / 2)}, so the minimum DC of 10 applies.`
			},
			...log
		].slice(0, 10);
	}
</script>

<svelte:head><title>Concentration check · Table Ready</title></svelte:head>

<p><a href="/sims">← Sims</a></p>
<h1>Concentration check</h1>
<p class="muted">You're holding a Concentration spell. Each time you take damage, make a Constitution save. Each source of damage gets its own save.</p>

<div class="grid cols-2">
	<section class="card">
		<p class="spell {holding ? 'on' : 'off'}">{holding ? '✦ Spell is active' : '✗ Concentration broken'}</p>
		<div class="row fields">
			<div><label for="con">Con modifier</label><input id="con" type="number" min="-5" max="10" bind:value={conMod} /></div>
			<div><label for="pb">Proficiency bonus</label><input id="pb" type="number" min="2" max="6" bind:value={pb} /></div>
		</div>
		<label class="check"><input type="checkbox" bind:checked={prof} /> Proficient in Constitution saves</label>
		<div class="modes" role="group" aria-label="Advantage">
			{#each [['none', 'Normal'], ['adv', 'Advantage'], ['dis', 'Disadvantage']] as [m, l]}
				<button class="btn small {mode === m ? '' : 'ghost'}" aria-pressed={mode === m} onclick={() => (mode = m)}>{l}</button>
			{/each}
		</div>
		<label for="dmg">Damage from this hit</label>
		<input id="dmg" type="number" min="1" max="300" bind:value={damage} />
		<p class="dc">Save DC: <strong>{dc(Math.max(1, Number(damage) || 1))}</strong> · your bonus {bonus >= 0 ? '+' : ''}{bonus}</p>
		<div class="row">
			<button class="btn" disabled={!holding} onclick={hit}>Take the hit and roll</button>
			<button class="btn ghost" onclick={() => { holding = true; log = []; }}>Recast the spell</button>
		</div>
	</section>
	<section class="card">
		<h2>Saves</h2>
		{#if !log.length}<p class="muted">Try 8 damage, then 30, then 70. Watch how the DC changes.</p>{/if}
		<ol class="log" aria-live="polite">
			{#each log as l}
				<li class={l.ok ? 'ok' : 'bad'}>
					<strong>{l.d} damage → DC {l.target}.</strong> {l.why}
					Rolled {l.rolls.join(' & ')} (kept {l.kept}) {bonus >= 0 ? '+' : ''}{bonus} = {l.total}.
					<strong>{l.ok ? 'Concentration holds.' : 'Concentration breaks!'}</strong>
				</li>
			{/each}
		</ol>
	</section>
</div>

<style>
	.spell { font-family: var(--font-head); font-size: 1.2rem; margin-top: 0; }
	.spell.on { color: var(--accent-2); }
	.spell.off { color: var(--bad); }
	.fields > div { flex: 1; min-width: 120px; }
	.check { display: flex; gap: 0.5rem; align-items: center; font-weight: 400; }
	.modes { display: flex; gap: 0.4rem; flex-wrap: wrap; margin: 0.6rem 0; }
	.dc { font-size: 1.05rem; }
	.log { padding-left: 1.2rem; }
	.log li { margin: 0.5rem 0; }
	.log li.ok strong:last-child { color: var(--ok); }
	.log li.bad strong:last-child { color: var(--bad); }
	section h2 { margin-top: 0; }
</style>
