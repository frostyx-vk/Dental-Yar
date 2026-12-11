CREATE TABLE "ClinicSettings" (
 "id" TEXT NOT NULL DEFAULT 'clinic',"name" TEXT NOT NULL,"tagline" TEXT NOT NULL,"phone" TEXT NOT NULL,
 "address" TEXT NOT NULL,"hours" TEXT NOT NULL,"email" TEXT NOT NULL DEFAULT '',"mapUrl" TEXT NOT NULL DEFAULT '',
 "telegramUrl" TEXT NOT NULL DEFAULT '',"whatsappUrl" TEXT NOT NULL DEFAULT '',"vkUrl" TEXT NOT NULL DEFAULT '',
 "version" INTEGER NOT NULL DEFAULT 0,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "ClinicSettings_pkey" PRIMARY KEY ("id"),CONSTRAINT "ClinicSettings_singleton_check" CHECK ("id"='clinic'),
 CONSTRAINT "ClinicSettings_version_check" CHECK ("version">=0)
);
INSERT INTO "ClinicSettings" ("name","tagline","phone","address","hours") VALUES
 ('Название компании','Стоматология для всей семьи','+7 (000) 000-00-01','г. Москва, ул. Ленинская, дом 0','Ежедневно · 7:00–20:00');
