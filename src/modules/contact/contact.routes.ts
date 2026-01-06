import { Hono } from 'hono';
import * as controller from './contact.controller.js';

const router = new Hono();

router.post('/', controller.submitContact);

export default router;