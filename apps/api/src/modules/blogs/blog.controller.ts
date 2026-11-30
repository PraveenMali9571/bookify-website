import mongoose from 'mongoose';
import { Request, Response } from 'express';
import { BlogPostModel } from './blog.model.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

const SAMPLE_BLOGS: any[] = [
  {
    _id: 'blog-udaipur-guide-01',
    titleEn: 'Comprehensive Guide to Parcel Booking in Udaipur',
    titleHi: 'उदयपुर में पार्सल और कूरियर बुकिंग की पूरी जानकारी',
    slugEn: 'guide-to-parcel-booking-in-udaipur',
    slugHi: 'udaipur-parcel-booking-guide-hindi',
    excerptEn: 'Learn how to package, weigh, and book reliable parcels from Udaipur with doorstep pickup and safe transit options.',
    excerptHi: 'उदयपुर में घर से पार्सल पिकअप, सही पैकेजिंग और सुरक्षित डिलीवरी विकल्पों के बारे में विस्तार से जानें।',
    contentEn: 'Bookify provides seamless parcel logistics for Udaipur residents and businesses. By ensuring accurate dimensional weighing and proper packaging, consignors can avoid delays...',
    contentHi: 'बुकीफाई उदयपुर के निवासियों और व्यापारियों के लिए पार्सल बुकिंग को बेहद आसान बनाता है। सही पैकेजिंग और वास्तविक वजन के साथ पार्सल समय पर पहुंचते हैं...',
    author: 'Bookify Logistics Team',
    category: 'Logistics',
    tags: ['Udaipur Parcel', 'Courier Service', 'Doorstep Pickup'],
    status: 'PUBLISHED',
    seoTitle: 'Parcel Booking in Udaipur | Reliable Courier & Logistics - Bookify',
    seoDescription: 'Reliable parcel delivery and doorstep courier pickup service in Udaipur, Rajasthan. Safe transit for packages, letters, and bulk commercial dispatches.',
    publishedAt: new Date(),
    createdAt: new Date(),
    isIndexable: true,
  },
];

let memoryBlogs: any[] = [...SAMPLE_BLOGS];

export class BlogController {
  // Public: List published blogs for visitors and SEO crawlers
  async getPublishedBlogs(req: Request, res: Response): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      if (!isDbConnected) {
        sendSuccess(res, memoryBlogs.filter((b) => b.status === 'PUBLISHED'), 'Published articles');
        return;
      }
      const blogs = await BlogPostModel.find({ status: 'PUBLISHED' })
        .sort({ publishedAt: -1 })
        .select('-contentEn -contentHi')
        .lean();
      sendSuccess(res, blogs, 'Published articles');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch blogs', 500);
    }
  }

  // Public: Get blog details by slug
  async getBlogBySlug(req: Request, res: Response): Promise<void> {
    try {
      const { slug } = req.params;
      const isDbConnected = mongoose.connection.readyState === 1;

      if (!isDbConnected) {
        const blog = memoryBlogs.find((b) => (b.slugEn === slug || b.slugHi === slug) && b.status === 'PUBLISHED');
        if (!blog) {
          sendError(res, 'Article not found', 404);
          return;
        }
        sendSuccess(res, blog, 'Article details');
        return;
      }

      const blog = await BlogPostModel.findOne({
        $or: [{ slugEn: slug }, { slugHi: slug }],
        status: 'PUBLISHED',
      });

      if (!blog) {
        sendError(res, 'Article not found', 404);
        return;
      }
      sendSuccess(res, blog, 'Article details');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch article', 500);
    }
  }

  // Admin: List all blogs
  async getAllBlogs(req: Request, res: Response): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      if (!isDbConnected) {
        sendSuccess(res, memoryBlogs, 'All blog posts');
        return;
      }
      const blogs = await BlogPostModel.find().sort({ updatedAt: -1 });
      sendSuccess(res, blogs, 'All blog posts');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch blogs', 500);
    }
  }

  // Admin: Create blog post
  async createBlog(req: Request, res: Response): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      let blog: any;
      if (isDbConnected) {
        blog = await BlogPostModel.create(req.body);
      } else {
        blog = { ...req.body, _id: `blog-mem-${Date.now()}`, createdAt: new Date() };
        memoryBlogs.unshift(blog);
      }

      await logAuditEvent({
        action: 'CREATE_BLOG_POST',
        performedBy: req.user?.id || 'admin',
        userEmail: req.user?.email,
        targetEntity: 'BlogPost',
        targetId: blog._id.toString(),
        changes: { titleEn: blog.titleEn, slugEn: blog.slugEn },
        ipAddress: req.ip,
      });

      sendSuccess(res, blog, 'Blog post created', 201);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to create blog post', 400);
    }
  }

  // Seed sample SEO blogs if empty
  async seedSampleBlogsIfEmpty(): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      if (!isDbConnected) return;

      const count = await BlogPostModel.countDocuments();
      if (count === 0) {
        await BlogPostModel.insertMany(SAMPLE_BLOGS);
        console.log('[Bookify Blog] Seeded initial bilingual SEO blog.');
      }
    } catch (e) {
      console.warn('[Bookify Blog] Seeding skipped.');
    }
  }
}

export const blogController = new BlogController();
