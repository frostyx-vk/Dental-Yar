CREATE TABLE "Story" (
 "id" UUID NOT NULL,"slug" TEXT NOT NULL,"title" TEXT NOT NULL,"cardTitle" TEXT NOT NULL,"patient" TEXT NOT NULL,
 "summary" TEXT NOT NULL,"request" TEXT NOT NULL,"result" TEXT NOT NULL,"priorities" TEXT[] NOT NULL,
 "image" TEXT NOT NULL DEFAULT 'about',"hasComparison" BOOLEAN NOT NULL DEFAULT false,
 "beforeImage" TEXT NOT NULL DEFAULT 'before',"afterImage" TEXT NOT NULL DEFAULT 'after',
 "doctorId" UUID,"directionId" TEXT,"sortOrder" INTEGER NOT NULL DEFAULT 100,"published" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Story_pkey" PRIMARY KEY ("id"),CONSTRAINT "Story_sortOrder_check" CHECK ("sortOrder">=0),
 CONSTRAINT "Story_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Specialist"("id") ON DELETE SET NULL ON UPDATE CASCADE,
 CONSTRAINT "Story_directionId_fkey" FOREIGN KEY ("directionId") REFERENCES "Direction"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Story_slug_key" ON "Story"("slug");
CREATE INDEX "Story_doctorId_idx" ON "Story"("doctorId");
CREATE INDEX "Story_directionId_idx" ON "Story"("directionId");
CREATE TABLE "Review" (
 "id" UUID NOT NULL,"author" TEXT NOT NULL,"text" TEXT NOT NULL,"doctorId" UUID,
 "sortOrder" INTEGER NOT NULL DEFAULT 100,"published" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Review_pkey" PRIMARY KEY ("id"),CONSTRAINT "Review_sortOrder_check" CHECK ("sortOrder">=0),
 CONSTRAINT "Review_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Specialist"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "Review_doctorId_idx" ON "Review"("doctorId");
-- Import existing demonstration content once; keep optional attribution if the doctor was deleted.
INSERT INTO "Story" ("id","slug","title","cardTitle","patient","summary","request","result","priorities","image","hasComparison","doctorId","directionId","sortOrder","published") VALUES ('228dc411-b5c5-454b-8d0c-8750ba002fe3','natural-smile','Снова улыбаться
без оглядки.','Возвращаем естественную улыбку','Марина','История восстановления формы зубов и возвращения привычного комфорта.','Хотелось восстановить улыбку и чувствовать себя увереннее в повседневной жизни.','В этой истории главное — внимание к естественной форме и ощущениям пациента.',ARRAY['Понять ожидания пациента','Обсудить варианты и этапы','Сохранить внимание к комфорту']::TEXT[],'after',true,(SELECT "id" FROM "Specialist" WHERE "legacyKey"='elena'),'prosthetics',0,true);
INSERT INTO "Story" ("id","slug","title","cardTitle","patient","summary","request","result","priorities","image","hasComparison","doctorId","directionId","sortOrder","published") VALUES ('f4373206-5a5a-4ab9-935c-b02cac603aa7','clear-plan','Когда понятен план,
становится спокойнее.','От вопросов — к понятному плану','Антон','Как знакомство с врачом помогает разобраться в этапах восстановления.','Было много вопросов о восстановлении зуба: с чего начать, какие этапы предстоят и как подготовиться.','Пациент получил последовательный план и ответы на вопросы перед началом лечения.',ARRAY['Понять ожидания пациента','Обсудить варианты и этапы','Сохранить внимание к комфорту']::TEXT[],'doctor2',false,(SELECT "id" FROM "Specialist" WHERE "legacyKey"='igor'),'implants',1,true);
INSERT INTO "Story" ("id","slug","title","cardTitle","patient","summary","request","result","priorities","image","hasComparison","doctorId","directionId","sortOrder","published") VALUES ('93514924-8e83-4c67-9399-44012c3ff48f','first-meeting','Первый визит.
Новое ощущение доверия.','Знакомство без лишнего волнения','Елена','История первого знакомства с клиникой и внимательного отношения.','Перед визитом хотелось понять, как проходит консультация, и спокойно обсудить состояние зубов.','Знакомство с врачом стало первым шагом к дальнейшей заботе об улыбке.',ARRAY['Понять ожидания пациента','Обсудить варианты и этапы','Сохранить внимание к комфорту']::TEXT[],'about',false,(SELECT "id" FROM "Specialist" WHERE "legacyKey"='anna'),'therapy',2,true);
INSERT INTO "Review" ("id","author","text","doctorId","sortOrder","published") VALUES ('95fa7a11-51a2-4b6d-8524-d227118026f7','Олег Патрушевич','Внимательный подход и понятные объяснения. На приёме было спокойно и комфортно.',(SELECT "id" FROM "Specialist" WHERE "legacyKey"='anna'),0,true);
INSERT INTO "Review" ("id","author","text","doctorId","sortOrder","published") VALUES ('68b0eef9-ba77-40c9-a1fb-421896a59e68','Валентина Кукушкина','Спасибо за заботу и аккуратную работу. Остались хорошие впечатления от команды.',(SELECT "id" FROM "Specialist" WHERE "legacyKey"='igor'),1,true);
INSERT INTO "Review" ("id","author","text","doctorId","sortOrder","published") VALUES ('08d223f0-a05f-4885-8b80-da8f6f1ecea8','Александра Зайкова','Мне подробно рассказали о лечении и ответили на вопросы. Очень ценю такое отношение.',(SELECT "id" FROM "Specialist" WHERE "legacyKey"='elena'),2,true);
INSERT INTO "ContentBootstrap" ("key") VALUES ('stories-reviews-v1') ON CONFLICT DO NOTHING;
