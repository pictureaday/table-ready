<!-- Table Ready — root layout: header, nav, footer, progress sync | Version: 0.1.2 | Updated: 2026-12-06 11:45 EST -->
<script>
	import '../app.css';
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { invalidateAll } from '$app/navigation';
	import Logo from '$lib/components/Logo.svelte';
	import ReportProblem from '$lib/components/ReportProblem.svelte';
	import { initProgress, guestItemsForMerge, clearGuest } from '$lib/progress.svelte.js';

	let { data, children } = $props();
	let merged = $state(false);

	// Only touch the shared progress store in the browser (never during server rendering).
	$effect(() => {
		if (!browser) return;
		initProgress(data.user, data.serverProgress);
	});

	// After signing in or registering, fold any guest progress from this browser into the account.
	$effect(() => {
		if (!browser || !data.user) return;
		const guest = guestItemsForMerge();
		if (!guest) return;
		fetch('/api/progress/merge', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ items: guest })
		}).then((r) => {
			if (r.ok) {
				clearGuest();
				merged = true;
				invalidateAll();
			}
		});
	});

	const nav = [
		{ href: '/', label: 'Learn' },
		{ href: '/reference', label: 'Reference' },
		{ href: '/sims', label: 'Sims' },
		{ href: '/requests', label: 'Requests' }
	];
	// Lessons and scenarios have their own report buttons; account/admin pages don't need one.
	const pageReport = $derived(!['/topic', '/account', '/admin', '/requests'].some((p) => page.url.pathname.startsWith(p)) && page.status < 400);
	const active = (href) => (href === '/' ? ['/', '/tier', '/topic'].some((p) => (p === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(p))) : page.url.pathname.startsWith(href));
</script>

<a class="skip" href="#main">Skip to content</a>
<header class="site">
	<div class="container bar">
		<a class="brand" href="/"><Logo size={30} /><span>Table Ready</span></a>
		<nav aria-label="Main">
			{#each nav as n}
				<a href={n.href} aria-current={active(n.href) ? 'page' : undefined}>{n.label}</a>
			{/each}
			{#if data.user}
				{#if data.user.isAdmin}<a href="/admin" aria-current={page.url.pathname.startsWith('/admin') ? 'page' : undefined}>Admin</a>{/if}
				<a href="/account" aria-current={page.url.pathname.startsWith('/account') ? 'page' : undefined}>Account</a>
			{:else}
				<a class="signin" href="/account/login">Sign in</a>
			{/if}
		</nav>
	</div>
</header>

<main id="main" class="container">
	{#if merged}
		<p class="notice ok" role="status">Your guest progress from this browser has been added to your account.</p>
	{/if}
	{@render children()}
</main>

<footer class="container foot">
	{#if pageReport}
		{#key page.url.pathname}
			<ReportProblem kind="page" targetId={page.url.pathname} label="Report a problem with this page" />
		{/key}
	{/if}
	<p>
		<strong>Table Ready</strong> teaches the fifth edition (2024) core rules in its own words. It's compatible with fifth
		edition and isn't affiliated with or endorsed by Wizards of the Coast. <a href="/about">About &amp; credits</a>
	</p>
</footer>

<style>
	.skip { position: absolute; left: -999px; top: 0.5rem; background: var(--surface); padding: 0.5rem 1rem; z-index: 10; }
	.skip:focus { left: 0.5rem; }
	header.site { background: var(--surface); border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 5; }
	.bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 60px; flex-wrap: wrap; }
	.brand { display: flex; align-items: center; gap: 0.55rem; text-decoration: none; color: var(--accent); font-family: var(--font-head); font-size: 1.2rem; font-weight: 600; }
	nav { display: flex; gap: 0.25rem; overflow-x: auto; }
	nav a { text-decoration: none; color: var(--ink); padding: 0.45rem 0.7rem; border-radius: 8px; font-weight: 600; white-space: nowrap; }
	nav a:hover { background: var(--surface-2); color: var(--ink); }
	nav a[aria-current='page'] { color: var(--accent); background: var(--surface-2); }
	nav a.signin { border: 1px solid var(--accent); color: var(--accent); }
	main { padding-top: 1rem; padding-bottom: 2rem; min-height: 70vh; }
	.foot { border-top: 1px solid var(--line); padding-top: 1rem; padding-bottom: 2rem; color: var(--muted); font-size: 0.88rem; }
	@media (max-width: 560px) {
		.bar { padding-top: 0.4rem; padding-bottom: 0.4rem; }
		nav { width: 100%; gap: 0; justify-content: space-between; }
		nav a { padding: 0.45rem 0.4rem; font-size: 0.95rem; }
	}
</style>
