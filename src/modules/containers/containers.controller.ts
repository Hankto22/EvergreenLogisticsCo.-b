import type { Context } from 'hono';
import { successResponse } from '../../utils/apiResponse.js';
import * as containersService from './containers.service.js';
import { ValidationError } from '../../errors/customErrors.js';

export const createTrackingEvent = async (c: Context) => {
  const containerId = c.req.param('containerId');
  const body = await c.req.json();
  const userId = c.get('userId'); // from auth middleware

  const {
    status,
    eventTime,
    location,
    notesCustomer,
    notesInternal,
    attachments,
    notifyCustomer
  } = body;

  if (!status) {
    throw new ValidationError('Status is required');
  }

  const trackingEvent = await containersService.createTrackingEventService(containerId, {
    status,
    eventTime: eventTime ? new Date(eventTime) : new Date(),
    location,
    notesCustomer,
    notesInternal,
    attachments: attachments ? JSON.stringify(attachments) : undefined,
    source: 'STAFF',
    createdBy: userId,
    notifyCustomer: notifyCustomer || false
  });

  return successResponse(c, trackingEvent, 'Tracking event created successfully', 201);
};

export const getTrackingEvents = async (c: Context) => {
  const containerId = c.req.param('containerId');
  const trackingEvents = await containersService.getTrackingEventsService(containerId);
  return successResponse(c, trackingEvents, 'Tracking events retrieved successfully');
};

export const getAllowedNextStatuses = async (c: Context) => {
  const containerId = c.req.param('containerId');
  const statuses = await containersService.getAllowedNextStatusesService(containerId);
  return successResponse(c, statuses, 'Allowed next statuses retrieved successfully');
};
