import { Hono } from 'hono';
import * as controller from './payments.controller.js';
import { auth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';

const router = new Hono();

// Initialize payment (requires auth)
router.post('/initialize', auth, controller.initializePayment);

// Verify payment (public callback)
router.get('/verify/:reference', controller.verifyPayment);

// Get payments for invoice (requires auth)
router.get('/invoice/:invoiceId', auth, controller.getPaymentsForInvoice);
router.get('/invoice/:invoiceId/details', auth, controller.getInvoiceWithPayments);
router.patch('/invoice/:invoiceId', auth, controller.updateInvoicePayment);

// Get all invoices (admin only)
router.get('/invoices', auth, requireRole(['super_admin']), controller.getAllInvoices);

// Get all payments (admin only)
router.get('/', auth, requireRole(['super_admin']), controller.getAllPayments);

export default router;
