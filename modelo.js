// Modelo de Quíntuple Plus, versión 4. Todo se calcula en el teléfono.
// Logit condicional (Plackett-Luce hasta el 3º). Cada carrera se describe solo con lo sabido ANTES de su jornada.
(function(M){
M.VERSION=40;
const num=s=>parseFloat(String(s||'').replace(',','.'))||0;
const metros=s=>parseInt(String(s||'').replace(/[^\d]/g,''))||0;
const suma=v=>{let s=0;for(const x of v)s+=x;return s},med=v=>v.length?suma(v)/v.length:0;
const acabo=p=>p>0&&p<93;
const memo=f=>{const m=new Map();return s=>{let r=m.get(s);if(r===undefined)m.set(s,r=f(s));return r}};
const diaN=memo(f=>Date.UTC(+f.slice(0,4),f.slice(4,6)-1,+f.slice(6))/864e5);
// Nombres comparables entre webs: sin acentos, país, puntos ni marcas como «( 55.50 )» o «( G .BLANCA)»
const llano=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\([^)]*\)?/g,' ');
const nomC=memo(s=>llano(s).replace(/[^A-Z0-9]+/g,' ').trim());
const nomP=memo(s=>llano(s).replace(/\b(YDA|YEG)\b/g,'YEGUADA').replace(/[^A-Z0-9]+/g,''));

// ---- De las páginas de la Zarzuela al formato de la app
// Kilos asignados y reales. En los resultados, «57,00-55,00»; en el programa, el real va junto al jinete: «J.ZAMBUDIO ( 55.50 )»
const kilos=x=>{const v=String(x.peso||'').split('-').map(num).filter(k=>k>30),j=String(x.jin||'').match(/\(\s*(\d{2}(?:[.,]\d+)?)\s*\)/);
 return v.length?[v[0],v[1]||(j?num(j[1]):v[0])]:[0,0]};
// Cuerpos respecto al caballo anterior: «1 1/4 C», «1 C 1/4», «CUELLO», «LEJOS»…
const cuerpos=s=>{s=String(s||'').toUpperCase().trim();if(!s)return null;
 if(/LEJOS|DIST/.test(s))return 20;if(/EMPATE/.test(s))return 0;if(/NARIZ|HOCICO/.test(s))return .05;
 if(/C(ORTA|\.)\s*CABEZA/.test(s))return .1;if(/CABEZA/.test(s))return .2;if(/CUELLO/.test(s))return .3;
 let m=s.match(/^(\d+)\s*\/\s*(\d+)/);if(m)return m[1]/m[2];
 m=s.match(/^(\d+)(?:[.,](\d+))?\s*(?:C\.?)?\s*(?:(\d)\s*\/\s*(\d))?/);
 return m?+m[1]+(m[2]?+('0.'+m[2]):0)+(m[3]?m[3]/m[4]:0):null};
// Tiempo del ganador en segundos: «1'49"65»
const segundos=s=>{const m=String(s||'').match(/(?:(\d+)\s*['’′:]\s*)?(\d{1,2})\s*(?:["”″.,:]|'')\s*(\d{1,2})/);return m?+(m[1]||0)*60+ +m[2]+ +('0.'+m[3]):0};
// Opinión de la revista A Galopar sobre un caballo, en un número: opción (A a E), puesto en su pronóstico (1 a 4) y analista (1 elegido, 2 alternativa). 0: no se sabe
M.opinion=(op,pr,sel)=>1+('ABCDE'.indexOf(op||'?')+1)*15+(pr>0&&pr<5?pr:0)*3+(sel||0);
M.deOpinion=e=>e?{op:' ABCDE'[Math.floor((e-1)/15)],pr:Math.floor((e-1)%15/3),sel:(e-1)%3}:null;
M.normal=function(r){
 // la web de la Zarzuela también trae Dos Hermanas: sus resultados salen sin dividendos y el premio suele empezar por un número
 const dh=!r.c.some(x=>x.div>0)&&(/^PREMIO\s+\d+[\s.]/.test(r.premio||'')||r.c.some(x=>x.pos>0)),p=(r.Pista||'')[0]||'',h=r.hip&&r.hip!=='?'?r.hip:dh?'D':'Z';
 return {id:String(r.id),f:r.fecha,h,s:p==='A'&&h==='Z'?'F':p,ter:r.ter||'',d:metros(r.Distancia),w:segundos(r.Tiempo),n:String(r.premio||'').replace(/^PREMIO\s+(\d+[\s.]+)?(PREMIO\s+)?/,''),hora:r.Hora||'',
  c:r.c.map(x=>{const [kg,kr]=kilos(x);return {pos:x.pos||0,num:x.num||'',cab:x.caballo,kg,kr,ed:parseInt(x.edad)||0,cu:cuerpos(x.dist),div:x.div||0,prop:x.prop||'',prep:x.prep||'',jin:String(x.jin||'').replace(/\([^)]*\)?/g,'').trim(),caj:parseInt(x.cajon)||0,ult:x.ult||'',ant:x.ant,fuera:x.fuera,val:x.val||0,exp:x.op||r.pro&&r.pro.length?M.opinion(x.op,(r.pro||[]).indexOf(+x.num)+1,x.sel):0}})}};
Object.assign(M,{nomC,nomP,kilos,cuerpos,segundos});

const cola=v=>{let n=v.length;while(n&&!v[n-1])n--;return v.slice(0,n)};
// ---- Formato compacto, para guardar miles de carreras y pasarlas del Mac al teléfono: los nombres van una sola vez
M.empaquetar=function(carreras){const N=[''],I=new Map([['',0]]),i=s=>{s=s||'';let k=I.get(s);if(k===undefined){I.set(s,k=N.length);N.push(s)}return k},red=v=>v===null||v===undefined?null:Math.round(v*100)/100;
 const r=carreras.map(r=>[r.id,r.f,r.h,r.s,i(r.ter),r.d,r.w,r.n,r.hora,r.c.map(x=>[x.pos,i(x.cab),x.kg,x.kr,x.ed,red(x.cu),x.div,i(x.prop),i(x.prep),i(x.jin),...cola([x.caj||0,x.exp||0,x.val||0,x.m1||0,x.m4||0])])]);
 return JSON.stringify({turf:1,N,r})};
M.desempaquetar=function(t){const o=typeof t==='string'?JSON.parse(t):t;if(!o||o.turf!==1)return null;const N=o.N;
 return o.r.map(([id,f,h,s,ter,d,w,n,hora,c])=>({id,f,h,s,ter:N[ter],d,w,n,hora,c:c.map(x=>({pos:x[0],num:'',cab:N[x[1]],kg:x[2],kr:x[3],ed:x[4],cu:x[5],div:x[6],prop:N[x[7]],prep:N[x[8]],jin:N[x[9]],caj:x[10]||0,exp:x[11]||0,val:x[12]||0,m1:x[13]||0,m4:x[14]||0}))}))};

const corren=r=>r.c.filter(x=>acabo(x.pos)||x.div>0); // sin los retirados
const crono=r=>r.w&&r.d&&r.d/r.w>11&&r.d/r.w<20?r.w:0;M.crono=crono;
// Terreno, de duro (−1) a muy pesado (2)
const TER=[[/muy pesado/,2],[/algo pesado|algo blando/,.6],[/pesad|embarrad/,1.5],[/muy blando/,1.4],[/blando/,1],[/algo duro/,-.4],[/duro|firme/,-.8],[/bueno/,0]];
const terreno=memo(s=>{s=String(s||'').toLowerCase();const t=TER.find(x=>x[0].test(s));return t?t[1]:0});M.terreno=terreno;

const O=M.op={H:300,HJ:365,HM:365,RHO:.8,KAPPA:.5,TOPE:40,LAM:100,VENT:1500,OTROS:1,simD:400,simS:.4,simH:.7};
const tasa=(e,n,b,k)=>(e+k*b)/(n+k)-b,media=(v,k)=>(suma(v)+.5*k)/(v.length+k)-.5;
const nueva=()=>({n:0,g:0,t:0,u:[],d:[],r:[],obs:[],par:{},jk:'',prop:'',elo:1500,a:0,b:0,kg:0,ult:0,nac:0,W:0,G:0,T:0,S:0,WQ:0,GQ:0,Q:0,L:0,dn:0,H:{},s:0,w:0,m:0,wm:0,v:0});
const ficha=(t,k)=>{let f=t.get(k);if(!f)t.set(k,f=nueva());return f};
// Caballo: si lleva más de 3 años sin correr o no cuadra la edad, es otro con el mismo nombre
const caballo=(E,x,T,a)=>{const k=nomC(x.cab);let c=E.cab.get(k);if(!c||(c.n&&(T-c.ult>1100||(x.ed&&c.nac&&Math.abs(a-x.ed-c.nac)>1))))E.cab.set(k,c=nueva());return c};
const cae=(f,T,h)=>f.dn?2**((f.dn-T)/h):0; // lo antiguo pesa menos
const programa=s=>(String(s||'').match(/\d+/g)||[]).map(v=>acabo(+v)?Math.max(0,1-(v-1)/8):0);
M.estado=()=>({cab:new Map(),jin:new Map(),prep:new Map(),prop:new Map(),R:[],i0:0,base:{},pista:{}});

// Grupos de la nota y variables de cada uno
M.GRUPOS={
 'Velocidad':['valor','ultv','mejv','sinv'],
 'Resultados':['dt','ds','forma','elo','cniv'],
 'Cuotas anteriores':['merc','mercu'],
 'Jinete':['djt','djg','jm','jex','pareja','cjin','jdif'],
 'Entrenador y cuadra':['dpt','dpg','pm','pex','dprt','prm'],
 'Peso':['peso','pesoh','desca','ckgm'],
 'Edad':['edad','joven','viejo'],
 'Distancia y pista':['valorC','cerca','pista','cdist'],
 'Descanso':['ldes','fresco','largo','nrec','exper'],
 'Hipódromo':['local','viene'],
 'Cajón':['cajHC','cajHL','cajFC','cajFL'],
 'Terreno':['terr'],
 'Expertos':['xop','xpr','xs1','xs2']};
// V3: todas. SX: las mismas sin los expertos, para las carreras de las que no hay revista
const V3=Object.values(M.GRUPOS).flat(),SX=V3.filter(k=>!M.GRUPOS['Expertos'].includes(k));
const V2='tg tt forma2 reg2 deb largo cerca jg jt pg pt peso edad elo cniv pista cdist pareja cjin'.split(' ');
const TODAS=[...new Set([...V3,...V2])],IX=l=>l.map(k=>{const i=TODAS.indexOf(k);if(i<0)throw k;return i});Object.assign(M,{V3,SX,V2,TODAS,IX});

// Añade a un caballo las carreras que trae el programa y no están en el historial (otros hipódromos o el extranjero).
// En el extranjero solo cuenta a medias el buen puesto: allí los rivales son otros y no hay datos para medirlo.
const ESP=new Set(['Z','D','S','P','L']);
M.completar=function(c,ant){
 const falta=(ant||[]).filter(a=>!c.d.some(v=>Math.abs(v[4]-a.T)<=1));if(!falta.length)return c;
 const s=a=>{const v=acabo(a.pos)&&a.n>1?Math.max(0,1-(a.pos-1)/(a.n-1)):0;return ESP.has(a.h)?v:Math.max(.5,.25+v/2)};
 const d=[...c.d,...falta.map(a=>[a.d,s(a),a.s,a.pos,a.T,a.h,a.n])].sort((a,b)=>a[4]-b[4]),n={...c,d,n:d.length,H:{},u:d.slice(-3).map(v=>v[1]),W:0,G:0,T:0,S:0,dn:0,g:0,t:0};
 for(const [,v,,pos,T,h] of d){const k=cae(n,T,O.H),esp=ESP.has(h),g=esp?(pos===1?1:0):.11,t=esp?(acabo(pos)&&pos<=3?1:0):.33+(v>.75?.3:0);
  n.W=n.W*k+1;n.G=n.G*k+g;n.T=n.T*k+t;n.S=n.S*k+v;n.g+=g;n.t+=t;n.dn=T;n.H[h]=(n.H[h]||0)+1;n.hu=h}
 // los decaimientos de cuotas van ligados a la última fecha: se trasladan a la nueva
 const z=cae(c,n.dn,O.H);n.WQ=c.WQ*z;n.GQ=c.GQ*z;n.Q=c.Q*z;n.L=c.L*z;n.ult=n.dn;return n};

// Variables de cada participante (l) de la carrera r
M.variables=function(E,r,l){
 const T=diaN(r.f),a=+r.f.slice(0,4),dist=r.d,sup=r.s,hand=/H[ÁA]ND/i.test(r.n||''),n=l.length,ter=terreno(r.ter);
 const C=l.map(x=>M.completar(caballo(E,x,T,a),x.ant)),edades=l.map((x,i)=>x.ed||(C[i].nac?a-C[i].nac:0)),em=med(edades.filter(Boolean));
 const pm=med(l.map(x=>x.kg).filter(Boolean)),elom=med(C.map(c=>c.elo));
 return l.map((x,i)=>{const c=C[i],jk=nomP(x.jin),j=ficha(E.jin,jk),p=ficha(E.prep,nomP(x.prep)),pr=ficha(E.prop,x.prop?nomP(x.prop):c.prop);
  const ed=edades[i]||em,kg=x.kg,kr=x.kr,fc=cae(c,T,O.H),fj=cae(j,T,O.HJ),fp=cae(p,T,O.HJ),fo=cae(pr,T,O.HJ),ult=c.n?[]:programa(x.ult);
  const cerca=[],pista=[];for(const v of c.d){if(Math.abs(v[0]-dist)<=200)cerca.push(v[1]);if(sup&&v[2]===sup)pista.push(v[1])}const antes=c.d.length?c.d[c.d.length-1][0]:0;
  // marcas de sus carreras, en milésimas de tiempo mejor (+) o peor (−) que lo normal
  let sw=0,sv=0,tw=0,tv=0,nm=0,ultv=0;const ultimas=[];
  for(const q of c.obs){if(q.y===null)continue;const v=q.r.I-q.y,e=v-c.a,w=2**((q.r.T-T)/O.H);nm++;ultv=v;ultimas.push(v);
   const ws=w*Math.exp(-Math.abs(q.r.dist-dist)/O.simD)*(q.r.sup===sup?1:O.simS)*(q.r.h===r.h?1:O.simH);sw+=ws;sv+=ws*e;tw+=w*q.r.ter*q.r.ter;tv+=w*q.r.ter*e}
  const desc=c.n?T-c.ult:0,no=c.obs.length,uq=c.uq;
  const otro=c.jk&&c.jk!==jk?ficha(E.jin,c.jk):null,podJ=(f,k)=>tasa(f.T*k,f.W*k,.3,15),xp=M.deOpinion(x.exp),caj=x.caj&&n>1?(Math.min(x.caj,n)-1)/(n-1)-.5:0,corta=dist<=1400,hl=c.H[r.h]||0;
  const v={
   valor:c.a,ultv:nm?ultv-c.a:0,mejv:nm?Math.max(...ultimas.slice(-4))-c.a:0,sinv:nm?0:1,
   dt:tasa(c.T*fc,c.W*fc,.33,3),ds:ult.length?media(ult,2):(c.S*fc+1)/(c.W*fc+2)-.5,forma:media(ult.length?ult.slice(0,3):c.u,2),elo:(c.elo-elom)/100,cniv:c.r.length?(med(c.r)-elom)/100:0,
   merc:c.b,mercu:uq?uq.lq-uq.r.J-c.b:0,
   djt:podJ(j,fj),djg:tasa(j.G*fj,j.W*fj,.1,15),jm:j.L*fj/(j.WQ*fj+8),jex:(j.GQ-j.Q)*fj/(j.Q*fj+4),pareja:media(c.par[jk]||[],3),cjin:otro?1:0,jdif:otro?podJ(j,fj)-podJ(otro,cae(otro,T,O.HJ)):0,
   dpt:tasa(p.T*fp,p.W*fp,.3,15),dpg:tasa(p.G*fp,p.W*fp,.1,15),pm:p.L*fp/(p.WQ*fp+8),pex:(p.GQ-p.Q)*fp/(p.Q*fp+4),dprt:tasa(pr.T*fo,pr.W*fo,.3,10),prm:pr.L*fo/(pr.WQ*fo+4),
   peso:kg?(kg-pm)/4:0,pesoh:hand&&kg?(kg-pm)/4:0,desca:kg-kr,ckgm:c.kg&&kr?kr-c.kg:0,
   edad:ed-em,joven:Math.min(ed,4),viejo:Math.max(ed-6,0),
   valorC:sv/(sw+1.5),cerca:media(cerca,3),pista:media(pista,3),cdist:antes&&dist?Math.abs(dist-antes)/400:0,
   ldes:c.n?Math.log(Math.max(desc,5)/30):0,fresco:c.n&&desc<=12?1:0,largo:c.n&&desc>90?1:0,nrec:c.d.filter(q=>T-q[4]<=90).length,exper:Math.log(1+c.n),
   local:c.n?hl/(c.n+1):.5,viene:c.n&&c.hu&&c.hu!==r.h?1:0,
   cajHC:sup==='H'&&corta?caj:0,cajHL:sup==='H'&&!corta?caj:0,cajFC:sup==='F'&&corta?caj:0,cajFL:sup==='F'&&!corta?caj:0,
   terr:ter*tv/(tw+2),
   xop:xp&&xp.op!==' '?2-'ABCDE'.indexOf(xp.op):0,xpr:xp&&xp.pr?5-xp.pr:0,xs1:xp&&xp.sel===1?1:0,xs2:xp&&xp.sel===2?1:0,
   tg:tasa(c.g,c.n,.11,5),tt:tasa(c.t,c.n,.33,5),forma2:media(ult.length?ult.slice(-3):c.u,2),reg2:media(ult.length?ult:c.d.map(z=>z[1]),3),deb:c.n||ult.length?0:1,
   jg:tasa(j.g,j.n,.11,20),jt:tasa(j.t,j.n,.33,20),pg:tasa(p.g,p.n,.11,20),pt:tasa(p.t,p.n,.33,20)};
  return Float64Array.from(TODAS,k=>v[k])})};

// Probabilidad del público a partir del dividendo; null si la carrera no lo trae
const publico=l=>{if(!l.some(x=>x.div>0))return null;const v=l.map(x=>x.div>0?1/x.div:.01),s=suma(v);return v.map(y=>y/s)};

// Incorpora una carrera ya corrida al historial
M.anotar=function(E,r){
 const l=corren(r),n=l.length;if(n<2)return;
 const T=diaN(r.f),a=+r.f.slice(0,4),dist=r.d,sup=r.s,q=publico(l),t=crono(r);
 const C=l.map(x=>caballo(E,x,T,a)),nivel=med(C.map(c=>c.elo)),puesto=l.map(x=>acabo(x.pos)?x.pos:n+1);
 const delta=C.map((c,i)=>{let d=0;for(let j=0;j<n;j++)if(i!==j)d+=(puesto[i]<puesto[j]?1:puesto[i]>puesto[j]?0:.5)-1/(1+10**((C[j].elo-c.elo)/400));return 32*d/(n-1)});
 // tiempo de cada uno = el del ganador más los cuerpos acumulados (un cuerpo, 2,4 m), con tope para los que se dejan ir
 const y=Array(n).fill(null);let ac=0;
 l.map((_,i)=>i).filter(i=>acabo(l[i].pos)).sort((a,b)=>l[a].pos-l[b].pos).forEach((i,z)=>{if(z)ac+=l[i].cu===null||l[i].cu===undefined?1:l[i].cu;
  const kr=l[i].kr;if(dist)y[i]=O.TOPE*(1-Math.exp(-2400*ac/dist/O.TOPE))-O.KAPPA*(kr?kr-57:0)});
 const R={T,dist,sup,h:r.h,ter:terreno(r.ter),ok:!!t,z:t?1000*Math.log(t):0,sd:r.h+sup+dist,ds:r.h+sup+r.f,su:r.h+sup,x:Math.log(dist||1),obs:[],I:0,J:0,M:0};E.R.push(R);
 l.forEach((x,i)=>{const s=acabo(x.pos)?Math.max(0,1-(x.pos-1)/(n-1)):0,g=x.pos===1?1:0,t3=acabo(x.pos)&&x.pos<=3?1:0,c=C[i],jk=nomP(x.jin),kr=x.kr;
  if(x.prop)c.prop=nomP(x.prop);if(x.ed)c.nac=a-x.ed;
  for(const [f,h] of [[c,O.H],[jk&&ficha(E.jin,jk),O.HJ],[x.prep&&ficha(E.prep,nomP(x.prep)),O.HJ],[c.prop&&ficha(E.prop,c.prop),O.HJ]]){if(!f)continue;const k=cae(f,T,h);
   f.n++;f.g+=g;f.t+=t3;f.W=f.W*k+1;f.G=f.G*k+g;f.T=f.T*k+t3;f.S=f.S*k+s;f.WQ*=k;f.GQ*=k;f.Q*=k;f.L*=k;if(q){f.WQ++;f.GQ+=g;f.Q+=q[i];f.L+=Math.log(q[i]*n)}f.dn=T}
  const o={r:R,c,y:y[i],lq:q?Math.log(q[i]):null};R.obs.push(o);c.obs.push(o);if(q)c.uq=o;
  c.elo+=delta[i];c.ult=T;c.u=[...c.u,s].slice(-3);c.d.push([dist,s,sup,x.pos,T,r.h,n]);c.r=[...c.r,nivel].slice(-3);if(kr)c.kg=c.kg?c.kg*.6+kr*.4:kr;
  c.jk=jk;(c.par[jk]=c.par[jk]||[]).push(s);c.H[r.h]=(c.H[r.h]||0)+1;c.hu=r.h});};

// Marcas de velocidad. Reparte cada tiempo entre: lo normal en esa distancia y pista, lo rápida que estaba
// ese día, el ritmo de esa carrera y el valor de cada caballo. Se repite hasta que cuadra. Solo los últimos 4 años.
M.marcas=function(E,T,vueltas){const {base,pista}=E;while(E.i0<E.R.length&&E.R[E.i0].T<T-O.VENT)E.i0++;
 const R=E.R.slice(E.i0),kH=R.map(r=>2**((r.T-T)/O.H)),kM=O.HM===O.H?kH:R.map(r=>2**((r.T-T)/O.HM));
 for(let it=0;it<vueltas;it++){
  const A=new Map(),S=new Map(),V=new Map();
  for(const r of R){let s=0,n=0,m=0,k=0;for(const q of r.obs){if(q.y!==null){s+=q.y+q.c.a;n++}if(q.lq!==null){m+=q.lq-q.c.b;k++}}
   r.M=n?s/n:0;r.J=k?m/k:0;
   if(r.ok){let a=A.get(r.sd);if(!a)A.set(r.sd,a={s:0,n:0,x:r.x,su:r.su});a.s+=r.z+r.M-(pista[r.ds]||0);a.n++}}
  // la curva tiempo-distancia de cada pista apoya a las distancias con pocas carreras
  for(const a of A.values()){const y=a.s/a.n;let g=S.get(a.su);if(!g)S.set(a.su,g={n:0,x:0,y:0,xx:0,xy:0});g.n+=a.n;g.x+=a.n*a.x;g.y+=a.n*y;g.xx+=a.n*a.x*a.x;g.xy+=a.n*a.x*y}
  for(const g of S.values()){g.mx=g.x/g.n;g.my=g.y/g.n;g.b=(g.xy-g.n*g.mx*g.my+550)/(g.xx-g.n*g.mx*g.mx+.5)}
  for(const [k,a] of A){const g=S.get(a.su);base[k]=(a.s+2*(g.my+g.b*(a.x-g.mx)))/(a.n+2)}
  for(const r of R)if(r.ok){r.e=r.z+r.M-base[r.sd];let v=V.get(r.ds);if(!v)V.set(r.ds,v={s:0,n:0});v.s+=r.e;v.n++}
  // cuánto cambia la pista de un día a otro frente a lo que varían las carreras de un mismo día
  let d=0,nd=0,e2=0,ne=0;for(const r of R)if(r.ok){const v=V.get(r.ds);e2+=r.e*r.e;ne++;if(v.n>1){d+=(r.e-v.s/v.n)**2;nd+=1-1/v.n}}
  const sp=nd?d/nd:1,kv=nd>20?Math.min(4,Math.max(.1,sp/Math.max(e2/ne-sp,sp/4))):1;E.kv=kv;E.sp=sp;E.st=ne?e2/ne:0;
  for(const [k,v] of V)pista[k]=v.s/(v.n+kv);
  const tocados=[];
  R.forEach((r,i)=>{r.I=r.ok?r.M-(1-O.RHO)*(r.e-pista[r.ds]):r.M;const w=kH[i],wm=kM[i];
   for(const q of r.obs){const c=q.c;if(c.v!==it+1){c.v=it+1;c.s=c.w=c.m=c.wm=0;tocados.push(c)}if(q.y!==null){c.s+=w*(r.I-q.y);c.w+=w}if(q.lq!==null){c.m+=wm*(q.lq-r.J);c.wm+=wm}}});
  for(const c of tocados){c.a=c.s/(c.w+1.5);c.b=c.m/(c.wm+1.5);if(it===vueltas-1)c.v=0}}};

// Recorre el historial en orden. Con filas=false solo deja el estado final (más rápido, si el modelo ya está ajustado)
M.preparar=function(carreras,filas=true){
 const E=M.estado(),F=[],porDia={};for(const r of carreras)(porDia[r.f]=porDia[r.f]||[]).push(r);
 const fechas=Object.keys(porDia).sort();
 fechas.forEach((f,dia)=>{const hoy=porDia[f].sort((a,b)=>a.id<b.id?-1:1);
  if(filas)for(const r of hoy){const l=corren(r),orden=[1,2,3].map(p=>l.findIndex(x=>x.pos===p));
   if(l.length>1&&l.length<31&&orden[0]>=0)F.push({dia,id:r.id,fecha:f,h:r.h,rev:l.filter(x=>x.exp).length>=l.length/2,X:M.variables(E,r,l),q:publico(l),orden,con:l.map(x=>x.div>0),S:suma(l.map(x=>x.div>0?1/x.div:0))})}
  for(const r of hoy)M.anotar(E,r);
  if(filas)M.marcas(E,diaN(f),3)});
 if(fechas.length)M.marcas(E,diaN(fechas[fechas.length-1]),filas?15:60);
 return {E,filas:F,fechas}};

const softmax=u=>{const m=Math.max(...u),e=u.map(v=>Math.exp(v-m)),s=suma(e);return e.map(v=>v/s)};
// Cuánto varía cada variable dentro de una carrera: pone todas en la misma escala
// Las que faltan en muchas carreras (cajón, terreno, hipódromo) se miden solo donde las hay; si no, unas pocas carreras pesarían de más
const RARAS=new Set(IX(['local','viene','cajHC','cajHL','cajFC','cajFL','terr']));
function escala(filas,cols){const d=cols.length,s=new Float64Array(d),n=new Float64Array(d);
 for(const f of filas){const m=f.X.length;for(let k=0;k<d;k++){const c=cols[k];let a=0,b=0;for(const x of f.X){a+=x[c];b+=x[c]*x[c]}const v=b-a*a/m;s[k]+=v;if(v>1e-9||!RARAS.has(c))n[k]+=m-1}}
 return Array.from(s,(v,k)=>{const d=Math.sqrt(Math.max(v,0)/(n[k]||1));return d>1e-6?d:1})}
const matriz=(f,cols,esc,p=1)=>{const d=cols.length,Z=new Float64Array(f.X.length*d);f.X.forEach((x,i)=>{for(let k=0;k<d;k++)Z[i*d+k]=x[cols[k]]/esc[k]});return {n:f.X.length,Z,orden:f.orden,p}};
// Ajuste por Newton. Cada puesto cuenta: 1º entero, 2º 0,6 y 3º 0,4. b0 y lam: valor de partida y cuánto cuesta alejarse de él.
// desc: el 2º y el 3º se deciden más por azar que el 1º; sin ese descuento se infla a los caballos con pocas opciones
const DESC=[1,.8,.65];
function ajustar(dat,b0,lam,ini,desc=DESC){
 const d=b0.length,u=new Float64Array(32),p=new Float64Array(32),m=new Float64Array(d),G=new Float64Array(d),He=new Float64Array(d*d);
 const pasada=(c,der)=>{let v=0;if(der)He.fill(0);
  for(let k=0;k<d;k++){const z=c[k]-b0[k];v-=lam[k]*z*z/2;if(der){G[k]=-lam[k]*z;He[k*d+k]=lam[k]+1e-9}}
  for(const {n,Z,orden,p:pe=1} of dat){for(let i=0;i<n;i++){let s=0;for(let k=0,z=i*d;k<d;k++)s+=Z[z+k]*c[k];u[i]=s}
   let fuera=0;for(let h=0;h<3;h++){const g=orden[h];if(g<0||n-h<2)break;
    const e=desc[h];let mx=-Infinity,s=0;for(let i=0;i<n;i++)if(!(fuera>>>i&1)&&u[i]>mx)mx=u[i];
    for(let i=0;i<n;i++){p[i]=fuera>>>i&1?0:Math.exp(e*(u[i]-mx));s+=p[i]}
    const w=[1,.6,.4][h]*pe;v+=w*Math.log(p[g]/s+1e-12);
    if(der){m.fill(0);for(let i=0;i<n;i++){p[i]/=s;if(p[i])for(let k=0,z=i*d;k<d;k++)m[k]+=p[i]*Z[z+k]}
     for(let k=0;k<d;k++)G[k]+=w*e*(Z[g*d+k]-m[k]);
     for(let i=0;i<n;i++){if(!p[i])continue;const z=i*d,a=w*e*e*p[i];for(let k=0;k<d;k++){const t=a*Z[z+k];if(t)for(let q=k;q<d;q++)He[k*d+q]+=t*Z[z+q]}}
     for(let k=0;k<d;k++){const t=w*e*e*m[k];if(t)for(let q=k;q<d;q++)He[k*d+q]-=t*m[q]}}
    fuera|=1<<g}}
  return v};
 let b=Float64Array.from(ini||b0);
 for(let it=0;it<25;it++){const v0=pasada(b,true),L=new Float64Array(d*d),x=new Float64Array(d);
  for(let i=0;i<d;i++)for(let j=0;j<=i;j++){let s=He[j*d+i];for(let k=0;k<j;k++)s-=L[i*d+k]*L[j*d+k];L[i*d+j]=i===j?Math.sqrt(Math.max(s,1e-9)):s/L[j*d+j]}
  for(let i=0;i<d;i++){let s=G[i];for(let k=0;k<i;k++)s-=L[i*d+k]*x[k];x[i]=s/L[i*d+i]}
  for(let i=d-1;i>=0;i--){let s=x[i];for(let k=i+1;k<d;k++)s-=L[k*d+i]*x[k];x[i]=s/L[i*d+i]}
  let c=null;for(let t=1;t>1e-3;t/=2){const e=b.map((v,k)=>v+t*x[k]);if(pasada(e)>=v0){c=e;break}}
  if(!c)break;let cambio=0;for(let k=0;k<d;k++)cambio=Math.max(cambio,Math.abs(c[k]-b[k]));b=c;if(cambio<1e-3)break}
 return b}
const puntos=(X,cols,esc,b)=>{const u=X.map(x=>{let s=0;for(let k=0;k<cols.length;k++)s+=x[cols[k]]/esc[k]*b[k];return s}),m=med(u);return u.map(v=>v-m)};

const cortes=(filas,desde,n)=>{const ds=[...new Set(filas.map(f=>f.dia))].filter(d=>d>=desde),c=[...new Set(Array.from({length:n},(_,t)=>ds[Math.floor(t*ds.length/n)]))];return c.map((a,i)=>[a,i+1<c.length?c[i+1]:Infinity])};
// Ajusta por tramos y predice cada tramo con el modelo de antes de ese tramo: así nada se predice habiéndolo visto
// peso(f,a): cuánto cuenta la carrera f al ajustar para el tramo que empieza el día a
function porTramos(filas,cols,desde,tramos,lam,op={}){
 const U=new Map(),normal=op.normal!==false,peso=op.peso||(()=>1);let ini=null;
 for(const [a,z] of cortes(filas.filter(f=>f.q),desde,tramos)){const tr=filas.filter(f=>f.dia<a&&peso(f,a)>0);if(!tr.length)continue;
  const esc=normal?escala(tr,cols):cols.map(()=>1);ini=ajustar(tr.map(f=>matriz(f,cols,esc,peso(f,a))),cols.map(()=>0),cols.map(()=>lam),ini,normal?DESC:[1,1,1]);
  for(const f of filas)if(f.q&&f.dia>=a&&f.dia<z)U.set(f,puntos(f.X,cols,esc,ini))}
 return U}
// Segunda etapa: cuánto fiarse de la nota y de las cuotas, aprendido de pronósticos hechos sin mirar
const dos=(f,u)=>{const n=u.length,Z=new Float64Array(2*n);u.forEach((v,i)=>{Z[2*i]=Math.log(f.q[i]);Z[2*i+1]=v});return {n,Z,orden:f.orden}};
const uno=(f,u)=>({n:u.length,Z:Float64Array.from(u),orden:f.orden});
const mezclar=pares=>pares.length<120?{mix:[1,0],tau:[1]}:{mix:[...ajustar(pares.map(([f,u])=>dos(f,u)),[1,0],[.5,4])],tau:[...ajustar(pares.map(([f,u])=>uno(f,u)),[1],[20])]};
const probs={publico:(f,u,g)=>softmax(f.q.map(q=>Math.log(q))),historial:(f,u,g)=>softmax(u.map(v=>v*g.tau[0])),mixto:(f,u,g)=>softmax(u.map((v,i)=>v*g.mix[1]+Math.log(f.q[i])*g.mix[0]))};
// Exponente para el 2º y 3º puesto: corrige que el favorito llegue 2º menos de lo que dice Harville
function lambdas(pares){return [1,2].map(h=>{let mejor=[.8,.65][h-1],v=-Infinity;if(pares.length<50)return mejor;
 for(let l=.4;l<=1.201;l+=.05){let s=0;for(const [f,p0] of pares){if(f.orden[h]<0||f.orden[h-1]<0)continue;
   const p=p0.map(y=>y**l);let den=suma(p);for(let k=0;k<h;k++)den-=p[f.orden[k]];s+=Math.log(p[f.orden[h]]/den+1e-12)}
  if(s>v){v=s;mejor=l}}
 return mejor})}

// Probabilidad de 1º, 2º y 3º de cada participante
M.posiciones=function(p,l){
 const n=p.length,a=p.map(y=>y**l[0]),b=p.map(y=>y**l[1]),A=suma(a),B=suma(b);
 const p2=Array(n).fill(0),p3=Array(n).fill(0),par=p.map(()=>Array(n).fill(0));
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){if(i===j)continue;par[i][j]=p[i]*a[j]/(A-a[i]);p2[j]+=par[i][j];
  for(let k=0;k<n;k++)if(k!==i&&k!==j)p3[k]+=par[i][j]*b[k]/(B-b[i]-b[j])}
 return {p1:p,p2,p3,par}};

// Mejor combinación: ganadores de las carreras 1-5 y 2º de la 5ª, con un máximo de apuestas de 1 €
M.quintuple=function(ps,lam,max){
 const ord=ps.map(p=>p.map((v,i)=>i).sort((i,j)=>p[j]-p[i])),par=M.posiciones(ps[4],lam).par;
 const ac=ps.slice(0,4).map((p,r)=>{let s=0;return ord[r].map(i=>s+=p[i])});
 const q=[];const o=ord[4];
 for(let a=1;a<=o.length;a++)for(let b=1;b<=o.length;b++){const n=a*b-Math.min(a,b);if(!n||n>max)continue;
  let s=0;for(const i of o.slice(0,a))for(const j of o.slice(0,b))if(i!==j)s+=par[i][j];q.push({a,b,n,s})}
 let best=null;
 (function f(r,coste,prob,ks){
  if(r===4){for(const x of q){const c=coste*x.n,v=prob*x.s;if(c<=max&&(!best||v>best.prob+1e-12||(v>best.prob-1e-12&&c<best.coste)))best={prob:v,coste:c,ks,a:x.a,b:x.b}}return}
  for(let k=1;k<=ac[r].length&&coste*k<=max;k++)f(r+1,coste*k,prob*ac[r][k-1],[...ks,k])})(0,1,1,[]);
 if(!best)return null;
 return {prob:best.prob,coste:best.coste,
  gan:best.ks.map((k,r)=>ord[r].slice(0,k)),primero:o.slice(0,best.a),segundo:o.slice(0,best.b)}};

function azar(s){return()=>(s=(s*16807)%2147483647)/2147483647}
const mediana=v=>[...v].sort((a,b)=>a-b)[v.length>>1];

// Prueba de dinero: 1 € a ganador, sobre el papel, a cada caballo que el modelo ve infravalorado.
// Lo que se cobra sale del reparto (pago / probabilidad del público) y no del dividendo tal cual,
// porque desde 2026 la web del hipódromo lo publica por 2 € en vez de por 1 €.
M.dinero=function(test,u,g){
 const pago=Math.min(1,1/mediana(test.map(f=>f.S<.8?2*f.S:f.S))),z=azar(777);
 const valor=(p,q)=>p.map((v,k)=>k).filter(k=>p[k]*pago/q[k]>1);
 // elige(f,i): caballos a los que se apuesta. Devuelve lo jugado y lo cobrado en cada carrera
 const jugar=elige=>test.map((f,i)=>{const s=elige(f,i).filter(k=>f.con[k]);return [s.length,s.includes(f.orden[0])?pago/f.q[f.orden[0]]:0]});
 const total=(v,marge)=>{const n=suma(v.map(x=>x[0])),c=suma(v.map(x=>x[1])),o={n,cobrado:c,aciertos:v.filter(x=>x[1]).length,por100:n?100*(c/n-1):0};
  if(marge&&n){const t=[];for(let k=0;k<4000;k++){let a=0,b=0;for(let i=0;i<v.length;i++){const x=v[Math.floor(z()*v.length)];a+=x[0];b+=x[1]}if(a)t.push(100*(b/a-1))}t.sort((a,b)=>a-b);o.ic=[t[Math.floor(.025*t.length)],t[Math.floor(.975*t.length)]]}
  return o};
 return {pago,modelo:total(jugar((f,i)=>valor(probs.mixto(f,u[i],g[i]),f.q)),true),
  favorito:total(jugar(f=>[f.q.indexOf(Math.max(...f.q))])),todos:total(jugar(f=>f.q.map((_,k)=>k)))}};
const quemar=fechas=>Math.min(12,Math.floor(fechas.length*.2));

// Notas hechas sin mirar: con expertos donde hay revista y sin ellos donde no
const dosModelos=(ut,desde,tramos,quita=[])=>{const f=l=>porTramos(ut,IX(l.filter(k=>!quita.includes(k))),desde,tramos,O.LAM),S=f(SX),hay=ut.some(x=>x.rev);if(!hay)return S;const C=f(V3);for(const k of S.keys())if(k.rev)S.set(k,C.get(k));return S};
// Reparto entre nota y cuotas, aparte para cada caso
const mezclas=pares=>{const c=pares.filter(([f])=>f.rev),s=pares.filter(([f])=>!f.rev),t=mezclar(pares);return {con:c.length<120?t:mezclar(c),sin:s.length<120?t:mezclar(s)}};
const cual=(g,f)=>f.rev?g.con:g.sin;

// Prueba hacia delante: el último 40 % de las jornadas con dividendos se pronostica solo con lo anterior
M.validar=async function(carreras,presupuesto,avisa=()=>{}){
 const vacio=(f,n)=>!f.some(x=>M.GRUPOS[n].some(k=>{const c=TODAS.indexOf(k);return x.X.some(v=>v[c]!==x.X[0][c])}));
 let pasos=9,paso=0;const respira=async()=>{avisa(++paso,pasos);await new Promise(r=>setTimeout(r,20))},TR=8;
 await respira();const {filas,fechas}=M.preparar(carreras),quema=quemar(fechas),ut=filas.filter(f=>f.dia>=quema),ds=[...new Set(ut.filter(f=>f.q).map(f=>f.dia))];
 if(ut.length<80||ds.length<15)return null;const grupos=M.PROBAR.filter(n=>!vacio(ut,n));pasos=3+grupos.length;
 const ini=ds[Math.floor(ds.length*.6)],test=ut.filter(f=>f.q&&f.dia>=ini);
 const R={n:test.length,rev:test.filter(f=>f.rev).length,desde:fechas[ini],hasta:fechas[ds[ds.length-1]],jornadas:0,azar:med(test.map(f=>Math.log(f.q.length)))};
 await respira();const U3=dosModelos(ut,ini,TR);
 await respira();const Ua=dosModelos(ut.filter(f=>f.dia<ini),ds[Math.floor(ds.length*.25)],6);
 const previos=[...Ua],P={publico:[],historial:[],mixto:[]},Gs=new Map(),Ls=new Map();
 for(const [a,z] of cortes(test,ini,TR)){const G=mezclas(previos),lam={},hoy=test.filter(f=>f.dia>=a&&f.dia<z);
  for(const t in P)lam[t]=lambdas(previos.map(([f,u])=>[f,probs[t](f,u,cual(G,f))]));
  for(const f of hoy){const u=U3.get(f),g=cual(G,f);Gs.set(f,g);Ls.set(f,lam);for(const t in P)P[t].push(probs[t](f,u,g))}
  for(const f of hoy)previos.push([f,U3.get(f)])}
 const e={};for(const t in P){e[t]=test.map((f,i)=>-Math.log(P[t][i][f.orden[0]]+1e-12));R[t]={ll:med(e[t]),ac:med(P[t].map((p,i)=>p[test[i].orden[0]]>=Math.max(...p)-1e-12?1:0)),q:0}}
 const dia={};test.forEach((f,i)=>(dia[f.dia+f.h]=dia[f.dia+f.h]||[]).push(i));
 for(const d in dia){const h=dia[d].slice(0,5);if(h.length<5||h.some(i=>test[i].orden[1]<0))continue;R.jornadas++;
  for(const t in P){const c=M.quintuple(h.map(i=>P[t][i]),Ls.get(test[h[4]])[t],presupuesto);
   if(c&&h.slice(0,4).every((i,k)=>c.gan[k].includes(test[i].orden[0]))&&c.primero.includes(test[h[4]].orden[0])&&c.segundo.includes(test[h[4]].orden[1]))R[t].q++}}
 const z=azar(12345),intervalo=(a,b)=>{const v=a.map((x,i)=>x-b[i]),m=[];for(let k=0;k<2000;k++){let s=0;for(let i=0;i<v.length;i++)s+=v[Math.floor(z()*v.length)];m.push(s/v.length)}m.sort((x,y)=>x-y);return [m[50],m[1949]]};
 for(const t of ['historial','mixto'])R[t].mejora=intervalo(e.publico,e[t]);
 R.dinero=M.dinero(test,test.map(f=>U3.get(f)),test.map(f=>Gs.get(f)));
 // Qué aporta cada grupo: cuánto empeora el modelo sin cuotas si se quita
 R.aporta=[];
 for(const n of grupos){await respira();const u=dosModelos(ut,ini,TR,M.GRUPOS[n]);
  const x=test.map(f=>-Math.log(probs.historial(f,u.get(f),Gs.get(f))[f.orden[0]]+1e-12));R.aporta.push({n,dif:med(x)-R.historial.ll,ic:intervalo(x,e.historial)})}
 return R};
M.PROBAR=['Expertos','Velocidad','Cuotas anteriores','Hipódromo','Cajón','Terreno'];

// Ajusta el modelo con todo el historial, con expertos y sin ellos. Devuelve solo números, para poder guardarlo y no repetirlo al abrir
M.aprender=function(carreras){
 const {filas,fechas}=M.preparar(carreras),ut=filas.filter(f=>f.dia>=quemar(fechas)),con=ut.filter(f=>f.q);if(!con.length)return null;
 const ds=[...new Set(con.map(f=>f.dia))],desde=ds[Math.floor(ds.length*.25)];
 const hacer=(vars,vale)=>{const cols=IX(vars),esc=escala(ut,cols),pares=[...porTramos(ut,cols,desde,8,O.LAM)].filter(([f])=>vale(f)),g=mezclar(pares);
  const beta=ajustar(ut.map(f=>matriz(f,cols,esc)),cols.map(()=>0),cols.map(()=>O.LAM));
  let s=0,n=0;for(const f of con.filter(vale)){for(const v of puntos(f.X,cols,esc,beta))s+=v*v;n+=f.X.length-1}
  return {esc:[...esc],beta:[...beta],...g,sd:Math.sqrt(s/n)||1,lam:{historial:lambdas(pares.map(([f,u])=>[f,probs.historial(f,u,g)])),mixto:lambdas(pares.map(([f,u])=>[f,probs.mixto(f,u,g)]))}}};
 return {v:M.VERSION,clave:M.clave(carreras),n:ut.length,sin:hacer(SX,()=>true),con:con.filter(f=>f.rev).length<150?null:hacer(V3,f=>f.rev)}};
M.clave=c=>{let s=0;for(const r of c){let k=+r.f+r.c.length;for(let i=0;i<r.id.length;i++)k=(k*31+r.id.charCodeAt(i))%1000000007;s=(s+k)%1000000007}return M.VERSION+'-'+c.length+'-'+s};
M.entrenar=function(carreras,guardado){
 const a=guardado&&guardado.clave===M.clave(carreras)?guardado:M.aprender(carreras);
 return a&&{...a,ajuste:a,E:M.preparar(carreras,false).E}};

// Cada fuente escribe los nombres a su manera («SR. SARABIA, D.», «E.J. Arguinzones», «G. Arizcorreta»): se busca al único conocido con esa inicial y ese apellido
const CK=s=>s.replace(/K/g,'C').replace(/Y/g,'I');
M.cercano=function(t,s){const k=nomP(s),f=t.get(k);if(!k||f&&f.n)return s;const v=llano(s).split(/[^A-Z0-9]+/),ap=CK(v.reduce((a,b)=>b.length>a.length?b:a,''));if(ap.length<4)return s;
 let c=[...t].filter(([q,f])=>f.n&&q[0]===k[0]&&Math.abs(q.length-k.length)<=5&&CK(q).includes(ap));
 if(c.length>1){const e=c.filter(([q])=>CK(q).startsWith(CK(k))||CK(k).startsWith(CK(q)));if(e.length)c=e}
 return c.length===1?c[0][0]:s};
// Pronóstico y nota de una carrera del programa. Usa las cuotas solo si están todas
M.pronosticar=function(mod,r){
 const ix=r.c.map((_,i)=>i).filter(i=>!r.c[i].fuera),l=ix.map(i=>({...r.c[i],jin:M.cercano(mod.E.jin,r.c[i].jin),prep:M.cercano(mod.E.prep,r.c[i].prep),prop:(mod.E.prop.get(nomP(r.c[i].prop))||{}).n?r.c[i].prop:''}));if(l.length<2)return null;
 const expertos=!!mod.con&&l.filter(x=>x.exp).length>=l.length/2,A=expertos?mod.con:mod.sin,vars=expertos?V3:SX,cols=IX(vars);
 const t=l.every(x=>x.div>1)?'mixto':'historial',X=M.variables(mod.E,r,l),u=puntos(X,cols,A.esc,A.beta),p=probs[t]({q:publico(l)},u,A);
 // Nota: 50 es un participante medio de su carrera y 12 puntos, una desviación típica. Los grupos suman la diferencia
 const f=12/A.sd,G=Object.keys(M.GRUPOS).filter(g=>vars.includes(M.GRUPOS[g][0])),parte=G.map(g=>{const c=M.GRUPOS[g].map(k=>vars.indexOf(k)),v=X.map(x=>suma(c.map(k=>x[cols[k]]/A.esc[k]*A.beta[k]))),m=med(v);return v.map(y=>f*(y-m))});
 const notas=l.map((_,i)=>{const e=parte.map(v=>v[i]),b=e.map(Math.floor),t=Math.round(50+suma(e));
  // se redondea de forma que las partes sumen justo la nota
  e.map((v,k)=>[v-b[k],k]).sort((x,y)=>y[0]-x[0]).slice(0,Math.max(0,t-50-suma(b))).forEach(([,k])=>b[k]++);
  return {nota:Math.min(99,Math.max(1,t)),partes:G.map((g,k)=>[g,b[k]])}});
 return {ix,lista:l,tipo:t,expertos,lam:A.lam[t],p,notas,pos:M.posiciones(p,A.lam[t]),ultimas:l.map(x=>M.completar(caballo(mod.E,x,diaN(r.f),+r.f.slice(0,4)),x.ant).d.slice(-5).reverse())}};

// ---- Una misma carrera puede llegar de varias fuentes: la web de la Zarzuela, la revista y el archivo del Mac
const conjunto=r=>new Set(r.c.map(c=>nomC(c.cab)));
M.misma=(a,b)=>{const A=conjunto(a),B=conjunto(b),m=Math.min(A.size,B.size);let k=0;for(const n of A)if(B.has(n))k++;return k>=3&&Math.abs(diaN(a.f)-diaN(b.f))<=1&&(a.d===b.d&&k>=.6*m||k>=.8*m&&Math.abs(A.size-B.size)<=2)};
// Añade carreras a D (por id). Si ya está, se completan una con otra: los nombres salen de la web de la Zarzuela;
// el hipódromo y la pista, de la revista. Con archivo=true (el del Mac, ya completo) manda lo nuevo
M.fundir=function(D,nuevas,archivo){
 const por=new Map(),mete=r=>{D[r.id]=r;if(!por.has(r.f))por.set(r.f,[]);por.get(r.f).push(r)},saca=r=>{const L=por.get(r.f);L.splice(L.indexOf(r),1);delete D[r.id]};Object.values(D).forEach(mete);
 const sig=(f,n)=>{const d=new Date((diaN(f)+n)*864e5).toISOString();return d.slice(0,4)+d.slice(5,7)+d.slice(8,10)},web=x=>x.id[0]!=='A';let gente=null;
 for(const r of nuevas){const v=D[r.id]||[r.f,sig(r.f,-1),sig(r.f,1)].flatMap(f=>por.get(f)||[]).find(x=>M.misma(x,r));
  if(!v){if(!web(r)&&!archivo){ // nombres de la revista: se pasan a los ya conocidos
     if(!gente){gente={jin:new Map(),prep:new Map()};for(const x of Object.values(D))for(const c of x.c)for(const k in gente){const n=nomP(c[k]);if(n)gente[k].set(n,{n:1})}}
     for(const c of r.c)for(const k in gente)c[k]=M.cercano(gente[k],c[k])}
   mete(r);continue}
  const a=archivo||v.id===r.id?r:web(v)||!web(r)?v:r,b=a===v?r:v,con=a.c.some(c=>c.div>0);
  if(!archivo){const h=v.id===r.id?v:[a,b].find(x=>!web(x));if(h&&h.h!=='?'){a.h=h.h;a.s=h.s||a.s}}
  for(const k of ['ter','w','hora','s'])a[k]=a[k]||b[k];
  for(const c of a.c){const y=b.c.find(z=>nomC(z.cab)===nomC(c.cab));if(!y)continue;for(const k of ['caj','val','exp','m1','m4','ed'])c[k]=c[k]||y[k]||0;if(!con)c.div=y.div;if(c.cu===null||c.cu===undefined)c.cu=y.cu}
  if(a!==v){saca(v);mete(a)}}
 return D};
Object.assign(M,{lambdas,quemar,escala,matriz,ajustar,puntos,cortes,porTramos,mezclar,probs,softmax,corren,publico,diaN,med,suma});
})(typeof module!=='undefined'?module.exports:(window.Modelo={}));
