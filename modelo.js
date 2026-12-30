// Modelo de Quíntuple Plus, versión 3. Todo se calcula en el teléfono.
// Logit condicional (Plackett-Luce hasta el 3º). Cada carrera se describe solo con lo sabido ANTES de su jornada.
(function(M){
M.VERSION=32; // 3.2
const nom=s=>String(s||'').replace(/\(\s*(?:[\d.,]+|[a-z])\s*\)/g,'').replace(/\.\s+/g,'.').replace(/\s+/g,' ').trim().toUpperCase();
// Jinetes: fuera todo lo que va entre paréntesis, como «( 55.50 )» o «( G .BLANCA)»
const nomJ=s=>nom(String(s||'').replace(/\([^)]*\)/g,' '));
const num=s=>parseFloat(String(s||'').replace(',','.'))||0;
const metros=s=>parseInt(String(s||'').replace(/[^\d]/g,''))||0;
const diaN=f=>Date.UTC(+f.slice(0,4),f.slice(4,6)-1,+f.slice(6))/864e5;
const suma=v=>v.reduce((a,b)=>a+b,0),med=v=>v.length?suma(v)/v.length:0;
const acabo=p=>p>0&&p<93;
// Participantes reales: se quitan los retirados (sin puesto y sin dividendo)
const corren=r=>r.c.filter(x=>acabo(x.pos)||x.div>0);

// Kilos asignados y reales. En los resultados, «57,00-55,00»; en el programa, el real va junto al jinete: «J.ZAMBUDIO ( 55.50 )»
const kilos=x=>{const v=String(x.peso||'').split('-').map(num).filter(k=>k>30),j=String(x.jin||'').match(/\(\s*(\d{2}(?:[.,]\d+)?)\s*\)/);
 return v.length?[v[0],v[1]||(j?num(j[1]):v[0])]:[0,0]};
// Cuerpos respecto al caballo anterior: «1 1/4 C», «CUELLO», «LEJOS»…
const cuerpos=s=>{s=String(s||'').toUpperCase().trim();if(!s)return null;
 if(/LEJOS|DIST/.test(s))return 20;if(/EMPATE/.test(s))return 0;if(/NARIZ|HOCICO/.test(s))return .05;
 if(/C(ORTA|\.)\s*CABEZA/.test(s))return .1;if(/CABEZA/.test(s))return .2;if(/CUELLO/.test(s))return .3;
 let m=s.match(/^(\d+)\s*\/\s*(\d+)/);if(m)return m[1]/m[2]; // «3/4 C»
 m=s.match(/^(\d+)(?:[.,](\d+))?(?:\s+(\d+)\s*\/\s*(\d+))?/); // «2 C», «2,5 C», «2 1/4 C»
 return m?+m[1]+(m[2]?+('0.'+m[2]):0)+(m[3]?m[3]/m[4]:0):null};
// Tiempo del ganador en segundos: «1'49"65»
const segundos=s=>{const m=String(s||'').match(/(?:(\d+)\s*['’′:]\s*)?(\d{1,2})\s*(?:["”″.,:]|'')\s*(\d{1,2})/);return m?+(m[1]||0)*60+ +m[2]+ +('0.'+m[3]):0};
const crono=r=>{const t=segundos(r.Tiempo),d=metros(r.Distancia);return t&&d&&d/t>11&&d/t<20?t:0};
Object.assign(M,{nom,nomJ,kilos,cuerpos,segundos,crono});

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
 'Descanso':['ldes','fresco','largo','nrec','exper']};
const V3=Object.values(M.GRUPOS).flat();
// Las 19 de la versión 2, para comparar
const V2='tg tt forma2 reg2 deb largo cerca jg jt pg pt peso edad elo cniv pista cdist pareja cjin'.split(' ');
const TODAS=[...new Set([...V3,...V2])],IX=l=>l.map(k=>TODAS.indexOf(k));

// Ajustes, elegidos con carreras reales de otros hipódromos
const H=300,HJ=365,HM=365,RHO=.8,KAPPA=.5,TOPE=40,LAM=100;
const tasa=(e,n,b,k)=>(e+k*b)/(n+k)-b,media=(v,k)=>(suma(v)+.5*k)/(v.length+k)-.5;
const ficha=(t,k)=>{let f=t.get(k);if(!f)t.set(k,f={n:0,g:0,t:0,u:[],d:[],r:[],obs:[],par:{},jk:'',prop:'',elo:1500,a:0,b:0,kg:0,ult:0,W:0,G:0,T:0,S:0,Q:0,L:0,dn:0});return f};
const cae=(f,T,h)=>f.dn?2**((f.dn-T)/h):0; // lo antiguo pesa menos

// Últimas actuaciones del programa, p. ej. [03,04,95]: sirven si el caballo no está en el historial
const programa=s=>(String(s||'').match(/\d+/g)||[]).map(v=>acabo(+v)?Math.max(0,1-(v-1)/8):0);

M.estado=()=>({cab:new Map(),jin:new Map(),prep:new Map(),prop:new Map(),R:[],base:{},pista:{}});

// Variables de cada participante (l) de la carrera r
M.variables=function(E,r,l){
 const T=diaN(r.fecha),dist=metros(r.Distancia),sup=r.Pista||'',hand=/H[ÁA]ND/i.test(r.premio||'');
 const C=l.map(x=>ficha(E.cab,nom(x.caballo))),K=l.map(kilos),edades=l.map(x=>parseInt(x.edad)||0).filter(Boolean);
 const pm=med(K.map(k=>k[0]).filter(Boolean)),em=med(edades),elom=med(C.map(c=>c.elo));
 return l.map((x,i)=>{const c=C[i],jk=nomJ(x.jin),j=ficha(E.jin,jk),p=ficha(E.prep,nom(x.prep)),pr=ficha(E.prop,x.prop?nom(x.prop):c.prop);
  const ed=parseInt(x.edad)||em,[kg,kr]=K[i],fc=cae(c,T,H),fj=cae(j,T,HJ),fp=cae(p,T,HJ),fo=cae(pr,T,HJ),ult=c.n?[]:programa(x.ult);
  const cerca=c.d.filter(v=>Math.abs(v[0]-dist)<=200).map(v=>v[1]),pista=sup?c.d.filter(v=>v[2]===sup).map(v=>v[1]):[],antes=c.d.length?c.d[c.d.length-1][0]:0;
  // marcas de sus carreras, en milésimas de tiempo mejor (+) o peor (−) que lo normal
  const marcas=c.obs.filter(q=>q.y!==null).map(q=>({v:q.r.I-q.y,r:q.r}));let sw=0,sv=0;
  for(const q of marcas){const w=2**((q.r.T-T)/H)*Math.exp(-Math.abs(q.r.dist-dist)/400)*(q.r.sup===sup?1:.4);sw+=w;sv+=w*(q.v-c.a)}
  const nm=marcas.length,no=c.obs.length,desc=c.n?T-c.ult:0;
  const otro=c.jk&&c.jk!==jk?ficha(E.jin,c.jk):null,podJ=(f,k)=>tasa(f.T*k,f.W*k,.3,15);
  const v={
   valor:c.a,ultv:nm?marcas[nm-1].v-c.a:0,mejv:nm?Math.max(...marcas.slice(-4).map(q=>q.v))-c.a:0,sinv:nm?0:1,
   dt:tasa(c.T*fc,c.W*fc,.33,3),ds:ult.length?media(ult,2):(c.S*fc+1)/(c.W*fc+2)-.5,forma:media(ult.length?ult.slice(0,3):c.u,2),elo:(c.elo-elom)/100,cniv:c.r.length?(med(c.r)-elom)/100:0,
   merc:c.b,mercu:no?c.obs[no-1].lq-c.obs[no-1].r.J-c.b:0,
   djt:podJ(j,fj),djg:tasa(j.G*fj,j.W*fj,.1,15),jm:j.L*fj/(j.W*fj+8),jex:(j.G-j.Q)*fj/(j.Q*fj+4),pareja:media(c.par[jk]||[],3),cjin:otro?1:0,jdif:otro?podJ(j,fj)-podJ(otro,cae(otro,T,HJ)):0,
   dpt:tasa(p.T*fp,p.W*fp,.3,15),dpg:tasa(p.G*fp,p.W*fp,.1,15),pm:p.L*fp/(p.W*fp+8),pex:(p.G-p.Q)*fp/(p.Q*fp+4),dprt:tasa(pr.T*fo,pr.W*fo,.3,10),prm:pr.L*fo/(pr.W*fo+4),
   peso:kg?(kg-pm)/4:0,pesoh:hand&&kg?(kg-pm)/4:0,desca:kg-kr,ckgm:c.kg&&kr?kr-c.kg:0,
   edad:ed-em,joven:Math.min(ed,4),viejo:Math.max(ed-6,0),
   valorC:sv/(sw+1.5),cerca:media(cerca,3),pista:media(pista,3),cdist:antes&&dist?Math.abs(dist-antes)/400:0,
   ldes:c.n?Math.log(Math.max(desc,5)/30):0,fresco:c.n&&desc<=12?1:0,largo:c.n&&desc>90?1:0,nrec:c.obs.filter(q=>T-q.r.T<=90).length,exper:Math.log(1+c.n),
   // solo versión 2
   tg:tasa(c.g,c.n,.11,5),tt:tasa(c.t,c.n,.33,5),forma2:media(ult.length?ult.slice(-3):c.u,2),reg2:media(ult.length?ult:c.d.map(z=>z[1]),3),deb:c.n||ult.length?0:1,
   jg:tasa(j.g,j.n,.11,20),jt:tasa(j.t,j.n,.33,20),pg:tasa(p.g,p.n,.11,20),pt:tasa(p.t,p.n,.33,20)};
  return Float64Array.from(TODAS,k=>v[k])})};

// Probabilidad del público a partir del dividendo
const publico=l=>{const v=l.map(x=>x.div>0?1/x.div:.01),s=suma(v);return v.map(y=>y/s)};

// Incorpora una carrera ya corrida al historial
M.anotar=function(E,r){
 const l=corren(r),n=l.length;if(n<2)return;
 const T=diaN(r.fecha),dist=metros(r.Distancia),sup=r.Pista||'',q=publico(l),t=crono(r);
 const C=l.map(x=>ficha(E.cab,nom(x.caballo))),nivel=med(C.map(c=>c.elo)),puesto=l.map(x=>acabo(x.pos)?x.pos:n+1);
 const delta=C.map((c,i)=>{let d=0;C.forEach((g,j)=>{if(i!==j)d+=(puesto[i]<puesto[j]?1:puesto[i]>puesto[j]?0:.5)-1/(1+10**((g.elo-c.elo)/400))});return 32*d/(n-1)});
 // tiempo de cada uno = el del ganador más los cuerpos acumulados (un cuerpo, 2,4 m), con tope para los que se dejan ir
 const y=Array(n).fill(null);let ac=0;
 l.map((_,i)=>i).filter(i=>acabo(l[i].pos)).sort((a,b)=>l[a].pos-l[b].pos).forEach((i,z)=>{if(z){const c=cuerpos(l[i].dist);ac+=c===null?1:c}
  const kr=kilos(l[i])[1];if(dist)y[i]=TOPE*(1-Math.exp(-2400*ac/dist/TOPE))-KAPPA*(kr?kr-57:0)});
 const R={T,dist,sup,ok:!!t,z:t?1000*Math.log(t):0,sd:sup+dist,ds:sup+r.fecha,obs:[],I:0,J:0,M:0};E.R.push(R);
 l.forEach((x,i)=>{const s=acabo(x.pos)?Math.max(0,1-(x.pos-1)/(n-1)):0,g=x.pos===1?1:0,t3=acabo(x.pos)&&x.pos<=3?1:0,c=C[i],jk=nomJ(x.jin),kr=kilos(x)[1];
  if(x.prop)c.prop=nom(x.prop);
  for(const [f,h] of [[c,H],[ficha(E.jin,jk),HJ],[ficha(E.prep,nom(x.prep)),HJ],[ficha(E.prop,c.prop),HJ]]){const k=cae(f,T,h);
   f.n++;f.g+=g;f.t+=t3;f.W=f.W*k+1;f.G=f.G*k+g;f.T=f.T*k+t3;f.S=f.S*k+s;f.Q=f.Q*k+q[i];f.L=f.L*k+Math.log(q[i]*n);f.dn=T}
  const o={r:R,c,y:y[i],lq:Math.log(q[i])};R.obs.push(o);c.obs.push(o);
  c.elo+=delta[i];c.ult=T;c.u=[...c.u,s].slice(-3);c.d.push([dist,s,sup]);c.r=[...c.r,nivel].slice(-3);if(kr)c.kg=c.kg?c.kg*.6+kr*.4:kr;
  c.jk=jk;(c.par[jk]=c.par[jk]||[]).push(s)})};

// Marcas de velocidad. Reparte cada tiempo entre: lo normal en esa distancia y superficie, lo rápida que
// estaba la pista ese día, el ritmo de esa carrera y el valor de cada caballo. Se repite hasta que cuadra.
M.marcas=function(E,T,vueltas){const {R,base,pista}=E;
 for(let it=0;it<vueltas;it++){
  const A={},S={},V={};
  for(const r of R){let s=0,n=0,m=0;for(const q of r.obs){if(q.y!==null){s+=q.y+q.c.a;n++}m+=q.lq-q.c.b}
   r.M=n?s/n:0;r.J=m/r.obs.length;
   if(r.ok){const a=A[r.sd]=A[r.sd]||{s:0,n:0,x:Math.log(r.dist),sup:r.sup};a.s+=r.z+r.M-(pista[r.ds]||0);a.n++}}
  // la curva tiempo-distancia de cada superficie apoya a las distancias con pocas carreras
  for(const k in A){const a=A[k],y=a.s/a.n,g=S[a.sup]=S[a.sup]||{n:0,x:0,y:0,xx:0,xy:0};g.n+=a.n;g.x+=a.n*a.x;g.y+=a.n*y;g.xx+=a.n*a.x*a.x;g.xy+=a.n*a.x*y}
  for(const k in S){const g=S[k];g.mx=g.x/g.n;g.my=g.y/g.n;g.b=(g.xy-g.n*g.mx*g.my+550)/(g.xx-g.n*g.mx*g.mx+.5)}
  for(const k in A){const a=A[k],g=S[a.sup];base[k]=(a.s+2*(g.my+g.b*(a.x-g.mx)))/(a.n+2)}
  for(const r of R)if(r.ok){const v=V[r.ds]=V[r.ds]||{s:0,n:0};v.s+=r.z+r.M-base[r.sd];v.n++}
  // cuánto cambia la pista de un día a otro frente a lo que varían las carreras de un mismo día
  let d=0,nd=0,e2=0,ne=0;for(const r of R)if(r.ok){const e=r.z+r.M-base[r.sd],v=V[r.ds];e2+=e*e;ne++;if(v.n>1){d+=(e-v.s/v.n)**2;nd+=1-1/v.n}}
  const sp=nd?d/nd:1,kv=nd>20?Math.min(4,Math.max(.1,sp/Math.max(e2/ne-sp,sp/4))):1;
  for(const k in V)pista[k]=V[k].s/(V[k].n+kv);
  for(const r of R)r.I=r.ok?r.M-(1-RHO)*(r.z+r.M-base[r.sd]-pista[r.ds]):r.M;
  for(const c of E.cab.values()){let s=0,w=0,m=0,wm=0;
   for(const q of c.obs){if(q.y!==null){const k=2**((q.r.T-T)/H);s+=k*(q.r.I-q.y);w+=k}const k=2**((q.r.T-T)/HM);m+=k*(q.lq-q.r.J);wm+=k}
   c.a=s/(w+1.5);c.b=m/(wm+1.5)}}};

// Recorre el historial en orden. Con filas=false solo deja el estado final (más rápido, si el modelo ya está ajustado)
M.preparar=function(carreras,filas=true){
 const E=M.estado(),F=[],porDia={};for(const r of carreras)(porDia[r.fecha]=porDia[r.fecha]||[]).push(r);
 const fechas=Object.keys(porDia).sort();
 fechas.forEach((f,dia)=>{const hoy=porDia[f].sort((a,b)=>a.id-b.id);
  if(filas)for(const r of hoy){const l=corren(r),orden=[1,2,3].map(p=>l.findIndex(x=>x.pos===p));
   if(l.length>1&&l.length<31&&orden[0]>=0)F.push({dia,fecha:f,X:M.variables(E,r,l),q:publico(l),orden,con:l.map(x=>x.div>0),S:suma(l.map(x=>x.div>0?1/x.div:0))})}
  for(const r of hoy)M.anotar(E,r);
  if(filas)M.marcas(E,diaN(f),3)});
 if(fechas.length)M.marcas(E,diaN(fechas[fechas.length-1]),filas?15:60);
 return {E,filas:F,fechas}};

const softmax=u=>{const m=Math.max(...u),e=u.map(v=>Math.exp(v-m)),s=suma(e);return e.map(v=>v/s)};
// Cuánto varía cada variable dentro de una carrera: pone todas en la misma escala
function escala(filas,cols){const s=cols.map(()=>0);let n=0;
 for(const f of filas){const m=f.X.length;cols.forEach((c,k)=>{let a=0,b=0;for(const x of f.X){a+=x[c];b+=x[c]*x[c]}s[k]+=b-a*a/m});n+=m-1}
 return s.map(v=>{const d=Math.sqrt(Math.max(v,0)/n);return d>1e-6?d:1})}
const matriz=(f,cols,esc)=>{const d=cols.length,Z=new Float64Array(f.X.length*d);f.X.forEach((x,i)=>{for(let k=0;k<d;k++)Z[i*d+k]=x[cols[k]]/esc[k]});return {n:f.X.length,Z,orden:f.orden}};
// Ajuste por Newton. Cada puesto cuenta: 1º entero, 2º 0,6 y 3º 0,4. b0 y lam: valor de partida y cuánto cuesta alejarse de él.
// desc: el 2º y el 3º se deciden más por azar que el 1º; sin ese descuento se infla a los caballos con pocas opciones
const DESC=[1,.8,.65];
function ajustar(dat,b0,lam,ini,desc=DESC){
 const d=b0.length,u=new Float64Array(32),p=new Float64Array(32),m=new Float64Array(d),G=new Float64Array(d),He=new Float64Array(d*d);
 const pasada=(c,der)=>{let v=0;if(der)He.fill(0);
  for(let k=0;k<d;k++){const z=c[k]-b0[k];v-=lam[k]*z*z/2;if(der){G[k]=-lam[k]*z;He[k*d+k]=lam[k]+1e-9}}
  for(const {n,Z,orden} of dat){for(let i=0;i<n;i++){let s=0;for(let k=0,z=i*d;k<d;k++)s+=Z[z+k]*c[k];u[i]=s}
   let fuera=0;for(let h=0;h<3;h++){const g=orden[h];if(g<0||n-h<2)break;
    const e=desc[h];let mx=-Infinity,s=0;for(let i=0;i<n;i++)if(!(fuera>>>i&1)&&u[i]>mx)mx=u[i];
    for(let i=0;i<n;i++){p[i]=fuera>>>i&1?0:Math.exp(e*(u[i]-mx));s+=p[i]}
    const w=[1,.6,.4][h];v+=w*Math.log(p[g]/s+1e-12);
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
  if(!c)break;const cambio=Math.max(...c.map((v,k)=>Math.abs(v-b[k])));b=c;if(cambio<1e-4)break}
 return b}
const puntos=(X,cols,esc,b)=>{const u=X.map(x=>{let s=0;for(let k=0;k<cols.length;k++)s+=x[cols[k]]/esc[k]*b[k];return s}),m=med(u);return u.map(v=>v-m)};

// Ajusta por tramos y predice cada tramo con el modelo de antes de ese tramo: así nada se predice habiéndolo visto
const cortes=(filas,desde,n)=>{const ds=[...new Set(filas.map(f=>f.dia))].filter(d=>d>=desde),c=[...new Set(Array.from({length:n},(_,t)=>ds[Math.floor(t*ds.length/n)]))];return c.map((a,i)=>[a,i+1<c.length?c[i+1]:Infinity])};
function porTramos(filas,cols,desde,tramos,lam,normal=true){
 const U=new Map();let ini=null;
 for(const [a,z] of cortes(filas,desde,tramos)){const tr=filas.filter(f=>f.dia<a);if(!tr.length)continue;
  const esc=normal?escala(tr,cols):cols.map(()=>1);ini=ajustar(tr.map(f=>matriz(f,cols,esc)),cols.map(()=>0),cols.map(()=>lam),ini,normal?DESC:[1,1,1]);
  for(const f of filas)if(f.dia>=a&&f.dia<z)U.set(f,puntos(f.X,cols,esc,ini))}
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

// Prueba hacia delante: el último 40 % de las jornadas se pronostica solo con las anteriores
M.validar=async function(carreras,presupuesto,avisa=()=>{}){
 const nuevos=['Velocidad','Cuotas anteriores','Edad en curva','Peso real y cambio de kilos','Más valor a lo reciente'],pasos=4+nuevos.length;let paso=0;
 const respira=async()=>{avisa(++paso,pasos);await new Promise(r=>setTimeout(r,20))};
 await respira();
 const {filas,fechas}=M.preparar(carreras),quema=quemar(fechas),ut=filas.filter(f=>f.dia>=quema),ds=[...new Set(ut.map(f=>f.dia))];
 if(ut.length<80||ds.length<15)return null;
 const ini=ds[Math.floor(ds.length*.6)],test=ut.filter(f=>f.dia>=ini),cols=IX(V3),TR=8;
 const R={n:test.length,desde:fechas[ini],hasta:fechas[ds[ds.length-1]],jornadas:0,azar:med(test.map(f=>Math.log(f.q.length)))};
 await respira();const U2=porTramos(ut,IX(V2),ini,TR,8,false);
 await respira();const U3=porTramos(ut,cols,ini,TR,LAM);
 await respira();const Ua=porTramos(ut.filter(f=>f.dia<ini),cols,ds[Math.floor(ds.length*.25)],6,LAM); // pronósticos anteriores, para la segunda etapa
 // en cada tramo, cuánto fiarse de la nota y de las cuotas se decide con los pronósticos anteriores a ese tramo
 const previos=[...Ua],P={publico:[],antes:[],historial:[],mixto:[]},Gs=new Map(),Ls=new Map();
 for(const [a,z] of cortes(ut,ini,TR)){const g=mezclar(previos),lam={},hoy=test.filter(f=>f.dia>=a&&f.dia<z);
  for(const t of ['publico','historial','mixto'])lam[t]=lambdas(previos.map(([f,u])=>[f,probs[t](f,u,g)]));lam.antes=lam.historial;
  for(const f of hoy){const u=U3.get(f);Gs.set(f,g);Ls.set(f,lam);P.publico.push(probs.publico(f));P.antes.push(softmax(U2.get(f)));P.historial.push(probs.historial(f,u,g));P.mixto.push(probs.mixto(f,u,g))}
  for(const f of hoy)previos.push([f,U3.get(f)])}
 const fallo=(ps,i)=>-Math.log(ps[i][test[i].orden[0]]+1e-12);
 for(const t in P){const e=test.map((_,i)=>fallo(P[t],i));R[t]={ll:med(e),ac:med(P[t].map((p,i)=>p[test[i].orden[0]]>=Math.max(...p)-1e-12?1:0)),q:0,e}}
 // Quíntuples acertadas con el presupuesto elegido
 const dia={};test.forEach((f,i)=>(dia[f.dia]=dia[f.dia]||[]).push(i));
 for(const d in dia){const h=dia[d].slice(0,5);if(h.length<5||h.some(i=>test[i].orden[1]<0))continue;R.jornadas++;
  for(const t in P){const c=M.quintuple(h.map(i=>P[t][i]),Ls.get(test[h[4]])[t],presupuesto);
   if(c&&h.slice(0,4).every((i,k)=>c.gan[k].includes(test[i].orden[0]))&&c.primero.includes(test[h[4]].orden[0])&&c.segundo.includes(test[h[4]].orden[1]))R[t].q++}}
 // Intervalo del 95 % de una diferencia (remuestreo)
 const z=azar(12345),intervalo=(a,b)=>{const v=a.map((x,i)=>x-b[i]),m=[];for(let k=0;k<2000;k++){let s=0;for(let i=0;i<v.length;i++)s+=v[Math.floor(z()*v.length)];m.push(s/v.length)}m.sort((x,y)=>x-y);return [m[50],m[1949]]};
 R.antes.mejora=intervalo(R.publico.e,R.antes.e);R.historial.mejora=intervalo(R.publico.e,R.historial.e);R.mixto.mejora=intervalo(R.publico.e,R.mixto.e);R.nueva=intervalo(R.antes.e,R.historial.e);
 // Qué aporta cada novedad: cuánto empeora el modelo si se quita
 R.aporta=[];const cambia={'Edad en curva':['joven','viejo'],'Peso real y cambio de kilos':['pesoh','desca','ckgm']},viejas={dt:'tt',ds:'reg2',djt:'jt',djg:'jg',dpt:'pt',dpg:'pg'};
 for(const n of nuevos){await respira();
  const c=n==='Más valor a lo reciente'?V3.map(k=>viejas[k]||k):V3.filter(k=>!(cambia[n]||M.GRUPOS[n]).includes(k)),u=porTramos(ut,IX(c),ini,TR,LAM);
  const e=test.map(f=>-Math.log(probs.historial(f,u.get(f),Gs.get(f))[f.orden[0]]+1e-12));R.aporta.push({n,dif:med(e)-R.historial.ll,ic:intervalo(e,R.historial.e)})}
 R.dinero=M.dinero(test,test.map(f=>U3.get(f)),test.map(f=>Gs.get(f)));
 for(const t in P)delete R[t].e;
 return R};

// Ajusta el modelo con todo el historial. Devuelve solo números, para poder guardarlo y no repetirlo al abrir
M.aprender=function(carreras){
 const {filas,fechas}=M.preparar(carreras),ut=filas.filter(f=>f.dia>=quemar(fechas)),cols=IX(V3);if(!ut.length)return null;
 const esc=escala(ut,cols),ds=[...new Set(ut.map(f=>f.dia))];
 const pares=[...porTramos(ut,cols,ds[Math.floor(ds.length*.25)],8,LAM)],g=mezclar(pares);
 const beta=ajustar(ut.map(f=>matriz(f,cols,esc)),cols.map(()=>0),cols.map(()=>LAM));
 let s=0,n=0;for(const f of ut){for(const v of puntos(f.X,cols,esc,beta))s+=v*v;n+=f.X.length-1}
 return {v:M.VERSION,clave:M.clave(carreras),esc:[...esc],beta:[...beta],...g,sd:Math.sqrt(s/n)||1,n:ut.length,
  lam:{historial:lambdas(pares.map(([f,u])=>[f,probs.historial(f,u,g)])),mixto:lambdas(pares.map(([f,u])=>[f,probs.mixto(f,u,g)]))}}};
M.clave=c=>{let s=0;for(const r of c)s=(s*31+(+r.id)*7+ +r.fecha+r.c.length)%1000000007;return M.VERSION+'-'+c.length+'-'+s};
M.entrenar=function(carreras,guardado){
 const a=guardado&&guardado.clave===M.clave(carreras)?guardado:M.aprender(carreras);
 return a&&{...a,ajuste:a,E:M.preparar(carreras,false).E}};

// Pronóstico y nota de una carrera del programa. Usa las cuotas solo si están todas
M.pronosticar=function(mod,r){
 const l=r.c.filter(x=>!x.fuera);if(l.length<2)return null;
 const t=l.every(x=>x.div>1)?'mixto':'historial',X=M.variables(mod.E,r,l),cols=IX(V3),u=puntos(X,cols,mod.esc,mod.beta);
 const p=probs[t]({q:publico(l)},u,mod);
 // Nota: 50 es un participante medio de su carrera y 12 puntos, una desviación típica. Los grupos suman la diferencia
 const f=12/mod.sd,G=Object.keys(M.GRUPOS),parte=G.map(g=>{const c=M.GRUPOS[g].map(k=>V3.indexOf(k)),v=X.map(x=>suma(c.map(k=>x[cols[k]]/mod.esc[k]*mod.beta[k]))),m=med(v);return v.map(y=>f*(y-m))});
 const notas=l.map((_,i)=>{const e=parte.map(v=>v[i]),b=e.map(Math.floor),t=Math.round(50+suma(e));
  // se redondea de forma que las partes sumen justo la nota
  e.map((v,k)=>[v-b[k],k]).sort((x,y)=>y[0]-x[0]).slice(0,Math.max(0,t-50-suma(b))).forEach(([,k])=>b[k]++);
  return {nota:Math.min(99,Math.max(1,t)),partes:G.map((g,k)=>[g,b[k]])}});
 return {lista:l,tipo:t,lam:mod.lam[t],p,notas,pos:M.posiciones(p,mod.lam[t]),previas:l.map(x=>(mod.E.cab.get(nom(x.caballo))||{}).n||0)}};
})(typeof module!=='undefined'?module.exports:(window.Modelo={}));
