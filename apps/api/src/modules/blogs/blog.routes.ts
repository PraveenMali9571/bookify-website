import { Router } from 'express';
import { blogController } from './blog.controller.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';

const router = Router();

// Public: List published articles
router.get('/', (req, res) => blogController.getPublishedBlogs(req, res));

// Public: Get article by slug
router.get('/:slug', (req, res) => blogController.getBlogBySlug(req, res));

// Admin: List all articles
router.get(
  '/admin/all',
  authenticateJwt,
  requirePermission('blogs.manage'),
  (req, res) => blogController.getAllBlogs(req, res)
);

// Admin: Create new article
router.post(
  '/',
  authenticateJwt,
  requirePermission('blogs.manage'),
  (req, res) => blogController.createBlog(req, res)
);

export default router;

