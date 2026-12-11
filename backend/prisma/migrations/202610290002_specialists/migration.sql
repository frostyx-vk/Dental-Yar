CREATE TABLE "Specialist" (
 "id" UUID NOT NULL,"slug" TEXT NOT NULL,"legacyKey" TEXT,
 "name" TEXT NOT NULL,"specialty" TEXT NOT NULL,"experienceYears" INTEGER NOT NULL,
 "image" TEXT NOT NULL,"story" TEXT NOT NULL,"directionIds" TEXT[] NOT NULL,
 "focus" TEXT[] NOT NULL,"education" TEXT[] NOT NULL,
 "sortOrder" INTEGER NOT NULL DEFAULT 100,"published" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Specialist_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Specialist_experienceYears_check" CHECK ("experienceYears" BETWEEN 0 AND 80),
 CONSTRAINT "Specialist_sortOrder_check" CHECK ("sortOrder">=0)
);
CREATE UNIQUE INDEX "Specialist_slug_key" ON "Specialist"("slug");
CREATE UNIQUE INDEX "Specialist_legacyKey_key" ON "Specialist"("legacyKey");
CREATE TABLE "ContentBootstrap" (
 "key" TEXT NOT NULL,"initializedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "ContentBootstrap_pkey" PRIMARY KEY ("key")
);
