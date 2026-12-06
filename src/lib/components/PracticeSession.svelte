<!-- Table Ready — a practice run (scenario player + results screen) | Version: 0.1.0 | Updated: 2026-12-05 17:05 EST -->
<script>
	import ScenarioPlayer from './ScenarioPlayer.svelte';

	let { scenarios, refTerms, backHref, backLabel, next = null } = $props();

	let run = $state(0);
	// svelte-ignore state_referenced_locally
	let list = $state(scenarios); // the parent re-creates this component (via {#key}) when the topic changes
	let summary = $state(null);

	function finish(s) {
		summary = s;
	}
	function retryMissed() {
		list = scenarios.filter((x) => summary.missed.includes(x.id));
		summary = null;
		run += 1;
	}
	function retryAll() {
		list = scenarios;
		summary = null;
		run += 1;
	}
</script>

{#if summary}
	<div class="card results" role="status">
		<span class="tag">Results</span>
		<h2>{summary.right} of {summary.total} correct</h2>
		<p class="muted">
			{#if summary.right === summary.total}
				Flawless. You know this one.
			{:else if summary.right / summary.total >= 0.7}
				Solid! Review the ones you missed and you'll have it.
			{:else}
				Worth another look. Reread the lesson, then try the ones you missed.
			{/if}
		</p>
		<div class="row">
			{#if summary.missed.length}<button class="btn" onclick={retryMissed}>Retry the {summary.missed.length} I missed</button>{/if}
			<button class="btn secondary" onclick={retryAll}>Start over</button>
			{#if next}<a class="btn ghost" href={next.href}>{next.label}</a>{/if}
			<a class="btn ghost" href={backHref}>{backLabel}</a>
		</div>
	</div>
{:else}
	{#key run}
		<ScenarioPlayer scenarios={list} {refTerms} onDone={finish} />
	{/key}
{/if}

<style>
	.results h2 { margin-top: 0.25rem; }
</style>
