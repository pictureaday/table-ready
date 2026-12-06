// Table Ready — account section: no shared caching of personal pages
// Version: 0.1.0 | Updated: 2026-12-05 17:30 EST
export function load({ setHeaders }) {
	setHeaders({ 'cache-control': 'no-store' });
}
