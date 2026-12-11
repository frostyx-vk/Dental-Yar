import { z } from 'zod';
const name = z.string().trim().min(2, 'Минимум 2 символа').max(180, 'Максимум 180 символов');
export const directionSlugs = ['therapy','hygiene','implants','prosthetics','orthodontics','children'] as const;
export const directionCode=z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,'Латиница, цифры и дефисы');
export const categorySchema = z.object({
  name,
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Латинские буквы, цифры и дефисы'),
  directionSlug: directionCode.nullable().default(null),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  published: z.boolean().default(true),
});
export const serviceSchema = z.object({
  name,
  categoryId: z.uuid('Выберите категорию'),
  price: z.number('Укажите числовую цену').min(0,'Цена не может быть отрицательной').max(10000000,'Слишком большая цена').refine(n=>/^\d+(\.\d{1,2})?$/.test(String(n)),'Не более двух знаков после запятой'),
  unit: z.string().trim().min(1).max(60).default('за услугу'),
  prefix: z.enum(['от','']).default('от'),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  published: z.boolean().default(true),
});
export const loginSchema = z.object({email:z.email().max(254).transform(s=>s.toLowerCase()),password:z.string().min(1).max(256)});
export type CategoryInput = z.infer<typeof categorySchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
export type Category = CategoryInput & {id:string};
export type Service = ServiceInput & {id:string};
export type PublicCategory = {id:string;name:string;directionSlug:string|null;services:{id:string;name:string;price:number;unit:string;prefix:string}[]};
export type Identity = {id:string;email:string;fullName:string;csrfToken:string};

export const mediaKey=z.string().regex(/^media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
export const imageSource=(keys:readonly string[])=>z.union([z.enum(keys),mediaKey]);
export const promotionImages = ['hero','about','microscope','chair','doctor1','doctor2','doctor3'] as const;
export const promotionSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Латиница, цифры и дефисы'),
  label: z.string().trim().min(2).max(60),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(3).max(800),
  cta: z.string().trim().min(2).max(40).default('Условия акции'),
  directionId: directionCode,
  image: imageSource(promotionImages).default('hero'),
  includes: z.array(z.string().trim().min(2).max(240)).min(1,'Добавьте хотя бы один пункт').max(12),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  published: z.boolean().default(false),
});
export const sliderSchema = z.object({promotionIds:z.array(z.uuid()).length(3,'Выберите ровно три акции').superRefine((ids,ctx)=>{ids.forEach((id,i)=>{if(ids.indexOf(id)!==i)ctx.addIssue({code:'custom',path:[i],message:'Выберите другую акцию: повторы не допускаются'})})})});
export type PromotionInput = z.infer<typeof promotionSchema>;
export type PublicPromotion = Omit<PromotionInput,'slug'|'sortOrder'|'published'> & {id:string};
export type PromotionsResponse = {data:PublicPromotion[];featuredIds:string[]};

export const specialistImages = ['doctor1','doctor2','doctor3'] as const;
export const specialistSchema = z.object({
  slug:z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,'Латиница, цифры и дефисы'),
  name:z.string().trim().min(3).max(180),
  specialty:z.string().trim().min(3).max(120),
  experienceYears:z.number().int('Укажите целое число лет').min(0,'Стаж не может быть отрицательным').max(80),
  image:imageSource(specialistImages),
  story:z.string().trim().min(20,'Расскажите о враче подробнее — минимум 20 символов').max(5000),
  directionIds:z.array(directionCode).min(1,'Выберите направление').max(30).refine(ids=>new Set(ids).size===ids.length,'Направления не должны повторяться'),
  focus:z.array(z.string().trim().min(2).max(240)).min(1,'Добавьте профессиональный интерес').max(12),
  education:z.array(z.string().trim().min(3).max(400)).max(15).default([]),
  sortOrder:z.number().int().min(0).max(100000).default(100),
  published:z.boolean().default(false),
});
export type SpecialistInput=z.infer<typeof specialistSchema>;
export type PublicSpecialist=Omit<SpecialistInput,'slug'|'sortOrder'|'published'>&{id:string;referenceId:string};

export const directionImages=['hero','about','microscope','chair','doctor1','doctor2','doctor3'] as const;
export const directionIcons=['tooth','spark','plus','shield'] as const;
export const directionSchema=z.object({
 id:directionCode,
 slug:directionCode,
 name:z.string().trim().min(2).max(120),
 title:z.string().trim().min(3).max(180),
 short:z.string().trim().min(3).max(400),
 intro:z.string().trim().min(20).max(4000),
 icon:z.enum(directionIcons).default('tooth'),
 image:imageSource(directionImages).default('chair'),
 services:z.array(z.string().trim().min(2).max(180)).min(1,'Добавьте ключевую услугу').max(20),
 sortOrder:z.number().int().min(0).max(100000).default(100),
 published:z.boolean().default(false),
});
export type DirectionInput=z.infer<typeof directionSchema>;
export type PublicDirection=Omit<DirectionInput,'id'|'slug'|'sortOrder'|'published'>&{id:string;referenceId:string};
export const directionContentSchema=directionSchema.omit({id:true});

export const storyImages=[...directionImages,'before','after'] as const;
export const storySchema=z.object({
 slug:directionCode,title:z.string().trim().min(3).max(180),cardTitle:z.string().trim().min(3).max(140),
 patient:z.string().trim().min(2).max(100),summary:z.string().trim().min(10).max(800),
 request:z.string().trim().min(10).max(4000),result:z.string().trim().min(10).max(4000),
 priorities:z.array(z.string().trim().min(2).max(240)).min(1).max(12),
 image:imageSource(storyImages).default('about'),hasComparison:z.boolean().default(false),
 beforeImage:imageSource(storyImages).default('before'),afterImage:imageSource(storyImages).default('after'),
 doctorId:z.uuid().nullable().default(null),directionId:directionCode.nullable().default(null),
 sortOrder:z.number().int().min(0).max(100000).default(100),published:z.boolean().default(false),
});
export const reviewSchema=z.object({author:z.string().trim().min(2).max(120),text:z.string().trim().min(10).max(3000),
 doctorId:z.uuid().nullable().default(null),sortOrder:z.number().int().min(0).max(100000).default(100),published:z.boolean().default(false)});
export type StoryInput=z.infer<typeof storySchema>;
export type ReviewInput=z.infer<typeof reviewSchema>;
export type PublicStory=Omit<StoryInput,'slug'|'published'|'sortOrder'|'doctorId'>&{id:string;doctorId:string|null};
export type PublicReview=Omit<ReviewInput,'published'|'sortOrder'|'doctorId'>&{id:string;doctorId:string|null};

export const documentSchema=z.object({title:z.string().trim().min(3).max(180),description:z.string().trim().min(3).max(800),mediaId:z.uuid('Загрузите PDF или Excel'),sortOrder:z.number().int().min(0).max(100000).default(100),published:z.boolean().default(false)});
export type DocumentInput=z.infer<typeof documentSchema>;
export type PublicDocument={id:string;title:string;description:string;format:'PDF'|'Excel';bytes:number;file:string};
export type MediaRecord={id:string;name:string;kind:'image'|'document';mime:string;bytes:number;width:number|null;height:number|null;createdAt:string};

export const bookingSchema=z.object({
 name:z.string().trim().min(2,'Укажите имя — минимум 2 символа').max(100,'Слишком длинное имя'),
 phone:z.string().trim().max(40).refine(v=>/^\+?[\d\s()\-]+$/.test(v)&&(/^[0-9]{10}$/.test(v.replace(/\D/g,''))||/^[78][0-9]{10}$/.test(v.replace(/\D/g,''))),'Укажите телефон из 10–11 цифр').transform(v=>{const n=v.replace(/\D/g,'');return '+7'+(n.length===10?n:n.slice(1));}),
 comment:z.string().trim().max(1000,'Комментарий — до 1000 символов').default(''),
 consent:z.literal(true,{error:'Нужно согласие на обработку данных'}),
 sourcePath:z.string().max(300).regex(/^\/(?:[a-z0-9-]+\/?)*$/).default('/'),
 requestId:z.uuid(),website:z.string().max(200).default(''),
});
export const bookingStatuses=['new','in_progress','closed','cancelled'] as const;
export const bookingUpdateSchema=z.object({status:z.enum(bookingStatuses),notes:z.string().trim().max(4000).default(''),version:z.number().int().min(0)});

const contactUrl=z.union([z.literal(''),z.url().max(1000).refine(value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}},'Укажите HTTPS-ссылку без логина и пароля')]);
export const clinicSchema=z.object({
 name:z.string().trim().min(2,'Укажите название').max(100),tagline:z.string().trim().min(3).max(140),
 phone:z.string().trim().min(10).max(40).refine(v=>/^\+?[\d\s()\-]+$/.test(v)&&[10,11].includes(v.replace(/\D/g,'').length),'Укажите телефон из 10–11 цифр'),
 address:z.string().trim().min(5).max(400),hours:z.string().trim().min(3).max(200),
 email:z.union([z.literal(''),z.email().max(254)]).default(''),
 mapUrl:contactUrl.default(''),telegramUrl:contactUrl.default(''),whatsappUrl:contactUrl.default(''),vkUrl:contactUrl.default(''),
});
export const clinicUpdateSchema=clinicSchema.extend({version:z.number().int().min(0)});
export type ClinicInput=z.infer<typeof clinicSchema>;
export type PublicClinic=ClinicInput&{phoneHref:string};
