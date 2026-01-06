BEGIN TRY

BEGIN TRAN;

-- Create Payments table to align with Payment model (USD/KES support)
CREATE TABLE [dbo].[Payments] (
    [id] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [Payments_id_df] DEFAULT newid(),
    [InvoiceId] UNIQUEIDENTIFIER NOT NULL,
    [Amount] DECIMAL(18,2) NOT NULL,
    [Currency] NVARCHAR(10) NOT NULL CONSTRAINT [Payments_Currency_df] DEFAULT 'USD',
    [Status] NVARCHAR(20) NOT NULL,
    [Reference] NVARCHAR(100) NOT NULL,
    [PaystackRef] NVARCHAR(100),
    [PaymentMethod] NVARCHAR(50),
    [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [Payments_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [UpdatedAt] DATETIME2,
    CONSTRAINT [Payments_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Payments_Reference_key] UNIQUE NONCLUSTERED ([Reference])
);

-- Foreign key to invoices
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_InvoiceId_fkey] FOREIGN KEY ([InvoiceId]) REFERENCES [dbo].[Invoices]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
