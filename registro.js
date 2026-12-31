// Marcador: lo que decía la app antes de cada carrera, comparado después con lo que pasó.
// Un pronóstico se puede rehacer hasta la hora de salida; después ya no se toca.
(function(R){
const dos=n=>String(n).padStart(2,'0');
R.fecha=a=>''+a.getFullYear()+dos(a.getMonth()+1)+dos(a.getDate());
// Cuotas escritas o pegadas de una vez, en orden de número. Devuelve un aviso si no cuadran
R.cuotas=function(c,texto){
 const t=(String(texto).match(/\d+(?:[.,]\d+)?/g)||[]).map(v=>parseFloat(v.replace(',','.')));
 const todos=c.map((x,i)=>i).sort((a,b)=>parseInt(c[a].num)-parseInt(c[b].num)),corren=todos.filter(i=>!c[i].fuera);
 if(!t.length){for(const x of c)x.div=0;return ''}
 for(const l of [corren,todos]){
  // número y cuota intercalados, como al copiar el texto de una foto
  if(t.length===2*l.length&&l.every((i,k)=>t[2*k]===parseInt(c[i].num))){l.forEach((i,k)=>c[i].div=t[2*k+1]);return ''}
  if(t.length===l.length){l.forEach((i,k)=>c[i].div=t[k]);return ''}}
 return `Has escrito ${t.length} cuotas y corren ${corren.length} caballos. Sepáralas con espacios.`};
// Caballos en los que el modelo ve ventaja con las cuotas escritas (posiciones dentro del pronóstico)
R.ventaja=function(p,cuotas){const u=unidad(cuotas);return u?p.map((v,k)=>k).filter(k=>p[k]*cuotas[k]*u>1):[]};
// Sin hora conocida, el pronóstico se cierra a las 10:00 de su día
R.abierta=(r,a)=>{const h=R.fecha(a);if(r.fecha!==h)return r.fecha>h;const [q,m]=(r.Hora||'10:00').split(':');return a.getHours()*60+a.getMinutes()<q*60+ +m};
R.nuevo=()=>({c:[],q:[],p:{}});
// Parte de la recaudación que va a cada categoría (normas de la Quíntuple Plus): 1ª pleno, 2ª los 5 ganadores,
// 3ª 4 ganadores y el 2º de la 5ª, 4ª 4 ganadores
R.PARTE=[.24,.07,.07,.07];
// Las apuestas sencillas que salen de una combinación y en qué categoría cae cada una: devuelve cuántas hay en cada una.
// carreras: las 5 del historial. Si un caballo no corre, su número pasa al anterior (norma 10.2)
R.categorias=function(M,q,carreras){
 const k=s=>M.nomC(s),C=q.car.map((c,i)=>{const x=carreras[i],corre=new Set(M.corren(x).map(z=>k(z.cab))),num=new Map(),de=new Map();
  for(const [n,nom] of c.all||c.cab.map((nom,j)=>[j+1,nom])){num.set(k(nom),+n);de.set(+n,k(nom))}
  const max=Math.max(...de.keys()),p=v=>new Set(x.c.filter(z=>z.pos===v).map(z=>k(z.cab)));
  // veta: número que ya está marcado como pareja en la 5ª y hay que saltar
  const vale=(n,veta)=>{for(let t=0,m=n;t<=max;t++,m=m>1?m-1:max)if(corre.has(de.get(m))&&!(m!==n&&m===veta))return m;return n};
  return {de,num,vale,gana:p(1),seg:p(2)}});
 if(C[4].gana.size>1)C[4].seg=C[4].gana; // empate en la 5ª: valen de ganador y segundo en cualquier orden
 const n=nombre=>q.car.map((_,i)=>C[i].num.get(k(nombre))),res=[0,0,0,0];
 const A=q.gan.map((l,i)=>l.map(nom=>C[i].num.get(k(nom)))),P=q.pri.map(nom=>C[4].num.get(k(nom))),S=q.seg.map(nom=>C[4].num.get(k(nom)));
 (function sigue(i,aciertos){
  if(i<4){for(const h of A[i])sigue(i+1,aciertos+(C[i].gana.has(C[i].de.get(C[i].vale(h)))?1:0));return}
  for(const w0 of P)for(const s0 of S){if(w0===s0)continue;const w=C[4].vale(w0,s0),z=C[4].vale(s0,w);
   const g=aciertos+(C[4].gana.has(C[4].de.get(w))?1:0),dos=C[4].seg.has(C[4].de.get(z));
   if(g===5)res[dos?0:1]++;else if(g===4)res[dos?2:3]++}})(0,0);
 return res};
// Lo que habría cobrado: premios = {rec, u:[[acertantes, premio por apuesta|null] × 4]}. null si falta algún premio
R.cobro=function(mias,premios){
 let t=0;for(let i=0;i<4;i++){if(!mias[i])continue;const [n,u]=(premios&&premios.u&&premios.u[i])||[];
  if(n===0){if(!premios.rec)return null;t+=R.PARTE[i]*premios.rec} // nadie acertó: el fondo habría sido tuyo (sin contar el bote)
  else if(u===null||u===undefined)return null;
  else t+=mias[i]*(n?u*n/(n+mias[i]):u)} // tus boletos habrían repartido con los demás
 return Math.round(t*100)/100};
const forma=(f,d,nombres)=>({f,d,c:nombres.map(cab=>({cab}))});
const nombres=e=>e.c.map(z=>z[1]);
// Busca en el historial la misma carrera, mirando solo ese día y los de al lado
const buscador=(M,D,vale=()=>true)=>{const por=new Map();for(const x of Object.values(D)){const t=M.diaN(x.f);if(!por.has(t))por.set(t,[]);por.get(t).push(x)}
 return b=>{const t=M.diaN(b.f);for(const d of [0,-1,1]){const x=(por.get(t+d)||[]).find(x=>vale(x)&&M.misma(x,b));if(x)return x}}};
const igual=(a,b)=>JSON.stringify({...a,ts:0,res:0})===JSON.stringify({...b,ts:0,res:0});

// jornadas: listas de carreras del programa. Devuelve cuántas anotaciones han cambiado
R.registrar=function(M,REG,jornadas,D,mod,ahora,pre,modo){
 const corrida=buscador(M,D);let cambios=0;
 for(const J of jornadas){const marcadas=J.some(r=>r.q!==undefined),sel=[];let h='';
  J.forEach((r,i)=>{const nr=M.normal(r),b=forma(r.fecha,nr.d,r.c.map(c=>c.caballo));h=nr.h;
   const x=R.abierta(r,ahora)&&!corrida(b)?M.pronosticar(mod,nr):null;
   if(marcadas?r.q:i<5)sel.push({r,x,d:nr.d});
   if(!x)return;
   const nueva={f:r.fecha,h:nr.h,n:i+1,d:nr.d,hora:r.Hora||'',ts:+ahora,tipo:x.tipo,exp:x.expertos?1:0,
    c:x.ix.map((j,k)=>[String(r.c[j].num),r.c[j].caballo,Math.round(x.p[k]*1e4)/1e4,r.c[j].div||0]).sort((a,b)=>b[2]-a[2])};
   const k=REG.c.findIndex(e=>e.f===r.fecha&&M.misma(forma(e.f,e.d,nombres(e)),b));
   if(k>=0)nueva.n=REG.c[k].n;
   if(k<0){REG.c.push(nueva);cambios++}else if(!igual(REG.c[k],nueva)){REG.c[k]=nueva;cambios++}});
  // La Quíntuple se apuesta antes de la primera de sus cinco carreras
  if(sel.length!==5||!sel.every(o=>o.x))continue;
  const c=M.quintuple(sel.map(o=>o.x.p),sel[4].x.lam,pre,modo);if(!c)continue;
  const nom=(o,i)=>o.r.c[o.x.ix[i]].caballo,f=sel[0].r.fecha;
  const nueva={f,h,ts:+ahora,coste:c.coste,modo:modo||'pleno',car:sel.map(o=>({d:o.d,cab:o.x.ix.map(j=>o.r.c[j].caballo),all:o.r.c.map(c=>[parseInt(c.num),c.caballo])})),
   gan:c.gan.map((l,k)=>l.map(i=>nom(sel[k],i))),pri:c.primero.map(i=>nom(sel[4],i)),seg:c.segundo.map(i=>nom(sel[4],i))};
  const k=REG.q.findIndex(q=>q.f===f&&q.h===h);
  if(k<0){REG.q.push(nueva);cambios++}else if(!igual(REG.q[k],nueva)){REG.q[k]=nueva;cambios++}}
 return cambios};

// Dividendo por cada euro. La web del hipódromo lo publica por 2 € desde 2026: se nota porque los inversos suman muy poco.
// Devuelve 0 si faltan dividendos para saberlo
const unidad=v=>{const d=v.filter(x=>x>0);if(!d.length||d.length<.8*v.length)return 0;return d.reduce((s,x)=>s+1/x,0)<.8?.5:1};

R.resultado=function(M,e,x){
 const l=M.corren(x),por=new Map(l.map(c=>[M.nomC(c.cab),c])),u=unidad(l.map(c=>c.div));
 const gana=l.filter(c=>c.pos===1),paga=u&&gana.every(c=>c.div>0);
 // 1 € a ganador: lo que se cobra, o null si no hay dividendos
 const cobro=c=>!paga?null:c.pos===1?Math.round(c.div*u*100)/100:0;
 // el primero del pronóstico que de verdad corrió (saber quién se retira no es saber quién gana)
 const orden=e.c.filter(z=>por.has(M.nomC(z[1]))),mio=orden.length?por.get(M.nomC(orden[0][1])):null;
 const fav=l.filter(c=>c.div>0).sort((a,b)=>a.div-b.div)[0];
 // donde veía ventaja: solo si las cuotas se escribieron antes de correr
 const uc=unidad(e.c.map(z=>z[3])),vent=e.tipo==='mixto'&&uc&&paga?orden.filter(z=>z[2]*z[3]*uc>1).map(z=>cobro(por.get(M.nomC(z[1])))):[];
 return {gana:gana.map(c=>c.cab),mio:mio&&{cab:orden[0][1],pos:mio.pos,cobro:cobro(mio)},fav:fav?{ac:fav.pos===1?1:0,cobro:cobro(fav)}:null,
  top3:orden.slice(0,3).some(z=>por.get(M.nomC(z[1])).pos===1)?1:0,vn:vent.length,vc:Math.round(vent.reduce((s,v)=>s+v,0)*100)/100}};

R.liquidar=function(M,REG,D){
 const busca=buscador(M,D,x=>x.c.some(c=>c.pos===1));let cambios=0;
 const halla=(f,d,n)=>busca(forma(f,d,n));
 const pon=(e,res)=>{if(JSON.stringify(e.res)!==JSON.stringify(res)){e.res=res;cambios++}};
 for(const e of REG.c){const x=halla(e.f,e.d,nombres(e));if(x)pon(e,R.resultado(M,e,x))}
 for(const q of REG.q){const x=q.car.map(c=>halla(q.f,c.d,c.cab));if(!x.every(Boolean))continue;
  const n=R.categorias(M,q,x);pon(q,{ac:n[0]?1:0,n})}
 return cambios};

R.resumen=function(REG){
 const s={n:0,mio:0,fav:0,top3:0,din:0,cm:0,cf:0,vn:0,vc:0,qn:0,qa:0,qe:0,qcat:[0,0,0,0],qd:0,qde:0,qc:0};
 for(const {res} of REG.c){if(!res||!res.mio||!res.fav)continue;s.n++;s.mio+=res.mio.pos===1?1:0;s.fav+=res.fav.ac;s.top3+=res.top3;
  if(res.mio.cobro!==null&&res.fav.cobro!==null){s.din++;s.cm+=res.mio.cobro;s.cf+=res.fav.cobro}
  s.vn+=res.vn;s.vc+=res.vc}
 for(const q of REG.q)if(q.res){s.qn++;s.qa+=q.res.ac;s.qe+=q.coste;const n=q.res.n||[0,0,0,0];n.forEach((v,i)=>s.qcat[i]+=v);
  const c=R.cobro(n,(REG.p||{})[q.f]);if(c!==null){s.qd++;s.qde+=q.coste;s.qc+=c}}
 return s};
})(typeof module!=='undefined'?module.exports:(window.Registro={}));
