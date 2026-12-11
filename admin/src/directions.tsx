import {ImageInput} from './media';
import { List,Datagrid,TextField,BooleanField,NumberField,Create,Edit,SimpleForm,TabbedForm,TextInput,NumberInput,BooleanInput,SelectInput,TextArrayInput,ReferenceManyField,Pagination,required } from 'react-admin';
import { Alert,Typography } from '@mui/material';
import { directionContentSchema } from '@dentalyr/contracts';
const sort={field:'sortOrder',order:'ASC' as const};
const validate=(values:unknown)=>{const result=directionContentSchema.safeParse(values);return result.success?{}:Object.fromEntries(result.error.issues.map(i=>[String(i.path[0]),i.message]));};
const images=[['chair','Кресло'],['hero','Кабинет клиники'],['about','Атмосфера клиники'],['microscope','Микроскоп'],['doctor1','Специалист 1'],['doctor2','Специалист 2'],['doctor3','Специалист 3']].map(([id,name])=>({id,name}));
const icons=[['tooth','Улыбка'],['spark','Сияние'],['plus','Плюс'],['shield','Защита']].map(([id,name])=>({id,name}));
function Fields(){return <>
 <TextInput source="name" label="Название направления" fullWidth validate={required()}/>
 <TextInput source="slug" label="Адрес страницы" fullWidth validate={required()} helperText="Латиница и дефисы. Адрес: /dental/directions/код. При изменении адреса связанные ссылки обновятся."/>
 <TextInput source="title" label="Заголовок страницы" multiline fullWidth validate={required()}/>
 <TextInput source="short" label="Описание для карточки" multiline minRows={2} fullWidth validate={required()}/>
 <TextInput source="intro" label="Вступление страницы" multiline minRows={4} fullWidth validate={required()} helperText="От 20 до 4000 символов."/>
 <ImageInput source="image" label="Фотография" choices={images}/>
 <SelectInput source="icon" label="Иконка карточки" choices={icons} validate={required()}/>
 <TextArrayInput source="services" label="Ключевые услуги" fullWidth helperText="Введите пункт и нажмите Enter. Эти описания дополняют услуги из прайс-листа."/>
 <NumberInput source="sortOrder" label="Порядок отображения" min={0} step={1}/>
 <BooleanInput source="published" label="Опубликовать направление"/>
 <Alert severity="info" sx={{my:2}}>Скрытие убирает страницу и ссылки на неё. Публикация врачей, цен и акций управляется отдельно. Выберите фотографию из библиотеки или загрузите свою.</Alert>
 </>;}
function Relations(){return <>
 <Alert severity="info" sx={{mb:3}}>Чтобы изменить связь, откройте запись в таблице и выберите нужное направление. Новую связь также можно назначить в разделе специалистов, прайса, акций или историй.</Alert>
 <Typography variant="h6">Специалисты</Typography>
 <ReferenceManyField reference="specialists" target="directionId" perPage={10} sort={sort} pagination={<Pagination/>}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="name" label="Врач"/><TextField source="specialty" label="Специальность"/><BooleanField source="published" label="Опубликовано"/></Datagrid></ReferenceManyField>
 <Typography variant="h6" sx={{mt:3}}>Категории прайс-листа</Typography>
 <ReferenceManyField reference="categories" target="directionSlug" perPage={10} sort={sort} pagination={<Pagination/>}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="name" label="Категория"/><BooleanField source="published" label="Опубликовано"/></Datagrid></ReferenceManyField>
 <Typography variant="h6" sx={{mt:3}}>Услуги прайс-листа</Typography>
 <ReferenceManyField reference="services" target="directionId" perPage={10} sort={sort} pagination={<Pagination/>}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="name" label="Услуга"/><NumberField source="price" label="Цена, ₽"/><BooleanField source="published" label="Опубликовано"/></Datagrid></ReferenceManyField>
 <Typography variant="h6" sx={{mt:3}}>Акции</Typography>
 <ReferenceManyField reference="promotions" target="directionId" perPage={10} sort={sort} pagination={<Pagination/>}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="title" label="Предложение"/><BooleanField source="published" label="Опубликовано"/></Datagrid></ReferenceManyField>
 <Typography variant="h6" sx={{mt:3}}>Истории лечения</Typography>
 <ReferenceManyField reference="stories" target="directionId" perPage={10} sort={sort} pagination={<Pagination/>}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="cardTitle" label="История"/><TextField source="patient" label="Пациент"/><BooleanField source="published" label="Опубликовано"/></Datagrid></ReferenceManyField>
 </>;}
export function DirectionsList(){return <List title="Направления лечения" sort={sort} filters={[<TextInput source="q" label="Поиск направления" key="q" alwaysOn/>]}><Datagrid rowClick="edit" bulkActionButtons={false}><TextField source="name" label="Направление"/><TextField source="slug" label="Адрес"/><NumberField source="sortOrder" label="Порядок"/><BooleanField source="published" label="Опубликовано"/></Datagrid></List>;}
export function DirectionCreate(){return <Create title="Новое направление" redirect="list"><SimpleForm validate={validate} defaultValues={{image:'chair',icon:'tooth',services:['Консультация и план лечения'],sortOrder:100,published:false}}><Fields/></SimpleForm></Create>;}
export function DirectionEdit(){return <Edit title="Редактирование направления" mutationMode="pessimistic" redirect={false}><TabbedForm validate={validate}><TabbedForm.Tab label="Содержание"><Fields/></TabbedForm.Tab><TabbedForm.Tab label="Связи"><Relations/></TabbedForm.Tab></TabbedForm></Edit>;}
