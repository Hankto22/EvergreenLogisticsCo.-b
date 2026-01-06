import prisma from '../src/config/prisma.js';

const addMissingTables = async () => {
  try {
    console.log('Adding missing tables...');

    // Create Containers table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE [dbo].[Containers] (
          [id] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [Containers_id_df] DEFAULT newid(),
          [ShipmentId] UNIQUEIDENTIFIER NOT NULL,
          [ContainerNumber] NVARCHAR(100) NOT NULL,
          [Status] NVARCHAR(50) NOT NULL,
          [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [Containers_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
          [UpdatedAt] DATETIME2,
          CONSTRAINT [Containers_pkey] PRIMARY KEY CLUSTERED ([id]),
          CONSTRAINT [Containers_ContainerNumber_key] UNIQUE NONCLUSTERED ([ContainerNumber])
      );
    `);
    console.log('Containers table created');

    // Create TrackingEvents table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE [dbo].[TrackingEvents] (
          [id] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [TrackingEvents_id_df] DEFAULT newid(),
          [ContainerId] UNIQUEIDENTIFIER NOT NULL,
          [Status] NVARCHAR(50) NOT NULL,
          [EventTime] DATETIME2 NOT NULL,
          [Location] NVARCHAR(150),
          [NotesInternal] NTEXT,
          [NotesCustomer] NTEXT,
          [Attachments] NTEXT,
          [Source] NVARCHAR(20) NOT NULL,
          [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [TrackingEvents_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
          [CreatedBy] NVARCHAR(100) NOT NULL,
          [IsCustomerVisible] BIT NOT NULL CONSTRAINT [TrackingEvents_IsCustomerVisible_df] DEFAULT 1,
          [PreviousStatus] NVARCHAR(50),
          CONSTRAINT [TrackingEvents_pkey] PRIMARY KEY CLUSTERED ([id])
      );
    `);
    console.log('TrackingEvents table created');

    // Add foreign keys
    await prisma.$executeRawUnsafe(`
      ALTER TABLE [dbo].[Containers] ADD CONSTRAINT [Containers_ShipmentId_fkey] FOREIGN KEY ([ShipmentId]) REFERENCES [dbo].[Shipments]([id]) ON DELETE CASCADE ON UPDATE CASCADE;
    `);
    console.log('Containers foreign key added');

    await prisma.$executeRawUnsafe(`
      ALTER TABLE [dbo].[TrackingEvents] ADD CONSTRAINT [TrackingEvents_ContainerId_fkey] FOREIGN KEY ([ContainerId]) REFERENCES [dbo].[Containers]([id]) ON DELETE CASCADE ON UPDATE CASCADE;
    `);
    console.log('TrackingEvents foreign key added');

    // Add indexes
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IDX_Containers_ShipmentId ON Containers(ShipmentId);
    `);
    console.log('Containers index added');

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IDX_TrackingEvents_ContainerId ON TrackingEvents(ContainerId);
    `);
    console.log('TrackingEvents index added');

    console.log('Missing tables added successfully');
    process.exit(0);
  } catch (error: unknown) {
    console.error('Failed to add missing tables:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
};

addMissingTables();