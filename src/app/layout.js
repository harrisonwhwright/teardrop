import './globals.css';
import DarkModeInit from '@/components/DarkModeInit';
import { AuthProvider } from '@/components/AuthProvider';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Toaster } from 'sonner';

export const metadata = {
  title: 'Teardrop - Every tear tells a story',
  description: 'Log your cries, track your emotions, and know you\'re never alone. The social platform for sharing your tears.',
  metadataBase: new URL('https://teardrop-pi.vercel.app'),
  openGraph: {
    title: 'Teardrop - Every tear tells a story',
    description: 'Log your cries, track your emotions, and know you\'re never alone.',
    url: 'https://teardrop-pi.vercel.app',
    siteName: 'Teardrop',
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Teardrop - Every tear tells a story' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Teardrop - Every tear tells a story',
    description: 'Log your cries, track your emotions, and know you\'re never alone.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/apple-touch-icon.png',
  },
  themeColor: '#4f46e5',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="dark:bg-slate-950 dark:text-slate-100">
        <DarkModeInit />
        <AuthProvider>
          {children}
        </AuthProvider>
        <Toaster position="top-center" richColors closeButton duration={3000} />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
