<!-- Table Ready — admin page | Version: 0.1.1 | Updated: 2026-12-06 11:20 EST -->
<script>
	import { enhance } from '$app/forms';
	let { data, form } = $props();
</script>

<svelte:head><title>Admin · Table Ready</title></svelte:head>

<h1>Admin</h1>
<div class="grid cols-3 stats">
	<div class="card"><span class="tag">Accounts</span><p class="big">{data.users}</p></div>
	<div class="card"><span class="tag">Active this week</span><p class="big">{data.week}</p></div>
	<div class="card">
		<span class="tag">Setup</span>
		<p class="small">Email: {data.smtp ? '✓ SMTP configured' : '✗ not configured'}<br />Sign-ups: {data.registration ? 'open' : 'closed'}</p>
	</div>
</div>

<a class="card feedback" href="/admin/feedback">
	<h2>Feedback</h2>
	<p>
		<strong>{data.feedback.openReports}</strong> open problem {data.feedback.openReports === 1 ? 'report' : 'reports'} ·
		<strong>{data.feedback.openRequests}</strong> open content {data.feedback.openRequests === 1 ? 'request' : 'requests'}
	</p>
</a>

<div class="grid cols-2">
	<section class="card">
		<h2>Set a temporary password</h2>
		<p class="muted small">For users who forgot their password while email isn't set up. Signs them out everywhere. Share the password privately and ask them to change it on their Account page.</p>
		{#if form?.temp}
			<p class="notice ok">Temporary password for <strong>{form.email}</strong>:<br /><code class="pw">{form.temp}</code><br /><small>Shown only once.</small></p>
		{:else if form?.error && !form?.deleted}<p class="notice bad">{form.error}</p>{/if}
		<form method="POST" action="?/temppass" use:enhance>
			<label for="tp-email">User's email</label>
			<input id="tp-email" name="email" type="email" required />
			<div class="row space"><button class="btn">Generate temporary password</button></div>
		</form>
	</section>

	<section class="card">
		<h2>Delete an account</h2>
		{#if form?.deleted}<p class="notice ok">Deleted {form.deleted}.</p>{/if}
		<form method="POST" action="?/delete" use:enhance>
			<label for="del-email">User's email</label>
			<input id="del-email" name="email" type="email" required />
			<label for="del-confirm">Type it again to confirm</label>
			<input id="del-confirm" name="confirm" type="email" required />
			<div class="row space"><button class="btn danger">Delete account</button></div>
		</form>
	</section>
</div>

<section class="card review">
	<h2>Content review</h2>
	<p class="muted small">
		Mark items reviewed by changing <code>status: draft</code> to <code>status: checked</code> in the files below, then restart the app.
		Reference entries: {data.refs.checked}/{data.refs.total} checked.
	</p>
	{#each data.review as tier}
		<h3>Tier {tier.n}: {tier.title}</h3>
		<div class="tablewrap">
			<table>
				<thead><tr><th>Topic</th><th>Lesson</th><th>Scenarios checked</th><th>Files</th></tr></thead>
				<tbody>
					{#each tier.topics as t}
						<tr>
							<td><a href="/topic/{t.id}">{t.title}</a></td>
							<td class={t.lesson}>{t.lesson}</td>
							<td class={t.checked === t.scenarios ? 'checked' : 'draft'}>{t.checked}/{t.scenarios}</td>
							<td><code>{t.file}</code>{#if t.scenarioFile}<br /><code>{t.scenarioFile}</code>{/if}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/each}
</section>

<style>
	.stats { margin-bottom: 1rem; }
	.feedback { display: block; margin-bottom: 1rem; text-decoration: none; color: inherit; }
	.feedback:hover { border-color: var(--gold); color: inherit; }
	.feedback h2 { margin: 0 0 0.3rem; color: var(--accent); }
	.feedback p { margin: 0; }
	.big { font-size: 2rem; font-family: var(--font-head); margin: 0.2rem 0 0; }
	.small { font-size: 0.9rem; }
	.space { margin-top: 1rem; }
	section h2 { margin-top: 0; }
	.pw { font-size: 1.1rem; user-select: all; }
	.review { margin-top: 1rem; }
	.tablewrap { overflow-x: auto; }
	table { border-collapse: collapse; width: 100%; font-size: 0.92rem; }
	th, td { text-align: left; padding: 0.4rem 0.5rem; border-bottom: 1px solid var(--line); vertical-align: top; }
	td.draft { color: var(--gold); font-weight: 600; }
	td.checked { color: var(--ok); font-weight: 600; }
	code { font-size: 0.8rem; }
</style>
