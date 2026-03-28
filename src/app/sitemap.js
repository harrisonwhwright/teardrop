export default function sitemap() {
  return [
    { url: 'https://teardrop.community', lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    { url: 'https://teardrop.community/login', lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: 'https://teardrop.community/privacy', lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
    { url: 'https://teardrop.community/terms', lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
  ];
}
