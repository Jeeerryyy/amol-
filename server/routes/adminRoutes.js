import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { invalidatePublicCache } from '../lib/publicCache.js';
import dashboardRoutes from './admin/dashboardRoutes.js';
import catalogRoutes from './admin/catalogRoutes.js';
import qrRoutes from './admin/qrRoutes.js';
import websiteRoutes from './admin/websiteRoutes.js';
import reviewsRoutes from './admin/reviewsRoutes.js';
import systemRoutes from './admin/systemRoutes.js';

const router = express.Router();

// All management & QR export routes require owner authentication
router.use(requireAuth);

// Invalidate cached public payloads ONLY after authentication succeeds and on 2xx responses
router.use((req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      invalidatePublicCache();
    }
  });
  next();
});

router.use(dashboardRoutes);
router.use(catalogRoutes);
router.use(qrRoutes);
router.use(websiteRoutes);
router.use(reviewsRoutes);
router.use(systemRoutes);

export default router;
