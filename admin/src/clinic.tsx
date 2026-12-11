import {Edit,SimpleForm,TextInput,Toolbar,SaveButton} from 'react-admin';
import {Alert,Typography} from '@mui/material';
import {clinicUpdateSchema} from '@dentalyr/contracts';
const validate=(values:unknown)=>{const r=clinicUpdateSchema.safeParse(values);return r.success?{}:Object.fromEntries(r.error.issues.map(i=>[String(i.path[0]),i.message]))};
const SettingsToolbar=()=> <Toolbar><SaveButton/></Toolbar>;
const empty=(v:unknown)=>typeof v==='string'?v.trim():'';
export function ClinicEdit(){return <Edit resource="settings" id="clinic" title="Настройки клиники" mutationMode="pessimistic" redirect={false}><SimpleForm validate={validate} toolbar={<SettingsToolbar/>}>
 <Typography variant="h6" sx={{mb:2}}>Название и контакты</Typography>
 <TextInput source="name" label="Название клиники" fullWidth helperText="В шапке, подвале и заголовках страниц. До 100 символов."/>
 <TextInput source="tagline" label="Подпись под названием" fullWidth/>
 <TextInput source="phone" label="Телефон клиники" fullWidth helperText="Номер для посетителей сайта. Отображение сохранится как введено; ссылка для звонка формируется автоматически."/>
 <TextInput source="address" label="Адрес клиники" multiline fullWidth/>
 <TextInput source="hours" label="Часы работы" multiline fullWidth/>
 <TextInput source="email" label="Контактный email" type="email" fullWidth parse={empty} helperText="Необязательно. Адрес для посетителей; настройки входа и уведомлений не меняются."/>
 <Typography variant="h6" sx={{mt:2,mb:1}}>Карта и социальные сети</Typography>
 <TextInput source="mapUrl" label="Ссылка на карту" fullWidth parse={empty} helperText="Полная HTTPS-ссылка на карту проезда. Пустое поле скрывает кнопку карты."/>
 <TextInput source="telegramUrl" label="Telegram" fullWidth parse={empty}/>
 <TextInput source="whatsappUrl" label="WhatsApp" fullWidth parse={empty}/>
 <TextInput source="vkUrl" label="ВКонтакте" fullWidth parse={empty}/>
 <Alert severity="info" sx={{my:2}}>Сохранение обновляет данные на всём сайте при следующем открытии страницы. Социальные сети и email можно оставить пустыми — ссылки не появятся. Используйте полные HTTPS-ссылки.</Alert>
 </SimpleForm></Edit>}
