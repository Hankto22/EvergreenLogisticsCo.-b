import type { Context } from 'hono';
import { successResponse } from '../../utils/apiResponse.js';
import * as paymentService from './payments.service.js';
import { NotFoundError, ValidationError } from '../../errors/customErrors.js';

// Initialize payment
export const initializePayment = async (c: Context) => {
  const { invoiceId, email, amount } = await c.req.json();

  if (!invoiceId || !email || !amount) {
    throw new ValidationError('Invoice ID, email, and amount are required');
  }

  const user = c.get('user');
  const result = await paymentService.initializePaymentService(invoiceId, email, amount, user);
  return successResponse(c, result, 'Payment initialized successfully');
};

// Verify payment
export const verifyPayment = async (c: Context) => {
  const reference = c.req.param('reference');

  if (!reference) {
    throw new ValidationError('Payment reference is required');
  }

  const result = await paymentService.verifyPaymentService(reference);
  return successResponse(c, result, 'Payment verified successfully');
};

// Get payments for invoice
export const getPaymentsForInvoice = async (c: Context) => {
  const invoiceId = c.req.param('invoiceId');

  if (!invoiceId) {
    throw new ValidationError('Invoice ID is required');
  }

  const user = c.get('user');
  const payments = await paymentService.getPaymentsForInvoiceService(invoiceId, user);
  return successResponse(c, payments, 'Payments retrieved successfully');
};

// Get invoice with payment history
export const getInvoiceWithPayments = async (c: Context) => {
  const invoiceId = c.req.param('invoiceId');

  if (!invoiceId) {
    throw new ValidationError('Invoice ID is required');
  }

  const user = c.get('user');
  const invoice = await paymentService.getInvoiceWithPaymentsService(invoiceId, user);
  return successResponse(c, invoice, 'Invoice retrieved successfully');
};

// Update invoice payment details or cancel
export const updateInvoicePayment = async (c: Context) => {
  const invoiceId = c.req.param('invoiceId');
  if (!invoiceId) {
    throw new ValidationError('Invoice ID is required');
  }

  const body = await c.req.json();
  const user = c.get('user');
  const updatedInvoice = await paymentService.updateInvoicePaymentService(invoiceId, body, user);
  return successResponse(c, updatedInvoice, 'Invoice updated successfully');
};

// Get all invoices (admin)
export const getAllInvoices = async (c: Context) => {
  const invoices = await paymentService.getAllInvoicesService();
  return successResponse(c, invoices, 'All invoices retrieved successfully');
};

// Get all payments (admin)
export const getAllPayments = async (c: Context) => {
  const payments = await paymentService.getAllPaymentsService();
  return successResponse(c, payments, 'All payments retrieved successfully');
};
