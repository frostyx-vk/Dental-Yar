import { test, expect } from '@playwright/test';
import {readFileSync} from 'node:fs';
import content from '../../frontend/src/data/content.json';
const routes=['/','/offers','/directions','/stories','/specialists','/prices','/documents','/contacts',...content.promos.map(p=>'/offers/'+p.id),...content.directions.map(d=>'/directions/'+d.id),...content.stories.map(s=>'/stories/'+s.id),...content.doctors.map(d=>'/specialists/'+d.id)];
for(const width of [1440,390])test(`Все 26 страниц: ${width}px`,async({page})=>{test.setTimeout(120000);await page.setViewportSize({width,height:900});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));for(const path of routes){const response=await page.goto('/dental'+path);expect(response?.status(),path).toBe(200);await expect(page.locator('h1')).toHaveCount(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow').toBe(true);const images=await page.locator('img').evaluateAll(async imgs=>{for(const i of imgs)i.loading='eager';await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));return imgs.filter(i=>i.naturalWidth===0).map(i=>i.src)});expect(images,path+' broken image').toEqual([]);}expect(errors).toEqual([])});
test('Навигация, профиль, категория и поиск прайса',async({page})=>{await page.setViewportSize({width:1440,height:900});await page.goto('/dental/');await page.getByRole('navigation',{name:'Главная навигация'}).getByRole('link',{name:'Price list',exact:true}).click();await expect(page).toHaveURL(/\/prices$/);await page.getByRole('link',{name:'Терапия',exact:true}).click();await expect(page).toHaveURL(/#price-therapy$/);await page.getByRole('searchbox').fill('Художественная реставрация');await expect(page.locator('tbody tr')).toHaveCount(1);await expect(page.getByText('9 500 ₽',{exact:false})).toBeVisible();await page.getByRole('searchbox').fill('несуществующая услуга');await expect(page.locator('.search-status')).toContainText('Ничего не найдено');await page.goto('/dental/specialists');await page.getByRole('link',{name:'Подробнее о враче'}).first().click();await expect(page).toHaveURL(/specialists\/anna$/);await expect(page.locator('h1')).toContainText('Иванова');});
test('Слайдер: три акции, переключение и пауза',async({page,request})=>{const offers=await(await request.get('/dental/api/public/promotions')).json();const expected=offers.data.find((p:{id:string})=>p.id===offers.featuredIds[1]).title;await page.goto('/dental/');const carousel=page.getByRole('region',{name:'Акции клиники'});await carousel.hover();await carousel.locator('.promo-dots button').first().click();await expect(carousel.getByRole('button',{name:/^Акция \d:/})).toHaveCount(3);await carousel.getByRole('button',{name:'Следующая акция'}).click();await expect(carousel.locator('h1')).toHaveText(expected);await carousel.getByRole('button',{name:'Приостановить слайдер'}).click();await expect(carousel.getByRole('button',{name:'Продолжить слайдер'})).toBeVisible();});
test('Мобильное меню',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/dental/');await page.getByRole('button',{name:'Открыть меню'}).click();await page.getByRole('navigation',{name:'Главная навигация'}).getByRole('link',{name:'Документы',exact:true}).click();await expect(page).toHaveURL(/\/documents$/);await expect(page.getByRole('button',{name:'Открыть меню'})).toBeVisible();await page.getByRole('button',{name:'Открыть меню'}).click();await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Открыть меню'})).toBeVisible();});
test('Скачивание PDF и Excel',async({page,request})=>{await page.goto('/dental/documents');const links=page.getByRole('link',{name:'Скачать',exact:true});await expect(links).toHaveCount(3);for(let i=0;i<3;i++){const href=await links.nth(i).getAttribute('href');const response=await request.get(href!);expect(response.status()).toBe(200);expect(response.headers()['content-disposition']).toContain('attachment');const pending=page.waitForEvent('download');await links.nth(i).click();const download=await pending;expect(download.suggestedFilename()).toBe(content.documents[i].file);expect(await download.failure()).toBeNull();}});
test('Client validation prevents empty submissions',async({page})=>{let sent=0;page.on('request',r=>{if(r.url().endsWith('/api/public/bookings')&&r.method()==='POST')sent++});await page.goto('/dental/');const booking=page.locator('#booking');await booking.getByRole('button',{name:'Отправить заявку'}).click();await expect(booking.locator('#name-error')).toBeVisible();await expect(booking.locator('#phone-error')).toBeVisible();await expect(booking.locator('#consent-error')).toBeVisible();expect(sent).toBe(0);});
test('Неизвестный маршрут — 404',async({page})=>{const r=await page.goto('/dental/directions/no-such-direction');expect(r?.status()).toBe(404);await expect(page.getByRole('link',{name:'На главную →',exact:true})).toBeVisible();});
test('Скриншоты основных экранов',async({page})=>{for(const width of [1440,768,390]){await page.setViewportSize({width,height:900});for(const path of ['/','/prices','/documents']){await page.goto('/dental'+path);await page.evaluate(async()=>{await document.fonts.ready;const imgs=Array.from(document.images);imgs.forEach(i=>i.loading='eager');await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));});await page.screenshot({path:`var/reports/screenshots/${width}-${path==='/'?'home':path.slice(1)}.png`,fullPage:true});}}});

test('iPhone 15 Pro: controls, contacts and pinned clinic map',async({page,browser})=>{
 const env=Object.fromEntries(readFileSync('.env','utf8').split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>{const i=s.indexOf('=');return[s.slice(0,i),s.slice(i+1)]}));
 const adminUrl=process.env.E2E_DOCKER==='1'?'http://127.0.0.1:3013/dental-admin':'http://127.0.0.1:3014/dental-admin';
 const admin=await browser.newPage();
 await admin.goto(adminUrl);await admin.getByLabel(/Логин|Username|Имя пользователя/i).fill(env.ADMIN_EMAIL);await admin.locator('input[name="password"]').fill(env.ADMIN_PASSWORD);await admin.getByRole('button',{name:/Войти|Sign in/i}).click();await expect(admin.getByText('Управление контентом')).toBeVisible();
 const api=admin.context().request;
 const me=await api.get(adminUrl+'/api/auth/me');const headers={'X-CSRF-Token':(await me.json()).csrfToken};
 const endpoint=adminUrl+'/api/admin/settings/clinic';const original=(await(await api.get(endpoint)).json()).data;
 try{
  expect((await api.put(endpoint,{headers,data:{...original,email:'hello@example.com',address:'г. Москва, Демонстрационная улица, 7',mapUrl:'https://yandex.ru/maps/?ll=37.617635,55.755814&pt=37.617635,55.755814,pm2rdm&z=15'}})).status()).toBe(200);
 await page.setViewportSize({width:393,height:852});
 await page.goto('/dental/');
 expect(await page.locator('.review').count()).toBeLessThanOrEqual(6);
 for(const button of await page.locator('.promo-controls .round').all()){
  const box=await button.boundingBox();const icon=await button.locator('svg').boundingBox();
  expect(box).not.toBeNull();expect(icon).not.toBeNull();
  expect(Math.abs(box!.x+box!.width/2-icon!.x-icon!.width/2)).toBeLessThan(1);
  expect(Math.abs(box!.y+box!.height/2-icon!.y-icon!.height/2)).toBeLessThan(1);
 }
 await expect(page.locator('.button').first()).toHaveCSS('font-weight','500');
 const footer=page.locator('footer');
 await expect(footer.getByRole('link',{name:'hello@example.com',exact:true})).toBeVisible();
 for(const item of [footer.locator('.footer-phone'),footer.locator('.clinic-links'),footer.locator('.address')]){
  expect(await item.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 }
 await footer.scrollIntoViewIfNeeded();
 await page.screenshot({path:'var/reports/screenshots/iphone-footer.png'});
 await page.goto('/dental/contacts');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const map=page.getByRole('region',{name:'Карта проезда'});
 const src=await map.locator('iframe').getAttribute('src');
 expect(src).toContain('map-widget');
 {
  expect(new URL(src!).searchParams.get('pt')).toBe('37.617635,55.755814,pm2rdm');
  const href=await map.getByRole('link',{name:'Открыть карту ↗'}).getAttribute('href');
  expect(new URL(href!).protocol).toBe('https:');expect(new URL(href!).searchParams.get('pt')).toContain('37.617635,55.755814');
 }
 await map.scrollIntoViewIfNeeded();
 await page.screenshot({path:'var/reports/screenshots/iphone-map.png'});
 }finally{
  const current=(await(await api.get(endpoint)).json()).data;
  expect((await api.put(endpoint,{headers,data:{...original,version:current.version}})).status()).toBe(200);
  await admin.close();
 }
});
