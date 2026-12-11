CREATE TABLE "Direction" (
 "id" TEXT NOT NULL,"slug" TEXT NOT NULL,"name" TEXT NOT NULL,"title" TEXT NOT NULL,
 "short" TEXT NOT NULL,"intro" TEXT NOT NULL,"icon" TEXT NOT NULL DEFAULT 'tooth',"image" TEXT NOT NULL DEFAULT 'chair',
 "services" TEXT[] NOT NULL,"sortOrder" INTEGER NOT NULL DEFAULT 100,"published" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Direction_pkey" PRIMARY KEY ("id"),CONSTRAINT "Direction_sortOrder_check" CHECK ("sortOrder">=0)
);
CREATE UNIQUE INDEX "Direction_slug_key" ON "Direction"("slug");
-- Backfill known directions before adding foreign keys to existing content.
INSERT INTO "Direction" ("id","slug","name","title","short","intro","icon","image","services","sortOrder","published") VALUES ('therapy','therapy','Терапия','Сохранить своё.
Почувствовать спокойствие.','Бережное лечение зубов и восстановление их здоровья.','От первого вопроса до плана лечения — разбираемся в вашей ситуации и объясняем каждый шаг.','tooth','doctor1',ARRAY['Лечение кариеса','Лечение корневых каналов','Восстановление зуба']::TEXT[],0,true);
INSERT INTO "Direction" ("id","slug","name","title","short","intro","icon","image","services","sortOrder","published") VALUES ('hygiene','hygiene','Гигиена','Свежесть, которую
хочется сохранить.','Профессиональный уход и забота о здоровье улыбки.','Профессиональный уход начинается с осмотра и разговора о ваших привычках. Врач поможет выбрать подходящую программу.','spark','microscope',ARRAY['Профессиональная гигиена','Удаление зубных отложений','Обучение домашнему уходу']::TEXT[],1,true);
INSERT INTO "Direction" ("id","slug","name","title","short","intro","icon","image","services","sortOrder","published") VALUES ('implants','implants','Имплантация','Вернуться к привычному.
Улыбаться свободно.','Восстановление отсутствующих зубов с вниманием к деталям.','Обсудим вашу задачу, варианты восстановления и последовательность лечения. Решения принимаем после диагностики.','plus','doctor2',ARRAY['Консультация имплантолога','Планирование имплантации','Восстановление зуба на импланте']::TEXT[],2,true);
INSERT INTO "Direction" ("id","slug","name","title","short","intro","icon","image","services","sortOrder","published") VALUES ('prosthetics','prosthetics','Протезирование','Естественная форма.
Ваше ощущение комфорта.','Восстановление формы, функции и эстетики зубов.','Нам важно, чтобы результат подходил именно вам: по форме, оттенку и ощущениям. Начинаем со знакомства и диагностики.','shield','doctor3',ARRAY['Коронки и вкладки','Керамические реставрации','Протезирование на имплантах']::TEXT[],3,true);
INSERT INTO "Direction" ("id","slug","name","title","short","intro","icon","image","services","sortOrder","published") VALUES ('orthodontics','orthodontics','Ортодонтия','К улыбке, в которой
вам хорошо.','Диагностика прикуса и обсуждение вариантов его исправления.','Первый шаг — понять вашу ситуацию и ожидания. После диагностики обсудим варианты и ответим на вопросы о лечении.','tooth','chair',ARRAY['Консультация по прикусу','Диагностика и планирование','Сопровождение лечения']::TEXT[],4,true);
INSERT INTO "Direction" ("id","slug","name","title","short","intro","icon","image","services","sortOrder","published") VALUES ('children','children','Детская стоматология','Большое доверие
для маленькой улыбки.','Знакомство с врачом, профилактика и бережный подход.','Знакомимся, рассказываем и помогаем ребёнку освоиться. Темп приёма и дальнейшие шаги обсуждаем с семьёй.','spark','about',ARRAY['Первое знакомство с врачом','Профилактический осмотр','Лечение детских зубов']::TEXT[],5,true);
ALTER TABLE "Category" ADD CONSTRAINT "Category_directionSlug_fkey" FOREIGN KEY ("directionSlug") REFERENCES "Direction"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "Promotion" ADD CONSTRAINT "Promotion_directionId_fkey" FOREIGN KEY ("directionId") REFERENCES "Direction"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
INSERT INTO "ContentBootstrap" ("key") VALUES ('directions-v1') ON CONFLICT DO NOTHING;
