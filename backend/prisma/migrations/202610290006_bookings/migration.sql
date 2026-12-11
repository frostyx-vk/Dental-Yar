CREATE TABLE "Booking" (
 "id" UUID NOT NULL,"requestId" UUID NOT NULL,"payloadHash" TEXT NOT NULL,"name" TEXT NOT NULL,"phone" TEXT NOT NULL,
 "comment" TEXT NOT NULL,"sourcePath" TEXT NOT NULL,"consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "consentVersion" TEXT NOT NULL,"status" TEXT NOT NULL DEFAULT 'new',"notes" TEXT NOT NULL DEFAULT '',"version" INTEGER NOT NULL DEFAULT 0,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Booking_pkey" PRIMARY KEY ("id"),CONSTRAINT "Booking_status_check" CHECK ("status" IN ('new','in_progress','closed','cancelled')),
 CONSTRAINT "Booking_version_check" CHECK ("version">=0)
);
CREATE UNIQUE INDEX "Booking_requestId_key" ON "Booking"("requestId");
CREATE INDEX "Booking_phone_createdAt_idx" ON "Booking"("phone","createdAt");
CREATE INDEX "Booking_status_createdAt_idx" ON "Booking"("status","createdAt");
