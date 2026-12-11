CREATE TABLE "Promotion" (
 "id" UUID NOT NULL, "slug" TEXT NOT NULL, "label" TEXT NOT NULL,
 "title" TEXT NOT NULL, "description" TEXT NOT NULL, "cta" TEXT NOT NULL DEFAULT 'Условия акции',
 "directionId" TEXT NOT NULL, "image" TEXT NOT NULL DEFAULT 'hero', "includes" TEXT[] NOT NULL,
 "sortOrder" INTEGER NOT NULL DEFAULT 0, "published" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Promotion_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Promotion_sortOrder_check" CHECK ("sortOrder">=0)
);
CREATE UNIQUE INDEX "Promotion_slug_key" ON "Promotion"("slug");
CREATE TABLE "PromotionSlide" (
 "slot" INTEGER NOT NULL, "promotionId" UUID NOT NULL,
 CONSTRAINT "PromotionSlide_pkey" PRIMARY KEY ("slot"),
 CONSTRAINT "PromotionSlide_slot_check" CHECK ("slot" BETWEEN 1 AND 3),
 CONSTRAINT "PromotionSlide_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "Promotion"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PromotionSlide_promotionId_key" ON "PromotionSlide"("promotionId");
