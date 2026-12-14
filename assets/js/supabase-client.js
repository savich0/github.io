import { SITE, isConfigured } from './config.js';

let clientPromise = null;

// Loads supabase-js only when the site is configured, so preview mode works offline.
export function getClient() {
  if (!isConfigured()) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
      .then(({ createClient }) => createClient(SITE.supabaseUrl, SITE.supabaseAnonKey));
  }
  return clientPromise;
}

export function publicFileUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.split('/').map(encodeURIComponent).join('/');
  return `${SITE.supabaseUrl}/storage/v1/object/public/articles/${clean}`;
}
