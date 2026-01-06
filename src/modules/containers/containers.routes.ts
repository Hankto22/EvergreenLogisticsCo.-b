import { Hono } from 'hono';
import * as controller from './containers.controller.js';
import { auth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';

const router = new Hono();

router.post('/:containerId/tracking-events', auth, requireRole(['staff', 'super_admin']), controller.createTrackingEvent);
router.get('/:containerId/tracking-events', auth, requireRole(['staff', 'super_admin']), controller.getTrackingEvents);
router.get('/:containerId/allowed-next-statuses', auth, requireRole(['staff', 'super_admin']), controller.getAllowedNextStatuses);

export default router;