import prisma from '../../config/prisma.js';
import { AuthorizationError, NotFoundError, BadRequestError, InternalServerError, ValidationError } from '../../errors/customErrors.js';
import { validateUUID } from '../../utils/uuid.js';
import type { PaystackInitResponse, PaystackVerifyResponse, UpdateInvoicePaymentRequest } from './payments.types.js';
import { createNotificationService } from '../notifications/notifications.service.js';
import { sendNotificationEmail } from '../../mailer/mailer.js';
import { sendNotificationSms } from '../../mailer/sms.js';

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

const SUPPORTED_CURRENCIES = ['USD', 'KES', 'NGN', 'GHS', 'ZAR', 'XOF', 'EGP', 'MAD', 'XAF'];

const normalizeCurrency = (currency?: string) => {
  const code = (currency || '').toUpperCase();
  return SUPPORTED_CURRENCIES.includes(code) ? code : 'USD';
};

const isInvoicePaid = (status?: string) => (status || '').toUpperCase() === 'PAID';

const ensurePaystackSecret = () => {
  if (!PAYSTACK_SECRET) {
    throw new InternalServerError('Paystack secret not configured');
  }
};

type UserContext = { id: string; role?: string };

const loadInvoiceWithRelations = async (invoiceId: string) => {
  return prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      shipment: { include: { client: true } },
      payments: { orderBy: { createdAt: 'desc' } },
    }
  });
};

const assertInvoiceAccess = (invoice: any, user?: UserContext) => {
  if (!user) return;
  const elevated = user.role === 'super_admin' || user.role === 'staff';
  if (!elevated && invoice.shipment.clientId !== user.id) {
    throw new AuthorizationError('You do not have permission to manage this invoice');
  }
};

// Initialize payment
export const initializePaymentService = async (invoiceId: string, email: string, amount: number, user?: UserContext): Promise<PaystackInitResponse> => {
  validateUUID(invoiceId);
  ensurePaystackSecret();

  // Check if invoice exists
  const invoice = await loadInvoiceWithRelations(invoiceId);

  if (!invoice) {
    throw new NotFoundError('Invoice not found');
  }

  assertInvoiceAccess(invoice, user);

  if (isInvoicePaid(invoice.status)) {
    throw new BadRequestError('Invoice already paid');
  }

  const reference = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const currency = normalizeCurrency(invoice.currency);
  const recordedAmount = invoice.amount ? Number(invoice.amount) : amount / 100;

  // Create payment record
  await prisma.payment.create({
    data: {
      invoiceId,
      amount: recordedAmount,
      currency,
      status: 'pending',
      reference,
      paymentMethod: 'paystack',
    }
  });

  // Initialize Paystack payment
  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${PAYSTACK_SECRET}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      amount,
      currency,
      reference,
      callback_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/callback`,
    }),
  });

  if (!response.ok) {
    throw new InternalServerError('Failed to initialize payment');
  }

  const data = await response.json();

  if (!data.status) {
    throw new BadRequestError(data.message || 'Payment initialization failed');
  }

  return data.data;
};

// Verify payment
export const verifyPaymentService = async (reference: string): Promise<PaystackVerifyResponse & { invoiceId?: string; invoiceStatus?: string }> => {
  ensurePaystackSecret();

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/verify/${reference}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${PAYSTACK_SECRET}`,
    },
  });

  if (!response.ok) {
    throw new InternalServerError('Failed to verify payment');
  }

  const data = await response.json();
  let paymentRecord: any = null;

  if (data.status && data.data.status === 'success') {
    // Update payment status
    await prisma.payment.updateMany({
      where: { reference },
      data: {
        status: 'completed',
        paystackRef: data.data.id.toString(),
        paymentMethod: 'paystack',
        updatedAt: new Date(),
      },
    });

    // Update invoice status
    const payment = await prisma.payment.findFirst({
      where: { reference },
      include: {
        invoice: {
          include: {
            shipment: { include: { client: true } },
          },
        },
      },
    });

    if (payment?.invoice) {
      paymentRecord = payment;
      await prisma.invoice.update({
        where: { id: payment.invoiceId },
        data: { status: 'PAID' },
      });

      const invoice = await loadInvoiceWithRelations(payment.invoiceId);

      if (invoice && invoice.shipment.client) {
        const staffUsers = await prisma.user.findMany({
          where: { role: { in: ['staff', 'super_admin'] } }
        });

        // Notify client
        await createNotificationService({
          userId: invoice.shipment.client.id,
          message: `Payment of ${payment.currency} ${payment.amount} for invoice ${invoice.invoiceCode} has been successfully processed.`
        });

        // Notify staff
        for (const staff of staffUsers) {
          await createNotificationService({
            userId: staff.id,
            message: `Payment received: ${payment.currency} ${payment.amount} from ${invoice.shipment.client.fullName} for invoice ${invoice.invoiceCode}.`
          });
        }

        // Send emails
        await sendNotificationEmail(
          invoice.shipment.client.email,
          invoice.shipment.client.fullName,
          'Payment Successful',
          `Your payment of ${payment.currency} ${payment.amount} for invoice ${invoice.invoiceCode} has been successfully processed.`
        );

        for (const staff of staffUsers) {
          await sendNotificationEmail(
            staff.email,
            staff.fullName,
            'Payment Received',
            `Payment received: ${payment.currency} ${payment.amount} from ${invoice.shipment.client.fullName} for invoice ${invoice.invoiceCode}.`
          );
        }

        // Send SMS (best-effort)
        const smsMessage = `Payment of ${payment.currency} ${payment.amount} for invoice ${invoice.invoiceCode} was successful.`;
        if (invoice.shipment.client.phone) {
          await sendNotificationSms(invoice.shipment.client.phone, smsMessage);
        }
        for (const staff of staffUsers) {
          if (staff.phone) {
            await sendNotificationSms(staff.phone, `Payment received from ${invoice.shipment.client.fullName}: ${payment.currency} ${payment.amount} for ${invoice.invoiceCode}.`);
          }
        }
      }
    }
  }

  return { ...data, invoiceId: paymentRecord?.invoiceId, invoiceStatus: paymentRecord ? 'PAID' : undefined };
};

// Get payments for invoice
export const getPaymentsForInvoiceService = async (invoiceId: string, user: UserContext) => {
  validateUUID(invoiceId);

  const invoice = await loadInvoiceWithRelations(invoiceId);
  if (!invoice) {
    throw new NotFoundError('Invoice not found');
  }
  assertInvoiceAccess(invoice, user);

  return await prisma.payment.findMany({
    where: { invoiceId },
    include: {
      invoice: {
        include: {
          shipment: {
            include: { client: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// Get invoice with payments (for client/staff/admin detail views)
export const getInvoiceWithPaymentsService = async (invoiceId: string, user: UserContext) => {
  validateUUID(invoiceId);

  const invoice = await loadInvoiceWithRelations(invoiceId);
  if (!invoice) {
    throw new NotFoundError('Invoice not found');
  }

  assertInvoiceAccess(invoice, user);
  return invoice;
};

// Update invoice payment details or cancel (client or elevated roles)
export const updateInvoicePaymentService = async (invoiceId: string, updates: UpdateInvoicePaymentRequest, user: UserContext) => {
  validateUUID(invoiceId);

  if (!updates.amount && !updates.currency && !updates.paymentMethod && updates.action !== 'cancel') {
    throw new ValidationError('No changes provided for update');
  }

  const invoice = await loadInvoiceWithRelations(invoiceId);
  if (!invoice) {
    throw new NotFoundError('Invoice not found');
  }

  assertInvoiceAccess(invoice, user);

  if (isInvoicePaid(invoice.status)) {
    throw new BadRequestError('Paid invoices cannot be modified');
  }

  const dataToUpdate: any = {};

  if (typeof updates.amount === 'number') {
    if (updates.amount <= 0) {
      throw new ValidationError('Amount must be greater than zero');
    }
    dataToUpdate.amount = updates.amount;
  }
  if (updates.currency) {
    dataToUpdate.currency = normalizeCurrency(updates.currency);
  }
  if (updates.action === 'cancel') {
    dataToUpdate.status = 'CANCELLED';
  }

  if (Object.keys(dataToUpdate).length > 0) {
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: dataToUpdate,
    });
  }

  // Align pending payment records with the invoice updates
  if (updates.action === 'cancel') {
    await prisma.payment.updateMany({
      where: { invoiceId, status: 'pending' },
      data: { status: 'cancelled' },
    });
  } else if (typeof updates.amount === 'number' || updates.currency || updates.paymentMethod) {
    await prisma.payment.updateMany({
      where: { invoiceId, status: 'pending' },
      data: {
        ...(typeof updates.amount === 'number' ? { amount: updates.amount } : {}),
        ...(updates.currency ? { currency: normalizeCurrency(updates.currency) } : {}),
        ...(updates.paymentMethod ? { paymentMethod: updates.paymentMethod } : {}),
      },
    });
  }

  return await loadInvoiceWithRelations(invoiceId);
};

// Get all invoices (admin)
export const getAllInvoicesService = async () => {
  return await prisma.invoice.findMany({
    include: {
      shipment: {
        include: {
          client: true,
        },
      },
      payments: {
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// Get all payments (admin)
export const getAllPaymentsService = async () => {
  return await prisma.payment.findMany({
    include: {
      invoice: {
        include: {
          shipment: {
            include: {
              client: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};
