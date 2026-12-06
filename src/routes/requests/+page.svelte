<!-- Table Ready — content requests: suggest new topics and vote on what gets made next | Version: 0.1.1 | Updated: 2026-12-06 11:45 EST -->
<script>
	import { enhance } from '$app/forms';
	import { LIMITS, REQUEST_STATUSES } from '$lib/feedback-rules.js';

	let { data, form } = $props();

	// Writable derived (see CLAUDE.md): keeps typed text after a failed submit, clears after success.
	let title = $derived(form?.created ? '' : (form?.title ?? ''));
	let details = $derived(form?.created ? '' : (form?.details ?? ''));
	let showForm = $state(false);
	let filter = $state('active');

	const statusLabel = (id) => REQUEST_STATUSES.find((s) => s.id === id)?.label ?? id;
	const active = (r) => r.status === 'open' || r.status === 'planned';
	const shown = $derived(data.requests.filter((r) => (filter === 'active' ? active(r) : !active(r))));
	const closedCount = $derived(data.requests.filter((r) => !active(r)).length);
	const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
</script>

<svelte:head><title>Content requests · Table Ready</title></svelte:head>

<div class="narrow">
	<h1>Content requests</h1>
	<p class="lead muted">
		What should Table Ready teach next? Vote for the ideas you want most, or suggest your own. The most-wanted ideas are
		at the top.
	</p>

	{#if data.user}
		{#if form?.created}
			<p class="notice ok" role="status">Thanks! Your request is on the list, with your vote already on it.</p>
		{/if}
		{#if !showForm && !form?.error}
			<button class="btn" onclick={() => (showForm = true)}>Suggest new content</button>
		{:else}
			<form class="card newreq" method="POST" action="?/create" use:enhance={() => async ({ result, update }) => { await update({ reset: false }); if (result.type === 'success') showForm = false; }}>
				<h2>Suggest new content</h2>
				<p class="small muted">Check the list below first. If someone already asked, vote for theirs instead. Requests are public, but your name and email aren't shown.</p>
				{#if form?.error}<p class="notice bad" role="alert">{form.error}</p>{/if}
				<label for="req-title">What would you like to learn?</label>
				<input id="req-title" name="title" type="text" required minlength={LIMITS.titleMin} maxlength={LIMITS.titleMax} bind:value={title} placeholder="For example: a lesson on fighting while mounted" />
				<label for="req-details">Details <span class="muted">(optional)</span></label>
				<textarea id="req-details" name="details" rows="4" maxlength={LIMITS.detailsMax} bind:value={details} placeholder="What confuses you, or what situation came up at your table?"></textarea>
				<div class="row actions">
					<button class="btn">Submit request</button>
					<button type="button" class="btn ghost" onclick={() => (showForm = false)}>Cancel</button>
				</div>
			</form>
		{/if}
	{:else}
		<p class="notice warn"><a href="/account/login?next=/requests">Sign in</a> or <a href="/account/register">create a free account</a> to suggest content and vote.</p>
	{/if}

	{#if form?.voteError}<p class="notice bad" role="alert">{form.voteError}</p>{/if}

	<div class="row filters" role="group" aria-label="Show requests">
		<button class="btn small {filter === 'active' ? '' : 'ghost'}" aria-pressed={filter === 'active'} onclick={() => (filter = 'active')}>Open and planned</button>
		<button class="btn small {filter === 'closed' ? '' : 'ghost'}" aria-pressed={filter === 'closed'} onclick={() => (filter = 'closed')}>Done and declined ({closedCount})</button>
	</div>

	{#if !shown.length}
		<p class="muted">{filter === 'active' ? 'No open requests yet. Be the first to suggest something!' : 'Nothing here yet.'}</p>
	{/if}

	<ol class="list">
		{#each shown as r (r.id)}
			<li class="card req">
				<div class="vote">
					{#if active(r) && data.user}
						<form method="POST" action="?/vote" use:enhance={() => async ({ update }) => update({ reset: false, invalidateAll: true })}>
							<input type="hidden" name="id" value={r.id} />
							<button class="votebtn {r.voted ? 'on' : ''}" aria-pressed={r.voted} aria-label="{r.voted ? 'Remove your vote for' : 'Vote for'} {r.title}" title={r.voted ? 'Remove your vote' : 'Vote for this'}>
								<span aria-hidden="true">▲</span>
							</button>
						</form>
					{:else}
						<span class="votebtn static" aria-hidden="true">▲</span>
					{/if}
					<span class="count" aria-label="{r.votes} {r.votes === 1 ? 'vote' : 'votes'}">{r.votes}</span>
				</div>
				<div class="body">
					<h2 class="title">{r.title}</h2>
					{#if r.details}<p class="details">{r.details}</p>{/if}
					<p class="small muted meta">
						<span class="status s-{r.status}">{statusLabel(r.status)}</span>
						<span>· {fmtDate(r.created_at)}</span>
						{#if r.mine}<span>· your request</span>{/if}
					</p>
					{#if r.admin_note}<p class="small note"><strong>From the admin:</strong> {r.admin_note}</p>{/if}
				</div>
			</li>
		{/each}
	</ol>
</div>

<style>
	.narrow { max-width: 760px; }
	.lead { font-size: 1.05rem; }
	.small { font-size: 0.9rem; }
	.newreq { margin: 0.5rem 0 1rem; }
	.newreq h2 { margin-top: 0; }
	.actions { margin-top: 1rem; }
	.filters { margin: 1.25rem 0 0.75rem; }
	.list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
	.req { display: flex; gap: 1rem; align-items: flex-start; }
	.vote { display: flex; flex-direction: column; align-items: center; min-width: 3rem; }
	.vote form { margin: 0; }
	.votebtn {
		display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px;
		border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--muted);
		cursor: pointer; font-size: 1.1rem;
	}
	.votebtn:hover { border-color: var(--accent); color: var(--accent); }
	.votebtn.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
	.votebtn.static { cursor: default; opacity: 0.5; }
	.count { font-weight: 700; font-size: 1.1rem; margin-top: 0.2rem; }
	.body { flex: 1; min-width: 0; }
	.title { font-size: 1.1rem; margin: 0.2rem 0 0.3rem; }
	.details { margin: 0 0 0.4rem; white-space: pre-line; overflow-wrap: anywhere; }
	.meta { margin: 0; }
	.status { font-weight: 700; }
	.s-planned { color: var(--accent-2); }
	.s-done { color: var(--ok); }
	.s-declined { color: var(--muted); }
	.note { background: var(--surface-2); border-radius: 8px; padding: 0.4rem 0.6rem; margin: 0.5rem 0 0; white-space: pre-line; }
</style>
