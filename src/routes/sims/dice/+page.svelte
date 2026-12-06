<!-- Table Ready — dice roller sim | Version: 0.1.0 | Updated: 2026-12-05 17:50 EST -->
<script>
	import { roll, d20 } from '$lib/dice.js';

	const DICE = [4, 6, 8, 10, 12, 20, 100];
	let sides = $state(20);
	let count = $state(1);
	let mod = $state(0);
	let mode = $state('none');
	let kind = $state('attack');
	let target = $state(15);
	let history = $state([]);
	let last = $state(null);

	function doRoll() {
		let r;
		if (sides === 20 && count === 1) {
			const t = d20(mode);
			const total = t.kept + mod;
			let note = '';
			let outcome = '';
			if (kind === 'attack') {
				if (t.kept === 20) { outcome = 'hit'; note = 'Natural 20: automatic hit and a Critical Hit. Roll the damage dice twice.'; }
				else if (t.kept === 1) { outcome = 'miss'; note = 'Natural 1: automatic miss, whatever the total.'; }
				else outcome = total >= target ? 'hit' : 'miss';
			} else {
				outcome = total >= target ? 'success' : 'failure';
				if (t.kept === 20 || t.kept === 1) note = `Natural ${t.kept}: no special effect on ${kind === 'check' ? 'ability checks' : 'saving throws'}. Only the total matters.`;
			}
			if (mode !== 'none') note = `${mode === 'adv' ? 'Advantage' : 'Disadvantage'}: rolled ${t.rolls.join(' and ')}, kept ${t.kept}. ` + note;
			r = { label: `d20${mod ? (mod > 0 ? `+${mod}` : mod) : ''}`, rolls: t.rolls, kept: t.kept, total, outcome, note, target, kind };
		} else {
			const rolls = Array.from({ length: count }, () => roll(sides));
			const total = rolls.reduce((a, b) => a + b, 0) + mod;
			r = { label: `${count}d${sides}${mod ? (mod > 0 ? `+${mod}` : mod) : ''}`, rolls, total };
		}
		last = r;
		history = [r, ...history].slice(0, 12);
	}

	const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
</script>

<svelte:head><title>Dice roller · Table Ready</title></svelte:head>

<p><a href="/sims">← Sims</a></p>
<h1>Dice roller</h1>

<div class="grid cols-2">
	<section class="card">
		<div class="dice" role="group" aria-label="Die">
			{#each DICE as d}
				<button class="btn small {sides === d ? '' : 'ghost'}" aria-pressed={sides === d} onclick={() => (sides = d)}>d{d}</button>
			{/each}
		</div>
		<div class="row fields">
			<div><label for="count">How many</label><input id="count" type="number" min="1" max="20" bind:value={count} onchange={() => (count = clamp(count, 1, 20))} /></div>
			<div><label for="mod">Modifier</label><input id="mod" type="number" min="-20" max="30" bind:value={mod} onchange={() => (mod = clamp(mod, -20, 30))} /></div>
		</div>

		{#if sides === 20 && count === 1}
			<label for="kind">This roll is a…</label>
			<select id="kind" bind:value={kind}>
				<option value="attack">Attack roll (against AC)</option>
				<option value="check">Ability check (against DC)</option>
				<option value="save">Saving throw (against DC)</option>
			</select>
			<div class="row fields">
				<div><label for="target">{kind === 'attack' ? 'Target AC' : 'DC'}</label><input id="target" type="number" min="1" max="40" bind:value={target} /></div>
			</div>
			<div class="modes" role="group" aria-label="Advantage">
				{#each [['none', 'Normal'], ['adv', 'Advantage'], ['dis', 'Disadvantage']] as [m, l]}
					<button class="btn small {mode === m ? '' : 'ghost'}" aria-pressed={mode === m} onclick={() => (mode = m)}>{l}</button>
				{/each}
			</div>
		{/if}
		<button class="btn big" onclick={doRoll}>Roll {count}d{sides}</button>
	</section>

	<section class="card result" aria-live="polite">
		{#if last}
			<p class="muted">{last.label}</p>
			<p class="total">{last.total}</p>
			<p class="dice-out">
				{#each last.rolls as r, i}
					<span class="die" class:kept={last.kept !== undefined && r === last.kept && (last.rolls.indexOf(r) === i)} class:nat20={last.kept === 20 && r === 20} class:nat1={last.kept === 1 && r === 1}>{r}</span>
				{/each}
			</p>
			{#if last.outcome}
				<p class="outcome {['hit', 'success'].includes(last.outcome) ? 'ok' : 'bad'}">
					{last.outcome === 'hit' ? 'Hit!' : last.outcome === 'miss' ? 'Miss' : last.outcome === 'success' ? 'Success' : 'Failure'}
					<span class="muted">({last.total} vs {last.kind === 'attack' ? 'AC' : 'DC'} {last.target})</span>
				</p>
			{/if}
			{#if last.note}<p class="note">{last.note}</p>{/if}
		{:else}
			<p class="muted">Pick your dice and roll.</p>
			<p class="note">
				<strong>Try it:</strong> roll an attack with Advantage a few times, then with Disadvantage, and watch how far the
				results move. Advantage is worth roughly +3 to +5 on average.
			</p>
		{/if}
		{#if history.length > 1}
			<h3>Recent</h3>
			<ul class="hist">
				{#each history.slice(1) as h}<li><span>{h.label}</span> <strong>{h.total}</strong> <span class="muted">[{h.rolls.join(', ')}]</span></li>{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	.dice, .modes { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.5rem; }
	.modes { margin-top: 0.9rem; }
	.fields > div { flex: 1; min-width: 120px; }
	.big { width: 100%; margin-top: 1rem; font-size: 1.1rem; }
	.result { text-align: center; }
	.total { font-family: var(--font-head); font-size: 3.5rem; margin: 0; color: var(--accent); line-height: 1.1; }
	.dice-out { display: flex; gap: 0.4rem; justify-content: center; flex-wrap: wrap; }
	.die { min-width: 2.2rem; padding: 0.25rem 0.5rem; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-2); opacity: 0.6; }
	.die.kept, .result .die:only-child { opacity: 1; border-color: var(--gold); font-weight: 700; }
	.die.nat20 { background: var(--ok-bg); }
	.die.nat1 { background: var(--bad-bg); }
	.outcome { font-weight: 700; font-size: 1.2rem; }
	.outcome.ok { color: var(--ok); }
	.outcome.bad { color: var(--bad); }
	.note { text-align: left; background: var(--surface-2); border-radius: 8px; padding: 0.5rem 0.75rem; font-size: 0.95rem; }
	.hist { list-style: none; padding: 0; text-align: left; font-size: 0.92rem; }
	.hist li { padding: 0.2rem 0; border-bottom: 1px solid var(--line); }
</style>
