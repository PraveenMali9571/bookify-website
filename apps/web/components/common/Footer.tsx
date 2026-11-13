'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '../../i18n/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-bookify-brown text-bookify-cream border-t-4 border-bookify-gold mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Col 1: About Bookify */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-bookify-maroon text-bookify-gold flex items-center justify-center font-extrabold text-xl border border-bookify-gold">
                B
              </div>
              <span className="text-2xl font-black text-white font-serif tracking-wider">
                BOOKIFY
              </span>
            </div>
            <p className="text-sm text-stone-300 max-w-md leading-relaxed">
              {t.footer.aboutText}
            </p>
            <div className="pt-2 text-xs text-stone-400 space-y-1">
              <p>📍 Udaipur Hub: Udaipur, Rajasthan, India - 313001</p>
              <p>📞 Phone Support: +91 9571612594 / +91 9166882968</p>
              <p>✉️ Logistics Desk: support@bookify.in</p>
            </div>
          </div>

          {/* Col 2: Services & Actions */}
          <div className="space-y-3">
            <h4 className="text-bookify-gold font-bold uppercase text-xs tracking-wider">
              Services & Booking
            </h4>
            <ul className="space-y-2 text-sm text-stone-300">
              <li>
                <Link href="/booking" className="hover:text-bookify-gold transition-colors">
                  Book a Parcel
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-bookify-gold transition-colors">
                  Express Courier
                </Link>
              </li>
              <li>
                <Link href="/business-shipping" className="hover:text-bookify-gold transition-colors">
                  Business & Bulk Shipping
                </Link>
              </li>
              <li>
                <Link href="/documents" className="hover:text-bookify-gold transition-colors">
                  Business Credentials
                </Link>
              </li>
              <li>
                <Link href="/blogs" className="hover:text-bookify-gold transition-colors">
                  Logistics Guide & Blogs
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Compliance & Legal */}
          <div className="space-y-3">
            <h4 className="text-bookify-gold font-bold uppercase text-xs tracking-wider">
              Legal & Trust
            </h4>
            <ul className="space-y-2 text-sm text-stone-300">
              <li>
                <Link href="/privacy-policy" className="hover:text-bookify-gold transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-bookify-gold transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-bookify-gold transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-bookify-gold transition-colors text-xs text-stone-400">
                  Staff Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-stone-700/80 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-400">
          <p>{t.footer.copyright}</p>
          <p className="mt-2 sm:mt-0">
            Crafted for reliable Udaipur parcel & courier logistics.
          </p>
        </div>
      </div>
    </footer>
  );
};

