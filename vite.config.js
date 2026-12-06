// Table Ready — Vite configuration
// Version: 0.1.0 | Updated: 2026-12-05 14:15 EST
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	test: {
		include: ['tests/**/*.test.js'],
		environment: 'node'
	}
});
