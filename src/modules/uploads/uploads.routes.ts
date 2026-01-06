import { Hono } from 'hono';
import * as controller from './uploads.controller.js';
import { auth } from '../../middleware/auth.middleware.js';

const router = new Hono();

router.get('/', auth, controller.getUserUploads);
router.post('/', auth, controller.uploadMedia);

export default router;