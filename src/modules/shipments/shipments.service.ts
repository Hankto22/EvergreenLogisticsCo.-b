import prisma from '../../config/prisma.js';
import { NotFoundError, InternalServerError, BadRequestError } from '../../errors/customErrors.js';
import { validateUUID, isValidUUID } from '../../utils/uuid.js';

// Generate unique EVG code
const generateUniqueEvgCode = async (): Promise<string> => {
    let evgCode: string;
    let attempts = 0;
    const maxAttempts = 10;
    do {
        const randomNum = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
        evgCode = `EVG${randomNum}`;
        attempts++;
        if (attempts > maxAttempts) {
            throw new InternalServerError('Failed to generate unique EVG code');
        }
    } while (await prisma.shipment.findUnique({ where: { evgCode } }));
    return evgCode;
};

interface ContainerResponse {
    containerNumber: string;
    status: string;
    trackingEvents: TrackingEventResponse[];
}

interface TrackingEventResponse {
    status: string;
    eventTime: Date;
    location?: string;
    notesCustomer?: string;
    isCustomerVisible: boolean;
}

interface ShipmentResponse {
    Id: string;
    ShipmentCode: string;
    EVGCode: string;
    BillOfLading?: string;
    ContainerNumber?: string;
    ClientId: string;
    AssignedStaffId?: string;
    Description?: string;
    OriginCity?: string;
    OriginCountry?: string;
    DestinationCity?: string;
    DestinationCountry?: string;
    TransportMode?: string;
    Status: string;
    ProgressPercent: number;
    EstimatedDeliveryDate?: Date;
    CreatedAt?: Date;
    UpdatedAt?: Date;
    client?: { fullName: string };
    containers?: ContainerResponse[];
}

// Get all shipments
export const getAllShipmentsService = async (searchTerm?: string): Promise<ShipmentResponse[]> => {
    const whereClause = searchTerm ? {
        OR: [
            { shipmentCode: { contains: searchTerm } },
            { evgCode: { contains: searchTerm } },
            { containerNumber: { contains: searchTerm } },
        ]
    } : {};

    const shipments = await prisma.shipment.findMany({
        where: whereClause,
        include: {
            client: true,
            containers: {
                include: {
                    trackingEvents: {
                        where: { isCustomerVisible: true },
                        orderBy: { eventTime: 'asc' }
                    }
                }
            }
        }
    });

    return shipments.map(shipment => {
        const containers: ContainerResponse[] = shipment.containers.map(c => ({
            containerNumber: c.containerNumber,
            status: c.status,
            trackingEvents: c.trackingEvents.map(e => ({
                status: e.status,
                eventTime: e.eventTime,
                location: e.location || undefined,
                notesCustomer: e.notesCustomer || undefined,
                isCustomerVisible: e.isCustomerVisible
            }))
        }));

        return {
            Id: shipment.id,
            ShipmentCode: shipment.shipmentCode,
            EVGCode: shipment.evgCode,
            BillOfLading: shipment.billOfLading || undefined,
            ContainerNumber: shipment.containerNumber || undefined,
            ClientId: shipment.clientId,
            AssignedStaffId: shipment.assignedStaffId || undefined,
            Description: shipment.description || undefined,
            OriginCity: shipment.originCity || undefined,
            OriginCountry: shipment.originCountry || undefined,
            DestinationCity: shipment.destinationCity || undefined,
            DestinationCountry: shipment.destinationCountry || undefined,
            TransportMode: shipment.transportMode || undefined,
            Status: shipment.status,
            ProgressPercent: shipment.progressPercent,
            EstimatedDeliveryDate: shipment.estimatedDeliveryDate || undefined,
            CreatedAt: shipment.createdAt,
            UpdatedAt: shipment.updatedAt || undefined,
            containers
        };
    });
}

// Get shipment by ID or shipment code
export const getShipmentByIdService = async (id: string): Promise<ShipmentResponse> => {
  const shipment = isValidUUID(id) ?
    await prisma.shipment.findUnique({
      where: { id },
      include: {
        client: true,
        containers: {
          include: {
            trackingEvents: {
              where: { isCustomerVisible: true },
              orderBy: { eventTime: 'asc' }
            }
          }
        }
      }
    }) :
    await prisma.shipment.findFirst({
      where: { shipmentCode: id },
      include: {
        client: true,
        containers: {
          include: {
            trackingEvents: {
              where: { isCustomerVisible: true },
              orderBy: { eventTime: 'asc' }
            }
          }
        }
      }
    });

  if (!shipment) {
    throw new NotFoundError('Shipment not found');
  }

  const containers: ContainerResponse[] = shipment.containers.map(c => ({
    containerNumber: c.containerNumber,
    status: c.status,
    trackingEvents: c.trackingEvents.map(e => ({
      status: e.status,
      eventTime: e.eventTime,
      location: e.location || undefined,
      notesCustomer: e.notesCustomer || undefined,
      isCustomerVisible: e.isCustomerVisible
    }))
  }));

  return {
    Id: shipment.id,
    ShipmentCode: shipment.shipmentCode,
    EVGCode: shipment.evgCode,
    BillOfLading: shipment.billOfLading || undefined,
    ContainerNumber: shipment.containerNumber || undefined,
    ClientId: shipment.clientId,
    AssignedStaffId: shipment.assignedStaffId || undefined,
    Description: shipment.description || undefined,
    OriginCity: shipment.originCity || undefined,
    OriginCountry: shipment.originCountry || undefined,
    DestinationCity: shipment.destinationCity || undefined,
    DestinationCountry: shipment.destinationCountry || undefined,
    TransportMode: shipment.transportMode || undefined,
    Status: shipment.status,
    ProgressPercent: shipment.progressPercent,
    EstimatedDeliveryDate: shipment.estimatedDeliveryDate || undefined,
    CreatedAt: shipment.createdAt,
    UpdatedAt: shipment.updatedAt || undefined,
    client: shipment.client ? { fullName: shipment.client.fullName } : undefined,
    containers
  };
}

// Get shipment by EVG code
export const getShipmentByEvgCodeService = async (evgCode: string): Promise<ShipmentResponse> => {
  // Validate EVG code format
  if (!/^EVG\d{6}$/.test(evgCode)) {
    throw new BadRequestError('Invalid EVG code format');
  }
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { evgCode },
      include: {
        containers: {
          include: {
            trackingEvents: {
              where: { isCustomerVisible: true },
              orderBy: { eventTime: 'asc' }
            }
          }
        }
      }
    });
    if (!shipment) {
      throw new NotFoundError('Shipment not found');
    }

    const containers: ContainerResponse[] = shipment.containers.map(c => ({
      containerNumber: c.containerNumber,
      status: c.status,
      trackingEvents: c.trackingEvents.map(e => ({
        status: e.status,
        eventTime: e.eventTime,
        location: e.location || undefined,
        notesCustomer: e.notesCustomer || undefined,
        isCustomerVisible: e.isCustomerVisible
      }))
    }));

    return {
        Id: shipment.id,
        ShipmentCode: shipment.shipmentCode,
        EVGCode: shipment.evgCode,
        BillOfLading: shipment.billOfLading || undefined,
        ContainerNumber: shipment.containerNumber || undefined,
        ClientId: shipment.clientId,
        AssignedStaffId: shipment.assignedStaffId || undefined,
        Description: shipment.description || undefined,
        OriginCity: shipment.originCity || undefined,
        OriginCountry: shipment.originCountry || undefined,
        DestinationCity: shipment.destinationCity || undefined,
        DestinationCountry: shipment.destinationCountry || undefined,
        TransportMode: shipment.transportMode || undefined,
        Status: shipment.status,
        ProgressPercent: shipment.progressPercent,
        EstimatedDeliveryDate: shipment.estimatedDeliveryDate || undefined,
        CreatedAt: shipment.createdAt,
        UpdatedAt: shipment.updatedAt || undefined,
        client: (shipment as any).client ? { fullName: (shipment as any).client.fullName } : undefined,
        containers
    };
  } catch (error: any) {
    console.log('Error in getShipmentByEvgCodeService:', error);
    if (error.code === 'P2025') {
      throw new NotFoundError('Shipment not found');
    }
    throw new InternalServerError('Failed to retrieve shipment');
  }
}

// Create shipment
export const createShipmentService = async (shipmentData: {
    shipmentCode: string;
    evgCode?: string;
    billOfLading?: string;
    containerNumber?: string;
    clientId: string;
    assignedStaffId?: string;
    description?: string;
    originCity?: string;
    originCountry?: string;
    destinationCity?: string;
    destinationCountry?: string;
    transportMode?: string;
    status?: string;
    progressPercent?: number;
    estimatedDeliveryDate?: string | Date;
}): Promise<ShipmentResponse | null> => {
    validateUUID(shipmentData.clientId);
    if (shipmentData.assignedStaffId) {
        validateUUID(shipmentData.assignedStaffId);
    }
    let evgCode = shipmentData.evgCode;
    if (!evgCode) {
        evgCode = await generateUniqueEvgCode();
    } else {
        // Check if provided evgCode already exists
        const existingShipment = await prisma.shipment.findUnique({
            where: { evgCode },
        });
        if (existingShipment) {
            throw new BadRequestError('EVG Code already exists');
        }
    }
    console.log('Creating shipment with evgCode:', evgCode);
    const parsedDate = shipmentData.estimatedDeliveryDate ? new Date(shipmentData.estimatedDeliveryDate) : undefined;
    const shipment = await prisma.shipment.create({
        data: {
            shipmentCode: shipmentData.shipmentCode,
            evgCode,
            billOfLading: shipmentData.billOfLading,
            containerNumber: shipmentData.containerNumber,
            clientId: shipmentData.clientId,
            assignedStaffId: shipmentData.assignedStaffId,
            description: shipmentData.description,
            originCity: shipmentData.originCity,
            originCountry: shipmentData.originCountry,
            destinationCity: shipmentData.destinationCity,
            destinationCountry: shipmentData.destinationCountry,
            transportMode: shipmentData.transportMode || 'OCEAN',
            status: shipmentData.status || 'PROCESSING',
            progressPercent: shipmentData.progressPercent || 0,
            estimatedDeliveryDate: parsedDate,
            containers: shipmentData.containerNumber ? {
                create: {
                    containerNumber: shipmentData.containerNumber,
                    status: 'CREATED'
                }
            } : undefined
        },
    });

    // Create initial tracking event if container exists
    if (shipmentData.containerNumber) {
        const container = await prisma.container.findFirst({
            where: { shipmentId: shipment.id }
        });
        if (container) {
            await prisma.trackingEvent.create({
                data: {
                    containerId: container.id,
                    status: 'CREATED',
                    eventTime: new Date(),
                    source: 'SYSTEM',
                    createdBy: 'system',
                    notesCustomer: 'Shipment record created',
                    isCustomerVisible: true
                }
            });
        }
    }
    return {
        Id: shipment.id,
        ShipmentCode: shipment.shipmentCode,
        EVGCode: shipment.evgCode,
        BillOfLading: shipment.billOfLading || undefined,
        ContainerNumber: shipment.containerNumber || undefined,
        ClientId: shipment.clientId,
        AssignedStaffId: shipment.assignedStaffId || undefined,
        Description: shipment.description || undefined,
        OriginCity: shipment.originCity || undefined,
        OriginCountry: shipment.originCountry || undefined,
        DestinationCity: shipment.destinationCity || undefined,
        DestinationCountry: shipment.destinationCountry || undefined,
        TransportMode: shipment.transportMode || undefined,
        Status: shipment.status,
        ProgressPercent: shipment.progressPercent,
        EstimatedDeliveryDate: shipment.estimatedDeliveryDate || undefined,
        CreatedAt: shipment.createdAt,
        UpdatedAt: shipment.updatedAt || undefined,
    };
}

// Update shipment
export const updateShipmentService = async (id: string, shipmentData: Partial<{
  shipmentCode: string;
  evgCode: string;
  billOfLading: string;
  containerNumber: string;
  assignedStaffId: string;
  description: string;
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  transportMode: string;
  status: string;
  progressPercent: number;
  estimatedDeliveryDate: string | Date;
}>): Promise<ShipmentResponse> => {
  validateUUID(id);
  if (shipmentData.assignedStaffId) {
    validateUUID(shipmentData.assignedStaffId);
  }
  const parsedDate = shipmentData.estimatedDeliveryDate ? new Date(shipmentData.estimatedDeliveryDate) : undefined;
  try {
    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: {
        shipmentCode: shipmentData.shipmentCode,
        evgCode: shipmentData.evgCode,
        billOfLading: shipmentData.billOfLading,
        containerNumber: shipmentData.containerNumber,
        assignedStaffId: shipmentData.assignedStaffId,
        description: shipmentData.description,
        originCity: shipmentData.originCity,
        originCountry: shipmentData.originCountry,
        destinationCity: shipmentData.destinationCity,
        destinationCountry: shipmentData.destinationCountry,
        transportMode: shipmentData.transportMode,
        status: shipmentData.status,
        progressPercent: shipmentData.progressPercent,
        estimatedDeliveryDate: parsedDate,
        updatedAt: new Date(),
      },
    });
    return {
      Id: updatedShipment.id,
      ShipmentCode: updatedShipment.shipmentCode,
      EVGCode: updatedShipment.evgCode,
      BillOfLading: updatedShipment.billOfLading || undefined,
      ContainerNumber: updatedShipment.containerNumber || undefined,
      ClientId: updatedShipment.clientId,
      AssignedStaffId: updatedShipment.assignedStaffId || undefined,
      Description: updatedShipment.description || undefined,
      OriginCity: updatedShipment.originCity || undefined,
      OriginCountry: updatedShipment.originCountry || undefined,
      DestinationCity: updatedShipment.destinationCity || undefined,
      DestinationCountry: updatedShipment.destinationCountry || undefined,
      TransportMode: updatedShipment.transportMode || undefined,
      Status: updatedShipment.status,
      ProgressPercent: updatedShipment.progressPercent,
      EstimatedDeliveryDate: updatedShipment.estimatedDeliveryDate || undefined,
      CreatedAt: updatedShipment.createdAt,
      UpdatedAt: updatedShipment.updatedAt || undefined,
    };
  } catch (error: any) {
    console.log('Error in updateShipmentService:', error);
    if (error.code === 'P2025') {
      throw new NotFoundError('Shipment not found');
    }
    if (error.code === 'P2023') {
      throw new BadRequestError('Invalid UUID format');
    }
    throw new InternalServerError('Failed to update shipment');
  }
}

// Delete shipment
export const deleteShipmentService = async (id: string): Promise<void> => {
  validateUUID(id);
  try {
    await prisma.shipment.delete({
      where: { id },
    });
  } catch (error: any) {
    console.log('Error in deleteShipmentService:', error);
    if (error.code === 'P2025') {
      throw new NotFoundError('Shipment not found');
    }
    if (error.code === 'P2023') {
      throw new BadRequestError('Invalid UUID format');
    }
    throw new InternalServerError('Failed to delete shipment');
  }
}

// Get invoices for a user (client)
export const getInvoicesForUserService = async (userId: string) => {
  validateUUID(userId);

  return await prisma.invoice.findMany({
    where: {
      shipment: {
        clientId: userId
      }
    },
    include: {
      shipment: {
        select: {
          evgCode: true,
          description: true
        }
      },
      payments: {
        select: {
          status: true,
          amount: true,
          currency: true,
          createdAt: true
        },
        orderBy: { createdAt: 'desc' }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
}
