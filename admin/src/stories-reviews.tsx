import {ImageInput} from './media';
import {List,Datagrid,TextField,BooleanField,NumberField,Create,Edit,SimpleForm,TextInput,NumberInput,BooleanInput,SelectInput,TextArrayInput,ReferenceInput,required} from 'react-admin';
import {Alert} from '@mui/material';
import {storySchema,reviewSchema,storyImages} from '@dentalyr/contracts';
import type {ZodType} from 'zod';
const validate=(schema:ZodType)=>(values:unknown)=>{const r=schema.safeParse(values);return r.success?{}:Object.fromEntries(r.error.issues.map(i=>[String(i.path[0]),i.message]));};
const sort={field:'sortOrder',order:'ASC' as const};
const labels:Record<string,string>={hero:'Кабинет клиники',about:'Интерьер',chair:'Кресло',microscope:'Микроскоп',doctor1:'Специалист 1',doctor2:'Специалист 2',doctor3:'Специалист 3',before:'До лечения (демо)',after:'После лечения (демо)'};
const images=storyImages.map(id=>({id,name:labels[id]}));
const nullable=(v:unknown)=>v===''?null:v;
function Doctor(){return <ReferenceInput source="doctorId" reference="specialists" perPage={1000} sort={sort}><SelectInput label="Лечащий врач" optionText="name" fullWidth emptyText="Без привязки к врачу" parse={nullable}/></ReferenceInput>}
function Order({label}:{label:string}){return <><NumberInput source="sortOrder" label="Порядок отображения" min={0} step={1}/><BooleanInput source="published" label={label}/></>}
function StoryFields(){return <>
 <TextInput source="slug" label="Адрес истории" fullWidth validate={required()}/>
 <TextInput source="title" label="Заголовок истории" multiline fullWidth validate={required()}/>
 <TextInput source="cardTitle" label="Заголовок карточки" fullWidth validate={required()}/>
 <TextInput source="patient" label="Имя пациента" fullWidth validate={required()}/>
 <TextInput source="summary" label="Краткое описание" multiline fullWidth validate={required()}/>
 <TextInput source="request" label="Запрос пациента" multiline minRows={3} fullWidth validate={required()}/>
 <TextArrayInput source="priorities" label="Что было важно" fullWidth helperText="Введите пункт и нажмите Enter."/>
 <TextInput source="result" label="Результат лечения" multiline minRows={3} fullWidth validate={required()}/>
 <ImageInput source="image" label="Обложка истории" choices={images}/>
 <BooleanInput source="hasComparison" label="Показать сравнение до и после"/>
 <ImageInput source="beforeImage" label="Фото до лечения" choices={images}/><ImageInput source="afterImage" label="Фото после лечения" choices={images}/>
 <Doctor/>
 <ReferenceInput source="directionId" reference="directions" perPage={1000} sort={sort}><SelectInput label="Направление лечения" optionText="name" fullWidth emptyText="Без привязки к направлению" parse={nullable}/></ReferenceInput>
 <Order label="Опубликовать историю"/>
 <Alert severity="info" sx={{my:2}}>На главной отображается первая опубликованная история по порядку. Скрытые врачи и направления не показываются в истории. Изображения можно выбрать из библиотеки или загрузить.</Alert>
 </>}
function ReviewFields(){return <><TextInput source="author" label="Автор отзыва" fullWidth validate={required()}/><TextInput source="text" label="Текст отзыва" multiline minRows={5} fullWidth validate={required()}/><Doctor/><Order label="Опубликовать отзыв"/><Alert severity="info" sx={{my:2}}>Одновременно публикуется не более 10 отзывов. Черновиков может быть больше. Чтобы опубликовать новый отзыв при заполненном лимите, сначала скройте один из опубликованных.</Alert></>}
export function StoriesList(){return <List title="Истории лечения" sort={sort} filters={[<TextInput key="q" source="q" label="Поиск истории или пациента" alwaysOn/>]}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="cardTitle" label="История"/><TextField source="patient" label="Пациент"/><NumberField source="sortOrder" label="Порядок"/><BooleanField source="published" label="Опубликовано"/></Datagrid></List>}
export function StoryCreate(){return <Create title="Новая история" redirect="list"><SimpleForm validate={validate(storySchema)} defaultValues={{image:'about',beforeImage:'before',afterImage:'after',hasComparison:false,doctorId:null,directionId:null,priorities:['Комфорт пациента'],sortOrder:100,published:false}}><StoryFields/></SimpleForm></Create>}
export function StoryEdit(){return <Edit title="Редактирование истории" mutationMode="pessimistic" redirect={false}><SimpleForm validate={validate(storySchema)}><StoryFields/></SimpleForm></Edit>}
export function ReviewsList(){return <List title="Отзывы пациентов" sort={sort} filters={[<TextInput key="q" source="q" label="Поиск отзыва" alwaysOn/>]}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="author" label="Автор"/><TextField source="text" label="Отзыв"/><NumberField source="sortOrder" label="Порядок"/><BooleanField source="published" label="Опубликовано"/></Datagrid></List>}
export function ReviewCreate(){return <Create title="Новый отзыв" redirect="list"><SimpleForm validate={validate(reviewSchema)} defaultValues={{doctorId:null,sortOrder:100,published:false}}><ReviewFields/></SimpleForm></Create>}
export function ReviewEdit(){return <Edit title="Редактирование отзыва" mutationMode="pessimistic" redirect={false}><SimpleForm validate={validate(reviewSchema)}><ReviewFields/></SimpleForm></Edit>}
