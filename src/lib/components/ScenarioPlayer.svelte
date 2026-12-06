<!-- Table Ready — scenario player: situation → your turn → feedback | Version: 0.1.1 | Updated: 2026-12-06 11:10 EST -->
<script>
	import { grade, isAnswerReady } from '$lib/grading.js';
	import { record } from '$lib/progress.svelte.js';
	import ReportProblem from './ReportProblem.svelte';

	/** @type {{ scenarios: any[], refTerms?: Record<string,string>, onDone?: (score:{right:number,total:number,missed:string[]}) => void }} */
	let { scenarios, refTerms = {}, onDone } = $props();

	let index = $state(0);
	let answer = $state(null);
	let result = $state(null);
	let right = $state(0);
	let missed = $state([]);
	let round = $state(0); // bumps the shuffle when replaying

	const s = $derived(scenarios[index]);

	// Deterministic shuffle (same on server and client) so options aren't always in authored order.
	function seeded(str) {
		let h = 2166136261;
		for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
		return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
	}
	function shuffled(list, key) {
		const rnd = seeded(key);
		const a = [...list];
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(rnd() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	}
	const options = $derived(s && s.type !== 'turn' ? shuffled(s.options, `${s.id}:${round}`) : []);

	function reset() {
		answer = s?.type === 'multi' ? [] : s?.type === 'turn' ? {} : null;
		result = null;
	}
	$effect.pre(() => {
		void index;
		void round;
		reset();
	});

	function toggleMulti(id) {
		answer = answer.includes(id) ? answer.filter((x) => x !== id) : [...answer, id];
	}

	function submit() {
		result = grade(s, answer);
		record(`scenario:${s.id}`, result.correct);
		if (result.correct) right += 1;
		else missed = [...missed, s.id];
	}

	function next() {
		if (index + 1 < scenarios.length) {
			index += 1;
			// Move focus to the new question for keyboard and screen-reader users.
			queueMicrotask(() => document.getElementById('scenario-title')?.focus());
		} else {
			onDone?.({ right, total: scenarios.length, missed });
		}
	}

	export function restart() {
		index = 0;
		right = 0;
		missed = [];
		round += 1;
	}

	const pickClass = (id) => {
		if (!result) return '';
		const p = result.picks.find((x) => x.id === id);
		if (p) return p.ok ? 'picked ok' : 'picked bad';
		if (result.missed.some((m) => m.id === id)) return 'missed';
		if (s.type === 'turn' && !result.correct) {
			const opt = s.slots.flatMap((sl) => sl.options).find((o) => o.id === id);
			if (opt?.legal) return 'missed';
		}
		return 'dim';
	};
</script>

{#if s}
	<div class="player card">
		<div class="meta">
			<span class="tag">Scenario {index + 1} of {scenarios.length}</span>
			<span class="muted small">{s.type === 'turn' ? 'Build your turn' : s.type === 'multi' ? 'Choose all that apply' : 'Choose one'}</span>
		</div>
		<h2 id="scenario-title" tabindex="-1">{s.title}</h2>

		<section class="situation" aria-label="What you experience">
			<p>{s.situation}</p>
			{#if s.card?.length}
				<dl class="charcard">
					{#each s.card as row}
						<div><dt>{row.label}</dt><dd>{row.value}</dd></div>
					{/each}
				</dl>
			{/if}
		</section>

		<fieldset disabled={!!result}>
			<legend class="prompt">{s.prompt}</legend>

			{#if s.type === 'single'}
				{#each options as o (o.id)}
					<label class="opt {pickClass(o.id)}">
						<input type="radio" name="opt-{s.id}" value={o.id} checked={answer === o.id} onchange={() => (answer = o.id)} />
						<span>{o.text}</span>
					</label>
				{/each}
			{:else if s.type === 'multi'}
				{#each options as o (o.id)}
					<label class="opt {pickClass(o.id)}">
						<input type="checkbox" checked={answer?.includes(o.id)} onchange={() => toggleMulti(o.id)} />
						<span>{o.text}</span>
					</label>
				{/each}
			{:else}
				{#each s.slots as slot}
					<div class="slot">
						<div class="slot-name">{slot.name}</div>
						{#each slot.options as o (o.id)}
							<label class="opt {pickClass(o.id)}">
								<input
									type="radio"
									name="slot-{s.id}-{slot.name}"
									checked={answer?.[slot.name] === o.id}
									onchange={() => (answer = { ...answer, [slot.name]: o.id })}
								/>
								<span>{o.text}</span>
							</label>
						{/each}
					</div>
				{/each}
			{/if}
		</fieldset>

		{#if !result}
			<div class="row actions">
				<button class="btn" disabled={!isAnswerReady(s, answer)} onclick={submit}>Check my answer</button>
			</div>
		{:else}
			<div class="feedback {result.correct ? 'ok' : 'bad'}" role="status" aria-live="polite">
				<p class="verdict">
					{#if s.type === 'turn'}
						{result.correct ? '✓ That turn is legal.' : '✗ That turn breaks a rule.'}
					{:else}
						{result.correct ? '✓ Correct!' : '✗ Not quite.'}
					{/if}
				</p>
				<ul>
					{#each result.picks as p}
						<li class={p.ok ? 'good' : 'wrong'}>
							<strong>{p.slot ? `${p.slot}: ` : ''}{p.text}</strong><br />{p.why}
						</li>
					{/each}
					{#each result.conflicts as c}
						<li class="wrong"><strong>Those choices don't work together.</strong><br />{c.why}</li>
					{/each}
					{#each result.missed as m}
						<li class="good"><strong>Correct answer: {m.text}</strong><br />{m.why}</li>
					{/each}
				</ul>
				{#if s.type === 'turn' && !result.correct}
					<p class="small muted">Legal options in each part of the turn are now marked in green.</p>
				{/if}
				<p class="takeaway"><span class="tag">Rule</span> {s.takeaway}</p>
				{#if s.refs?.length}
					<p class="small">
						Look it up:
						{#each s.refs as r, i}<a href="/reference#{r}">{refTerms[r] || r}</a>{i < s.refs.length - 1 ? ' · ' : ''}{/each}
					</p>
				{/if}
			</div>
			<div class="row actions">
				<button class="btn" onclick={next}>{index + 1 < scenarios.length ? 'Next scenario →' : 'See results'}</button>
			</div>
		{/if}
		{#key s.id}
			<ReportProblem kind="scenario" targetId={s.id} label="Report a problem with this scenario" />
		{/key}
	</div>
{/if}

<style>
	.player h2 { margin-top: 0.25rem; outline: none; }
	.meta { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
	.small { font-size: 0.9rem; }
	.situation { background: var(--surface-2); border-radius: 10px; padding: 0.75rem 1rem; margin: 0.5rem 0 1rem; }
	.situation p { margin: 0 0 0.25rem; }
	.charcard { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 0.4rem 1rem; margin: 0.6rem 0 0; padding-top: 0.6rem; border-top: 1px dashed var(--line); }
	.charcard dt { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); font-weight: 700; }
	.charcard dd { margin: 0; font-weight: 600; }
	fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
	.prompt { font-weight: 700; font-size: 1.05rem; margin-bottom: 0.5rem; padding: 0; }
	.slot { margin: 0.75rem 0 1rem; }
	.slot-name { font-family: var(--font-head); font-size: 0.95rem; color: var(--accent); margin-bottom: 0.35rem; }
	.opt {
		display: flex; gap: 0.7rem; align-items: flex-start; font-weight: 400;
		margin: 0.4rem 0; padding: 0.65rem 0.8rem; border: 1px solid var(--line); border-radius: 10px;
		background: var(--surface); cursor: pointer; min-height: 44px;
	}
	.opt:hover { border-color: var(--gold); }
	.opt input { margin-top: 0.25rem; width: 1.1rem; height: 1.1rem; accent-color: var(--accent); flex: none; }
	.opt.picked.ok { border-color: var(--ok); background: var(--ok-bg); }
	.opt.picked.bad { border-color: var(--bad); background: var(--bad-bg); }
	.opt.missed { border-color: var(--ok); border-style: dashed; }
	.opt.dim { opacity: 0.6; }
	fieldset:disabled .opt { cursor: default; }
	.actions { margin-top: 1rem; }
	.feedback { margin-top: 1rem; border-radius: 10px; padding: 0.75rem 1rem; border: 1px solid var(--line); }
	.feedback.ok { background: var(--ok-bg); }
	.feedback.bad { background: var(--bad-bg); }
	.verdict { font-weight: 700; font-size: 1.1rem; margin: 0 0 0.5rem; }
	.feedback ul { padding-left: 1.1rem; margin: 0.25rem 0 0.75rem; }
	.feedback li { margin: 0.45rem 0; }
	.feedback li.good strong { color: var(--ok); }
	.feedback li.wrong strong { color: var(--bad); }
	.takeaway { background: var(--surface); border-radius: 8px; padding: 0.5rem 0.75rem; margin: 0.5rem 0; }
</style>
