// Table Ready — tier page data
// Version: 0.1.0 | Updated: 2026-12-05 16:55 EST
import { error } from '@sveltejs/kit';

export async function load({ params, parent }) {
	const { tiers } = await parent();
	const tier = tiers.find((t) => String(t.n) === params.n);
	if (!tier) error(404, 'Not found');
	return { tier };
}
