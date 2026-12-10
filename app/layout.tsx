import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Nivas Campus',
  description: 'Campus operations workspace for Jawahar Navodaya Vidyalaya, Rangareddy (prototype with sample records).',
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0f3d2f' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="claude:viewport-fit-sides" content="cover" />
        <meta
          name="claude:search"
          content="Nivas Campus is a campus operations app prototype for Jawahar Navodaya Vidyalaya, Rangareddy. It works like a mail client: an app bar, folders, a list and a reading pane, for attendance, hostel check-ins, campus passes, the health room, duty logs, notices and reports. Deep green app bar, light working panes, student and staff records are fictional samples."
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
