import {test,expect} from '@playwright/test';
const docker=process.env.E2E_DOCKER==='1';
const siteOrigin=docker?'http://127.0.0.1:3010':'http://127.0.0.1:3011';
const adminOrigin=docker?'http://127.0.0.1:3013':'http://127.0.0.1:3014';

test('Ресурсы сайта и API остаются внутри /dental',async({page,request})=>{
 const escaped:string[]=[];
 page.on('request',r=>{const url=new URL(r.url());if(url.origin===siteOrigin&&!url.pathname.startsWith('/dental/')&&url.pathname!=='/dental')escaped.push(url.pathname)});
 await page.goto(siteOrigin+'/dental/');
 await expect(page.locator('.brand img')).toHaveAttribute('src',/^\/dental\/brand\/(modern|emblem)\.svg$/);
 await expect(page.locator('.consent a')).toHaveAttribute('href','/dental/privacy');
 await expect(page.locator('.main-nav a[aria-current=page]')).toHaveCount(0);
 await page.getByRole('navigation',{name:'Главная навигация'}).getByRole('link',{name:'Контакты',exact:true}).click();
 await expect(page).toHaveURL(siteOrigin+'/dental/contacts');
 await expect(page.locator('.main-nav a[aria-current=page]')).toHaveText('Контакты');
 await expect(page.locator('.clinic-map iframe')).toHaveAttribute('src',/yandex.ru\/map-widget/);
 const prices=await request.get(siteOrigin+'/dental/api/public/prices');expect(prices.status()).toBe(200);
 for(const path of ['/dental/icon.svg','/dental/apple-icon.png','/dental/brand/modern.svg'])expect((await request.get(siteOrigin+path)).status()).toBe(200);
 expect(escaped).toEqual([]);
});

test('Админка сохраняет префикс при редиректе, загрузке и прямом открытии раздела',async({page,request})=>{
 const response=await request.get(adminOrigin+'/dental-admin',{maxRedirects:0});expect([301,302,307,308]).toContain(response.status());expect(response.headers().location).toBe('/dental-admin/');
 const escaped:string[]=[];page.on('request',r=>{const url=new URL(r.url());if(url.origin===adminOrigin&&!url.pathname.startsWith('/dental-admin/'))escaped.push(url.pathname)});
 await page.goto(adminOrigin+'/dental-admin/#/specialists');
 await expect(page.getByRole('button',{name:/Войти|Sign in/i})).toBeVisible();
 await page.reload();await expect(page.getByRole('button',{name:/Войти|Sign in/i})).toBeVisible();
 await expect(page.locator('.admin-login-brand img')).toHaveAttribute('src','/dental-admin/brand/wordmark.svg');
 expect((await request.get(adminOrigin+'/dental-admin/api/auth/me')).status()).toBe(401);
 for(const path of ['/dental-admin/favicon.svg','/dental-admin/fonts/Inter.ttf'])expect((await request.get(adminOrigin+path)).status()).toBe(200);
 expect(escaped).toEqual([]);
});
