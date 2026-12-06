<!-- Table Ready — reset password page | Version: 0.1.0 | Updated: 2026-12-05 17:30 EST -->
<script>
	import { enhance } from '$app/forms';
	let { data, form } = $props();
</script>

<svelte:head><title>Choose a new password · Table Ready</title><meta name="referrer" content="no-referrer" /></svelte:head>

<div class="auth card">
	<h1>Choose a new password</h1>
	{#if !data.valid}
		<p class="notice bad">This reset link has expired or was already used.</p>
		<p><a href="/account/forgot">Request a new link</a></p>
	{:else}
		{#if form?.error}<p class="notice bad" role="alert">{form.error}</p>{/if}
		<form method="POST" use:enhance>
			<label for="password">New password (12+ characters)</label>
			<input id="password" name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="128" />
			<label for="confirm">Confirm new password</label>
			<input id="confirm" name="confirm" type="password" autocomplete="new-password" required maxlength="128" />
			<div class="row actions"><button class="btn">Save new password</button></div>
		</form>
	{/if}
</div>

<style>
	.auth { max-width: 440px; margin: 1.5rem auto; }
	.actions { margin-top: 1.2rem; }
</style>
