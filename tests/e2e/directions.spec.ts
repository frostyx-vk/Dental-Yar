import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const env=Object.fromEntries(readFileSync('.env','utf8').split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>{const i=s.indexOf('=');return[s.slice(0,i),s.slice(i+1)]}));
const deployed=process.env.E2E_DOCKER==='1',adminUrl=deployed?'http://127.0.0.1:3013/dental-admin':'http://127.0.0.1:3014/dental-admin',siteUrl=deployed?'http://127.0.0.1:3010/dental':'http://127.0.0.1:3011/dental';
test('Направление: создание, связи, публикация, новый адрес и скрытие',async({page,browser})=>{
 page.setDefaultTimeout(12000);await page.goto(adminUrl);await page.getByLabel(/Логин|Username|Имя пользователя/i).fill(env.ADMIN_EMAIL);await page.locator('input[name="password"]').fill(env.ADMIN_PASSWORD);await page.getByRole('button',{name:/Войти|Sign in/i}).click();await expect(page.getByText('Управление контентом')).toBeVisible();
 const api=page.context().request,me=await api.get(adminUrl+'/api/auth/me'),headers={'X-CSRF-Token':(await me.json()).csrfToken,'Content-Type':'application/json'};
 const suffix=String(Date.now()),slug='direction-check-'+suffix,name='Направление проверки '+suffix,publicPage=await browser.newPage();let doctorId='',categoryId='',promoId='';
 const post=async(resource:string,data:unknown)=>{const r=await api.post(adminUrl+'/api/admin/'+resource,{headers,data});expect(r.status()).toBe(201);return(await r.json()).data};
 try{
  await page.getByRole('menuitem',{name:'Направления',exact:true}).click();await page.getByRole('link',{name:/Создать|Create/i}).click();
  await page.getByLabel('Название направления').fill(name);await page.getByLabel('Адрес страницы').fill(slug);await page.getByLabel('Заголовок страницы').fill('Современная забота об улыбке');await page.getByLabel('Описание для карточки').fill('Бережное лечение и понятный план');await page.getByLabel('Вступление страницы').fill('Объясняем каждый этап лечения и помогаем сохранить здоровье вашей улыбки.');await page.getByLabel('Порядок отображения').fill('0');await page.getByRole('button',{name:/Сохранить|Save/i}).click();await expect(page.getByRole('cell',{name,exact:true})).toBeVisible();
  expect((await publicPage.goto(siteUrl+'/directions/'+slug))?.status()).toBe(404);
  doctorId=(await post('specialists',{slug,name:'Врач проверки '+suffix,specialty:'Стоматолог',experienceYears:12,image:'doctor1',story:'Помогаю пациентам пройти лечение спокойно и с понятным планом.',directionIds:[slug],focus:['Консультация'],published:true})).id;
  categoryId=(await post('categories',{slug,name:'Категория проверки '+suffix,directionSlug:slug,published:true})).id;
  await post('services',{name:'Услуга проверки '+suffix,categoryId,price:2400,published:true});
  promoId=(await post('promotions',{slug,label:'Предложение',title:'Акция проверки '+suffix,description:'Подробные условия предложения',directionId:slug,includes:['Консультация'],published:true})).id;
  await page.getByRole('cell',{name,exact:true}).click();await page.getByRole('tab',{name:'Связи',exact:true}).click();
  for(const label of ['Врач проверки ','Категория проверки ','Услуга проверки ','Акция проверки '])await expect(page.getByRole('cell',{name:label+suffix,exact:true})).toBeVisible();
  await page.screenshot({path:'var/reports/screenshots/admin-direction-relations.png',fullPage:true});
  await page.getByRole('tab',{name:'Содержание',exact:true}).click();await page.getByLabel('Опубликовать направление').check();
  const save=async()=>{const response=page.waitForResponse(r=>r.url().includes('/api/admin/directions/'+slug)&&r.request().method()==='PUT');await page.getByRole('button',{name:/Сохранить|Save/i}).click();expect((await response).status()).toBe(200)};await save();
  await publicPage.goto(siteUrl+'/directions/'+slug);await expect(publicPage.locator('h1')).toHaveText('Современная забота об улыбке');await expect(publicPage.getByRole('heading',{name:'Врач проверки '+suffix,exact:true})).toBeVisible();await expect(publicPage.getByRole('heading',{name:'Акция проверки '+suffix,exact:true})).toBeVisible();await expect(publicPage.getByText('Услуга проверки '+suffix,{exact:true})).toBeVisible();
  await publicPage.screenshot({path:'var/reports/screenshots/direction-profile.png',fullPage:true});
  const renamed=slug+'-new';await page.getByLabel('Адрес страницы').fill(renamed);await save();
  expect((await publicPage.goto(siteUrl+'/directions/'+slug))?.status()).toBe(404);
  await publicPage.goto(siteUrl+'/specialists/'+slug);await expect(publicPage.locator('a[href="/dental/directions/'+renamed+'"]')).toHaveCount(1);
  await publicPage.goto(siteUrl+'/offers/'+slug);await expect(publicPage.locator('a[href="/dental/directions/'+renamed+'"]')).toHaveCount(1);
  await page.getByLabel('Опубликовать направление').uncheck();await save();expect((await publicPage.goto(siteUrl+'/directions/'+renamed))?.status()).toBe(404);
  for(const section of ['specialists','offers']){expect((await publicPage.goto(siteUrl+'/'+section+'/'+slug))?.status()).toBe(200);await expect(publicPage.locator('a[href="/dental/directions/'+renamed+'"]')).toHaveCount(0)}
  expect((await api.delete(adminUrl+'/api/admin/directions/'+slug,{headers,data:{}})).status()).toBe(409);
 }finally{
  for(const[resource,id]of[['specialists',doctorId],['promotions',promoId]])if(id)await api.delete(adminUrl+'/api/admin/'+resource+'/'+id,{headers,data:{}});
  if(categoryId){const r=await api.get(adminUrl+'/api/admin/services?categoryId='+categoryId);for(const s of(await r.json()).data||[])await api.delete(adminUrl+'/api/admin/services/'+s.id,{headers,data:{}});await api.delete(adminUrl+'/api/admin/categories/'+categoryId,{headers,data:{}})}
  const deleted=await api.delete(adminUrl+'/api/admin/directions/'+slug,{headers,data:{}});expect([200,404]).toContain(deleted.status());await publicPage.close();
 }
});
