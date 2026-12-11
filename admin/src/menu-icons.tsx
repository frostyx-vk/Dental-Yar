import {SvgIcon,type SvgIconProps} from '@mui/material';
import type {ReactNode} from 'react';

// A shared line weight keeps the navigation consistent with the public site.
const icon=(children:ReactNode)=>function MenuIcon(props:SvgIconProps){return <SvgIcon {...props} viewBox="0 0 24 24" sx={{fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round',...props.sx}}>{children}</SvgIcon>};
export const CategoryIcon=icon(<><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>);
export const PriceIcon=icon(<><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H8m0 3h7"/></>);
export const PromotionIcon=icon(<><path d="M20 3h-7L3 13l8 8L21 11V4a1 1 0 0 0-1-1Z"/><circle cx="17" cy="7" r="1"/><path d="m8 13 3 3"/></>);
export const SliderIcon=icon(<><rect x="5" y="4" width="14" height="16" rx="3"/><path d="M2 7v10m20-10v10m-12-7 5 3-5 3v-6Z"/></>);
export const SpecialistIcon=icon(<><circle cx="10" cy="7" r="3"/><path d="M3 21v-3a7 7 0 0 1 14 0v3m2-13v6m-3-3h6"/></>);
export const DirectionIcon=icon(<><path d="M12 21V5m-4 4 4-4 4 4M12 16l-7-7m0 5V9h5m2 7 7-7m-5 0h5v5"/></>);
export const StoryIcon=icon(<><path d="M12 5v16M3 3h4a5 5 0 0 1 5 3 5 5 0 0 1 5-3h4v16h-4a5 5 0 0 0-5 2 5 5 0 0 0-5-2H3V3Z"/><path d="M6 8h2m8 0h2M6 12h2m8 0h2"/></>);
export const ReviewIcon=icon(<><path d="M20 15a3 3 0 0 1-3 3H8l-5 3V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v9Z"/><path d="M8 8H6v3h2V8Zm6 0h-2v3h2V8Z"/></>);
export const DocumentIcon=icon(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/><path d="M14 2v6h6M8 12h8m-8 4h8"/></>);
export const MediaIcon=icon(<><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-5-5-8 11m3-4-4-4-4 4"/></>);
export const BookingIcon=icon(<><path d="M8 2v4m8-4v4M3 10h18"/><rect x="3" y="4" width="18" height="17" rx="3"/><circle cx="13" cy="15" r="3"/><path d="M13 13v2l1 1"/></>);
export const SettingsIcon=icon(<><path d="m9 3-.5 2.5L6 7l-2.5-.5L2 9l2 2v3l-2 2 1.5 2.5L6 18l2.5 1.5L9 22h3l.5-2.5L15 18l2.5.5L19 16l-2-2v-3l2-2-1.5-2.5L15 7l-2.5-1.5L12 3H9Z" transform="translate(1 -0.5)"/><circle cx="11.5" cy="12" r="3"/></>);
