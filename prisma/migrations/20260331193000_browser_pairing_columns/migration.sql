-- Add the browser-pairing fields expected by the current Prisma schema.
ALTER TABLE "device_pairing"
  ALTER COLUMN "codeHash" DROP NOT NULL,
  ADD COLUMN "browserToken" TEXT,
  ADD COLUMN "requestedDeviceName" TEXT,
  ADD COLUMN "requestedPlatform" TEXT,
  ADD COLUMN "requestedOsVersion" TEXT,
  ADD COLUMN "requestedArchitecture" TEXT,
  ADD COLUMN "requestedConnectorVersion" TEXT;

-- Browser pairing tokens must stay unique when present.
CREATE UNIQUE INDEX "device_pairing_browserToken_key"
  ON "device_pairing"("browserToken");
