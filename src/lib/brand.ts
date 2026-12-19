// The test site (testnivas.v05.in) shows its own logo, icons and name so it can't be mistaken for the live site.
// It switches on by the site address, so the same code on nivas.v05.in always shows the normal Nivas look.
import { useEffect, useState } from 'react';

export const TEST_HOSTS = /^(testnivas\.v05\.in|nivas-jnvrr-git-test-[a-z0-9-]+\.vercel\.app)$/i;
export const isTestSite = () => typeof location !== 'undefined' && TEST_HOSTS.test(location.hostname);

/** "logo.png" on the live site, "test/logo.png" on the test site. Decided after the page loads, so the saved page stays the same for both. */
export function useBrandSrc(file: string) {
  const [test, setTest] = useState(false);
  useEffect(() => { const t = isTestSite(); setTest(t); if (t) applyTestHead(); }, []);
  return test ? `test/${file}` : file;
}

/** Name, icons and colour of the test site. The page head sets them early too; this repeats it after the app has started. */
export function applyTestHead() {
  const q = (s: string) => document.querySelector(s) as any;
  document.documentElement.classList.add('nivas-test');
  const set = (sel: string, k: string, v: string) => { const el = q(sel); if (el && el[k] !== v && el.getAttribute(k === 'content' ? 'content' : 'href') !== v) el.setAttribute(k === 'content' ? 'content' : 'href', v); };
  set('link[rel=manifest]', 'href', 'manifest-test.webmanifest');
  set('link[rel=icon]', 'href', 'test/favicon.png');
  set('link[rel=apple-touch-icon]', 'href', 'test/apple-touch-icon.png');
  set('meta[name=apple-mobile-web-app-title]', 'content', 'Nivas Test');
  set('meta[name=theme-color]', 'content', '#1565c0');
  if (document.title !== 'Nivas Test') document.title = 'Nivas Test';
}
