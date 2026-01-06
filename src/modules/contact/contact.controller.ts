import type { Context } from 'hono';
import { successResponse } from '../../utils/apiResponse.js';
import * as contactService from './contact.service.js';
import type { ContactRequest } from './contact.types.js';
import { ContactSchema } from '../../validators/zod.validator.js';
import { ValidationError } from '../../errors/customErrors.js';

export const submitContact = async (c: Context) => {
  const body = await c.req.json();
  const validation = ContactSchema.safeParse(body);
  if (!validation.success) {
    const errorMessages = validation.error.issues.map((issue: any) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new ValidationError(`Validation failed: ${errorMessages.map((e: any) => e.message).join(', ')}`);
  }

  const result = await contactService.submitContactForm(body as ContactRequest);
  return successResponse(c, { message: result }, 'Contact form submitted successfully');
};