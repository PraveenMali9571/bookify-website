import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchBlogBySlug } from '../../../../lib/api';
import { ClayButton } from '../../../../components/ui/ClayButton';
import { BlogDetailClient } from './blog-detail-client';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetchBlogBySlug(slug);
    const post = res?.data;
    if (!post) {
      return {
        title: 'Article Not Found | Bookify Blog',
      };
    }
    return {
      title: `${post.titleEn || post.titleHi} | Bookify Blog`,
      description: post.excerptEn || post.excerptHi,
    };
  } catch {
    return {
      title: 'Logistics Article | Bookify Blog',
    };
  }
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let post = null;

  try {
    const res = await fetchBlogBySlug(slug);
    post = res?.data;
  } catch (err) {
    console.warn(`[BlogDetailPage] Failed to fetch article for slug: ${slug}`, err);
  }

  if (!post) {
    notFound();
  }

  return <BlogDetailClient post={post} />;
}
