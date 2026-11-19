import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { PwaRegistration } from '@/components/pwa-registration'
import { SupportEmailButton } from '@/components/support-email-button'

export const metadata: Metadata = {
  metadataBase: new URL('https://gnf-saving-group-support.vercel.app'),
  title: 'GLOBAL NET FUND | Save Together. Build Together. Grow Together.',
  description: 'A community savings group with clear contribution guidance, global language support, and member-first resources.',
  applicationName: 'GLOBAL NET FUND',
  openGraph: {
    title: 'GLOBAL NET FUND | Saving Group',
    description: 'Save Together. Build Together. Grow Together.',
    siteName: 'GLOBAL NET FUND',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'GLOBAL NET FUND | Saving Group',
    description: 'Save Together. Build Together. Grow Together.',
  },
  appleWebApp: {
    capable: true,
    title: 'GNF',
    statusBarStyle: 'default',
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/gnf-icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/gnf-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: [{ url: '/gnf-icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#102e42',
  userScalable: true,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <SupportEmailButton />
        <PwaRegistration />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
