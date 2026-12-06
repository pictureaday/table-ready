<!-- Table Ready — forgot password page | Version: 0.1.1 | Updated: 2026-12-05 18:30 EST -->
<script>
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	// Writable derived: follows the server's echoed email after a failed submit, but stays editable.
	let email = $derived(form?.email ?? '');
</script>

<svelte:head><title>Forgot password · Table Ready</title></svelte:head>

<div class="auth card">
	<h1>Forgot your password?</h1>
	{#if !data.smtp}
		<p>
			This server can't send email yet, so password resets are handled by the site admin. Contact them and they can set a
			temporary password for you.
		</p>
		<p><a href="/account/login">← Back to sign in</a></p>
	{:else if form?.sent}
		<p class="notice ok" role="status">If an account exists for that email, a reset link is on its way. It works for 1 hour.</p>
		<p><a href="/account/login">← Back to sign in</a></p>
	{:else}
		{#if form?.error}<p class="notice bad" role="alert">{form.error}</p>{/if}
		<form method="POST" use:enhance>
			<label for="email">Email</label>
			<input id="email" name="email" type="email" autocomplete="email" required bind:value={email} />
			<div class="row actions"><button class="btn">Send reset link</button></div>
		</form>
	{/if}
</div>

<style>
	.auth { max-width: 440px; margin: 1.5rem auto; }
	.actions { margin-top: 1.2rem; }
</style>
