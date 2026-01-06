BEGIN TRY

BEGIN TRAN;

-- CreateTable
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

-- CreateTable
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

-- AddForeignKey
ALTER TABLE [dbo].[Containers] ADD CONSTRAINT [Containers_ShipmentId_fkey] FOREIGN KEY ([ShipmentId]) REFERENCES [dbo].[Shipments]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[TrackingEvents] ADD CONSTRAINT [TrackingEvents_ContainerId_fkey] FOREIGN KEY ([ContainerId]) REFERENCES [dbo].[Containers]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH