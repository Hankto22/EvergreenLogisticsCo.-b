BEGIN TRY

BEGIN TRAN;

-- Add optional user contact fields used by Prisma schema
IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE Name = N'Company' AND Object_ID = Object_ID(N'[dbo].[Users]')
)
  ALTER TABLE [dbo].[Users] ADD [Company] NVARCHAR(150) NULL;

IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE Name = N'Phone' AND Object_ID = Object_ID(N'[dbo].[Users]')
)
  ALTER TABLE [dbo].[Users] ADD [Phone] NVARCHAR(50) NULL;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
