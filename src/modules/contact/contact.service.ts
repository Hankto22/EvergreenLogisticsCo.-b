import { sendNotificationEmail } from '../../mailer/mailer.js';
import { env } from '../../config/env.js';
import type { ContactRequest } from './contact.types.js';

export const submitContactForm = async (data: ContactRequest): Promise<string> => {
  // Send email notification
  const subject = 'New Contact Form Submission';
  const message = `
    You have received a new contact form submission:

    Name: ${data.name}
    Email: ${data.email}
    Phone: ${data.phone || 'Not provided'}
    Company: ${data.company || 'Not provided'}
    Service: ${data.service || 'Not specified'}
    Message: ${data.message}
  `;

  // Send to the company email
  const result = await sendNotificationEmail(
    env.CONTACT_EMAIL,
    'Evergreen Logistics Team',
    subject,
    message
  );

  return result;
};