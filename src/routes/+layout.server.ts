import { STATIC } from '../lib/server/output';

// Pages are rendered on the server and sent without SvelteKit's client scripts: Spillway's HTML brings the few scripts its
// blocks need, and links load the next page as a whole. Turn this on for a route when you add components that need to run
// in the browser; see README.md.
export const csr = false;

// Static output (SPILLWAY_OUTPUT=static, README.md): every page is written to build/ at build time (vite.config.ts lists them).
export const prerender = STATIC;
