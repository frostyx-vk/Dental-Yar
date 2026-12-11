import {adminPath} from './paths';
import {Login,LoginForm,useTheme} from 'react-admin';
function BrandImage({variant='modern',className='',alt='Dental Yar'}:{variant?:'modern'|'emblem'|'wordmark';className?:string;alt?:string}){const[mode]=useTheme();return <img className={className} src={adminPath('/brand/'+variant+(mode==='dark'?'-dark':'')+'.svg')} alt={alt}/>}
export function AdminBrand(){return <span className="admin-brand" title="Dental Yar"><BrandImage className="admin-brand-full"/><BrandImage variant="emblem" className="admin-brand-compact"/></span>}
export function AdminLogin(){return <Login avatarIcon={<BrandImage variant="emblem" className="admin-login-emblem" alt=""/>}><div className="admin-login-brand"><BrandImage variant="wordmark"/><p>Управление клиникой</p></div><LoginForm/></Login>}
