import { test,expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const env=Object.fromEntries(readFileSync('.env','utf8').split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>{const i=s.indexOf('=');return [s.slice(0,i),s.slice(i+1)]}));
const deployed=process.env.E2E_DOCKER==='1';
const adminUrl=deployed?'http://127.0.0.1:3013/dental-admin':'http://127.0.0.1:3014/dental-admin',siteUrl=deployed?'http://127.0.0.1:3010/dental':'http://127.0.0.1:3011/dental';
async function login(page:import('@playwright/test').Page){await page.goto(adminUrl);await page.getByLabel(/Логин|Username|Имя пользователя/i).fill(env.ADMIN_EMAIL);await page.locator('input[name="password"]').fill(env.ADMIN_PASSWORD);await page.getByRole('button',{name:/Войти|Sign in/i}).click();await expect(page.getByText('Управление контентом')).toBeVisible();const me=await page.context().request.get(adminUrl+'/api/auth/me');return {'X-CSRF-Token':(await me.json()).csrfToken,'Content-Type':'application/json'};}
test('Специалист: создание, образование, публикация, изменение связей и скрытие',async({page,browser})=>{
 page.setDefaultTimeout(12000);const headers=await login(page);
 const suffix=String(Date.now()),slug='doctor-check-'+suffix,name='Проверка Доктор '+suffix,nextName='Обновлённый Врач '+suffix;
 const education='Учебный центр стоматологии '+suffix;
 const publicPage=await browser.newPage();
 try{
  await page.getByRole('menuitem',{name:'Специалисты',exact:true}).click();await page.getByRole('link',{name:/Создать|Create/i}).click();
  await page.getByLabel('ФИО специалиста').fill(name);await page.getByLabel('Код страницы').fill(slug);await page.getByLabel('Специальность',{exact:false}).fill('Стоматолог-терапевт');await page.getByLabel('Стаж, лет').fill('18');
  await page.getByLabel('О враче').fill('Объясняю пациентам каждый этап лечения и помогаю спокойно подготовиться к приёму.');
  await page.getByRole('combobox',{name:/Образование и повышение квалификации/}).fill(education);await page.getByRole('combobox',{name:/Образование и повышение квалификации/}).press('Enter');
  await page.getByLabel('Порядок отображения').fill('0');
  await page.getByRole('combobox',{name:/Направления лечения/}).click();await page.getByRole('option',{name:'Имплантация',exact:true}).click();await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Сохранить|Save/i}).click();await expect(page.getByRole('cell',{name,exact:true})).toBeVisible();
  expect((await publicPage.goto(siteUrl+'/specialists/'+slug))?.status()).toBe(404);
  await page.getByRole('cell',{name,exact:true}).click();await page.getByLabel('Опубликовать специалиста').check();
  const published=page.waitForResponse(r=>r.url().includes('/api/admin/specialists/')&&r.request().method()==='PUT');await page.getByRole('button',{name:/Сохранить|Save/i}).click();expect((await published).status()).toBe(200);
  await publicPage.goto(siteUrl+'/specialists');await expect(publicPage.getByRole('heading',{name,exact:true})).toBeVisible();
  await publicPage.goto(siteUrl+'/specialists/'+slug);await expect(publicPage.locator('h1')).toHaveText(name);await expect(publicPage.getByText(education,{exact:true})).toBeVisible();await expect(publicPage.getByText('18 лет практики',{exact:true})).toBeVisible();
  await publicPage.goto(siteUrl);await expect(publicPage.getByRole('heading',{name,exact:true})).toBeVisible();
  await publicPage.goto(siteUrl+'/directions/therapy');await expect(publicPage.getByRole('heading',{name,exact:true})).toBeVisible();
  await page.getByLabel('ФИО специалиста').fill(nextName);await page.getByLabel('Стаж, лет').fill('21');
  await page.getByRole('combobox',{name:/Направления лечения/}).click();await page.getByRole('option',{name:'Терапия',exact:true}).click();await page.keyboard.press('Escape');
  const changed=page.waitForResponse(r=>r.url().includes('/api/admin/specialists/')&&r.request().method()==='PUT');await page.getByRole('button',{name:/Сохранить|Save/i}).click();await changed;
  await publicPage.goto(siteUrl+'/specialists/'+slug);await expect(publicPage.locator('h1')).toHaveText(nextName);await expect(publicPage.getByText('21 год практики',{exact:true})).toBeVisible();await publicPage.screenshot({path:'var/reports/screenshots/specialist-profile.png',fullPage:true});await page.screenshot({path:'var/reports/screenshots/admin-specialist.png',fullPage:true});
  await publicPage.goto(siteUrl+'/directions/therapy');await expect(publicPage.getByRole('heading',{name:nextName,exact:true})).toHaveCount(0);
  await publicPage.goto(siteUrl+'/directions/implants');await expect(publicPage.getByRole('heading',{name:nextName,exact:true})).toBeVisible();
  await page.getByLabel('Опубликовать специалиста').uncheck();const hidden=page.waitForResponse(r=>r.url().includes('/api/admin/specialists/')&&r.request().method()==='PUT');await page.getByRole('button',{name:/Сохранить|Save/i}).click();await hidden;
  expect((await publicPage.goto(siteUrl+'/specialists/'+slug))?.status()).toBe(404);
  await publicPage.goto(siteUrl+'/specialists');await expect(publicPage.getByRole('heading',{name:nextName,exact:true})).toHaveCount(0);
  await publicPage.goto(siteUrl+'/directions/implants');await expect(publicPage.getByRole('heading',{name:nextName,exact:true})).toHaveCount(0);
 }finally{
  const result=await page.context().request.get(adminUrl+'/api/admin/specialists?q='+suffix);for(const d of (await result.json()).data||[])await page.context().request.delete(adminUrl+'/api/admin/specialists/'+d.id,{headers,data:{}});await publicPage.close();
 }
});
test('Переименование и скрытие врача не ломают истории и ссылки',async({page,browser})=>{
 page.setDefaultTimeout(12000);const headers=await login(page),api=page.context().request;
 const records=await api.get(adminUrl+'/api/admin/specialists?perPage=1000');const original=(await records.json()).data.find((d:{legacyKey:string})=>d.legacyKey==='anna');expect(original).toBeTruthy();
 const slug='doctor-reference-'+Date.now(),publicPage=await browser.newPage();
 const originalStory=(await(await api.get(adminUrl+'/api/admin/stories?perPage=1000')).json()).data.find((s:{slug:string})=>s.slug==='first-meeting');expect(originalStory).toBeTruthy();
 let reviewId='';const author='Проверка связи врача '+slug;
 try{
  expect((await api.put(adminUrl+'/api/admin/stories/'+originalStory.id,{headers,data:{...originalStory,doctorId:original.id}})).status()).toBe(200);
  const review=await api.post(adminUrl+'/api/admin/reviews',{headers,data:{author,text:'Проверка сохранения связи отзыва после изменения адреса врача.',doctorId:original.id,published:true,sortOrder:0}});expect(review.status()).toBe(201);reviewId=(await review.json()).data.id;
  expect((await api.put(adminUrl+'/api/admin/specialists/'+original.id,{headers,data:{...original,slug}})).status()).toBe(200);
  await publicPage.goto(siteUrl+'/stories/first-meeting');await expect(publicPage.locator('a.doctor-link')).toHaveAttribute('href','/dental/specialists/'+slug);
  await publicPage.locator('a.doctor-link').click();await expect(publicPage.locator('h1')).toHaveText(original.name);await expect(publicPage.getByText(author,{exact:true})).toBeVisible();
  expect((await api.put(adminUrl+'/api/admin/specialists/'+original.id,{headers,data:{...original,slug,published:false}})).status()).toBe(200);
  expect((await publicPage.goto(siteUrl+'/stories/first-meeting'))?.status()).toBe(200);await expect(publicPage.locator('a.doctor-link')).toHaveCount(0);await expect(publicPage.getByRole('heading',{name:'Команда клиники',exact:true})).toBeVisible();
  expect((await publicPage.goto(siteUrl+'/specialists/'+slug))?.status()).toBe(404);
  await publicPage.goto(siteUrl+'/directions/therapy');await expect(publicPage.getByRole('heading',{name:original.name,exact:true})).toHaveCount(0);
 }finally{
  if(reviewId)expect((await api.delete(adminUrl+'/api/admin/reviews/'+reviewId,{headers,data:{}})).status()).toBe(200);
  expect((await api.put(adminUrl+'/api/admin/stories/'+originalStory.id,{headers,data:originalStory})).status()).toBe(200);
  expect((await api.put(adminUrl+'/api/admin/specialists/'+original.id,{headers,data:original})).status()).toBe(200);await publicPage.close();
 }
});
