import prisma from '../../config/prisma.js';

interface AdminDashboardData {
    totalShipments: number;
    activeShipments: number;
    totalClients: number;
    totalRevenue: number;
}

interface UserDashboardData {
    totalShipments: number;
    activeShipments: number;
    completedShipments: number;
    totalSpent: number;
}

interface StaffDashboardData {
    assignedShipments: number;
    completedToday: number;
    pendingTasks: number;
    urgentTasks: number;
}

// Get admin dashboard data for logistics
export const getAdminDashboardData = async (): Promise<AdminDashboardData> => {
    // Get total shipments
    const totalShipments = await prisma.shipment.count();

    // Get active shipments (not delivered)
    const activeShipments = await prisma.shipment.count({
        where: { status: { not: 'DELIVERED' } },
    });

    // Get total clients (users with client role)
    const totalClients = await prisma.user.count({
        where: { role: 'client' },
    });

    // Get total revenue (sum of all invoice amounts)
    const revenueResult = await prisma.invoice.aggregate({
        _sum: { amount: true },
        where: { status: 'PAID' },
    });
    const totalRevenue = Number(revenueResult._sum.amount) || 0;

    const data: AdminDashboardData = {
        totalShipments,
        activeShipments,
        totalClients,
        totalRevenue
    };

    return data;
}

// Get staff dashboard data - assigned shipments, completed today, pending tasks, urgent tasks
export const getStaffDashboardData = async (userId: string): Promise<StaffDashboardData> => {
    // Get assigned shipments count
    const assignedShipments = await prisma.shipment.count({
        where: { assignedStaffId: userId },
    });

    // Get completed today (shipments with status DELIVERED and updated today)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const completedToday = await prisma.shipment.count({
        where: {
            assignedStaffId: userId,
            status: 'DELIVERED',
            updatedAt: {
                gte: today,
                lt: tomorrow,
            },
        },
    });

    // For pending tasks, let's count shipments that are not delivered
    const pendingTasks = await prisma.shipment.count({
        where: {
            assignedStaffId: userId,
            status: { not: 'DELIVERED' },
        },
    });

    // For urgent tasks, let's count shipments with high priority or overdue
    // For now, let's assume urgent are those with progress < 25% or something
    const urgentTasks = await prisma.shipment.count({
        where: {
            assignedStaffId: userId,
            status: { not: 'DELIVERED' },
            progressPercent: { lt: 25 },
        },
    });

    const data: StaffDashboardData = {
        assignedShipments,
        completedToday,
        pendingTasks,
        urgentTasks,
    };

    return data;
};

// Get recent shipments for admin dashboard
export const getRecentOrdersService = async (limit: number = 5): Promise<any[]> => {
    const shipments = await prisma.shipment.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { client: true },
    });

    // Format the time ago
    const now = new Date();
    const formattedShipments = shipments.map(shipment => {
        const minutesAgo = Math.floor((now.getTime() - shipment.createdAt.getTime()) / (1000 * 60));
        return {
            id: shipment.id,
            shipmentCode: shipment.shipmentCode,
            client: shipment.client.fullName,
            status: shipment.status,
            time: minutesAgo < 60
                ? `${minutesAgo} min ago`
                : minutesAgo < 1440
                ? `${Math.floor(minutesAgo / 60)} hours ago`
                : `${Math.floor(minutesAgo / 1440)} days ago`
        };
    });

    return formattedShipments;
}

// Get user shipments
export const getUserShipmentsService = async (userId: string): Promise<any[]> => {
    const shipments = await prisma.shipment.findMany({
        where: { clientId: userId },
        include: {
            containers: {
                include: {
                    trackingEvents: {
                        where: { isCustomerVisible: true },
                        orderBy: { eventTime: 'asc' }
                    }
                }
            }
        },
        orderBy: { createdAt: 'desc' }
    });

    return shipments.map(shipment => ({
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
        containers: shipment.containers.map(c => ({
            containerNumber: c.containerNumber,
            status: c.status,
            trackingEvents: c.trackingEvents.map(e => ({
                status: e.status,
                eventTime: e.eventTime,
                location: e.location || undefined,
                notesCustomer: e.notesCustomer || undefined,
                isCustomerVisible: e.isCustomerVisible
            }))
        }))
    }));
}

// Get user dashboard data - shipments, active shipments, completed shipments, total spent
export const getUserDashboardData = async (userId: string): Promise<UserDashboardData> => {
    // Get user's total shipments
    const totalShipments = await prisma.shipment.count({
        where: { clientId: userId },
    });

    // Get user's active shipments (not delivered)
    const activeShipments = await prisma.shipment.count({
        where: { clientId: userId, status: { not: 'DELIVERED' } },
    });

    // Get user's completed shipments
    const completedShipments = await prisma.shipment.count({
        where: { clientId: userId, status: 'DELIVERED' },
    });

    // Get user's total spent (sum of paid invoices)
    const spentResult = await prisma.invoice.aggregate({
        _sum: { amount: true },
        where: {
            shipment: { clientId: userId },
            status: 'PAID',
        },
    });
    const totalSpent = Number(spentResult._sum.amount) || 0;

    const data: UserDashboardData = {
        totalShipments,
        activeShipments,
        completedShipments,
        totalSpent
    };

    return data;
}