import {ImageInput} from './media';
import {
  List,Datagrid,TextField,NumberField,BooleanField,FunctionField,Edit,Create,SimpleForm,
  TextInput,NumberInput,BooleanInput,SelectInput,TextArrayInput,ReferenceInput,
  Toolbar,SaveButton,required,useRecordContext,
} from 'react-admin';
import { Alert,Typography } from '@mui/material';
import { promotionSchema,sliderSchema } from '@dentalyr/contracts';
import type { ZodType } from 'zod';
const sort={field:'sortOrder',order:'ASC' as const};
const validate=(schema:ZodType)=>(values:unknown)=>{
  const result=schema.safeParse(values);
  return result.success?{}:Object.fromEntries(result.error.issues.map(i=>[i.path.join('.'),i.message]));
};
const images=[['hero','Кабинет клиники'],['about','Атмосфера клиники'],['microscope','Микроскоп'],['chair','Стоматологическое кресло'],['doctor1','Фото специалиста 1'],['doctor2','Фото специалиста 2'],['doctor3','Фото специалиста 3']].map(([id,name])=>({id,name}));
function SliderNotice(){const record=useRecordContext();return record?.slideSlot?<Alert severity="info" sx={{mb:2}}>Акция стоит в слайде №{record.slideSlot}. Чтобы скрыть или удалить её, сначала выберите замену в разделе «Главный слайдер».</Alert>:null;}
function PromotionFields(){return <>
  <SliderNotice/>
  <TextInput source="title" label="Заголовок акции" fullWidth multiline validate={required()} helperText="Краткий заголовок до 140 символов. Переносы строк сохраняются."/>
  <TextInput source="slug" label="Код ссылки" fullWidth validate={required()} helperText="Латиница и дефисы. Адрес: /dental/offers/код. При изменении кода прежняя ссылка перестанет работать."/>
  <TextInput source="label" label="Метка акции" fullWidth validate={required()} helperText="Например: ПЕРВЫЙ ВИЗИТ"/>
  <TextInput source="description" label="Описание" fullWidth multiline minRows={3} validate={required()}/>
  <TextInput source="cta" label="Текст кнопки" validate={required()}/>
  <ReferenceInput source="directionId" reference="directions" perPage={1000} sort={sort}><SelectInput label="Направление" optionText="name" fullWidth validate={required()}/></ReferenceInput>
  <ImageInput source="image" label="Фотография" choices={images}/>
  <TextArrayInput source="includes" label="Что входит в предложение" fullWidth helperText="Введите пункт и нажмите Enter. От 1 до 12 пунктов."/>
  <NumberInput source="sortOrder" label="Порядок в каталоге" min={0} step={1}/>
  <BooleanInput source="published" label="Опубликовать акцию"/>
</>;}
export function PromotionsList(){return <List title="Акции клиники" sort={sort} filters={[<TextInput key="q" source="q" label="Поиск акции" alwaysOn/>]}><Datagrid rowClick="edit" bulkActionButtons={false}>
  <TextField source="title" label="Акция"/>
  <TextField source="slug" label="Код ссылки"/>
  <BooleanField source="published" label="Опубликовано"/>
  <NumberField source="sortOrder" label="Порядок"/>
  <FunctionField label="На главной" render={r=>r.slideSlot?`Слайд ${r.slideSlot}`:'—'}/>
</Datagrid></List>;}
export function PromotionEdit(){return <Edit title="Редактирование акции" mutationMode="pessimistic" redirect={false}><SimpleForm validate={validate(promotionSchema)}><PromotionFields/></SimpleForm></Edit>;}
export function PromotionCreate(){return <Create title="Новая акция" redirect="list"><SimpleForm defaultValues={{label:'СПЕЦИАЛЬНОЕ ПРЕДЛОЖЕНИЕ',cta:'Условия акции',image:'hero',directionId:'therapy',includes:['Консультация и ответы на ваши вопросы'],sortOrder:0,published:false}} validate={validate(promotionSchema)}><PromotionFields/></SimpleForm></Create>;}
const SliderToolbar=()=> <Toolbar><SaveButton/></Toolbar>;
export function SliderEdit(){return <Edit resource="slider" id="home" title="Главный слайдер" mutationMode="pessimistic" redirect={false}><SimpleForm validate={validate(sliderSchema)} toolbar={<SliderToolbar/>}>
  <Alert severity="info" sx={{mb:3}}>Выберите три разные опубликованные акции. Порядок полей соответствует порядку слайдов. Весь набор сохраняется одной операцией.</Alert>
  {[['Первая акция',0],['Вторая акция',1],['Третья акция',2]].map(([label,i])=><ReferenceInput key={i} source={`promotionIds.${i}`} reference="promotions" perPage={1000} filter={{published:true}} sort={sort}><SelectInput label={String(label)} optionText="title" fullWidth validate={required()}/></ReferenceInput>)}
  <Typography variant="body2" sx={{my:2}}>Черновики здесь не отображаются. Скрыть или удалить выбранное предложение можно после его замены.</Typography>
</SimpleForm></Edit>;}
