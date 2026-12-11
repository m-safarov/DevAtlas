import type { Metadata } from 'next';
import { getRequestLocale } from '@/lib/request-locale';
import { PUBLIC_COPY } from '@/lib/public-copy';
import { SITE_NAME, socialMetadata } from '@/lib/seo';
import { publicSiteUrl } from '@/lib/site-url';
import localFont from 'next/font/local';
import './globals.css';
import { RootDocument } from './root-document';
const inter = localFont({
  src: './fonts/Inter.woff2',
  weight: '100 900',
  variable: '--font-inter',
  display: 'optional',
});
// Code needs a reliable fallback for glyphs missing from JetBrains Mono.
// Reuse the same Inter file with swap display without changing the optional
// face used by the landing page, where a late font would move the hero.
const interCode = localFont({
  src: './fonts/Inter.woff2',
  weight: '100 900',
  variable: '--font-inter-code',
  display: 'swap',
});
// Next's automatic Arial shim would precede our explicit Inter glyph fallback
// on Windows. Keep that system-font shim out of the code-font chain.
const jetbrains = localFont({
  src: './fonts/JetBrainsMono.ttf',
  weight: '100 800',
  variable: '--font-jetbrains',
  display: 'swap',
  adjustFontFallback: false,
});
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = PUBLIC_COPY[locale];
  return {
    metadataBase: publicSiteUrl(),
    applicationName: SITE_NAME,
    title: { default: copy.title, template: `%s · ${SITE_NAME}` },
    description: copy.description,
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: 'black-translucent',
    },
    ...socialMetadata(locale, copy.title, copy.description),
  };
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getRequestLocale();
  return (
    <RootDocument
      fallback={locale}
      className={`${inter.variable} ${interCode.variable} ${jetbrains.variable} motion-safe:[&:has(#directions)]:scroll-smooth`}
    >
      {children}
    </RootDocument>
  );
}
