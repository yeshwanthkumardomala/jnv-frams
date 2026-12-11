'use client';
import { Page } from '@/components/kit';
import SharePreview from '@/components/SharePreview';

// Super admin page: share a time-limited preview and answer preview requests.
export default function ShareApp() {
  return (
    <Page title="Share a preview" sub="Send a link so someone can look at the app for a short time. They see sample data only and never get an account.">
      <SharePreview />
    </Page>
  );
}
