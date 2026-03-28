export const metadata = {
  title: 'Feed - Teardrop',
  description: 'See what your friends and community are sharing on Teardrop.',
  openGraph: {
    title: 'Feed - Teardrop',
    description: 'See what your friends and community are sharing on Teardrop.',
    siteName: 'Teardrop',
    url: 'https://teardrop.community/feed',
    type: 'website',
  },
  twitter: { card: 'summary' },
};

export default function Layout({ children }) {
  return children;
}
