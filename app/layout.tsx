import './globals.css';
import '@fontsource/noto-sans-telugu/400.css';
import '@fontsource/noto-sans-telugu/600.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Nivas Campus',
  description: 'Campus operations workspace for Jawahar Navodaya Vidyalaya, Rangareddy (prototype with sample records).',
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#33170a' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="claude:viewport-fit-sides" content="cover" />
        <meta
          name="claude:search"
          content="Nivas Campus is a campus operations app prototype for Jawahar Navodaya Vidyalaya, Rangareddy. It works like a mail client: an app bar, folders, a list and a reading pane, for attendance, hostel check-ins, campus passes, the health room, duty logs, notices and reports. Deep green app bar, light working panes, student records are fictional samples. Installs on a phone as an app."
        />
        <link rel="manifest" href="manifest.webmanifest" />
        <link rel="icon" href="favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="apple-touch-icon.png" />
        <meta name="author" content="Sidya.works" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Nivas" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__nivasInstall=e;window.dispatchEvent(new Event('nivas-install'))});window.addEventListener('appinstalled',function(){window.__nivasInstall=null;window.dispatchEvent(new Event('nivas-install'))});if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}",
          }}
        />
      </body>
    </html>
  );
}
