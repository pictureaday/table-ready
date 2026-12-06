<!-- Table Ready — registration page | Version: 0.1.1 | Updated: 2026-12-05 18:30 EST -->
<script>
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	// Writable derived: follows the server's echoed email after a failed submit, but stays editable.
	let email = $derived(form?.email ?? '');
	let busy = $state(false);
	let pw = $state('');
</script>

<svelte:head><title>Create account · Table Ready</title></svelte:head>

<div class="auth card">
	<h1>Create a free account</h1>
	<p class="muted">An account saves your progress on our server so it follows you to any device.</p>
	{#if !data.allowRegistration}
		<p class="notice warn">New sign-ups are currently closed.</p>
	{:else}
		{#if form?.error}<p class="notice bad" role="alert">{form.error}</p>{/if}
		<form method="POST" use:enhance={() => { busy = true; return async ({ update }) => { await update({ reset: false }); busy = false; }; }}>
			<label for="email">Email</label>
			<input id="email" name="email" type="email" autocomplete="email" required bind:value={email} />
			<label for="password">Password</label>
			<input id="password" name="password" type="password" autocomplete="new-password" required minlength={data.minLength} maxlength="128" bind:value={pw} aria-describedby="pwhelp" />
			<p id="pwhelp" class="help muted">
				At least {data.minLength} characters ({pw.length} so far). A few random words make a strong, memorable password.
				We reject common and previously breached passwords.
			</p>
			<label for="confirm">Confirm password</label>
			<input id="confirm" name="confirm" type="password" autocomplete="new-password" required maxlength="128" />
			<div class="hp" aria-hidden="true">
				<label for="website">Website</label>
				<input id="website" name="website" type="text" tabindex="-1" autocomplete="off" />
			</div>
			<div class="row actions">
				<button class="btn" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
			</div>
		</form>
		<p class="muted small">
			If you've been learning as a guest in this browser, your progress is added to your new account automatically.
		</p>
		<p class="muted">Already have an account? <a href="/account/login">Sign in</a></p>
	{/if}
</div>

<style>
	.auth { max-width: 460px; margin: 1.5rem auto; }
	.help { font-size: 0.88rem; margin: 0.3rem 0 0; }
	.actions { margin-top: 1.2rem; }
	.small { font-size: 0.9rem; }
	.hp { position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden; }
</style>
