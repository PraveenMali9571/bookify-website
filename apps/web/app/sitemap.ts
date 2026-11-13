import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bookify.in';
  const now = new Date();

  // Public pages only (admin pages strictly excluded)
  const routes = [
    '',
    '/about',
    '/services',
    '/booking',
    '/business-shipping',
    '/contact',
    '/documents',
    '/blogs',
    '/privacy-policy',
    '/terms',
  ];

  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === '' || route === '/blogs' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : route === '/booking' ? 0.9 : 0.8,
  }));
}

