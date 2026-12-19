// The test site (testnivas.v05.in) shows its own logo, icons and name so it can't be mistaken for the live site.
// It switches on by the site address, so the same code on nivas.v05.in always shows the normal Nivas look.
import { useEffect, useState } from 'react';

export const TEST_HOSTS = /^(testnivas\.v05\.in|nivas-jnvrr-git-test-[a-z0-9-]+\.vercel\.app)$/i;
export const isTestSite = () => typeof location !== 'undefined' && TEST_HOSTS.test(location.hostname);

/** "logo.png" on the live site, "test/logo.png" on the test site. Decided after the page loads, so the saved page stays the same for both. */
export function useBrandSrc(file: string) {
  const [test, setTest] = useState(false);
  useEffect(() => { setTest(isTestSite()); }, []);
  return test ? `test/${file}` : file;
}
