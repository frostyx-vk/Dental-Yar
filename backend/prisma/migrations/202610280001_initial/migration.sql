CREATE TABLE "Admin" (
 "id" UUID NOT NULL, "email" TEXT NOT NULL, "name" TEXT NOT NULL,
 "passwordHash" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Admin_email_key" ON "Admin"("email");
CREATE TABLE "Session" (
 "id" UUID NOT NULL,"tokenHash" TEXT NOT NULL,"csrfToken" TEXT NOT NULL,"adminId" UUID NOT NULL,
 "expiresAt" TIMESTAMP(3) NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Session_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Session_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE TABLE "Category" (
 "id" UUID NOT NULL,"slug" TEXT NOT NULL,"name" TEXT NOT NULL,"directionSlug" TEXT,
 "sortOrder" INTEGER NOT NULL DEFAULT 0,"published" BOOLEAN NOT NULL DEFAULT true,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Category_pkey" PRIMARY KEY ("id"), CONSTRAINT "Category_sortOrder_check" CHECK ("sortOrder">=0)
);
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");
CREATE TABLE "Service" (
 "id" UUID NOT NULL,"categoryId" UUID NOT NULL,"name" TEXT NOT NULL,"priceKopecks" INTEGER NOT NULL,
 "unit" TEXT NOT NULL DEFAULT 'за услугу',"prefix" TEXT NOT NULL DEFAULT 'от',"sortOrder" INTEGER NOT NULL DEFAULT 0,
 "published" BOOLEAN NOT NULL DEFAULT true,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Service_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Service_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "Service_priceKopecks_check" CHECK ("priceKopecks">=0),
 CONSTRAINT "Service_sortOrder_check" CHECK ("sortOrder">=0)
);
CREATE INDEX "Service_categoryId_sortOrder_idx" ON "Service"("categoryId","sortOrder");
