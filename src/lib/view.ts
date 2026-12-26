/**
 * What the server answers for a request (src/lib/server/spillway.ts, `resolveView`) and the Svelte pages lay out. Types
 * only, so the components can import them.
 */
import type { FrameLayout, LanguageLink, PublicMenuItem } from '@spillway-cms/client';

export interface HeadData {
  title: string;
  description?: string;
  canonical?: string;
  alternates: { hreflang: string; href: string }[];
  ogImage?: string;
  noindex: boolean;
  /** JSON-LD, already escaped for a <script> element. */
  jsonLd: string[];
  /** Spillway's CSS for the page, in order: the theme variables, the block styles and the page's block-style rules. */
  css: string[];
  /** The site's motion level when the page animates, for data-sw-motion on <html>. */
  motion: 'subtle' | 'expressive' | null;
}

export interface Shell {
  siteName: string;
  footerNote: string[];
  lang: string;
  main: PublicMenuItem[];
  footer: PublicMenuItem[];
  /** Brand → Header and footer → Layout (site.frame, frameLayout): the layout keys, the header's button and the footer's band, links ready. */
  layout: FrameLayout;
  /** The top bar's links (the utility menu) for the Top bar and main bar layout; empty otherwise. */
  topBar: PublicMenuItem[];
  /** One link per site locale; empty for a site with one locale. */
  languages: LanguageLink[];
  /** The published brand's stylesheet when it is newer than the one the last build wrote (use that one), else null. */
  brandCss: string | null;
  /** Whether search fields suggest pages while visitors type (Site settings → Search). */
  suggestions: boolean;
  /** The search page in the current locale (/search, /es/search). */
  searchPath: string;
  preview: boolean;
  /** Members are set up (README.md, Members): the header offers Sign in, or the member's name and Sign out. */
  members: boolean;
  /** The signed-in member, or null. */
  member: { name?: string; email?: string } | null;
  /** The home page's link (under the base path with static output). */
  home: string;
  /** Static output on a site with accounts on: Sign in and Account on the Spillway site itself; else null. */
  siteAccount: { signIn: string; account: string } | null;
  /** Static output: the base path, the Spillway site and its search page, for the scripts that run in the browser; null with server output. */
  static: { basePath: string; spillwayUrl: string; siteSearch: string } | null;
}

/** One search result: the page and the passage that matched, with the matched words marked. */
export interface SearchHit {
  id: string;
  title: string;
  href: string;
  snippet: { text: string; hit: boolean }[];
}

export interface SearchView {
  q: string;
  page: number;
  pages: number;
  total: number;
  results: SearchHit[];
  /** Set when Spillway could not answer the search. */
  error?: string;
}

export type View =
  | { kind: 'page'; shell: Shell; head: HeadData; body: string; scripts: string[] }
  | { kind: 'search'; shell: Shell; head: HeadData; search: SearchView }
  | { kind: 'not-found'; shell: Shell; head: HeadData }
  /** Static output: a redirect in Spillway, written as a page that sends the browser on to `to`. */
  | { kind: 'redirect'; shell: Shell; head: HeadData; to: string }
  /** A members-only page this visitor may not see: `forbidden` for a member without the group, else a sign-in is needed. */
  | { kind: 'members-only'; shell: Shell; head: HeadData; forbidden: boolean; path: string };
