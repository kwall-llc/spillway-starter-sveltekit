// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    interface Locals {
      /** Set by the page's load: the language and the motion level for <html> (src/hooks.server.ts writes them). */
      lang?: string;
      motion?: string | null;
      /** Set by the page's load when there is no page at the address, so the answer is a 404. */
      notFound?: boolean;
      /** The signed-in member (src/hooks.server.ts, README.md Members), or null. */
      member?: import('@spillway-cms/client/members').MemberSession | null;
      /** Set by the page's load for a members-only page this visitor may not see: 401, or 403 for a member without the group. */
      membersOnly?: 401 | 403;
    }
  }
}

export {};
