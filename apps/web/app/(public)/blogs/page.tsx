import React from 'react';
import type { Metadata } from 'next';
import { fetchPublishedBlogs } from '../../../lib/api';
import { BlogListClient } from './blog-list-client';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Logistics & Shipping Guides in Udaipur | Bookify Blog',
  description:
    'Actionable shipping tips, packaging best practices, and parcel booking insights in Udaipur, Rajasthan.',
};

export default async function BlogsPage() {
  let blogs: any[] = [];
  try {
    const res = await fetchPublishedBlogs();
    blogs = res?.data || [];
  } catch (err) {
    console.warn('[BlogsPage] Failed to fetch published blogs on server:', err);
  }

  return <BlogListClient initialBlogs={blogs} />;
}
