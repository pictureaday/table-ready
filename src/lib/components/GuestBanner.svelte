<!-- Table Ready — guest-mode warning banner | Version: 0.1.0 | Updated: 2026-12-05 16:40 EST -->
<script>
	import { onMount } from 'svelte';
	let { compact = false } = $props();
	let hidden = $state(false);
	const KEY = 'tr_guest_banner_hidden_until';

	onMount(() => {
		try {
			hidden = Number(localStorage.getItem(KEY) || 0) > Date.now();
		} catch {}
	});

	function dismiss() {
		hidden = true;
		// Dismissal lasts a week, then the reminder comes back.
		try {
			localStorage.setItem(KEY, String(Date.now() + 7 * 86400_000));
		} catch {}
	}
</script>

{#if compact}
	<p class="notice warn small">
		<strong>Guest mode:</strong> progress is saved only in this browser. It won't follow you to other devices and is lost
		if you clear your browser data. <a href="/account/register">Create a free account</a> to keep it.
	</p>
{:else if !hidden}
	<div class="guest notice warn" role="status">
		<div>
			<strong>You're using Table Ready as a guest.</strong>
			Your progress is stored only in this browser. It won't carry over to other devices, and it's erased if you clear
			your browser's cookies and site data.
			<a href="/account/register">Create a free account</a> to keep it. Your guest progress comes with you.
		</div>
		<button class="btn ghost small" onclick={dismiss} aria-label="Dismiss guest mode notice">Got it</button>
	</div>
{/if}

<style>
	.guest { display: flex; gap: 0.75rem; align-items: flex-start; justify-content: space-between; }
	.small { font-size: 0.92rem; }
	@media (max-width: 560px) { .guest { flex-direction: column; } }
</style>
