export interface TrackingEvent {
  id: string;
  containerId: string;
  status: string;
  eventTime: Date;
  location?: string;
  notesCustomer?: string;
  notesInternal?: string;
  attachments?: any;
  source: string;
  createdAt: Date;
  createdBy: string;
  isCustomerVisible: boolean;
  previousStatus?: string;
}

export interface CreateTrackingEventRequest {
  status: string;
  eventTime?: string;
  location?: string;
  notesCustomer?: string;
  notesInternal?: string;
  attachments?: string[];
  notifyCustomer?: boolean;
}