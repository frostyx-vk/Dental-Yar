import {writeFile} from 'node:fs/promises';
if(process.env.CI!=='true')throw Error('CI only');
const values={DATABASE_URL:'postgresql://dentalyr:ci-only-password@127.0.0.1:5432/dentalyr',TEST_DATABASE_URL:'postgresql://dentalyr:ci-only-password@127.0.0.1:5432/dentalyr_test',ADMIN_EMAIL:'ci@dentalyr.test',ADMIN_PASSWORD:'ci-only-password-not-for-production',API_HOST:'127.0.0.1',API_PORT:'4000',API_INTERNAL_URL:'http://127.0.0.1:4000',COOKIE_SECURE:'false',ALLOWED_ORIGINS:'http://127.0.0.1:3010,http://127.0.0.1:3011,http://127.0.0.1:3013,http://127.0.0.1:3014'};
await writeFile('.env',Object.entries(values).map(([key,value])=>key+'='+value).join('\n')+'\n',{mode:0o600,flag:'wx'});
