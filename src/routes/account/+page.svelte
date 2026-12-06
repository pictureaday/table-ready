<!-- Table Ready — account settings page | Version: 0.1.0 | Updated: 2026-12-05 17:25 EST -->
<script>
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { tierStats } from '$lib/progress.svelte.js';
	import ProgressBar from '$lib/components/ProgressBar.svelte';

	let { data, form } = $props();
	const msg = (s) => (form?.section === s ? form : null);
	let confirmReset = $state(false);
</script>

<svelte:head><title>Your account · Table Ready</title></svelte:head>

<div class="narrow">
	<h1>Your account</h1>
	{#if data.welcome}<p class="notice ok">Welcome aboard! Your progress now saves to your account.</p>{/if}
	{#if data.verified}<p class="notice ok">Thanks, your email address is confirmed.</p>{/if}
	{#if form?.error && !form.section}<p class="notice bad" role="alert">{form.error}</p>{/if}

	<section class="card">
		<h2>Progress</h2>
		{#each data.tiers as t}
			{@const st = tierStats(t.topics)}
			<p class="tierline"><span>Tier {t.n}: {t.title}</span><span class="muted">{st.have}/{st.total}</span></p>
			<ProgressBar pct={st.pct} label="Tier {t.n}" />
		{/each}
		{#if msg('progress')?.success}<p class="notice ok">{msg('progress').success}</p>{/if}
		<div class="row space">
			{#if !confirmReset}
				<button class="btn ghost small" onclick={() => (confirmReset = true)}>Reset my progress…</button>
			{:else}
				<form method="POST" action="?/resetprogress" use:enhance={() => async ({ update }) => { await update(); confirmReset = false; invalidateAll(); }}>
					<span>Erase all progress? This can't be undone.</span>
					<button class="btn danger small">Yes, reset</button>
					<button type="button" class="btn ghost small" onclick={() => (confirmReset = false)}>Cancel</button>
				</form>
			{/if}
		</div>
	</section>

	<section class="card">
		<h2>Email</h2>
		<p>{data.email} {#if data.emailVerified}<span class="ok">✓ confirmed</span>{:else if data.smtp}<span class="muted">(not confirmed yet)</span>{/if}</p>
		{#if !data.emailVerified && data.smtp}
			{#if msg('verify')?.error}<p class="notice bad">{msg('verify').error}</p>{/if}
			{#if msg('verify')?.success}<p class="notice ok">{msg('verify').success}</p>{/if}
			<form method="POST" action="?/resend" use:enhance><button class="btn ghost small">Resend confirmation email</button></form>
		{/if}
	</section>

	<section class="card">
		<h2>Change password</h2>
		{#if msg('password')?.error}<p class="notice bad" role="alert">{msg('password').error}</p>{/if}
		{#if msg('password')?.success}<p class="notice ok">{msg('password').success}</p>{/if}
		<form method="POST" action="?/password" use:enhance>
			<label for="current">Current password</label>
			<input id="current" name="current" type="password" autocomplete="current-password" required />
			<label for="next">New password (12+ characters)</label>
			<input id="next" name="next" type="password" autocomplete="new-password" required minlength="12" maxlength="128" />
			<label for="confirm">Confirm new password</label>
			<input id="confirm" name="confirm" type="password" autocomplete="new-password" required maxlength="128" />
			<div class="row space"><button class="btn">Change password</button></div>
		</form>
	</section>

	<section class="card">
		<h2>Sessions</h2>
		<div class="row">
			<form method="POST" action="?/logout"><button class="btn secondary">Sign out</button></form>
			<form method="POST" action="?/signoutall"><button class="btn ghost">Sign out on all devices</button></form>
		</div>
	</section>

	<section class="card danger-zone">
		<h2>Delete account</h2>
		<p class="muted">Permanently deletes your account and all saved progress.</p>
		{#if msg('delete')?.error}<p class="notice bad" role="alert">{msg('delete').error}</p>{/if}
		<form method="POST" action="?/delete" use:enhance>
			<label for="delpw">Enter your password to confirm</label>
			<input id="delpw" name="password" type="password" autocomplete="current-password" required />
			<div class="row space"><button class="btn danger">Delete my account</button></div>
		</form>
	</section>
</div>

<style>
	.narrow { max-width: 640px; display: grid; gap: 1rem; }
	.narrow h1 { margin-bottom: 0; }
	section h2 { margin-top: 0; }
	.tierline { display: flex; justify-content: space-between; margin: 0.75rem 0 0.3rem; font-weight: 600; }
	.space { margin-top: 1rem; }
	.ok { color: var(--ok); font-weight: 600; }
	form span { margin-right: 0.5rem; }
	.danger-zone { border-color: color-mix(in srgb, var(--bad) 40%, var(--line)); }
</style>
