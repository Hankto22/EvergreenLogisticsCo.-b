import { Hono } from 'hono';
import * as controller from './dashboard.controller.js';
import { auth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';

const router = new Hono();

router.get('/admin', auth, requireRole(['super_admin']), controller.getAdminDashboard);
router.get('/user', auth, controller.getUserDashboard);
router.get('/user/shipments', auth, controller.getUserShipments);
router.get('/staff', auth, requireRole(['staff', 'super_admin']), controller.getStaffDashboard);
router.get('/recent-orders', auth, requireRole(['super_admin']), controller.getRecentOrders);

export default router;