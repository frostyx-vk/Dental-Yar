/** Recreate desktop README screenshots from a running LOCAL demo only. */
import {chromium} from '@playwright/test';
import {mkdir,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
process.loadEnvFile('.env');
const site=process.env.SCREENSHOT_SITE_URL||'http://127.0.0.1:3010/dental';
const admin=process.env.SCREENSHOT_ADMIN_URL||'http://127.0.0.1:3013/dental-admin';
for(const value of [site,admin])if(!['localhost','127.0.0.1'].includes(new URL(value).hostname))throw Error('Use local demonstration data for public screenshots');
await mkdir('docs/screenshots',{recursive:true});
let executablePath=process.env.PLAYWRIGHT_CHROME_EXECUTABLE;
if(!executablePath){try{await access('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');executablePath='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}catch{}}
const browser=await chromium.launch({executablePath,headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
async function shot(name,fullPage=false){
 await page.evaluate(async()=>{await document.fonts.ready;const imgs=[...document.images];for(const img of imgs)img.loading='eager';await Promise.all(imgs.map(img=>img.decode().catch(()=>{})))});
 await page.screenshot({path:'docs/screenshots/'+name+'.png',fullPage,animations:'disabled'});
 console.log('Captured '+name);
}
let id='',api,headers;
try{
 for(const [name,path]of [['site-home',''],['site-prices','/prices'],['site-specialist','/specialists/anna'],['site-offers','/offers'],['site-story','/stories/natural-smile']]){
  const r=await page.goto(site+path);if(!r?.ok())throw Error('Preview page failed: '+path);
  if(!path){const pause=page.getByRole('button',{name:'Приостановить слайдер'});if(await pause.count())await pause.click()}
  await shot(name);if(!path)await shot('site-home-full',true);
 }
 await page.goto(admin+'/');await page.getByLabel(/Логин|Username|Имя пользователя/i).fill(process.env.ADMIN_EMAIL);await page.locator('input[name="password"]').fill(process.env.ADMIN_PASSWORD);await page.getByRole('button',{name:/Войти|Sign in/i}).click();await page.getByText('Управление контентом').waitFor();await shot('admin-dashboard');
 api=page.context().request;const me=await api.get(admin+'/api/auth/me');headers={'X-CSRF-Token':(await me.json()).csrfToken};
 await page.getByRole('menuitem',{name:'Услуги и цены',exact:true}).click();await page.getByRole('columnheader',{name:/Услуга/}).waitFor();await shot('admin-prices');
 await page.getByRole('menuitem',{name:'Специалисты',exact:true}).click();await page.getByRole('cell',{name:'Иванова Анна Сергеевна',exact:true}).click();await page.getByLabel('ФИО специалиста').waitFor();await shot('admin-specialist');
 await page.getByRole('menuitem',{name:'Настройки',exact:true}).click();await page.getByLabel('Название клиники').waitFor();await shot('admin-settings');
 const book=await page.context().request.post(site+'/api/public/bookings',{data:{name:'Демонстрационная заявка',phone:'+70000000000',comment:'Хочу узнать о консультации и плане лечения. Пример обращения для скриншота.',consent:true,website:'',sourcePath:'/directions/therapy',requestId:crypto.randomUUID()},headers:{Origin:new URL(site).origin,'X-Requested-With':'DentalYR'}});
 if(book.status()!==202)throw Error('Could not create demo booking');
 const rows=(await(await api.get(admin+'/api/admin/bookings?q='+encodeURIComponent('Демонстрационная заявка'))).json()).data;
 id=rows[0].id;
 await page.getByRole('menuitem',{name:'Заявки',exact:true}).click();await page.getByRole('cell',{name:'Демонстрационная заявка',exact:true}).click();await page.getByLabel('Заметки администратора').fill('Перезвонить и согласовать удобное время.');await shot('admin-booking');
}finally{
 if(id)await api.delete(admin+'/api/admin/bookings/'+id,{headers,data:{}});
 await browser.close();
}
