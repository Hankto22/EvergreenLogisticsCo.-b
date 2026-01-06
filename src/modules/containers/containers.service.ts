import prisma from '../../config/prisma.js';
import type { TrackingEvent } from './containers.types.js';
import { NotFoundError, ValidationError } from '../../errors/customErrors.js';
import { createNotificationService } from '../notifications/notifications.service.js';

// Status transition map based on state machine
const statusTransitions: Record<string, string[]> = {
  CREATED: ['BOOKED'],
  BOOKED: ['EMPTY_RELEASED', 'PICKUP_SCHEDULED'],
  EMPTY_RELEASED: ['PICKUP_SCHEDULED'],
  PICKUP_SCHEDULED: ['CARGO_RECEIVED_ORIGIN'],
  CARGO_RECEIVED_ORIGIN: ['STUFFING_IN_PROGRESS'],
  STUFFING_IN_PROGRESS: ['STUFFED_SEALED'],
  STUFFED_SEALED: ['GATED_IN_ORIGIN'],
  GATED_IN_ORIGIN: ['CUSTOMS_EXPORT_IN_PROGRESS'],
  CUSTOMS_EXPORT_IN_PROGRESS: ['CUSTOMS_EXPORT_CLEARED'],
  CUSTOMS_EXPORT_CLEARED: ['LOADED_ON_VESSEL'],
  LOADED_ON_VESSEL: ['DEPARTED_ORIGIN'],
  DEPARTED_ORIGIN: ['IN_TRANSIT', 'TRANSSHIPMENT_ARRIVED'],
  IN_TRANSIT: ['ARRIVED_DESTINATION_PORT', 'TRANSSHIPMENT_ARRIVED'],
  TRANSSHIPMENT_ARRIVED: ['TRANSSHIPMENT_DEPARTED'],
  TRANSSHIPMENT_DEPARTED: ['ARRIVED_DESTINATION_PORT', 'TRANSSHIPMENT_ARRIVED'],
  ARRIVED_DESTINATION_PORT: ['DISCHARGED'],
  DISCHARGED: ['AVAILABLE_FOR_PICKUP'],
  AVAILABLE_FOR_PICKUP: ['CUSTOMS_IMPORT_IN_PROGRESS'],
  CUSTOMS_IMPORT_IN_PROGRESS: ['CUSTOMS_IMPORT_CLEARED'],
  CUSTOMS_IMPORT_CLEARED: ['RELEASED_FROM_TERMINAL'],
  RELEASED_FROM_TERMINAL: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: ['EMPTY_RETURNED', 'CLOSED'],
  EMPTY_RETURNED: ['CLOSED'],
  CLOSED: [],
  // Exceptions can transition from any state
  ON_HOLD: [], // Need to define allowed from hold
  ROLLED_OVER: [],
  DAMAGED_REPORTED: [],
  CANCELLED: []
};

// Customer message mapping
const customerMessages: Record<string, string> = {
  CREATED: 'Shipment created',
  BOOKED: 'Shipment booked',
  EMPTY_RELEASED: 'Empty container released',
  PICKUP_SCHEDULED: 'Pickup scheduled',
  CARGO_RECEIVED_ORIGIN: 'Cargo received at origin',
  STUFFING_IN_PROGRESS: 'Stuffing in progress',
  STUFFED_SEALED: 'Container stuffed and sealed',
  GATED_IN_ORIGIN: 'Gated in at origin port',
  CUSTOMS_EXPORT_IN_PROGRESS: 'Export clearance in progress',
  CUSTOMS_EXPORT_CLEARED: 'Export cleared',
  LOADED_ON_VESSEL: 'Loaded on vessel',
  DEPARTED_ORIGIN: 'Departed origin port',
  IN_TRANSIT: 'In transit',
  TRANSSHIPMENT_ARRIVED: 'Arrived at transshipment port',
  TRANSSHIPMENT_DEPARTED: 'Departed transshipment port',
  ARRIVED_DESTINATION_PORT: 'Arrived at destination port',
  DISCHARGED: 'Discharged from vessel',
  AVAILABLE_FOR_PICKUP: 'Available for pickup',
  CUSTOMS_IMPORT_IN_PROGRESS: 'Import clearance in progress',
  CUSTOMS_IMPORT_CLEARED: 'Import cleared',
  RELEASED_FROM_TERMINAL: 'Released from terminal',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  EMPTY_RETURNED: 'Empty container returned',
  CLOSED: 'Shipment completed',
  ON_HOLD: 'Shipment on hold',
  ROLLED_OVER: 'Rolled to next departure',
  DAMAGED_REPORTED: 'Damage reported',
  CANCELLED: 'Shipment cancelled'
};

export const createTrackingEventService = async (
  containerId: string,
  data: {
    status: string;
    eventTime: Date;
    location?: string;
    notesCustomer?: string;
    notesInternal?: string;
    attachments?: string;
    source: string;
    createdBy: string;
    notifyCustomer: boolean;
  }
): Promise<TrackingEvent> => {
  // Get current container status
  const container = await prisma.container.findUnique({
    where: { id: containerId },
    include: { shipment: true }
  });

  if (!container) {
    throw new NotFoundError('Container not found');
  }

  const currentStatus = container.status;
  const allowedStatuses = statusTransitions[currentStatus] || [];

  if (!allowedStatuses.includes(data.status) && data.status !== currentStatus) {
    throw new ValidationError(`Invalid status transition from ${currentStatus} to ${data.status}`);
  }

  // Create tracking event
  const trackingEvent = await prisma.trackingEvent.create({
    data: {
      containerId,
      status: data.status,
      eventTime: data.eventTime,
      location: data.location,
      notesInternal: data.notesInternal,
      notesCustomer: data.notesCustomer || customerMessages[data.status],
      attachments: data.attachments,
      source: data.source,
      createdBy: data.createdBy,
      previousStatus: currentStatus,
      isCustomerVisible: true
    }
  });

  // Update container status
  await prisma.container.update({
    where: { id: containerId },
    data: { status: data.status, updatedAt: new Date() }
  });

  // Notify customer if requested
  if (data.notifyCustomer) {
    const message = `Your shipment ${container.shipment.evgCode} has been updated: ${customerMessages[data.status]}${data.location ? ` at ${data.location}` : ''}`;
    await createNotificationService({
      userId: container.shipment.clientId,
      message
    });
  }

  return {
    id: trackingEvent.id,
    containerId: trackingEvent.containerId,
    status: trackingEvent.status,
    eventTime: trackingEvent.eventTime,
    location: trackingEvent.location || undefined,
    notesCustomer: trackingEvent.notesCustomer || undefined,
    notesInternal: trackingEvent.notesInternal || undefined,
    attachments: trackingEvent.attachments ? JSON.parse(trackingEvent.attachments) : undefined,
    source: trackingEvent.source,
    createdAt: trackingEvent.createdAt,
    createdBy: trackingEvent.createdBy,
    isCustomerVisible: trackingEvent.isCustomerVisible,
    previousStatus: trackingEvent.previousStatus || undefined
  };
};

export const getTrackingEventsService = async (containerId: string): Promise<TrackingEvent[]> => {
  const events = await prisma.trackingEvent.findMany({
    where: { containerId },
    orderBy: { eventTime: 'asc' }
  });

  return events.map(e => ({
    id: e.id,
    containerId: e.containerId,
    status: e.status,
    eventTime: e.eventTime,
    location: e.location || undefined,
    notesCustomer: e.notesCustomer || undefined,
    notesInternal: e.notesInternal || undefined,
    attachments: e.attachments ? JSON.parse(e.attachments) : undefined,
    source: e.source,
    createdAt: e.createdAt,
    createdBy: e.createdBy,
    isCustomerVisible: e.isCustomerVisible,
    previousStatus: e.previousStatus || undefined
  }));
};

export const getAllowedNextStatusesService = async (containerId: string): Promise<string[]> => {
  const container = await prisma.container.findUnique({
    where: { id: containerId }
  });

  if (!container) {
    throw new NotFoundError('Container not found');
  }

  return statusTransitions[container.status] || [];
};
