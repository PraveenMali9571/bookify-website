import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '../i18n/LanguageContext';
import { SiteHeader } from '../components/site/site-header';
import { SiteFooter } from '../components/site/site-footer';
import { VisitorPopup } from '../components/site/visitor-popup';
import { FloatingContact } from '../components/site/floating-contact';

export const metadata: Metadata = {
  title: 'Bookify — Parcel Booking & Courier Service in Udaipur, Rajasthan',
  description:
    'Bookify is your local shipping and courier desk based in Udaipur, Rajasthan. Reliable parcel booking, document delivery, doorstep pickup coordination, and transparent postal rates for individuals, shops and businesses.',
  keywords: [
    'Courier Service in Udaipur',
    'Parcel Booking Udaipur',
    'Document Delivery Udaipur',
    'Domestic Shipping Udaipur',
    'Business Pickup Coordination Udaipur',
    'Parcel delivery service in Udaipur',
    'Doorstep courier pickup Udaipur',
    'Speed post booking Udaipur',
    'Best courier service in Udaipur',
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
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', type: 'image/png' },
    ],
    apple: '/favicon.png',
  },
  openGraph: {
    title: 'Bookify — Parcel Booking & Courier Service in Udaipur, Rajasthan',
    description:
      'Your local shipping & courier desk based in Udaipur, Rajasthan. Doorstep pickup, transparent rates, domestic document & parcel shipping for individuals and businesses.',
    url: 'https://bookify.in',
    siteName: 'Bookify — Parcel | Courier | Logistics',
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
    '@type': ['CourierService', 'LocalBusiness'],
    name: 'Bookify',
    alternateName: 'Bookify — Your Local Shipping & Courier Desk in Udaipur, Rajasthan',
    description:
      'Bookify is a parcel booking and courier assistance business based in Udaipur, Rajasthan. Our goal is to make parcel and document shipping easier and more convenient for individuals, local shops and growing businesses. From document delivery and domestic parcel booking to business shipping enquiries and pickup coordination, Bookify helps customers understand their available shipping options and complete their booking requirements through helpful guidance, transparent rate information and convenient communication.',
    image: 'https://bookify.in/assets/bookify-logo.png',
    '@id': 'https://bookify.in/#courier-service',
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
    areaServed: [
      {
        '@type': 'AdministrativeArea',
        name: 'Udaipur, Rajasthan, India',
      },
      {
        '@type': 'City',
        name: 'Udaipur',
      },
    ],
    knowsAbout: [
      'Courier Service in Udaipur',
      'Parcel Booking Udaipur',
      'Document Delivery Udaipur',
      'Domestic Shipping',
      'Business Pickup Coordination',
      'Speed Post Booking Udaipur',
      'Doorstep Courier Pickup Udaipur',
      'Postal Logistics Facilitation',
    ],
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '20:00',
    },
    priceRange: '₹₹',
  };

  return (
    <html lang="hi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Noto+Sans+Devanagari:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-gold selection:text-foreground" suppressHydrationWarning>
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
