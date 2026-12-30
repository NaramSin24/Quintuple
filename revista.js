// Lee los programas de la revista «A Galopar» en PDF: valor oficial, opción, pronóstico e historial de cada caballo
(function(M){
const llano=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const HIPS=[[/MADRID|ZARZUELA/,'Z'],[/DOS HERMANAS|DOS H\b/,'D'],[/SAN SEBASTIAN|S\.? ?SEB|LASARTE|DONOSTI/,'S'],[/PINEDA|SEVILLA/,'P'],[/SANLUCAR|SANLUC/,'L'],[/VILASECA/,'V'],[/MIJAS/,'M'],[/ANTELA/,'A'],[/SON PARDO|MALLORCA/,'B']];
const hip=s=>{s=llano(s);const h=HIPS.find(x=>x[0].test(s));return h?h[1]:'?'};M.hip=hip;
const num=s=>parseFloat(String(s||'').replace(/\.(?=\d{3})/g,'').replace(',','.'))||0;
const clave=s=>llano(s).replace(/\([^)]*\)?/g,' ').replace(/[^A-Z0-9]+/g,' ').trim();
// Letras que hay que cambiar para pasar de un nombre a otro («Kalabalsh» y «Kalabash»)
const parecido=(a,b)=>{let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]};
const junta=v=>v.sort((a,b)=>a.x-b.x).map(i=>i.s).join(' ').replace(/\s+/g,' ').trim();
// Trozos de texto de una página: posición (y desde arriba) y tamaño de letra
M.trozos=async function(p){const t=await p.getTextContent(),H=p.view[3];return t.items.map(i=>({s:i.str.trim(),x:i.transform[4],y:H-i.transform[5],h:Math.hypot(i.transform[2],i.transform[3]),w:i.width})).filter(i=>i.s)};
// Una página de programa. est guarda fecha e hipódromo, que solo vienen en la primera carrera de cada jornada
M.programa=function(I,est){
 const n=I.find(i=>i.h>18&&i.x<100&&/^\d+ª$/.test(i.s)),col=I.find(i=>/^HISTORIAL/i.test(i.s)),nums=I.filter(i=>/^\d{1,2}$/.test(i.s)&&i.h>12&&i.h<17&&i.x>140&&i.x<170).sort((a,b)=>a.y-b.y);
 const cab=I.filter(i=>i.y<62&&i.h>7&&i.h<12&&!/^A GALOPAR$/i.test(i.s)),tit=junta(cab),f=tit.match(/(\d{1,2})[.\-\/](\d{1,2})[.\-\/](\d{2,4})/);
 if(f)est.f=(f[3].length===2?'20':'')+f[3]+f[2].padStart(2,'0')+f[1].padStart(2,'0');if(hip(tit)!=='?')est.h=hip(tit);
 if(!n||!nums.length||!col)return null;
 const sup=I.find(i=>/^(ARENA|HIERBA|FIBRA)/.test(llano(i.s))&&i.x>300&&i.x<450&&i.y<130),dis=I.find(i=>/^\d\.\d{3}$/.test(i.s)&&i.h>14),hora=I.find(i=>/^\d{1,2}[.:]\d\d ?h?$/.test(i.s)&&i.y<130&&i.h>10);
 const r={f:est.f||'',h:est.h||'?',k:parseInt(n.s),hora:hora?hora.s.replace(/ ?h$/,'').replace('.',':'):'',d:dis?num(dis.s):0,s:sup?({A:'A',H:'H',F:'F'})[llano(sup.s)[0]]:'',n:I.filter(i=>i.y>55&&i.y<98&&i.x>130&&i.x<330&&i.h<12&&i.h>6).sort((a,b)=>a.y-b.y||a.x-b.x).map(i=>i.s).join(' '),c:[]};
 const ref=(I.filter(i=>/^PREMIO \(\d+\)/i.test(i.s))[0]||{s:''}).s.match(/\d+/);r.ref=ref?+ref[0]:0;
 nums.forEach((z,k)=>{const paso=nums[k+1]?nums[k+1].y-z.y:k?z.y-nums[k-1].y:29.5,B=I.filter(i=>i.y>z.y-paso*.5&&i.y<=z.y+paso*.5),L=(a,b,y0,y1)=>junta(B.filter(i=>i.x>=a&&i.x<b&&i.y-z.y>=y0*paso/29.5&&i.y-z.y<y1*paso/29.5));
  const alto=B.filter(i=>i.x>=165&&i.x<330&&i.y-z.y>=-14*paso/29.5&&i.y-z.y<-5*paso/29.5),cab=junta(alto.filter(i=>i.h>8.4)),eur=junta(alto.filter(i=>i.h<=8.4&&/^[\d.]+$/.test(i.s))),val=L(330,390,-14,-5),kg=L(312,335,-5,5),jin=L(335,404,-5,5),H1=L(404,540,-14,-5),H2=L(404,540,-5,5),H3=L(404,540,5,14),lat=B.filter(i=>i.x>=538&&i.x<556),op=B.filter(i=>i.x>=555&&/^[A-E][+-]?$/i.test(i.s));
  if(!cab)return;const nombre=cab.replace(/(\s+H\d)+$/,'').replace(/\)\s*a$/,')').replace(/\s*(\(\d+\)\s*)+$/,'').toUpperCase(),v=val.match(/^([\d,.]+)(?:-[\d,.]+)?\s*(?:\(([+-]?[\d,.]+)\))?/),c=H1.match(/Cc:?\s*(\d+)/),pos=[...H1.matchAll(/(\d)º\s*\((\d+)\)/g)].map(m=>+m[2]),dias=H1.match(/(\d+)\s*$/),real=jin.match(/\((\d+(?:,\d+)?)\)\s*$/);
  r.c.push({num:+z.s,cab:nombre,kg:num(kg),kr:real?num(real[1]):num(kg),jin:jin.replace(/\s*\(\d+(?:,\d+)?\)\s*$/,''),prep:L(55,140,-5,5),prop:L(55,145,-14,-5),caj:+(B.find(i=>i.x>385&&i.x+i.w<404.5&&i.y-z.y<-5*paso/29.5&&/^\d{1,2}$/.test(i.s))||{s:0}).s,
   val:v?num(v[1]):0,dv:v&&v[2]?num(v[2].replace('+','')):0,eur:num(eur),cc:c?+c[1]:0,pos,dias:c&&pos.length&&dias&&!/\)$/.test(H1)?+dias[1]:0,ult:[...H2.matchAll(/(\d+)\s*\(([^)]*)\)/g)].map(m=>[+m[1]*100,m[2]]),
   est:(lat.find(i=>/^[+-]?\d|^\?|^Deb/.test(i.s))||{s:''}).s,op:op.length?op[0].s.toUpperCase():'',ori:L(165,312,-5,5),eds:L(165,222,5,14),h3:H3})});
 const pl=I.find(i=>/^PRON[ÓO]STICO$/i.test(i.s)&&i.y>nums[nums.length-1].y),pr=I.filter(i=>/^\(\d+\)/.test(i.s)&&pl&&Math.abs(i.y-pl.y)<14&&i.x>140).sort((a,b)=>a.y-b.y||a.x-b.x);r.pro=pr.flatMap(i=>[...i.s.matchAll(/\((\d+)\)/g)].map(m=>+m[1]));
 return r.c.length?r:null};

// Página de análisis de otro experto: «Selección: X» y «Alternativas: Y - Z» de cada carrera
M.analisis=function(I){return I.filter(i=>/^Selecci[oó]n/i.test(i.s)&&i.x<520).map(z=>{
 const B=I.filter(i=>i.x>z.x-3&&i.x<z.x+(z.y<360&&z.x>400?190:121)&&i.y>z.y-2.5&&i.y<z.y+50).sort((a,b)=>Math.abs(a.y-b.y)<2.5?a.x-b.x:a.y-b.y);let t='';
 for(const i of B){if(i!==z&&/^Selecci|CARRERA/i.test(i.s))break;if(i.h>z.h+1.5||i.h<z.h-1.5)continue;t+=' '+i.s}
 const m=t.match(/Selecci[oó]n:?\s*(.*?)\s*(?:Alternativas?:?\s*(.*))?$/i);return m?{sel:m[1].trim(),alt:(m[2]||'').split(/\s+-\s+|\s+[–—]\s+|,\s+|\s+y\s+/).map(x=>x.trim()).filter(Boolean)}:null}).filter(x=>x&&x.sel)};

// ---- Resultados que trae la revista
const NOM=/^((?:[A-ZÁÉÍÓÚÜÑÇ0-9’'´`.\-&]+(?:\s+|$))+?)(?=(?:Sr\.|Srta\.|Sra\.|Ch\.|[A-ZÁÉÍÓÚÑ]\.|[A-ZÁÉÍÓÚÑ][a-zà-ÿ]))/;
const fecha=s=>{const m=String(s).match(/(\d{1,2})[-.\/](\d{1,2})[-.\/](\d{2,4})/);return m?(m[3].length===2?'20':'')+m[3]+m[2].padStart(2,'0')+m[1].padStart(2,'0'):''};
const tiempo=s=>{const m=String(s).match(/(\d)\s*[’'′]\s*(\d{1,2})\s*[”"″]\s*(\d{1,2})/);return m?+m[1]*60+ +m[2]+ +('0.'+m[3]):0};
const suelo=s=>{const t=llano(s);return {s:/ARENA/.test(t)?'A':/FIBRA/.test(t)?'F':'H',ter:t.replace(/HIERBA|ARENA|FIBRA|TERRENO:?|PISTA/g,'').replace(/\(.*?\)/g,'').replace(/[^A-Z ]+/g,' ').replace(/\s+/g,' ').trim().toLowerCase()}};
// «Últimas actuaciones»: tres columnas de carreras seguidas, que pasan de una columna y de una página a la siguiente
M.columnas=function(I){const c=[[],[],[]];for(const i of I)if(i.y>56&&i.x>50)c[Math.min(2,Math.floor((i.x-52)/174.5))].push(i);
 return c.flatMap((v,k)=>{const x0=52+174.5*k,L=[];for(const i of v.sort((a,b)=>a.y-b.y||a.x-b.x)){const u=L[L.length-1];if(u&&Math.abs(u.y-i.y)<2.2)u.v.push(i);else L.push({y:i.y,v:[i]})}
  return L.map(l=>({x0,v:l.v.sort((a,b)=>a.x-b.x)}))})};
M.actuaciones=function(lineas){const R=[];let r=null;
 const cierra=()=>{if(r&&r.c.length&&r.f)R.push(r);r=null};
 for(const {x0,v} of lineas){const t=v.map(i=>i.s).join(' ').replace(/\s+/g,' ').trim();let m;
  if((m=t.match(/^(E?\d{1,4})\s*\.\s*([A-ZÁÉÍÓÚ].*)$/))&&v[0].x<x0+12&&/\d\s*(\+|años|y)|años/.test(t)&&!/^\d+\.\s+[A-Z’' ]+\s[A-Z]\.\s/.test(t)){cierra();r={ref:m[1],h:m[1][0]==='E'?'X':hip(m[2].split('.').slice(0,2).join('.')),n:m[2],f:'',d:0,s:'',ter:'',w:0,part:0,c:[]};continue}
  if(!r)continue;
  if((m=t.match(/^(\d\d-\d\d-\d\d)\s*\.\s*(\d{3,4})\s*(LR)?\s*\.\s*([^.\d]+)\./))){r.f=fecha(m[1]);r.d=+m[2];r.lr=m[3]?1:0;Object.assign(r,suelo(m[4]));continue}
  if((m=t.match(/Part: ?(\d+)\. ?T: ?(\S+)/))){r.part=+m[1];r.w=tiempo(m[2]);cierra();continue}
  if(/^T: /.test(t)){r.w=tiempo(t);m=t.match(/Media: ?([+-]?[\d,]+)/);r.vel=m?num(m[1].replace('+','')):null;cierra();continue}
  // fila: puesto y cuerpos | CABALLO Jinete, kilos (llamadas) | valor | dividendo
  const de=v.filter(i=>i.x>x0+134&&/^[\d,?]+$/.test(i.s)),fm=v.filter(i=>!de.includes(i)).map(i=>i.s).join(' ').replace(/\s+/g,' ').match(/^(\d{1,2}|[A-Za-z]{1,4})\s*\.\s*((?:\d+ \d\/\d|\d+\/\d+|\d+|cabeza|cuello|nariz|lejos|c\.?\s?cab\.?|emp\.?|\([^)]*\))(?=\s))?\s*[•*]?\s*(.+)$/i);
  if(!fm)continue;const nm=fm[3].match(NOM);if(!nm)continue;const res=fm[3].slice(nm[1].length).trim(),jm=res.match(/^(.*?),?\s*(\d{2}(?:,\d+)?)\s*(\(.*)?$/);
  const va=de.find(i=>i.x+i.w<x0+152),di=de.find(i=>i.x+i.w>=x0+152);
  r.c.push({pos:/^\d+$/.test(fm[1])?+fm[1]:97,cu:fm[2]||'',cab:nm[1].trim(),jin:jm?jm[1].replace(/,\s*$/,''):res,kr:jm?num(jm[2]):0,val:va&&va.s!=='?'?num(va.s):0,div:di&&di.s!=='?'?num(di.s):0})}
 cierra();return R};
// «Resultados técnicos»: una tabla por carrera
// Una página puede llevar el final de una jornada y el principio de otra: a cada carrera le toca la cabecera que tenga encima
M.tecnicos=function(I,est){const T=I.filter(i=>/\(\d\d-\d\d-\d\d\)/.test(i.s)&&i.h>6.5&&/TERRENO|PISTA|HIERBA|ARENA|FIBRA/i.test(junta(I.filter(z=>Math.abs(z.y-i.y)<3)))).sort((a,b)=>a.y-b.y),antes={f:est.tf,h:est.th,t:est.tt},pon=t=>({f:fecha(t.s),h:hip(t.s),t:junta(I.filter(z=>Math.abs(z.y-t.y)<3&&/TERRENO|HIERBA|ARENA|FIBRA/i.test(z.s)))});
 const cab=I.filter(i=>i.s==='CABALLO'&&I.some(z=>z.s==='LLE'&&Math.abs(z.y-i.y)<2)).sort((a,b)=>a.y-b.y);const fin=()=>{if(T.length){const u=pon(T[T.length-1]);est.tf=u.f;est.th=u.h;est.tt=u.t}};if(!cab.length||!T.length&&!antes.f){fin();return []}
 const out=cab.map((z,k)=>{const y1=z.y,de=T.filter(t=>t.y<y1),J=de.length?pon(de[de.length-1]):antes,y2=cab[k+1]?cab[k+1].y-40:1e9,ar=I.filter(i=>i.y<y1-3&&i.y>y1-42),tit=ar.find(i=>/^PREMIO/i.test(i.s)&&i.y<y1-30),met=ar.find(i=>/METROS/i.test(i.s)),reloj=ar.filter(i=>i.x>480&&/[’']/.test(i.s)).sort((a,b)=>a.x-b.x)[0],sx=ar.find(i=>/^(HIERBA|ARENA|FIBRA)/i.test(i.s));
  const H=I.filter(i=>Math.abs(i.y-y1)<2),X=n=>{const h=H.find(i=>i.s===n);return h?h.x+h.w/2:-99},cx={ant:X('ANT'),m:X('1000'),q:X('400'),lle:X('LLE'),kg:X('KG'),jin:X('JINETE'),prep:X('PREPARADOR'),prop:X('CUADRA'),cu:X('DIST'),div:X('DIV'),val:X('VAL'),caj:X('CS')};
  const ps=llano(met?met.s:'').match(/METROS\s*([AHF])/),tz=llano(J.t||'').split('/'),su=suelo(ps&&tz.length>1?({A:'ARENA ',H:'HIERBA ',F:'FIBRA '})[ps[1]]+(tz.find(x=>x.includes(({A:'ARENA',H:'HIERBA',F:'FIBRA'})[ps[1]]))||''):(sx?sx.s+' ':'')+(J.t||'')),r={ref:(ar.find(i=>/^\d{1,3}$/.test(i.s)&&i.x<75)||{s:''}).s,f:J.f,h:J.h,k:parseInt((ar.find(i=>/^\d+ª$/.test(i.s))||{s:'0'}).s),n:tit?tit.s:'',d:met?num(met.s):0,...su,w:reloj?tiempo(reloj.s):0,c:[]};
  const F=[];for(const i of I.filter(i=>i.y>y1+4&&i.y<y2).sort((a,b)=>a.y-b.y)){const u=F[F.length-1];if(u&&Math.abs(u.y-i.y)<2)u.v.push(i);else F.push({y:i.y,v:[i]})}
  for(const {v} of F){const pos=v.find(i=>Math.abs(i.x+i.w/2-cx.lle)<8),nom=v.filter(i=>i.x>cx.lle+10&&i.x<cx.kg-9);if(/CRIADOR/.test(v.map(i=>i.s).join(' ')))break;if(!pos||!nom.length||!/^\d+$|^[A-Z]/.test(pos.s))continue;
   const en=(a,b)=>junta(v.filter(i=>i.x>=a&&i.x<b)),cen=(c,d=9)=>(v.find(i=>Math.abs(i.x+i.w/2-c)<d)||{s:''}).s;
   r.c.push({pos:/^\d+$/.test(pos.s)?+pos.s:97,cab:junta(nom).replace(/\s*(\(\d+\.?\)\s*)+$/,''),kr:num(cen(cx.kg)),jin:en(cx.kg+9,cx.prep-25),prep:en(cx.prep-25,cx.prop-24),prop:en(cx.prop-24,cx.cu-14),cu:en(cx.cu-14,cx.div-10),div:num(cen(cx.div,9)),val:num(cen(cx.val,8)),caj:+(cen(cx.caj,6).match(/\d+/)||[0])[0],m1000:+cen(cx.m,6)||0,m400:+cen(cx.q,6)||0})}
  return r}).filter(r=>r.c.length&&r.f);fin();return out};
// Lee la revista entera: programas, resultados técnicos y últimas actuaciones. paginas: los trozos de texto de cada una
M.deTrozos=function(paginas){const est={},prog=[],tec=[],lin=[],ana=[];
 for(const I of paginas){const t=I.map(i=>i.s).join(' ');
  if(I.some(i=>/^ÚLTIMAS ACTUACIONES$/i.test(i.s)&&i.y<85&&i.h>9)&&!/JOCKEY \(EFEC/i.test(t)){lin.push(...M.columnas(I.filter(i=>!/^(ÚLTIMAS ACTUACIONES|A GALOPAR)$/i.test(i.s)&&!/^(ESPAÑA|EXTRANJERO) - \d{4}$/.test(i.s))));continue}
  const v=M.tecnicos(I,est);if(v.length){tec.push(...v);continue}
  const r=M.programa(I,est);if(r)prog.push(r);else ana.push(...M.analisis(I))}
 // la selección del analista se reconoce por el nombre del caballo; sel: 1 elegido, 2 alternativa
 const todos=prog.flatMap(r=>r.c.map(c=>[clave(c.cab),c,r]));
 for(const a of ana){const b=n=>{const k=clave(n);if(k.length<3)return null;return (todos.find(x=>x[0]===k)||todos.find(x=>Math.min(k.length,x[0].length)>5&&(x[0].startsWith(k)||k.startsWith(x[0])))||todos.find(x=>k.length>5&&parecido(k,x[0])<=(k.length>8?2:1))||null)},x=b(a.sel);if(x){x[1].sel=1;x[2].ana=1}
  for(const n of a.alt){const y=b(n);if(y&&!y[1].sel){y[1].sel=2;y[2].ana=1}}}
 return {prog,tec,act:M.actuaciones(lin),ana}};
M.leer=async function(datos,pdfjs){const tarea=pdfjs.getDocument({data:datos,verbosity:0}),doc=await tarea.promise,P=[];
 for(let k=1;k<=doc.numPages;k++){const p=await doc.getPage(k);P.push(await M.trozos(p));p.cleanup()}
 tarea.destroy();return M.deTrozos(P)};
// Pasa el programa de la revista al formato de la app. Cada caballo lleva sus últimas carreras (ant), sacadas de las completas que trae la revista
const dia=f=>Date.UTC(+f.slice(0,4),f.slice(4,6)-1,+f.slice(6))/864e5;
const pista=(h,s)=>h==='Z'&&s==='A'?'F':s;
M.paraApp=function(o){const por=new Map(),ya=new Set();
 for(const r of [...o.tec,...o.act]){const id=r.f+r.h+r.ref;if(ya.has(id))continue;ya.add(id);const n=r.part||r.c.length,h=r.h==='X'?r.n.split(/[.\-]/)[0].trim():r.h;
  for(const c of r.c){const k=clave(c.cab);if(!por.has(k))por.set(k,[]);por.get(k).push({T:dia(r.f),d:r.d,h,s:pista(r.h,r.s),pos:c.pos,n,kg:c.kr,div:c.div,val:c.val})}}
 return o.prog.filter(r=>r.f).map(r=>({id:'P'+r.f+'-'+r.k,fecha:r.f,n:r.k,premio:r.n.replace(/^PREMIO\s*\(\d+\)\s*/i,'PREMIO ').toUpperCase().trim(),Hora:r.hora,Pista:pista(r.h,r.s),Distancia:r.d?String(r.d):'',hip:r.h,pdf:1,pro:r.pro.length?1:0,ana:r.ana||0,
  c:r.c.map(c=>({num:String(c.num),caballo:c.cab,edad:parseInt(c.eds)||'',sexo:(c.eds.match(/a\.?-?\s*([A-ZÑ]\w*)/)||['',''])[1],padres:c.ori,peso:c.kg===c.kr?String(c.kg):c.kg+'-'+c.kr,jin:c.jin,prep:c.prep,prop:c.prop,cajon:String(c.caj||''),ult:'',div:0,
   val:c.val,dv:c.dv,op:c.op,pr:r.pro.indexOf(c.num)+1,sel:c.sel||0,ant:(por.get(clave(c.cab))||[]).filter(a=>a.T<dia(r.f)).sort((a,b)=>b.T-a.T)}))}))};
// Resultados técnicos en el formato del historial. cuerpos: función que pasa «1 1/4» a número
M.resultados=(o,cuerpos)=>o.tec.filter(r=>r.f&&r.d&&r.c.length>2).map(r=>({id:'A'+r.f+r.h+(r.ref||r.k),f:r.f,h:r.h,s:pista(r.h,r.s),ter:r.ter,d:r.d,w:r.w,n:r.n.replace(/^PREMIO\s+/i,'').toUpperCase(),hora:'',
 c:r.c.map(c=>({pos:c.pos,num:'',cab:c.cab.toUpperCase(),kg:c.kr,kr:c.kr,ed:0,cu:cuerpos(c.cu),div:c.div,prop:c.prop,prep:c.prep,jin:c.jin,caj:c.caj,exp:0,val:c.val,m1:c.m1000,m4:c.m400}))}));
})(typeof module!=='undefined'?module.exports:(window.Revista={}));
