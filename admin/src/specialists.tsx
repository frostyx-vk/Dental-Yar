import {ImageInput} from './media';
import {
 List,Datagrid,TextField,NumberField,BooleanField,Edit,Create,SimpleForm,
 TextInput,NumberInput,BooleanInput,SelectInput,SelectArrayInput,TextArrayInput,ReferenceArrayInput,required,
} from 'react-admin';
import { Alert } from '@mui/material';
import { specialistSchema } from '@dentalyr/contracts';
const images=[['doctor1','Портрет специалиста 1'],['doctor2','Портрет специалиста 2'],['doctor3','Портрет специалиста 3']].map(([id,name])=>({id,name}));
const validate=(values:unknown)=>{
 const result=specialistSchema.safeParse(values);
 return result.success?{}:Object.fromEntries(result.error.issues.map(i=>[String(i.path[0]),i.message]));
};
function Fields(){return <>
 <TextInput source="name" label="ФИО специалиста" fullWidth validate={required()}/>
 <TextInput source="slug" label="Код страницы" fullWidth validate={required()} helperText="Латиница и дефисы. Адрес: /dental/specialists/код. Изменение кода меняет адрес профиля."/>
 <TextInput source="specialty" label="Специальность" fullWidth validate={required()}/>
 <NumberInput source="experienceYears" label="Стаж, лет" min={0} max={80} step={1} validate={required()}/>
 <ImageInput source="image" label="Фотография" choices={images}/>
 <TextInput source="story" label="О враче" multiline minRows={5} fullWidth validate={required()} helperText="Биография и подход к лечению. От 20 до 5000 символов."/>
 <ReferenceArrayInput source="directionIds" reference="directions" perPage={1000} sort={{field:'sortOrder',order:'ASC'}}><SelectArrayInput label="Направления лечения" optionText="name" fullWidth validate={required()}/></ReferenceArrayInput>
 <TextArrayInput source="focus" label="Профессиональные интересы" fullWidth helperText="Введите пункт и нажмите Enter. От 1 до 12 пунктов."/>
 <TextArrayInput source="education" label="Образование и повышение квалификации" fullWidth helperText="Добавьте подтверждённые сведения. Необязательное поле, до 15 пунктов."/>
 <NumberInput source="sortOrder" label="Порядок отображения" min={0} step={1} helperText="На главной показываются первые три опубликованных специалиста по порядку."/>
 <BooleanInput source="published" label="Опубликовать специалиста"/>
 <Alert severity="info" sx={{my:2}}>Черновики не видны посетителям. После скрытия врача его карточки и ссылки в направлениях и историях больше не показываются.</Alert>
 </>;}
export function SpecialistsList(){return <List title="Специалисты клиники" sort={{field:'sortOrder',order:'ASC'}} filters={[<TextInput key="q" source="q" label="Поиск по имени или специальности" alwaysOn/>]}><Datagrid rowClick="edit" bulkActionButtons={false}>
 <TextField source="name" label="Специалист"/>
 <TextField source="specialty" label="Специальность"/>
 <NumberField source="experienceYears" label="Стаж, лет"/>
 <NumberField source="sortOrder" label="Порядок"/>
 <BooleanField source="published" label="Опубликовано"/>
 </Datagrid></List>;}
export function SpecialistEdit(){return <Edit title="Редактирование специалиста" mutationMode="pessimistic" redirect={false}><SimpleForm validate={validate}><Fields/></SimpleForm></Edit>;}
export function SpecialistCreate(){return <Create title="Новый специалист" redirect="list"><SimpleForm validate={validate} defaultValues={{experienceYears:0,image:'doctor1',directionIds:['therapy'],focus:['Консультация и план лечения'],education:[],sortOrder:100,published:false}}><Fields/></SimpleForm></Create>;}
