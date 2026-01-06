import { Hono } from 'hono';
import * as controller from './users.controller.js';
import { auth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';

const router = new Hono();

router.get('/', auth, requireRole(['super_admin']), controller.getUsers);
router.get('/:id', auth, requireRole(['super_admin']), controller.getUserById);
router.put('/me', auth, controller.updateMe);
router.put('/:id', auth, requireRole(['super_admin']), controller.updateUser);
router.delete('/:id', auth, requireRole(['super_admin']), controller.deleteUser);

export default router;