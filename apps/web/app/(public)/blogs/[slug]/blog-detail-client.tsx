'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '../../../../i18n/LanguageContext';
import { ClayCard } from '../../../../components/ui/ClayCard';
import { ClayButton } from '../../../../components/ui/ClayButton';

interface BlogDetailClientProps {
  post: any;
}

export function BlogDetailClient({ post }: BlogDetailClientProps) {
  const { language } = useLanguage();

  const title = language === 'hi' ? post.titleHi || post.titleEn : post.titleEn;
  const content = language === 'hi' ? post.contentHi || post.contentEn : post.contentEn;

  return (
    <article className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8">
      <Link href="/blogs" className="text-xs font-bold text-bookify-maroon hover:underline">
        ← Back to all articles
      </Link>

      <ClayCard variant="raised" className="p-8 sm:p-12 space-y-6">
        <div className="space-y-3 border-b border-amber-200 pb-6">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-bookify-gold/30 text-bookify-brown uppercase">
            {post.category || 'Logistics'}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-bookify-maroon font-serif">
            {title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 pt-2 font-medium">
            <span>By {post.author}</span>
            <span>•</span>
            <span>Published on {new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-IN')}</span>
          </div>
        </div>

        {/* Content Body */}
        <div className="prose max-w-none text-stone-800 leading-relaxed space-y-4 text-base whitespace-pre-line">
          {content}
        </div>

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="pt-6 border-t border-amber-200 flex flex-wrap gap-2">
            {post.tags.map((tag: string, i: number) => (
              <span
                key={i}
                className="px-2.5 py-1 rounded-lg bg-amber-100 text-bookify-brown text-xs font-semibold"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* CTA to Book Parcel */}
        <div className="mt-8 p-6 rounded-2xl bg-bookify-cream border-2 border-bookify-gold/60 text-center space-y-3">
          <h4 className="text-xl font-bold text-bookify-maroon">
            Ready to ship your parcel from Udaipur?
          </h4>
          <p className="text-xs sm:text-sm text-stone-600">
            Book online in under 2 minutes or reach out to our logistics coordinators.
          </p>
          <div className="pt-2 flex justify-center gap-4">
            <Link href="/#connect">
              <ClayButton variant="primary" size="md">
                Book a Parcel Now
              </ClayButton>
            </Link>
          </div>
        </div>
      </ClayCard>
    </article>
  );
}
