CREATE TABLE "Media" (
 "id" UUID NOT NULL,"name" TEXT NOT NULL,"kind" TEXT NOT NULL,"mime" TEXT NOT NULL,"bytes" INTEGER NOT NULL,
 "width" INTEGER,"height" INTEGER,"storageKey" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Media_pkey" PRIMARY KEY ("id"),CONSTRAINT "Media_kind_check" CHECK ("kind" IN ('image','document')),
 CONSTRAINT "Media_bytes_check" CHECK ("bytes">0 AND "bytes"<=10485760)
);
CREATE UNIQUE INDEX "Media_storageKey_key" ON "Media"("storageKey");
CREATE TABLE "Document" (
 "id" UUID NOT NULL,"title" TEXT NOT NULL,"description" TEXT NOT NULL,"mediaId" UUID NOT NULL,
 "sortOrder" INTEGER NOT NULL DEFAULT 100,"published" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Document_pkey" PRIMARY KEY ("id"),CONSTRAINT "Document_sortOrder_check" CHECK ("sortOrder">=0),
 CONSTRAINT "Document_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "Document_mediaId_idx" ON "Document"("mediaId");
