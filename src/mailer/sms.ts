import { env } from '../config/env.js';

/**
 * Lightweight SMS sender that posts to a configurable webhook.
 * Falls back to a no-op if SMS is not configured to avoid blocking payment flows.
 */
export const sendNotificationSms = async (phoneNumber: string, message: string): Promise<string> => {
  if (!phoneNumber) {
    return 'SMS not sent: missing phone number';
  }

  if (!env.SMS_WEBHOOK_URL) {
    console.warn('SMS_WEBHOOK_URL is not configured; skipping SMS send.');
    return 'SMS not configured';
  }

  try {
    const response = await fetch(env.SMS_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(env.SMS_API_KEY ? { Authorization: `Bearer ${env.SMS_API_KEY}` } : {}),
      },
      body: JSON.stringify({
        to: phoneNumber,
        message,
        sender: env.SMS_SENDER || 'Evergreen',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('SMS provider responded with error', errorText);
      return 'SMS provider error';
    }

    return 'SMS sent successfully';
  } catch (error) {
    console.error('Failed to send SMS notification', error);
    return 'SMS send failed';
  }
};
