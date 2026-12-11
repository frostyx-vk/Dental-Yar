import {test,expect,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
const env=Object.fromEntries(readFileSync('.env','utf8').split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>{const i=s.indexOf('=');return[s.slice(0,i),s.slice(i+1)]}));
const deployed=process.env.E2E_DOCKER==='1',adminUrl=deployed?'http://127.0.0.1:3013/dental-admin':'http://127.0.0.1:3014/dental-admin',siteUrl=deployed?'http://127.0.0.1:3010/dental':'http://127.0.0.1:3011/dental';
async function login(page:Page){await page.goto(adminUrl);await page.getByLabel(/Логин|Username|Имя пользователя/i).fill(env.ADMIN_EMAIL);await page.locator('input[name="password"]').fill(env.ADMIN_PASSWORD);await page.getByRole('button',{name:/Войти|Sign in/i}).click();await expect(page.getByText('Управление контентом')).toBeVisible();const me=await page.context().request.get(adminUrl+'/api/auth/me');return{'X-CSRF-Token':(await me.json()).csrfToken,'Content-Type':'application/json'};}
async function save(page:Page,resource:string){const r=page.waitForResponse(r=>r.url().includes('/api/admin/'+resource+'/')&&r.request().method()==='PUT');await page.getByRole('button',{name:/Сохранить|Save/i}).click();expect((await r).status()).toBe(200)}
test('История: создание, врач и направление, публикация, сравнение, новый URL и скрытие',async({page,browser})=>{
 page.setDefaultTimeout(12000);const headers=await login(page),api=page.context().request,suffix=String(Date.now()),slug='story-check-'+suffix,title='История проверки '+suffix,publicPage=await browser.newPage();
 const doctors=await api.get(adminUrl+'/api/admin/specialists?perPage=1000'),doctor=(await doctors.json()).data.find((d:{legacyKey:string})=>d.legacyKey==='anna');expect(doctor).toBeTruthy();
 try{
  await page.getByRole('menuitem',{name:'Истории лечения',exact:true}).click();await page.getByRole('link',{name:/Создать|Create/i}).click();
  await page.getByLabel('Адрес истории').fill(slug);await page.getByLabel('Заголовок истории').fill(title);await page.getByLabel('Заголовок карточки').fill(title);await page.getByLabel('Имя пациента').fill('Пациент проверки');await page.getByLabel('Краткое описание').fill('История бережного восстановления здоровья улыбки.');await page.getByLabel('Запрос пациента').fill('Пациент хотел восстановить комфорт и здоровье улыбки.');await page.getByLabel('Результат лечения').fill('Согласован понятный план лечения с вниманием к пациенту.');
  await page.getByLabel('Показать сравнение до и после').check();
  await page.getByRole('combobox',{name:'Лечащий врач'}).click();await page.getByRole('option',{name:doctor.name,exact:true}).click();
  await page.getByRole('combobox',{name:'Направление лечения'}).click();await page.getByRole('option',{name:'Терапия',exact:true}).click();
  await page.getByRole('button',{name:/Сохранить|Save/i}).click();await expect(page.getByRole('cell',{name:title,exact:true})).toBeVisible();
  expect((await publicPage.goto(siteUrl+'/stories/'+slug))?.status()).toBe(404);
  await page.getByRole('cell',{name:title,exact:true}).click();await page.getByLabel('Опубликовать историю').check();await save(page,'stories');
  await publicPage.goto(siteUrl+'/stories');await expect(publicPage.getByRole('heading',{name:title,exact:true})).toBeVisible();
  await publicPage.goto(siteUrl+'/stories/'+slug);await expect(publicPage.locator('h1')).toHaveText(title);await expect(publicPage.locator('a.doctor-link')).toHaveAttribute('href','/dental/specialists/'+doctor.slug);await expect(publicPage.getByRole('slider',{name:'Сравнить до и после'})).toBeVisible();await expect(publicPage.getByText('Комфорт пациента',{exact:true})).toBeVisible();await publicPage.getByRole('slider',{name:'Сравнить до и после'}).scrollIntoViewIfNeeded();await publicPage.screenshot({path:'var/reports/screenshots/story-profile.png',fullPage:true});await page.screenshot({path:'var/reports/screenshots/admin-story.png',fullPage:true});
  await page.getByLabel('Адрес истории').fill(slug+'-new');await page.getByLabel('Результат лечения').fill('Обновлённый результат истории пациента из админки.');await save(page,'stories');
  expect((await publicPage.goto(siteUrl+'/stories/'+slug))?.status()).toBe(404);await publicPage.goto(siteUrl+'/stories/'+slug+'-new');await expect(publicPage.getByText('Обновлённый результат истории пациента из админки.',{exact:true})).toBeVisible();
  await page.getByLabel('Опубликовать историю').uncheck();await save(page,'stories');expect((await publicPage.goto(siteUrl+'/stories/'+slug+'-new'))?.status()).toBe(404);await publicPage.goto(siteUrl+'/stories');await expect(publicPage.getByRole('heading',{name:title,exact:true})).toHaveCount(0);
 }finally{const r=await api.get(adminUrl+'/api/admin/stories?q='+suffix);for(const s of(await r.json()).data||[])expect((await api.delete(adminUrl+'/api/admin/stories/'+s.id,{headers,data:{}})).status()).toBe(200);await publicPage.close()}
});
test('Отзыв: черновик, публикация на главной и у врача, редактирование и скрытие',async({page,browser})=>{
 page.setDefaultTimeout(12000);const headers=await login(page),api=page.context().request,suffix=String(Date.now()),author='Автор проверки '+suffix,text='Благодарю команду за внимание и понятный план лечения. '+suffix,publicPage=await browser.newPage();
 const doctors=await api.get(adminUrl+'/api/admin/specialists?perPage=1000'),doctor=(await doctors.json()).data.find((d:{legacyKey:string})=>d.legacyKey==='anna');
 try{
  await page.getByRole('menuitem',{name:'Отзывы',exact:true}).click();await page.getByRole('link',{name:/Создать|Create/i}).click();await page.getByLabel('Автор отзыва').fill(author);await page.getByLabel('Текст отзыва').fill(text);await page.getByRole('combobox',{name:'Лечащий врач'}).click();await page.getByRole('option',{name:doctor.name,exact:true}).click();await page.getByRole('button',{name:/Сохранить|Save/i}).click();await expect(page.getByRole('cell',{name:author,exact:true})).toBeVisible();
  await publicPage.goto(siteUrl);await expect(publicPage.getByText(author,{exact:true})).toHaveCount(0);
  await page.getByRole('cell',{name:author,exact:true}).click();await page.getByLabel('Опубликовать отзыв').check();await save(page,'reviews');
  await publicPage.goto(siteUrl);await expect(publicPage.getByText(author,{exact:true})).toBeVisible();await publicPage.goto(siteUrl+'/specialists/'+doctor.slug);await expect(publicPage.getByText(text,{exact:true})).toBeVisible();
  const updated='Обновлённый отзыв пациента о внимательном лечении. '+suffix;await page.getByLabel('Текст отзыва').fill(updated);await save(page,'reviews');await publicPage.reload();await expect(publicPage.getByText(updated,{exact:true})).toBeVisible();
  await page.getByLabel('Опубликовать отзыв').uncheck();await save(page,'reviews');await publicPage.reload();await expect(publicPage.getByText(author,{exact:true})).toHaveCount(0);await publicPage.goto(siteUrl);await expect(publicPage.getByText(author,{exact:true})).toHaveCount(0);
 }finally{const r=await api.get(adminUrl+'/api/admin/reviews?q='+suffix);for(const s of(await r.json()).data||[])expect((await api.delete(adminUrl+'/api/admin/reviews/'+s.id,{headers,data:{}})).status()).toBe(200);await publicPage.close()}
});
