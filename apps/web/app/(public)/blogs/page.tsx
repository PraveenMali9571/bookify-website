'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '../../../i18n/LanguageContext';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ClayBadge } from '../../../components/ui/ClayBadge';
import { fetchPublishedBlogs } from '../../../lib/api';

export default function BlogsPage() {
  const { language } = useLanguage();
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPublishedBlogs()
      .then((res) => setBlogs(res?.data || []))
      .catch((err) => console.warn('Could not load blogs:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      <ClaySectionHeader
        badge="Knowledge & Insights"
        title={language === 'hi' ? 'लॉजिस्टिक्स एवं पार्सल गाइड' : 'Logistics, Shipping & Parcel Guides'}
        subtitle={
          language === 'hi'
            ? 'उदयपुर में पार्सल डिस्पैच, पैकेजिंग और सुरक्षित शिपिंग के लिए उपयोगी सुझाव'
            : 'Actionable shipping tips, packaging best practices, and parcel booking insights in Udaipur'
        }
      />

      {loading ? (
        <div className="text-center py-12 text-stone-500 font-semibold">
          Loading articles...
        </div>
      ) : blogs.length === 0 ? (
        <div className="text-center py-12 text-stone-600">
          Articles are being prepared by the Bookify editorial team. Check back shortly!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogs.map((b) => {
            const title = language === 'hi' ? b.titleHi || b.titleEn : b.titleEn;
            const excerpt = language === 'hi' ? b.excerptHi || b.excerptEn : b.excerptEn;
            const slug = language === 'hi' ? b.slugHi || b.slugEn : b.slugEn;

            return (
              <ClayCard key={b._id} variant="raised" className="flex flex-col justify-between p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <ClayBadge variant="gold">{b.category || 'Shipping'}</ClayBadge>
                    <span className="text-xs text-stone-400">
                      {new Date(b.publishedAt || b.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-bookify-maroon line-clamp-2 hover:underline">
                    <Link href={`/blogs/${slug}`}>{title}</Link>
                  </h3>

                  <p className="text-sm text-stone-600 line-clamp-3 leading-relaxed">
                    {excerpt}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-amber-200 flex items-center justify-between">
                  <span className="text-xs text-stone-500 font-semibold">By {b.author}</span>
                  <Link
                    href={`/blogs/${slug}`}
                    className="text-xs font-bold text-bookify-maroon hover:text-bookify-gold transition-colors"
                  >
                    Read Article →
                  </Link>
                </div>
              </ClayCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

