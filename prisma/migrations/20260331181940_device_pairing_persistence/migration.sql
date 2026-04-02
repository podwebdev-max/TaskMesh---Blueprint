/*
  Warnings:

  - A unique constraint covering the columns `[userId,providerType]` on the table `provider_connection` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "device_pairing" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deviceId" TEXT,
    "codeHash" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "redeemedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_pairing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "device_pairing_codeHash_key" ON "device_pairing"("codeHash");

-- CreateIndex
CREATE INDEX "device_pairing_userId_idx" ON "device_pairing"("userId");

-- CreateIndex
CREATE INDEX "device_pairing_deviceId_idx" ON "device_pairing"("deviceId");

-- CreateIndex
CREATE UNIQUE INDEX "provider_connection_userId_providerType_key" ON "provider_connection"("userId", "providerType");

-- AddForeignKey
ALTER TABLE "device_pairing" ADD CONSTRAINT "device_pairing_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_pairing" ADD CONSTRAINT "device_pairing_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device"("id") ON DELETE SET NULL ON UPDATE CASCADE;
