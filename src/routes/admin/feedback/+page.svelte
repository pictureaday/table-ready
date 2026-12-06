<!-- Table Ready — admin: problem reports and content requests | Version: 0.1.0 | Updated: 2026-12-06 11:20 EST -->
<script>
	import { enhance } from '$app/forms';
	import { REPORT_CATEGORIES, REPORT_STATUSES, REQUEST_STATUSES } from '$lib/feedback-rules.js';

	let { data, form } = $props();
	const catLabel = (id) => REPORT_CATEGORIES.find((c) => c.id === id)?.label ?? id;
	const fmt = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	const keep = () => async ({ update }) => update({ reset: false });
</script>

<svelte:head><title>Feedback · Admin · Table Ready</title></svelte:head>

<p><a href="/admin">← Admin</a></p>
<h1>Feedback</h1>
{#if form?.saved}<p class="notice ok" role="status">{form.saved}</p>{/if}
{#if form?.error}<p class="notice bad" role="alert">{form.error}</p>{/if}

<section>
	<h2>Problem reports</h2>
	<p class="muted small">Private reports from signed-in users. Fix the content file, restart the app, then mark the report resolved.</p>
	<div class="row tabs" role="group" aria-label="Report status">
		{#each REPORT_STATUSES as s}
			<a class="btn small {data.reportStatus === s ? '' : 'ghost'}" href="?reports={s}" aria-current={data.reportStatus === s ? 'page' : undefined}>{s}</a>
		{/each}
	</div>
	{#if !data.reports.length}<p class="muted">No {data.reportStatus} reports.</p>{/if}
	{#each data.reports as r (r.id)}
		<article class="card item">
			<p class="small muted top">
				#{r.id} · <strong>{catLabel(r.category)}</strong> · {fmt(r.created_at)} · {r.email}
			</p>
			<p class="target">
				{#if r.href}<a href={r.href}>{r.label}</a>{:else}{r.label}{/if}
				{#if r.target_kind === 'scenario'}<span class="muted small"> · id <code>{r.target_id}</code></span>{/if}
				{#if r.file}<span class="muted small"> · <code>{r.file}</code></span>{/if}
			</p>
			<p class="msg">{r.message}</p>
			<form method="POST" action="?/report" use:enhance={keep}>
				<input type="hidden" name="id" value={r.id} />
				<label for="rn-{r.id}" class="small">Private note (optional)</label>
				<input id="rn-{r.id}" name="note" type="text" maxlength="500" value={r.admin_note ?? ''} />
				<div class="row actions">
					{#each REPORT_STATUSES.filter((s) => s !== r.status) as s}
						<button class="btn small {s === 'resolved' ? '' : 'ghost'}" name="status" value={s}>Mark {s}</button>
					{/each}
				</div>
			</form>
		</article>
	{/each}
</section>

<section>
	<h2>Content requests</h2>
	<p class="muted small">Public, sorted by votes. Your note is shown publicly under the request. "Hidden" removes it from the public list (use it for spam or duplicates).</p>
	{#if !data.requests.length}<p class="muted">No requests yet.</p>{/if}
	{#each data.requests as r (r.id)}
		<article class="card item">
			<p class="small muted top">#{r.id} · <strong>{r.votes} {r.votes === 1 ? 'vote' : 'votes'}</strong> · {fmt(r.created_at)} · {r.email ?? '(deleted account)'}</p>
			<p class="target"><strong>{r.title}</strong></p>
			{#if r.details}<p class="msg">{r.details}</p>{/if}
			<form method="POST" action="?/request" use:enhance={keep}>
				<input type="hidden" name="id" value={r.id} />
				<div class="grid cols-2">
					<div>
						<label for="rs-{r.id}" class="small">Status</label>
						<select id="rs-{r.id}" name="status" value={r.status}>
							{#each REQUEST_STATUSES as s}<option value={s.id}>{s.label}</option>{/each}
						</select>
					</div>
					<div>
						<label for="rq-{r.id}" class="small">Public note (optional)</label>
						<input id="rq-{r.id}" name="note" type="text" maxlength="500" value={r.admin_note ?? ''} />
					</div>
				</div>
				<div class="row actions"><button class="btn small">Save</button></div>
			</form>
		</article>
	{/each}
</section>

<style>
	.small { font-size: 0.88rem; }
	.tabs { margin-bottom: 0.75rem; }
	.tabs a { text-transform: capitalize; }
	.item { margin-bottom: 0.75rem; }
	.top { margin: 0; }
	.target { margin: 0.35rem 0; }
	.msg { white-space: pre-line; overflow-wrap: anywhere; background: var(--surface-2); border-radius: 8px; padding: 0.5rem 0.75rem; }
	.actions { margin-top: 0.6rem; }
	label { margin-top: 0.4rem; }
</style>
