<!-- Table Ready — progress bar | Version: 0.1.0 | Updated: 2026-12-05 16:40 EST -->
<script>
	let { pct = 0, label = '' } = $props();
</script>

<div class="bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label={label || 'Progress'}>
	<span style="width: {Math.max(0, Math.min(100, pct))}%"></span>
</div>

<style>
	.bar { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; border: 1px solid var(--line); }
	span { display: block; height: 100%; background: linear-gradient(90deg, var(--gold), var(--accent)); border-radius: 99px; transition: width 0.4s ease; }
</style>
