<!-- Table Ready — sign-in page | Version: 0.1.1 | Updated: 2026-12-05 18:30 EST -->
<script>
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	// Writable derived: follows the server's echoed email after a failed submit, but stays editable.
	let email = $derived(form?.email ?? '');
	let busy = $state(false);
</script>

<svelte:head><title>Sign in · Table Ready</title></svelte:head>

<div class="auth card">
	<h1>Sign in</h1>
	{#if data.reset}<p class="notice ok">Your password was changed. Sign in with the new one.</p>{/if}
	{#if form?.error}<p class="notice bad" role="alert">{form.error}</p>{/if}
	<form method="POST" use:enhance={() => { busy = true; return async ({ update }) => { await update(); busy = false; }; }}>
		<label for="email">Email</label>
		<input id="email" name="email" type="email" autocomplete="email" required bind:value={email} />
		<label for="password">Password</label>
		<input id="password" name="password" type="password" autocomplete="current-password" required />
		<div class="row actions">
			<button class="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
			<a href="/account/forgot">Forgot password?</a>
		</div>
	</form>
	{#if data.allowRegistration}
		<p class="muted">New here? <a href="/account/register">Create a free account</a>, or just <a href="/">keep learning as a guest</a>.</p>
	{/if}
</div>

<style>
	.auth { max-width: 440px; margin: 1.5rem auto; }
	.actions { margin-top: 1.2rem; justify-content: space-between; }
</style>
