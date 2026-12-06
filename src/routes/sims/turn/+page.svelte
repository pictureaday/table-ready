<!-- Table Ready — turn planner sim (action economy) | Version: 0.1.1 | Updated: 2026-12-05 18:45 EST -->
<script>
	let speed = $state(30);
	let hasBonus = $state(false);
	let extraAttack = $state(false);

	let moved = $state(0);
	let budget = $state(30);
	let action = $state(null);
	let bonus = $state(null);
	let reaction = $state(null);
	let objectUsed = $state(false);
	let slotSpent = $state(false);
	let prone = $state(false);
	let difficult = $state(false);
	let disengaged = $state(false);
	let step = $state(5);
	let turn = $state(1);
	let log = $state([]);

	const left = $derived(budget - moved);

	function say(text, kind = 'info') {
		log = [{ text, kind }, ...log].slice(0, 16);
	}

	function startTurn(first = false) {
		if (!first) turn += 1;
		moved = 0; budget = Number(speed) || 0; action = null; bonus = null; objectUsed = false; slotSpent = false; disengaged = false;
		if (reaction) say('Your Reaction comes back at the start of your turn.');
		reaction = null;
		say(`Turn ${turn} begins. You have ${budget} ft of movement, an Action${hasBonus ? ', a Bonus Action' : ''}, a Reaction and a free object interaction.`);
	}

	function move(ft) {
		if (prone) return say('You are Prone. Stand up first (costs half your Speed), or crawl, which costs double.', 'bad');
		const cost = ft * (difficult ? 2 : 1);
		if (cost > left) return say(`Not enough movement: ${ft} ft${difficult ? ' of Difficult Terrain' : ''} costs ${cost} ft and you have ${left} ft left. Dash would add ${speed} ft.`, 'bad');
		moved += cost;
		say(`Moved ${ft} ft${difficult ? ` through Difficult Terrain (cost ${cost} ft)` : ''}. ${budget - moved} ft left.${!disengaged ? ' Leaving an enemy’s reach would provoke an Opportunity Attack.' : ''}`);
	}

	function stand() {
		if (!prone) return;
		const cost = Math.floor(speed / 2);
		if (cost > left || speed === 0) return say(`Standing costs ${cost} ft (half your Speed) and you have ${left} ft left.`, 'bad');
		moved += cost; prone = false;
		say(`Stood up for ${cost} ft (half your Speed). ${budget - moved} ft left.`);
	}

	function dropProne() {
		prone = true;
		say('Dropped Prone. That costs no movement. Ranged attacks against you now have Disadvantage, but melee attacks from within 5 ft have Advantage.');
	}

	function takeAction(name) {
		if (action) return say(`You already used your Action (${action}). One Action per turn.`, 'bad');
		if (name === 'Cast a leveled spell') {
			if (slotSpent) return say('You already spent a spell slot this turn. Only one spell slot per turn.', 'bad');
			slotSpent = true;
		}
		action = name;
		if (name === 'Dash') { budget += Number(speed); say(`Dash: +${speed} ft of movement. ${budget - moved} ft left.`); }
		else if (name === 'Disengage') { disengaged = true; say('Disengage: your movement won’t provoke Opportunity Attacks for the rest of this turn.'); }
		else if (name === 'Attack') say(extraAttack ? 'Attack action: two attacks (Extra Attack). You can move between them and draw or stow a weapon with each.' : 'Attack action: one attack. You can draw or stow a weapon as part of it.');
		else if (name === 'Dodge') say('Dodge: until your next turn, attackers you can see have Disadvantage, and you have Advantage on Dexterity saves.');
		else if (name === 'Cast a cantrip') say('Cast a cantrip (Magic action). No slot used.');
		else if (name === 'Cast a leveled spell') say('Cast a leveled spell (Magic action). That’s your one spell slot for this turn.');
		else if (name === 'Utilize') say('Utilize: used an object. This is how you get a second object interaction.');
		else say(`${name}.`);
	}

	function takeBonus(name) {
		if (!hasBonus) return say('You only have a Bonus Action if a feature, spell or item grants one. Tick "I have something that uses a Bonus Action" above to try it.', 'bad');
		if (bonus) return say(`You already used your Bonus Action (${bonus}).`, 'bad');
		if (name === 'Leveled spell (Bonus Action)') {
			if (slotSpent) return say('You already spent a spell slot this turn. You can’t cast a second leveled spell, but a cantrip is fine.', 'bad');
			slotSpent = true;
		}
		if (name === 'Light-weapon extra attack' && action !== 'Attack') return say('The Light-weapon extra attack needs you to have taken the Attack action with a Light weapon first.', 'bad');
		bonus = name;
		say(`Bonus Action: ${name}.`);
	}

	function takeReaction(name) {
		if (reaction) return say(`Your Reaction is used (${reaction}). It comes back at the start of your next turn.`, 'bad');
		if (name === 'Leveled Reaction spell' && slotSpent) return say('It’s your turn and you already spent a spell slot. A leveled Reaction spell would be a second slot.', 'bad');
		if (name === 'Leveled Reaction spell') slotSpent = true;
		reaction = name;
		say(`Reaction: ${name}. You get it back at the start of your next turn.`);
	}

	function interact() {
		if (objectUsed) return say('Your free object interaction is used. A second one needs the Utilize action.', 'bad');
		objectUsed = true;
		say('Free object interaction used (opened a door, picked something up…).');
	}

	startTurn(true);
</script>

<svelte:head><title>Turn planner · Table Ready</title></svelte:head>

<p><a href="/sims">← Sims</a></p>
<h1>Turn planner</h1>
<p class="muted">Spend your turn and the planner points out anything that breaks the rules.</p>

<section class="card setup">
	<div class="row">
		<div class="f"><label for="spd">Speed (ft)</label><input id="spd" type="number" min="0" max="120" step="5" bind:value={speed} /></div>
		<label class="check"><input type="checkbox" bind:checked={hasBonus} /> I have something that uses a Bonus Action</label>
		<label class="check"><input type="checkbox" bind:checked={extraAttack} /> I have Extra Attack</label>
	</div>
</section>

<div class="grid cols-2 main">
	<section class="card">
		<div class="economy">
			<div class="res"><span>Movement</span><strong>{left} / {budget} ft</strong></div>
			<div class="res" class:used={action}><span>Action</span><strong>{action ?? 'Ready'}</strong></div>
			<div class="res" class:used={bonus} class:na={!hasBonus}><span>Bonus Action</span><strong>{hasBonus ? (bonus ?? 'Ready') : 'None granted'}</strong></div>
			<div class="res" class:used={reaction}><span>Reaction</span><strong>{reaction ?? 'Ready'}</strong></div>
			<div class="res" class:used={objectUsed}><span>Object interaction</span><strong>{objectUsed ? 'Used' : 'Free'}</strong></div>
			<div class="res" class:used={slotSpent}><span>Spell slot this turn</span><strong>{slotSpent ? 'Spent' : 'Available'}</strong></div>
		</div>
		{#if log[0]}<p class="latest {log[0].kind}" aria-live="polite">{log[0].text}</p>{/if}

		<h3>Move</h3>
		<div class="row">
			<select bind:value={step} aria-label="Distance">{#each [5, 10, 15, 20, 30] as s}<option value={s}>{s} ft</option>{/each}</select>
			<button class="btn small" onclick={() => move(Number(step))}>Move</button>
			<label class="check"><input type="checkbox" bind:checked={difficult} /> Difficult Terrain</label>
		</div>
		<div class="row gap">
			{#if prone}<button class="btn small secondary" onclick={stand}>Stand up</button>{:else}<button class="btn small ghost" onclick={dropProne}>Drop Prone</button>{/if}
			<button class="btn small ghost" onclick={interact}>Object interaction</button>
		</div>

		<h3>Action</h3>
		<div class="btns">
			{#each ['Attack', 'Dash', 'Disengage', 'Dodge', 'Help', 'Hide', 'Cast a cantrip', 'Cast a leveled spell', 'Ready', 'Utilize'] as a}
				<button class="btn small ghost" onclick={() => takeAction(a)}>{a}</button>
			{/each}
		</div>
		<h3>Bonus Action</h3>
		<div class="btns">
			{#each ['Leveled spell (Bonus Action)', 'Cantrip (Bonus Action)', 'Light-weapon extra attack', 'Class feature'] as b}
				<button class="btn small ghost" onclick={() => takeBonus(b)}>{b}</button>
			{/each}
		</div>
		<h3>Reaction</h3>
		<div class="btns">
			{#each ['Opportunity Attack', 'Leveled Reaction spell', 'Release a Readied action'] as r}
				<button class="btn small ghost" onclick={() => takeReaction(r)}>{r}</button>
			{/each}
		</div>
		<div class="row gap"><button class="btn" onclick={() => startTurn()}>End turn → start next turn</button></div>
	</section>

	<section class="card">
		<h2>Rules check</h2>
		<ol class="log">
			{#each log as l}<li class={l.kind}>{l.text}</li>{/each}
		</ol>
	</section>
</div>

<style>
	.setup .row { align-items: flex-end; }
	.f { width: 120px; }
	.check { display: flex; gap: 0.5rem; align-items: center; font-weight: 400; margin: 0.4rem 0; }
	.main { margin-top: 1rem; }
	.economy { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.4rem; }
	.res { border: 1px solid var(--gold); border-radius: 8px; padding: 0.4rem 0.6rem; display: flex; flex-direction: column; }
	.res span { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); font-weight: 700; }
	.res.used { border-color: var(--line); background: var(--surface-2); opacity: 0.75; }
	.res.na { border-style: dashed; border-color: var(--line); }
	.btns { display: flex; flex-wrap: wrap; gap: 0.35rem; }
	.gap { margin-top: 0.6rem; }
	select { width: auto; }
	h3 { margin: 1rem 0 0.4rem; font-size: 1rem; }
	section h2 { margin-top: 0; }
	.latest { margin: 0.75rem 0 0; padding: 0.5rem 0.75rem; border-radius: 8px; background: var(--surface-2); font-size: 0.95rem; }
	.latest.bad { background: var(--bad-bg); color: var(--bad); font-weight: 600; }
	.log { padding-left: 1.2rem; font-size: 0.95rem; }
	.log li { margin: 0.4rem 0; }
	.log li.bad { color: var(--bad); font-weight: 600; }
	.log li:first-child { font-weight: 600; }
</style>
