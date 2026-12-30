// Modelo de Quíntuple Plus. Todo se calcula en el teléfono.
// Logit condicional (Plackett-Luce hasta el 3º) sobre variables que solo usan carreras anteriores.
(function(M){
const nom=s=>String(s||'').replace(/\(\s*(?:[\d.,]+|[a-z])\s*\)/g,'').replace(/\.\s+/g,'.').replace(/\s+/g,' ').trim().toUpperCase();
const num=s=>parseFloat(String(s||'').replace(',','.'))||0;
const metros=s=>parseInt(String(s||'').replace(/[^\d]/g,''))||0;
const dias=(a,b)=>(Date.UTC(+b.slice(0,4),b.slice(4,6)-1,+b.slice(6))-Date.UTC(+a.slice(0,4),a.slice(4,6)-1,+a.slice(6)))/864e5;
const acabo=p=>p>0&&p<93;

// Participantes reales: se quitan los retirados (sin puesto y sin dividendo)
const corren=r=>r.c.filter(x=>acabo(x.pos)||x.div>0);

M.estado=()=>({cab:{},jin:{},prep:{}});
const ficha=(t,k)=>t[k]||(t[k]={n:0,g:0,t:0,s:0,u:[],fecha:'',d:[],r:[],jk:'',par:{},elo:1500});

const tasa=(exitos,n,base,k)=>(exitos+k*base)/(n+k)-base;
const media=(v,k)=>(v.reduce((a,b)=>a+b,0)+.5*k)/(v.length+k)-.5;

M.NOMBRES=['Victorias del caballo','Podios del caballo','Forma (3 últimas)','Regularidad','Debutante','Largo descanso',
 'Aptitud a la distancia','Victorias del jinete','Podios del jinete','Victorias del preparador','Podios del preparador','Peso','Edad','Nivel de rivales batidos',
 'Cambio de nivel de la carrera','Aptitud a la pista','Cambio de distancia','Pareja caballo-jinete','Cambio de jinete'];
const BASICAS=14; // las de la primera versión, para comparar

// Últimas actuaciones del programa, p. ej. [03,04,95]: sirven si el caballo no está en el historial
const programa=s=>(String(s||'').match(/\d+/g)||[]).map(v=>{const p=+v;return p>0&&p<93?Math.max(0,1-(p-1)/8):0});

// Variables de cada participante de una carrera (r.c = lista de participantes)
M.variables=function(E,r,lista){
 const pm=lista.reduce((a,x)=>a+num(x.peso),0)/lista.length,
  em=lista.reduce((a,x)=>a+(parseInt(x.edad)||0),0)/lista.length,dist=metros(r.Distancia);
 const fs=lista.map(x=>ficha(E.cab,nom(x.caballo))),elom=fs.reduce((a,f)=>a+f.elo,0)/fs.length;
 return lista.map((x,i)=>{const c=fs[i],j=ficha(E.jin,nom(x.jin)),p=ficha(E.prep,nom(x.prep));
  const cerca=c.d.filter(v=>Math.abs(v[0]-dist)<=200).map(v=>v[1]);
  const pista=r.Pista?c.d.filter(v=>v[2]===r.Pista).map(v=>v[1]):[],ult=c.n?[]:programa(x.ult),jk=nom(x.jin),antes=c.d.length?c.d[c.d.length-1][0]:0;
  return [tasa(c.g,c.n,.11,5),tasa(c.t,c.n,.33,5),media(ult.length?ult.slice(-3):c.u,2),media(ult.length?ult:c.d.map(v=>v[1]),3),
   c.n||ult.length?0:1,c.n&&dias(c.fecha,r.fecha)>90?1:0,media(cerca,3),
   tasa(j.g,j.n,.11,20),tasa(j.t,j.n,.33,20),tasa(p.g,p.n,.11,20),tasa(p.t,p.n,.33,20),
   num(x.peso)?(num(x.peso)-pm)/4:0,parseInt(x.edad)?parseInt(x.edad)-em:0,(c.elo-elom)/100,
   c.r.length?(c.r.reduce((a,b)=>a+b,0)/c.r.length-elom)/100:0,media(pista,3),
   antes&&dist?Math.abs(dist-antes)/400:0,media(c.par[jk]||[],3),c.jk&&c.jk!==jk?1:0]})};

// Incorpora una carrera ya corrida al historial
M.anotar=function(E,r){
 const l=corren(r),n=l.length;if(n<2)return;const dist=metros(r.Distancia);
 const fs=l.map(x=>ficha(E.cab,nom(x.caballo))),nivel=fs.reduce((a,f)=>a+f.elo,0)/n,puesto=l.map(x=>acabo(x.pos)?x.pos:n+1);
 const delta=fs.map((f,i)=>{let d=0;fs.forEach((g,j)=>{if(i===j)return;
  const real=puesto[i]<puesto[j]?1:puesto[i]>puesto[j]?0:.5;d+=real-1/(1+Math.pow(10,(g.elo-f.elo)/400))});return 32*d/(n-1)});
 l.forEach((x,i)=>{const s=acabo(x.pos)?Math.max(0,1-(x.pos-1)/(n-1)):0,g=x.pos===1?1:0,t=acabo(x.pos)&&x.pos<=3?1:0;
  for(const f of [fs[i],ficha(E.jin,nom(x.jin)),ficha(E.prep,nom(x.prep))]){f.n++;f.g+=g;f.t+=t}
  const c=fs[i];c.elo+=delta[i];c.fecha=r.fecha;c.u=[...c.u,s].slice(-3);c.d=[...c.d,[dist,s,r.Pista||'']];
  const jk=nom(x.jin);c.r=[...c.r,nivel].slice(-3);c.jk=jk;c.par[jk]=[...(c.par[jk]||[]),s]})};

// Probabilidad del público a partir del dividendo
const publico=l=>{const v=l.map(x=>x.div>0?1/x.div:.01),s=v.reduce((a,b)=>a+b,0);return v.map(y=>y/s)};

// Recorre el historial en orden: cada carrera se describe con lo sabido ANTES de su jornada
M.preparar=function(carreras){
 const E=M.estado(),filas=[],porDia={};
 for(const r of carreras)(porDia[r.fecha]=porDia[r.fecha]||[]).push(r);
 const fechas=Object.keys(porDia).sort();
 fechas.forEach((f,dia)=>{const hoy=porDia[f].sort((a,b)=>a.id-b.id);
  for(const r of hoy){const l=corren(r);
   const orden=[1,2,3].map(p=>l.findIndex(x=>x.pos===p));
   if(l.length<2||orden[0]<0)continue;
   filas.push({dia,fecha:f,id:r.id,X:M.variables(E,r,l),q:publico(l),orden})}
  for(const r of hoy)M.anotar(E,r)});
 return {E,filas,fechas}};

const softmax=u=>{const m=Math.max(...u),e=u.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s)};
function resolver(A,b){const n=b.length;for(let i=0;i<n;i++){for(let k=i+1;k<n;k++){const f=A[k][i]/A[i][i];for(let j=i;j<n;j++)A[k][j]-=f*A[i][j];b[k]-=f*b[i]}}
 const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=b[i];for(let j=i+1;j<n;j++)s-=A[i][j]*x[j];x[i]=s/A[i][i]}return x}

// tipo: 'publico' | 'basico' | 'historial' | 'mixto'
const vec=(tipo,f)=>f.q.map((q,i)=>tipo==='publico'?[Math.log(q)]:tipo==='mixto'?[Math.log(q),...f.X[i]]:tipo==='basico'?f.X[i].slice(0,BASICAS):f.X[i]);
const PRIOR={publico:[1,.5],basico:[0,8],historial:[0,8],mixto:[0,30]};
M.ajustar=function(filas,tipo){
 if(!filas.length)return tipo==='publico'?[1]:tipo==='mixto'?[1,...M.NOMBRES.map(()=>0)]:M.NOMBRES.slice(0,tipo==='basico'?BASICAS:undefined).map(()=>0);
 const datos=filas.map(f=>({x:vec(tipo,f),orden:f.orden})),d=datos[0].x[0].length;
 const b0=Array(d).fill(0),lam=Array(d).fill(PRIOR[tipo][1]);
 if(tipo==='publico'||tipo==='mixto'){b0[0]=1;lam[0]=.5}
 let b=b0.slice();
 const objetivo=c=>{let v=0;for(let k=0;k<d;k++)v-=lam[k]*(c[k]-b0[k])**2/2;
  for(const {x,orden} of datos){let quedan=x.map((_,i)=>i);
   for(let h=0;h<3;h++){const g=orden[h];if(g<0||quedan.length<2)break;
    const p=softmax(quedan.map(i=>x[i].reduce((a,z,k)=>a+z*c[k],0)));v+=[1,.6,.4][h]*Math.log(p[quedan.indexOf(g)]+1e-12);quedan=quedan.filter(i=>i!==g)}}
  return v};
 for(let it=0;it<30;it++){
  const G=b.map((v,k)=>-lam[k]*(v-b0[k])),H=b.map((_,i)=>b.map((_,j)=>i===j?lam[i]+1e-9:0));
  for(const {x,orden} of datos){let quedan=x.map((_,i)=>i);
   for(let h=0;h<3;h++){const g=orden[h];if(g<0||quedan.length<2)break;const w=[1,.6,.4][h];
    const p=softmax(quedan.map(i=>x[i].reduce((a,z,k)=>a+z*b[k],0))),m=Array(d).fill(0);
    quedan.forEach((i,n)=>{for(let k=0;k<d;k++)m[k]+=p[n]*x[i][k]});
    for(let k=0;k<d;k++)G[k]+=w*(x[g][k]-m[k]);
    quedan.forEach((i,n)=>{for(let k=0;k<d;k++){const a=w*p[n]*(x[i][k]-m[k]);for(let l=0;l<d;l++)H[k][l]+=a*(x[i][l]-m[l])}});
    quedan=quedan.filter(i=>i!==g)}}
  const paso=resolver(H,G),ahora=objetivo(b);let t=1,c;
  do{c=b.map((v,k)=>v+t*paso[k]);t/=2}while(objetivo(c)<ahora&&t>1e-4);
  if(objetivo(c)<ahora)break;
  const cambio=Math.max(...c.map((v,k)=>Math.abs(v-b[k])));b=c;if(cambio<1e-6)break}
 return b};

M.prob=(beta,tipo,f)=>softmax(vec(tipo,f).map(x=>x.reduce((a,z,k)=>a+z*beta[k],0)));

// Exponente para el 2º y 3º puesto: corrige que el favorito llegue 2º menos de lo que dice Harville
M.lambdas=function(filas,beta,tipo){
 return [1,2].map(h=>{let mejor=.8,v=-Infinity;
  for(let l=.4;l<=1.201;l+=.05){let s=0;for(const f of filas){if(f.orden[h]<0)continue;
    const p=M.prob(beta,tipo,f).map(y=>y**l);let den=p.reduce((a,b)=>a+b,0);for(let k=0;k<h;k++)den-=p[f.orden[k]];
    s+=Math.log(p[f.orden[h]]/den+1e-12)}
   if(s>v){v=s;mejor=l}}
  return filas.length>=50?mejor:[.8,.65][h-1]})};

// Probabilidad de 1º, 2º y 3º de cada participante
M.posiciones=function(p,l){
 const n=p.length,a=p.map(y=>y**l[0]),b=p.map(y=>y**l[1]),A=a.reduce((x,y)=>x+y,0),B=b.reduce((x,y)=>x+y,0);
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
  for(let k=1;k<=ac[r].length&&coste*k*2<=max*2&&coste*k<=max;k++)f(r+1,coste*k,prob*ac[r][k-1],[...ks,k])})(0,1,1,[]);
 if(!best)return null;
 return {prob:best.prob,coste:best.coste,
  gan:best.ks.map((k,r)=>ord[r].slice(0,k)),primero:o.slice(0,best.a),segundo:o.slice(0,best.b)}};

function azar(s){return()=>(s=(s*16807)%2147483647)/2147483647}

// Prueba hacia delante: cada jornada se pronostica solo con las anteriores
M.validar=function(carreras,presupuesto){
 const {filas,fechas}=M.preparar(carreras),quema=Math.min(12,Math.floor(fechas.length*.2));
 const utiles=filas.filter(f=>f.dia>=quema),ds=[...new Set(utiles.map(f=>f.dia))];
 if(utiles.length<80||ds.length<15)return null;
 const prueba=ds.slice(Math.floor(ds.length*.6)),tipos=['publico','basico','historial','mixto'];
 const R={n:0,desde:fechas[prueba[0]],hasta:fechas[prueba[prueba.length-1]],jornadas:0,azar:0},dif={basico:[],historial:[],mixto:[]},amp=[];
 for(const t of tipos)R[t]={ll:0,ac:0,q:0};
 for(const d of prueba){
  const antes=utiles.filter(f=>f.dia<d),hoy=utiles.filter(f=>f.dia===d),P={};
  for(const t of tipos){const beta=M.ajustar(antes,t),lam=M.lambdas(antes,beta,t);P[t]={lam,p:hoy.map(f=>M.prob(beta,t,f))}}
  hoy.forEach((f,i)=>{const g=f.orden[0],ll={};R.n++;R.azar+=Math.log(f.q.length);
   for(const t of tipos){const p=P[t].p[i];ll[t]=-Math.log(p[g]+1e-12);R[t].ll+=ll[t];R[t].ac+=p[g]>=Math.max(...p)-1e-12?1:0}
   dif.basico.push(ll.publico-ll.basico);amp.push(ll.basico-ll.historial);dif.historial.push(ll.publico-ll.historial);dif.mixto.push(ll.publico-ll.mixto)});
  if(hoy.length>=5&&hoy.slice(0,5).every(f=>f.orden[1]>=0)){R.jornadas++;
   for(const t of tipos){const c=M.quintuple(P[t].p.slice(0,5),P[t].lam,presupuesto);if(!c)continue;
    if(hoy.slice(0,4).every((f,i)=>c.gan[i].includes(f.orden[0]))&&c.primero.includes(hoy[4].orden[0])&&c.segundo.includes(hoy[4].orden[1]))R[t].q++}}}
 R.azar/=R.n;for(const t of tipos){R[t].ll/=R.n;R[t].ac/=R.n}
 // Intervalo del 95 % de la mejora frente al público (remuestreo)
 const z=azar(12345);
 const intervalo=v=>{const m=[];for(let k=0;k<2000;k++){let s=0;for(let i=0;i<v.length;i++)s+=v[Math.floor(z()*v.length)];m.push(s/v.length)}
  m.sort((a,b)=>a-b);return [m[50],m[1949]]};
 for(const t of ['basico','historial','mixto'])R[t].mejora=intervalo(dif[t]);
 R.ampliado=intervalo(amp); // ampliado frente a la primera versión
 return R};

// Modelos entrenados con todo el historial, para pronosticar
M.entrenar=function(carreras){
 const {E,filas,fechas}=M.preparar(carreras),quema=Math.min(12,Math.floor(fechas.length*.2)),u=filas.filter(f=>f.dia>=quema);
 const mod={E,n:u.length};for(const t of ['historial','mixto']){const beta=M.ajustar(u,t);mod[t]={beta,lam:M.lambdas(u,beta,t)}}
 return mod};

// Pronóstico de una carrera del programa. Usa las cuotas solo si están todas
M.pronosticar=function(mod,r){
 const l=r.c.filter(x=>!x.fuera);if(l.length<2)return null;
 const conCuotas=l.every(x=>x.div>1),t=conCuotas?'mixto':'historial';
 const p=M.prob(mod[t].beta,t,{X:M.variables(mod.E,r,l),q:publico(l)});
 return {lista:l,tipo:t,lam:mod[t].lam,p,pos:M.posiciones(p,mod[t].lam),previas:l.map(x=>(mod.E.cab[nom(x.caballo)]||{}).n||0)}};
M.nom=nom;
})(typeof module!=='undefined'?module.exports:(window.Modelo={}));
