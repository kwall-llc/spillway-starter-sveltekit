// Static output only (SPILLWAY_OUTPUT=static, README.md): after `vite build` has written build/, names the not-found page
// 404.html (the static host answers unknown paths with it) and drops the __data.json files SvelteKit writes beside each page
// (they serve its client-side navigation, which these pages do not use: csr is off), then copies the media the pages use from Spillway into build/media
// and points the pages at the copies, under the base path. The front end then serves its own images, so they show even when the
// Spillway site is locked. Runs after every build (postbuild). SPILLWAY_STATIC_MEDIA=remote leaves every image at Spillway's
// address instead.
import fs from 'node:fs';
import path from 'node:path';
import { localizeStaticMedia, staticMediaOptionsFromEnv } from '@spillway-cms/client/static-media';

try {
  process.loadEnvFile('.env'); // never overrides a variable that is already set
} catch {
  // no such file
}

if ((process.env.SPILLWAY_OUTPUT ?? '').trim().toLowerCase() === 'static') {
  const out = 'build';
  const notFound = path.join(out, '__spillway-not-found.html');
  if (fs.existsSync(notFound)) fs.renameSync(notFound, path.join(out, '404.html'));
  dropData(out);
  const options = staticMediaOptionsFromEnv(out);
  if (options) await localizeStaticMedia(options);
  else console.log('[spillway] static media: SPILLWAY_STATIC_MEDIA=remote, so the pages load media from Spillway');
}

/** Removes every __data.json under `dir`, and the folders that leaves empty. */
function dropData(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      dropData(p);
      if (!fs.readdirSync(p).length) fs.rmdirSync(p);
    } else if (entry.name === '__data.json') fs.rmSync(p);
  }
}
