import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '../i18n/LanguageContext';
import { SiteHeader } from '../components/site/site-header';
import { SiteFooter } from '../components/site/site-footer';
import { VisitorPopup } from '../components/site/visitor-popup';
import { FloatingContact } from '../components/site/floating-contact';

export const metadata: Metadata = {
  title: 'Bookify — Your Parcel Shipping Partner in Udaipur',
  description:
    'Reliable parcel and courier solutions for individuals, shops and growing businesses in Udaipur, Rajasthan. Doorstep pickup coordination and partner couriers.',
  keywords: [
    'Parcel delivery service in Udaipur',
    'Courier service in Udaipur',
    'Parcel booking Udaipur',
    'Doorstep courier pickup Udaipur',
    'Business parcel shipping Udaipur',
    'Logistics partner Rajasthan',
  ],
  authors: [{ name: 'Bookify Logistics Team' }],
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://bookify.in'),
  alternates: {
    canonical: '/',
    languages: {
      'en-IN': '/en',
      'hi-IN': '/hi',
    },
  },
  openGraph: {
    title: 'Bookify — Your Parcel Shipping Partner in Udaipur',
    description: 'Reliable parcel and courier solutions with doorstep pickup in Udaipur.',
    url: 'https://bookify.in',
    siteName: 'Bookify Logistics',
    locale: 'en_IN',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'Bookify — Parcel | Courier | Logistics',
    image: 'https://bookify.in/assets/hero-parcels.jpg',
    '@id': 'https://bookify.in',
    url: 'https://bookify.in',
    telephone: '+919571612594',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Udaipur Logistics Hub',
      addressLocality: 'Udaipur',
      addressRegion: 'Rajasthan',
      postalCode: '313001',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 24.5854,
      longitude: 73.7125,
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '20:00',
    },
    priceRange: '₹₹',
  };

  return (
    <html lang="hi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Mukta:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-gold selection:text-foreground">
        <LanguageProvider>
          <SiteHeader />
          <main className="flex-grow">{children}</main>
          <SiteFooter />
          <VisitorPopup />
          <FloatingContact />
        </LanguageProvider>
      </body>
    </html>
  );
}
