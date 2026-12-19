import './globals.css';
import '@fontsource/noto-sans-telugu/400.css';
import '@fontsource/noto-sans-telugu/600.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Nivas Campus',
  description: 'Campus operations workspace for Jawahar Navodaya Vidyalaya, Rangareddy.',
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#33170a' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="claude:viewport-fit-sides" content="cover" />
        <meta
          name="claude:search"
          content="Nivas Campus is a campus operations app for Jawahar Navodaya Vidyalaya, Rangareddy. It works like a mail client: an app bar, folders, a list and a reading pane, for attendance, hostel check-ins, campus passes, the health room, duty logs, notices and reports. Deep green app bar, light working panes. Installs on a phone as an app."
        />
        <link rel="manifest" href="manifest.webmanifest" />
        <link rel="icon" href="favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="apple-touch-icon.png" />
        <meta name="author" content="Sidya.works" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Nivas" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        {/* Test site only (testnivas.v05.in): its own name, icons and colour, so it is never mistaken for the live Nivas. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "(function(){try{var h=location.hostname;if(!/^(testnivas\\.v05\\.in|nivas-jnvrr-git-test-[a-z0-9-]+\\.vercel\\.app)$/i.test(h))return;var d=document,q=function(s){return d.querySelector(s)};d.documentElement.classList.add('nivas-test');var m=q('link[rel=manifest]');if(m)m.href='manifest-test.webmanifest';var i=q('link[rel=icon]');if(i)i.href='test/favicon.png';var a=q('link[rel=apple-touch-icon]');if(a)a.href='test/apple-touch-icon.png';var t=q('meta[name=apple-mobile-web-app-title]');if(t)t.content='Nivas Test';var c=q('meta[name=theme-color]');if(c)c.content='#1565c0';d.title='Nivas Test';}catch(e){}})();",
          }}
        />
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
