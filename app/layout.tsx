import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0E14' },
  ],
};

export const metadata: Metadata = {
  title: 'Calibra — Precision Scientific Calculator & Unit Workbench',
  description:
    'Precision scientific calculator, multi-category unit converter, and persistent calculation tape.',
  icons: {
    icon: [{ url: '/favicon.ico', type: 'image/x-icon' }],
    shortcut: '/favicon.ico',
    apple: '/lion-logo.jpg',
  },
  openGraph: {
    title: 'Calibra — Precision Scientific Calculator & Unit Workbench',
    description:
      'Precision scientific calculator, multi-category unit converter, and persistent calculation tape.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Calibra — Precision Scientific Calculator & Unit Workbench',
    description:
      'Precision scientific calculator, multi-category unit converter, and persistent calculation tape.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B0E14] dark:text-[#F1F5F9] selection:bg-amber-500/20 selection:text-amber-900 dark:selection:text-amber-200 transition-colors duration-150"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
