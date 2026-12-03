import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import dashboardRoutes from './admin/dashboardRoutes.js';
import catalogRoutes from './admin/catalogRoutes.js';
import qrRoutes from './admin/qrRoutes.js';
import websiteRoutes from './admin/websiteRoutes.js';
import reviewsRoutes from './admin/reviewsRoutes.js';
import systemRoutes from './admin/systemRoutes.js';

const router = express.Router();

// All management & QR export routes require owner authentication
router.use(requireAuth);

router.use(dashboardRoutes);
router.use(catalogRoutes);
router.use(qrRoutes);
router.use(websiteRoutes);
router.use(reviewsRoutes);
router.use(systemRoutes);

export default router;
