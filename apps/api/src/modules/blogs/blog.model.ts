import mongoose, { Schema, Document } from 'mongoose';
import { IBlogPost } from '@bookify/shared-types';

export interface BlogPostDocument extends IBlogPost, Document {}

const BlogPostSchema = new Schema<BlogPostDocument>(
  {
    titleEn: { type: String, required: true, trim: true },
    titleHi: { type: String, required: true, trim: true },
    slugEn: { type: String, required: true, unique: true, lowercase: true, trim: true },
    slugHi: { type: String, required: true, unique: true, lowercase: true, trim: true },
    featuredImageUrl: { type: String },
    featuredImageAlt: { type: String },
    excerptEn: { type: String, required: true },
    excerptHi: { type: String, required: true },
    contentEn: { type: String, required: true },
    contentHi: { type: String, required: true },
    author: { type: String, default: 'Bookify Logistics Team' },
    category: { type: String, default: 'Logistics & Shipping' },
    tags: [{ type: String }],
    status: { type: String, enum: ['DRAFT', 'PUBLISHED', 'SCHEDULED'], default: 'PUBLISHED' },
    publishedAt: { type: Date, default: Date.now },
    seoTitle: { type: String },
    seoDescription: { type: String },
    canonicalUrl: { type: String },
    isIndexable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

BlogPostSchema.index({ status: 1, publishedAt: -1 });
BlogPostSchema.index({ slugEn: 1 });
BlogPostSchema.index({ slugHi: 1 });

export const BlogPostModel = mongoose.model<BlogPostDocument>('BlogPost', BlogPostSchema);

