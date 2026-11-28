import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SatyaVaani',
  description: 'A voice-first fake news / misinformation checker for Indian smartphone users.',
  icons: { icon: '/icons/favicon.svg', apple: '/icons/icon-192.png' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{
          __html: "if ('serviceWorker' in navigator) { window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js')); }",
        }} />
      </body>
    </html>
  );
}

