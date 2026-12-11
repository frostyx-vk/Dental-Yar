import {mkdirSync,existsSync} from 'node:fs';
import { defineConfig } from '@playwright/test';
mkdirSync('var/reports/screenshots',{recursive:true});
const deployed=process.env.E2E_DOCKER==='1';
export default defineConfig({
 testDir:'./tests/e2e',outputDir:'./var/reports/playwright-results',fullyParallel:false,workers:1,timeout:60000,
 reporter:[['list']],
 use:{baseURL:deployed?'http://127.0.0.1:3010':'http://127.0.0.1:3011',headless:true,launchOptions:process.env.PLAYWRIGHT_BUNDLED?{}:process.env.PLAYWRIGHT_CHROME_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROME_EXECUTABLE}:existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')?{executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}:{},trace:'retain-on-failure'},
 webServer:deployed?undefined:[
  {command:'npm run start -w @dentalyr/api',url:'http://127.0.0.1:4000/api/health',reuseExistingServer:true,timeout:60000},
  {command:'npm run start -w @dentalyr/web -- --port 3011',url:'http://127.0.0.1:3011/dental',reuseExistingServer:false,timeout:60000},
  {command:'npm run preview -w @dentalyr/admin -- --port 3014',url:'http://127.0.0.1:3014/dental-admin/',reuseExistingServer:false,timeout:60000},
 ],
});
