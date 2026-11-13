import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '../i18n/LanguageContext';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { VisitorLeadPopup } from '../components/common/VisitorLeadPopup';

export const metadata: Metadata = {
  title: 'Bookify — Parcel, Courier & Logistics | Udaipur, Rajasthan',
  description:
    'Reliable parcel delivery, courier solutions, and doorstep pickup coordination in Udaipur, Rajasthan. Safe shipping for individuals, shops, and growing businesses.',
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
    description: 'Affordable and reliable parcel and courier solutions with doorstep pickup in Udaipur.',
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
    image: 'https://bookify.in/logo.png',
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
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-bookify-cream text-bookify-brown antialiased">
        <LanguageProvider>
          <Navbar />
          <main className="flex-grow">{children}</main>
          <Footer />
          <VisitorLeadPopup />
        </LanguageProvider>
      </body>
    </html>
  );
}

