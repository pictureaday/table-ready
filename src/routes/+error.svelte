<!-- Table Ready — error page | Version: 0.1.0 | Updated: 2026-12-05 18:05 EST -->
<script>
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status} · Table Ready</title></svelte:head>

<div class="card err">
	<span class="tag">Natural 1</span>
	<h1>{page.status === 404 ? "That page isn't here" : 'Something went wrong'}</h1>
	<p class="muted">{page.status === 404 ? 'The link may be old, or the page was moved.' : 'Please try again in a moment.'}</p>
	<a class="btn" href="/">Back to the tiers</a>
</div>

<style>
	.err { max-width: 520px; margin: 2rem auto; text-align: center; }
</style>
