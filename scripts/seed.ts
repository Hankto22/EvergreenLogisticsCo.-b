import prisma from '../src/config/prisma.js';
import bcrypt from 'bcryptjs';

export const seed = async () => {
  try {
    console.log('Seeding database...');

    const testEmails = ['admin@evergreenlogistics.co.ke', 'client@evergreenlogistics.co.ke', 'staff@evergreenlogistics.co.ke'];

    // Find existing test users
    const existingUsers = await prisma.user.findMany({
      where: { email: { in: testEmails } },
      select: { id: true }
    });
    const userIds = existingUsers.map(u => u.id);

    // Delete existing test data in reverse order of dependencies
    if (userIds.length > 0) {
      await prisma.galleryItem.deleteMany({
        where: { createdByUserId: { in: userIds } }
      });

      await prisma.notification.deleteMany({
        where: { userId: { in: userIds } }
      });

      await prisma.mediaUpload.deleteMany({
        where: { uploadedBy: { in: userIds } }
      });

      // Delete payments first
      await prisma.payment.deleteMany({
        where: {
          invoice: {
            shipment: {
              clientId: { in: userIds }
            }
          }
        }
      });

      // Delete invoices
      await prisma.invoice.deleteMany({
        where: {
          shipment: {
            clientId: { in: userIds }
          }
        }
      });

      // Delete existing test shipments
      await prisma.shipment.deleteMany({
        where: { clientId: { in: userIds } }
      });
    }

    // Delete existing test users
    await prisma.user.deleteMany({
      where: { email: { in: testEmails } }
    });

    // Create a test admin user
    const hashedPassword = await bcrypt.hash('password123', 10);
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin@evergreenlogistics.co.ke',
        passwordHash: hashedPassword,
        role: 'super_admin',
        fullName: 'Admin User',
        isActive: true,
      },
    });

    // Create a test client user
    const clientPassword = await bcrypt.hash('password123', 10);
    const clientUser = await prisma.user.create({
      data: {
        email: 'client@evergreenlogistics.co.ke',
        passwordHash: clientPassword,
        role: 'client',
        fullName: 'Client User',
        isActive: true,
      },
    });

    // Create a test staff user
    const staffPassword = await bcrypt.hash('password123', 10);
    const staffUser = await prisma.user.create({
      data: {
        email: 'staff@evergreenlogistics.co.ke',
        passwordHash: staffPassword,
        role: 'staff',
        fullName: 'Staff User',
        isActive: true,
      },
    });

    console.log('Test users seeded successfully');

    // Seed shipments
    const shipmentsData = [
      {
        shipmentCode: 'SH-001',
        evgCode: 'EVG-001',
        clientId: clientUser.id,
        assignedStaffId: staffUser.id,
        description: 'Electronics shipment',
        originCity: 'Guangzhou',
        originCountry: 'China',
        destinationCity: 'Nairobi',
        destinationCountry: 'Kenya',
        transportMode: 'OCEAN',
        status: 'IN_TRANSIT',
        progressPercent: 75,
        estimatedDeliveryDate: new Date('2025-01-15'),
      },
      {
        shipmentCode: 'SH-002',
        evgCode: 'EVG-002',
        clientId: clientUser.id,
        assignedStaffId: staffUser.id,
        description: 'Textiles shipment',
        originCity: 'Shanghai',
        originCountry: 'China',
        destinationCity: 'Mombasa',
        destinationCountry: 'Kenya',
        transportMode: 'AIR',
        status: 'DELIVERED',
        progressPercent: 100,
        estimatedDeliveryDate: new Date('2024-12-20'),
      },
      {
        shipmentCode: 'SH-003',
        evgCode: 'EVG-003',
        clientId: clientUser.id,
        assignedStaffId: null,
        description: 'Machinery shipment',
        originCity: 'Beijing',
        originCountry: 'China',
        destinationCity: 'Nairobi',
        destinationCountry: 'Kenya',
        transportMode: 'OCEAN',
        status: 'PROCESSING',
        progressPercent: 25,
        estimatedDeliveryDate: new Date('2025-02-10'),
      },
      {
        shipmentCode: 'SH-004',
        evgCode: 'EVG-004',
        clientId: clientUser.id,
        assignedStaffId: staffUser.id,
        description: 'Agricultural products',
        originCity: 'Guangzhou',
        originCountry: 'China',
        destinationCity: 'Kisumu',
        destinationCountry: 'Kenya',
        transportMode: 'ROAD',
        status: 'IN_TRANSIT',
        progressPercent: 50,
        estimatedDeliveryDate: new Date('2025-01-05'),
      },
    ];

    const shipments = [];
    for (const shipment of shipmentsData) {
      const createdShipment = await prisma.shipment.create({ data: shipment });
      shipments.push(createdShipment);
    }

    console.log('Shipments seeded successfully');

    // Seed shipment events
    const eventsData = [
      {
        shipmentId: shipments[0].id,
        eventTitle: 'Departed from Guangzhou',
        eventLocation: 'Guangzhou Port',
        eventDate: new Date('2024-12-01'),
        status: 'Departed',
      },
      {
        shipmentId: shipments[0].id,
        eventTitle: 'Arrived in Nairobi',
        eventLocation: 'Nairobi Port',
        eventDate: new Date('2024-12-20'),
        status: 'Arrived',
      },
      {
        shipmentId: shipments[1].id,
        eventTitle: 'Delivered to client',
        eventLocation: 'Mombasa Warehouse',
        eventDate: new Date('2024-12-20'),
        status: 'Delivered',
      },
    ];

    for (const event of eventsData) {
      await prisma.shipmentEvent.create({ data: event });
    }

    console.log('Shipment events seeded successfully');

    // Seed gallery items
    const galleryData = [
      {
        title: 'Children\'s Home Support',
        category: 'ChildrenHomes',
        description: 'Supporting local children\'s homes with essential supplies.',
        mediaType: 'image',
        mediaUrl: '/assets/project 1.jpeg',
        thumbnailUrl: '/assets/project 1.jpeg',
        createdByUserId: adminUser.id,
      },
      {
        title: 'Orphan Care Program',
        category: 'OrphanSupport',
        description: 'Providing care and education to orphans in the community.',
        mediaType: 'image',
        mediaUrl: '/assets/project 2.jpeg',
        thumbnailUrl: '/assets/project 2.jpeg',
        createdByUserId: adminUser.id,
      },
      {
        title: 'School Supplies Donation',
        category: 'SchoolSupport',
        description: 'Donating books and supplies to underprivileged schools.',
        mediaType: 'image',
        mediaUrl: '/assets/project 3.jpeg',
        thumbnailUrl: '/assets/project 3.jpeg',
        createdByUserId: staffUser.id,
      },
      {
        title: 'Community Donation Drive',
        category: 'Donations',
        description: 'Annual donation drive for community welfare.',
        mediaType: 'image',
        mediaUrl: '/assets/project 4.jpeg',
        thumbnailUrl: '/assets/project 4.jpeg',
        createdByUserId: adminUser.id,
      },
      {
        title: 'Charity Event',
        category: 'Events',
        description: 'Annual charity event bringing the community together.',
        mediaType: 'image',
        mediaUrl: '/assets/project 5.jpeg',
        thumbnailUrl: '/assets/project 5.jpeg',
        createdByUserId: staffUser.id,
      },
      {
        title: 'Sustainable Project',
        category: 'Events',
        description: 'Implementing sustainable development projects.',
        mediaType: 'image',
        mediaUrl: '/assets/project 6.jpeg',
        thumbnailUrl: '/assets/project 6.jpeg',
        createdByUserId: adminUser.id,
      },
      {
        title: 'Achievement Award',
        category: 'Events',
        description: 'Recognizing community achievements and milestones.',
        mediaType: 'image',
        mediaUrl: '/assets/achievements 1.jpeg',
        thumbnailUrl: '/assets/achievements 1.jpeg',
        createdByUserId: adminUser.id,
      },
      {
        title: 'Team Building',
        category: 'Events',
        description: 'Our dedicated team working towards community betterment.',
        mediaType: 'image',
        mediaUrl: '/assets/team.jpeg',
        thumbnailUrl: '/assets/team.jpeg',
        createdByUserId: staffUser.id,
      },
      {
        title: 'Project Video',
        category: 'Events',
        description: 'Video showcasing our ongoing projects.',
        mediaType: 'video',
        mediaUrl: '/assets/project video.mp4',
        thumbnailUrl: '/assets/project 7.jpeg',
        createdByUserId: adminUser.id,
      },
    ];

    for (const item of galleryData) {
      await prisma.galleryItem.create({ data: item });
    }

    console.log('Gallery items seeded successfully');

    // Seed notifications
    const notificationsData = [
      {
        userId: adminUser.id,
        message: 'Shipment #SH-001 has arrived in Nairobi.',
        isRead: false,
      },
      {
        userId: adminUser.id,
        message: 'New order from Mombasa warehouse has been processed.',
        isRead: true,
      },
      {
        userId: clientUser.id,
        message: 'Your shipment SH-002 has been delivered successfully.',
        isRead: false,
      },
      {
        userId: staffUser.id,
        message: 'Customs clearance completed for shipment SH-003.',
        isRead: false,
      },
      {
        userId: clientUser.id,
        message: 'Invoice for shipment SH-001 is now available.',
        isRead: true,
      },
    ];

    for (const notification of notificationsData) {
      await prisma.notification.create({ data: notification });
    }

    console.log('Notifications seeded successfully');

    // Seed invoices
    const invoicesData = [
      {
        invoiceCode: 'INV-001',
        shipmentId: shipments[0].id,
        amount: 1500.00, // USD
        currency: 'USD',
        status: 'PAID',
        invoiceUrl: '/invoices/INV-001.pdf',
      },
      {
        invoiceCode: 'INV-002',
        shipmentId: shipments[1].id,
        amount: 850.50,
        currency: 'KES',
        status: 'PAID',
        invoiceUrl: '/invoices/INV-002.pdf',
      },
      {
        invoiceCode: 'INV-003',
        shipmentId: shipments[2].id,
        amount: 2200.00,
        currency: 'USD',
        status: 'UNPAID',
        invoiceUrl: '/invoices/INV-003.pdf',
      },
      {
        invoiceCode: 'INV-004',
        shipmentId: shipments[3].id,
        amount: 1200.75,
        currency: 'KES',
        status: 'UNPAID',
        invoiceUrl: '/invoices/INV-004.pdf',
      },
    ];

    const createdInvoices = [];
    for (const invoice of invoicesData) {
      const created = await prisma.invoice.create({ data: invoice });
      createdInvoices.push(created);
    }

    console.log('Invoices seeded successfully');

    // Seed payments for paid invoices
    const paymentsData = [
      {
        invoiceId: createdInvoices[0].id,
        amount: 1500.00,
        currency: 'USD',
        status: 'completed',
        reference: 'PAY-TEST-001',
        paystackRef: '123456789',
        paymentMethod: 'paystack',
      },
      {
        invoiceId: createdInvoices[1].id,
        amount: 850.50,
        currency: 'KES',
        status: 'completed',
        reference: 'PAY-TEST-002',
        paystackRef: '987654321',
        paymentMethod: 'paystack',
      },
    ];

    for (const payment of paymentsData) {
      await prisma.payment.create({ data: payment });
    }

    console.log('Payments seeded successfully');

    // Seed media uploads
    const mediaUploadsData = [
      {
        uploadedBy: adminUser.id,
        mediaUrl: '/uploads/project1.jpg',
        mediaType: 'image',
        cloudinaryPublicId: 'project1_123',
      },
      {
        uploadedBy: staffUser.id,
        mediaUrl: '/uploads/report.pdf',
        mediaType: 'document',
        cloudinaryPublicId: 'report_456',
      },
      {
        uploadedBy: clientUser.id,
        mediaUrl: '/uploads/shipment_docs.zip',
        mediaType: 'document',
        cloudinaryPublicId: 'docs_789',
      },
    ];

    for (const media of mediaUploadsData) {
      await prisma.mediaUpload.create({ data: media });
    }

    console.log('Media uploads seeded successfully');
  } catch (error: any) {
    console.error('Seeding failed:', error.message);
  }
};

seed();