import './globals.css';
import DarkModeInit from '@/components/DarkModeInit';
import { AuthProvider } from '@/components/AuthProvider';

export const metadata = {
  title: 'Teardrop - Every tear tells a story',
  description: 'Log your cries, track your emotions, and know you\'re never alone.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="dark:bg-slate-950 dark:text-slate-100">
        <DarkModeInit />
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
