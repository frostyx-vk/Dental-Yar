import { test,expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const env=Object.fromEntries(readFileSync('.env','utf8').split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>{const i=s.indexOf('=');return [s.slice(0,i),s.slice(i+1)]}));
test('Администратор меняет прайс, публикация и удаление сохраняются в базе',async({page,browser})=>{
 page.setDefaultTimeout(10000);
 const adminUrl=process.env.E2E_DOCKER==='1'?'http://127.0.0.1:3013/dental-admin':'http://127.0.0.1:3014/dental-admin';
 await page.goto(adminUrl);
 await page.getByLabel(/Логин|Username|Имя пользователя/i).fill(env.ADMIN_EMAIL);
 await page.locator('input[name="password"]').fill(env.ADMIN_PASSWORD);
 await page.getByRole('button',{name:/Войти|Sign in/i}).click();
 await expect(page.getByText('Управление контентом')).toBeVisible();await page.screenshot({path:'var/reports/screenshots/admin-dashboard.png',fullPage:true});
 await page.getByRole('menuitem',{name:'Категории',exact:true}).click();
 await page.getByRole('link',{name:/Создать|Create/i}).click();
 const suffix=String(Date.now()),catName='Проверка категории '+suffix,serviceName='Проверка услуги '+suffix;
 let categoryId='',serviceId='';
 try{
  await page.getByLabel('Название категории').fill(catName);
  await page.getByLabel('Код категории').fill('e2e-'+suffix);
  await page.getByRole('button',{name:/Сохранить|Save/i}).click();
  await expect(page.getByRole('cell',{name:catName,exact:true})).toBeVisible();
  await page.getByRole('menuitem',{name:'Услуги и цены',exact:true}).click();
  await page.getByRole('link',{name:/Создать|Create/i}).click();
  await page.getByLabel('Название услуги').fill(serviceName);
  await page.getByRole('combobox',{name:/Категория/}).click();
  await page.getByRole('option',{name:catName,exact:true}).click();
  await page.getByLabel('Цена в рублях').fill('1234.56');
  await page.getByRole('button',{name:/Сохранить|Save/i}).click();
  await expect(page.getByRole('cell',{name:serviceName,exact:true})).toBeVisible();
  const adminContext=page.context();
  const services=await adminContext.request.get(adminUrl+'/api/admin/services?q='+encodeURIComponent(serviceName));serviceId=(await services.json()).data[0].id;
  const categories=await adminContext.request.get(adminUrl+'/api/admin/categories?q='+encodeURIComponent(catName));categoryId=(await categories.json()).data[0].id;
  const publicPage=await browser.newPage();
  await publicPage.goto((process.env.E2E_DOCKER==='1'?'http://127.0.0.1:3010/dental':'http://127.0.0.1:3011/dental')+'/prices');
  await expect(publicPage.getByRole('row',{name:new RegExp(serviceName)})).toContainText('1 234,56 ₽');
  await page.getByRole('cell',{name:serviceName,exact:true}).click();
  await page.getByLabel('Цена в рублях').fill('2345.67');
  const saved=page.waitForResponse(r=>r.url().includes('/api/admin/services/')&&r.request().method()==='PUT');
  await page.getByRole('button',{name:/Сохранить|Save/i}).click();await saved;
  await publicPage.reload();await expect(publicPage.getByRole('row',{name:new RegExp(serviceName)})).toContainText('2 345,67 ₽');await page.screenshot({path:'var/reports/screenshots/admin-edit.png',fullPage:true});
  await page.getByLabel('Опубликовать на сайте').uncheck();
  await page.getByRole('button',{name:/Сохранить|Save/i}).click();
  await expect.poll(async()=>{const r=await publicPage.request.get('/dental/api/public/prices');return JSON.stringify(await r.json()).includes(serviceName)}).toBe(false);
  await publicPage.close();
  await page.reload();await expect(page.getByLabel('Цена в рублях')).toHaveValue('2345.67');
 }finally{
  // Cleanup only records created by this test, through the authenticated API.
  const me=await page.context().request.get(adminUrl+'/api/auth/me');
  if(me.ok()){
   const {csrfToken}=await me.json();const headers={'X-CSRF-Token':csrfToken,'Content-Type':'application/json'};
   const services=await page.context().request.get(adminUrl+'/api/admin/services?q='+encodeURIComponent(serviceName));
   for(const s of (await services.json()).data||[])await page.context().request.delete(adminUrl+'/api/admin/services/'+s.id,{headers,data:{}});
   const categories=await page.context().request.get(adminUrl+'/api/admin/categories?q='+encodeURIComponent(catName));
   for(const c of (await categories.json()).data||[])await page.context().request.delete(adminUrl+'/api/admin/categories/'+c.id,{headers,data:{}});
  }
 }
});
