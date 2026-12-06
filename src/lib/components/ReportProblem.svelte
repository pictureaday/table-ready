<!-- Table Ready — "Report a problem" button + inline form for a lesson, scenario or page | Version: 0.1.0 | Updated: 2026-12-06 11:00 EST -->
<script>
	import { page } from '$app/state';
	import { REPORT_CATEGORIES, LIMITS } from '$lib/feedback-rules.js';

	/** @type {{ kind: 'lesson'|'scenario'|'page', targetId: string, label?: string }} */
	let { kind, targetId, label = 'Report a problem' } = $props();

	let open = $state(false);
	let category = $state('mistake');
	let message = $state('');
	let busy = $state(false);
	let sent = $state(false);
	let error = $state('');
	const uid = $props.id();

	const user = $derived(page.data.user);
	const loginHref = $derived(`/account/login?next=${encodeURIComponent(page.url.pathname)}`);

	async function submit(e) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			const r = await fetch('/api/reports', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ kind, targetId, category, message })
			});
			const body = await r.json().catch(() => ({}));
			if (r.ok) {
				sent = true;
				open = false;
				message = '';
			} else {
				error = body.error || body.message || 'That didn\'t send. Please try again.';
			}
		} catch {
			error = 'That didn\'t send. Check your connection and try again.';
		} finally {
			busy = false;
		}
	}
</script>

<div class="report">
	{#if sent}
		<p class="small ok" role="status">✓ Thanks! Your report was sent to the site admin.</p>
	{:else if !open}
		<button type="button" class="linkish small" onclick={() => (open = true)} aria-expanded="false">⚑ {label}</button>
	{:else if !user}
		<p class="small">
			<a href={loginHref}>Sign in</a> to report a problem.
			<button type="button" class="linkish small" onclick={() => (open = false)}>Cancel</button>
		</p>
	{:else}
		<form class="card form" onsubmit={submit}>
			<p class="small muted head">Spotted a mistake or something confusing? Tell us what's wrong. Only the admin sees reports.</p>
			<label for="{uid}-cat">What kind of problem?</label>
			<select id="{uid}-cat" bind:value={category}>
				{#each REPORT_CATEGORIES as c}<option value={c.id}>{c.label}</option>{/each}
			</select>
			<label for="{uid}-msg">What's wrong?</label>
			<textarea
				id="{uid}-msg"
				rows="4"
				bind:value={message}
				minlength={LIMITS.reportMin}
				maxlength={LIMITS.reportMax}
				required
				placeholder="For example: the answer says 15 hits, but I think a tie misses because…"
			></textarea>
			{#if error}<p class="notice bad small" role="alert">{error}</p>{/if}
			<div class="row actions">
				<button class="btn small" disabled={busy || message.trim().length < LIMITS.reportMin}>{busy ? 'Sending…' : 'Send report'}</button>
				<button type="button" class="btn small ghost" onclick={() => (open = false)}>Cancel</button>
			</div>
		</form>
	{/if}
</div>

<style>
	.report { margin-top: 0.75rem; }
	.small { font-size: 0.88rem; }
	.ok { color: var(--ok); margin: 0; }
	.linkish { background: none; border: 0; padding: 0.2rem 0; color: var(--muted); cursor: pointer; font: inherit; text-decoration: underline; text-underline-offset: 2px; }
	.linkish:hover { color: var(--accent); }
	.form { box-shadow: none; background: var(--surface-2); }
	.form .head { margin-top: 0; }
	.actions { margin-top: 0.75rem; }
</style>
