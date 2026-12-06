<!-- Table Ready — death saving throw sim | Version: 0.1.0 | Updated: 2026-12-05 17:55 EST -->
<script>
	import { roll } from '$lib/dice.js';

	const MAX = 20;
	let hp = $state(0);
	let succ = $state(0);
	let fail = $state(0);
	let status = $state('dying'); // dying | stable | conscious | dead
	let log = $state(['You drop to 0 HP and fall Unconscious. Start rolling Death Saving Throws at the start of your turns.']);

	function add(msg) {
		log = [msg, ...log].slice(0, 14);
	}
	function check() {
		if (fail >= 3) { status = 'dead'; add('☠ Three failures. Your character dies.'); }
		else if (succ >= 3) { status = 'stable'; add('Three successes: you are Stable. No more death saves. You stay Unconscious and regain 1 HP in 1d4 hours.'); }
	}
	function deathSave() {
		const r = roll(20);
		if (r === 20) { hp = 1; succ = 0; fail = 0; status = 'conscious'; add('Natural 20! You regain 1 HP and wake up. Death saves reset.'); return; }
		if (r === 1) { fail = Math.min(3, fail + 2); add('Natural 1: that counts as TWO failures.'); }
		else if (r >= 10) { succ += 1; add(`Rolled ${r}: success.`); }
		else { fail += 1; add(`Rolled ${r}: failure.`); }
		check();
	}
	function damage(crit) {
		if (status === 'conscious') { add('You are conscious. Damage reduces your HP normally (use Reset to drop to 0 again).'); return; }
		if (status === 'stable') { status = 'dying'; succ = 0; add('Taking damage while Stable starts the Death Saving Throws again.'); }
		fail = Math.min(3, fail + (crit ? 2 : 1));
		add(crit ? 'Critical Hit while at 0 HP (any melee hit from within 5 ft is one): TWO failures.' : 'Took damage at 0 HP: one failure.');
		check();
	}
	function massive() {
		status = 'dead';
		add(`Took ${MAX}+ damage at 0 HP, equal to or more than your HP maximum (${MAX}). Instant death.`);
	}
	function heal() {
		const amt = roll(4) + 2;
		hp += amt; succ = 0; fail = 0; status = 'conscious';
		add(`Healed for ${amt}: you're conscious with ${hp} HP and your death saves reset.`);
	}
	function stabilize() {
		const r = roll(20);
		if (r + 2 >= 10) { status = 'stable'; succ = 0; fail = 0; add(`An ally uses Help and rolls Wisdom (Medicine): ${r}+2 = ${r + 2} against DC 10. You're Stable.`); }
		else add(`An ally's Medicine check fails (${r}+2 = ${r + 2} against DC 10). Keep rolling.`);
	}
	function reset() {
		hp = 0; succ = 0; fail = 0; status = 'dying';
		log = ['Back to 0 HP and Unconscious.'];
	}
</script>

<svelte:head><title>Death saves · Table Ready</title></svelte:head>

<p><a href="/sims">← Sims</a></p>
<h1>Death saves</h1>
<p class="muted">You're a level 3 character with a {MAX} HP maximum. Something just dropped you to 0. Play it out.</p>

<div class="grid cols-2">
	<section class="card">
		<p class="status {status}">
			{#if status === 'dying'}Dying (Unconscious, 0 HP){:else if status === 'stable'}Stable (Unconscious, 0 HP){:else if status === 'conscious'}Conscious ({hp} HP){:else}Dead{/if}
		</p>
		<div class="track">
			<span>Successes</span>
			<div class="pips">{#each [0, 1, 2] as i}<span class="pip ok" class:on={i < succ}></span>{/each}</div>
		</div>
		<div class="track">
			<span>Failures</span>
			<div class="pips">{#each [0, 1, 2] as i}<span class="pip bad" class:on={i < fail}></span>{/each}</div>
		</div>
		<div class="actions">
			<button class="btn" disabled={status !== 'dying'} onclick={deathSave}>Roll death save (d20)</button>
			<button class="btn secondary" disabled={status === 'dead' || status === 'conscious'} onclick={() => damage(false)}>Take a hit</button>
			<button class="btn secondary" disabled={status === 'dead' || status === 'conscious'} onclick={() => damage(true)}>Take a Critical Hit</button>
			<button class="btn secondary" disabled={status === 'dead' || status === 'conscious'} onclick={massive}>Take {MAX}+ damage</button>
			<button class="btn secondary" disabled={status !== 'dying'} onclick={stabilize}>Ally stabilizes (Help + Medicine)</button>
			<button class="btn secondary" disabled={status === 'dead' || status === 'conscious'} onclick={heal}>Ally heals you</button>
			<button class="btn ghost" onclick={reset}>Reset</button>
		</div>
	</section>
	<section class="card">
		<h2>What happened</h2>
		<ol class="log" aria-live="polite">
			{#each log as l}<li>{l}</li>{/each}
		</ol>
	</section>
</div>

<style>
	.status { font-family: var(--font-head); font-size: 1.25rem; margin-top: 0; }
	.status.dying { color: var(--gold); }
	.status.stable { color: var(--accent-2); }
	.status.conscious { color: var(--ok); }
	.status.dead { color: var(--bad); }
	.track { display: flex; justify-content: space-between; align-items: center; margin: 0.5rem 0; font-weight: 600; }
	.pips { display: flex; gap: 0.4rem; }
	.pip { width: 26px; height: 26px; border-radius: 50%; border: 2px solid var(--line); }
	.pip.ok.on { background: var(--ok); border-color: var(--ok); }
	.pip.bad.on { background: var(--bad); border-color: var(--bad); }
	.actions { display: grid; gap: 0.45rem; margin-top: 1rem; }
	.log { padding-left: 1.2rem; font-size: 0.95rem; }
	.log li { margin: 0.35rem 0; }
	.log li:first-child { font-weight: 600; }
	section h2 { margin-top: 0; }
</style>
