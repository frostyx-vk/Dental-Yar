import {defaultLightTheme,defaultDarkTheme,type RaThemeOptions} from 'react-admin';

function clinicTheme(dark=false):RaThemeOptions{
 const base=dark?defaultDarkTheme:defaultLightTheme;
 const ink=dark?'#e3f1ec':'#102d32',muted=dark?'#adc5c0':'#56747b';
 const surface=dark?'#173538':'#ffffff',background=dark?'#10282c':'#f2f7f5';
 const line=dark?'#345154':'#dce8e3',primary=dark?'#b4e9d0':'#096b73';
 return {
  ...base,
  palette:{...base.palette,mode:dark?'dark':'light',primary:{main:primary,contrastText:dark?'#102d32':'#ffffff'},secondary:{main:dark?'#80c9ae':'#17645f',contrastText:dark?'#102d32':'#ffffff'},background:{default:background,paper:surface},text:{primary:ink,secondary:muted},divider:line,success:{main:dark?'#8dd5b1':'#267553'},error:{main:dark?'#ffb4b4':'#b64350'},warning:{main:dark?'#ecc58b':'#91621e'},info:{main:dark?'#94d4cf':'#176d73'}},
  shape:{borderRadius:14},
  typography:{fontFamily:'Inter, Arial, sans-serif',fontSize:14,h4:{fontWeight:500,letterSpacing:'-.045em',lineHeight:1.2},h5:{fontWeight:500,letterSpacing:'-.03em'},h6:{fontSize:'1.05rem',fontWeight:600,letterSpacing:'-.02em'},button:{fontWeight:600,textTransform:'none',letterSpacing:0}},
  components:{
   ...base.components,
   MuiCssBaseline:{styleOverrides:{body:{'--admin-bg':background,'--admin-surface':surface,'--admin-ink':ink,'--admin-muted':muted,'--admin-line':line,'--admin-tint':dark?'#224346':'#e8f3ee','--admin-mint':dark?'#2b554b':'#c5f1db','--admin-glass':dark?'rgba(23,53,56,.92)':'rgba(255,255,255,.86)','--admin-shadow':dark?'0 12px 38px #00000026':'0 12px 38px #102d3208','--admin-danger':dark?'#ffb4b4':'#b64350',fontFamily:'Inter, Arial, sans-serif',backgroundColor:background,color:ink}}},
   MuiAppBar:{styleOverrides:{root:{background:dark?'rgba(16,40,44,.92)':'rgba(255,255,255,.86)',color:ink,boxShadow:'none',borderBottom:'1px solid '+line,backdropFilter:'blur(24px)'}}},
   MuiPaper:{styleOverrides:{root:{backgroundImage:'none'},rounded:{borderRadius:20}}},
   MuiCard:{styleOverrides:{root:{border:'1px solid '+line,boxShadow:dark?'0 12px 38px #00000026':'0 12px 38px #102d3208'}}},
   MuiButton:{styleOverrides:{root:{borderRadius:999,padding:'8px 18px',fontWeight:600,textTransform:'none',boxShadow:'none'},contained:{backgroundColor:dark?'#b4e9d0':'#102d32',color:dark?'#102d32':'#ffffff','&:hover':{backgroundColor:dark?'#caefdf':'#205057',boxShadow:'none'}},outlined:{borderColor:line,'&:hover':{borderColor:primary,backgroundColor:dark?'#224346':'#edf6f1'}}}},
   MuiIconButton:{styleOverrides:{root:{borderRadius:12}}},
   MuiFilledInput:{styleOverrides:{root:{borderRadius:12,backgroundColor:dark?'#1c3c3f':'#eef5f1',border:'1px solid '+line,'&:hover':{backgroundColor:dark?'#224346':'#e8f2ed'},'&.Mui-focused':{backgroundColor:surface,borderColor:primary,boxShadow:'0 0 0 3px '+(dark?'#b4e9d018':'#096b7310')},'&:before,&:after':{display:'none'}},input:{paddingBottom:10}}},
   MuiOutlinedInput:{styleOverrides:{root:{borderRadius:12,backgroundColor:dark?'#1c3c3f':'#f7faf8'},notchedOutline:{borderColor:line}}},
   MuiInputLabel:{styleOverrides:{root:{color:muted}}},
   MuiFormHelperText:{styleOverrides:{root:{lineHeight:1.5,marginTop:7}}},
   MuiTableCell:{styleOverrides:{root:{borderBottom:'1px solid '+line,padding:'15px 16px'},head:{backgroundColor:dark?'#1d3c3e':'#edf5f1',color:muted,fontSize:12,fontWeight:600,paddingTop:14,paddingBottom:14}}},
   MuiChip:{styleOverrides:{root:{borderRadius:9,backgroundColor:dark?'#2b554b':'#e3f2e9',color:ink}}},
   MuiTabs:{styleOverrides:{indicator:{height:3,borderRadius:3}}},
   MuiTab:{styleOverrides:{root:{textTransform:'none',fontWeight:600,minHeight:52}}},
   MuiAlert:{styleOverrides:{root:{borderRadius:14,border:'1px solid '+line},standardInfo:{backgroundColor:dark?'#224346':'#e8f3ee',color:ink},icon:{color:primary}}},
   MuiMenuItem:{styleOverrides:{root:{borderRadius:10,margin:'3px 6px'}}},
   MuiDialog:{styleOverrides:{paper:{borderRadius:24}}},
   MuiSwitch:{styleOverrides:{switchBase:{'&.Mui-checked':{color:primary},'&.Mui-checked + .MuiSwitch-track':{backgroundColor:primary,opacity:.4}}}},
   RaToolbar:{styleOverrides:{root:{backgroundColor:dark?'#173538':'#f7faf8',borderTop:'1px solid '+line,borderRadius:'0 0 20px 20px',padding:'16px 24px'}}},
  },
 };
}
export const lightTheme=clinicTheme();
export const darkTheme=clinicTheme(true);
