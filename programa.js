// Lee el «programa de mano» en PDF de lascarreras.com: participantes, pesos, cajones y últimas carreras de cada caballo
(function(M){
const llano=s=>s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const MES={ENE:1,FEB:2,MAR:3,ABR:4,MAY:5,JUN:6,JUL:7,AGO:8,SEP:9,OCT:10,NOV:11,DIC:12},SUP={HI:'H',FI:'F',AR:'A'},HIP={HZ:'Z',DH:'D',SS:'S',PI:'P',SL:'L'};

// ---- La distancia solo viene en el dibujo de la pista: se leen sus números
// Rejilla de 8x12 (de 0 a 9) y ancho/alto de cada dígito en la letra del dibujo
const CIFRAS={0:['003786100598797119810794495002966930018889300079983000797930017869300196298004951797499102699820',0.69],1:['001699999999999967649999000059990000899900009999000099990000999900009999000099990000999900005897',0.345],2:['025786202986799214100496000003970000039700000694000029910004982000499400049940007997444487798777',0.633],3:['158997305876789213101596000004960000179300589830004679820000149700000288110004887755689447999740',0.63],4:['000245400013664000266640004746400276275005822960286029606842497289999999333349730000296000002960',0.697],5:['289999932887666229611110396000003986652037777993122125970000038800000289110005877755689347999730',0.627],6:['000044800047984002992000089200002994443049997993499002988920007949200069398000970898499401699950',0.7],7:['999999996777779811111595000018920000497000017940000398100006950000288200005960000179300002870000',0.622],8:['027998200795498249400494494004952972089206999960089899728930069799000299992002987993289405899840',0.667],9:['029999202996499289300595990002999900019999700499499679990469679600000694000049810349990009986100',0.69]};
function cifras(im){const k=im.data.length/(im.width*im.height),W=im.width,H=im.height,m=(x,y)=>{const i=(y*W+x)*k,r=im.data[i],b=im.data[i+2];return r-b>25&&r>90&&r<215?1:0};
 const y0=Math.round(H*.27),y1=Math.round(H*.73),x0=Math.round(W*.16),x1=Math.round(W*.86);const out=[];let x=x0;
 while(x<x1){let a=0;for(let y=y0;y<y1;y++)a+=m(x,y);if(!a){x++;continue}
  let z=x;for(;z<x1;z++){let c=0;for(let y=y0;y<y1;y++)c+=m(z,y);if(!c)break}
  let t=y1,b=y0;for(let y=y0;y<y1;y++)for(let q=x;q<z;q++)if(m(q,y)){t=Math.min(t,y);b=Math.max(b,y+1)}
  const w=z-x,h=b-t;if(h>=H*.15&&h<=H*.23&&w>=5&&w<=h*.95){const g=[];
   for(let i=0;i<12;i++)for(let j=0;j<8;j++){const ya=t+Math.floor(i*h/12),yb=Math.max(ya+1,t+Math.floor((i+1)*h/12)),xa=x+Math.floor(j*w/8),xb=Math.max(xa+1,x+Math.floor((j+1)*w/8));let s=0;for(let y=ya;y<yb;y++)for(let q=xa;q<xb;q++)s+=m(q,y);g.push(9*s/((yb-ya)*(xb-xa)))}
   out.push(Object.fromEntries(Object.entries(CIFRAS).map(([c,[p,r]])=>[c,g.reduce((s,v,i)=>s+Math.abs(v-p[i]),0)/864+.6*Math.abs(w/h-r)])))}
  x=z}
 return out}
// De las distancias posibles, la que mejor cuadra con lo dibujado. Es segura si saca ventaja a la segunda
const TODAS=Array.from({length:49},(_,i)=>String(800+50*i));
function distancia(v,conocidas){if(v.length<3||v.length>4)return null;
 const orden=l=>l.map(String).filter(t=>t.length===v.length).map(t=>[[...t].reduce((s,c,i)=>s+v[i][c],0),t]).sort((a,b)=>a[0]-b[0]);
 const a=orden(TODAS),b=orden(conocidas||[]),x=b.length&&b[0][0]-a[0][0]<.12?b:a;if(!x.length)return null;
 return {n:+x[0][1],seguro:x[0][0]/v.length<.2&&(x.length<2||x[1][0]-x[0][0]>.06)}}
// Hipódromo, por el color de su logotipo
function logo(im){const k=im.data.length/(im.width*im.height);let c=0,am=0,ve=0,n=0;for(let i=0;i<im.data.length;i+=k*7){const r=im.data[i],g=im.data[i+1],b=im.data[i+2];n++;if(Math.max(r,g,b)-Math.min(r,g,b)>60)c++;if(r>200&&g>150&&b<120)am++;if(g>r+25&&g>b)ve++}
 return c/n<.01?'Z':am/n>.03?'D':ve/n>.05?'S':'?'}

const orden=(a,b)=>b.y-a.y||a.x-b.x,texto=v=>v.sort(orden).map(i=>i.s).join(' ').replace(/\s+/g,' ').trim();
const dias=(a,m,d)=>Date.UTC(a,m-1,d)/864e5;
// Un participante. Las alturas van respecto a su mantilla (z), en una franja de 70 puntos o menos si son muchos
function caballo(z,I,M,corre){const k=M.indexOf(z),q=M[k+1]||M[k-1],e=q?Math.min(1,Math.abs(z.y-q.y)/70):1;
 const B=I.filter(i=>i.y<=z.y+25*e&&i.y>z.y-37*e).map(i=>({...i,v:(i.y-z.y)/e})),en=(x0,x1,h0,h1)=>B.filter(i=>i.x>=x0&&i.x<x1&&i.h>=h0&&i.h<h1).sort(orden);
 const nombre=texto(en(110,212,8,11)),j=en(212,296,5.2,8),datos=en(110,212,3.5,5.5).map(i=>i.s),edad=datos.find(s=>/años/.test(s))||'';if(!nombre)return null;
 // de arriba abajo: jinete (a veces en dos líneas), kilos «57 kg» o «57 kg (56) kg» (asignado y real) y preparador
 const kg=j.filter(i=>/\d ?\)? ?kg/.test(i.s)).sort((a,b)=>a.x-b.x).map(i=>i.s).join(' ').match(/\d+(?:[.,]\d+)?/g)||[],gente=(a,b)=>texto(j.filter(i=>i.h>6.4&&i.v<a&&i.v>b&&!/\bkg\b/.test(i.s)));
 // últimas carreras: la fecha viene sin año y van de la más reciente a la más antigua
 const ant=[];let antes=corre;for(const f of B.filter(i=>i.x>296&&i.x<322&&/^\d{1,2} [A-Za-z]{3}$/.test(i.s)).sort(orden)){
  const F=B.filter(i=>Math.abs(i.y-f.y)<1.5),v=(a,b)=>(F.find(i=>i.x>=a&&i.x<b)||{s:''}).s,[d,m]=f.s.split(' '),me=MES[llano(m)],l=v(370,405).match(/(\d+)\/(\d+)/);if(!me||!l)continue;
  let a=new Date(corre*864e5).getUTCFullYear(),T=dias(a,me,+d);while(T>=antes)T=dias(--a,me,+d);antes=T;
  const h=v(355,372);ant.push({T,d:parseInt(v(321,340))||0,h:HIP[h]||h,s:SUP[v(405,424)]||'',pos:+l[1],n:+l[2],kg:parseFloat(v(526,541).replace(',','.'))||0,div:parseFloat(v(564,600).replace(',','.'))||0})}
 const caj=B.find(i=>/^\d+$/.test(i.s)&&i.x>70&&i.x<100&&i.h>8&&i.h<12);
 return {num:z.s,caballo:nombre,edad:parseInt(edad)||'',sexo:(edad.split(' - ')[2]||'').trim(),padres:datos.find(s=>/ Y /.test(s))||'',peso:kg.slice(0,2).join('-'),jin:gente(25,-6),prep:gente(-14,-37),prop:texto(en(10,75,4.5,6)).replace(/^G\.? ?BLANCA\s+/,''),cajon:caj?caj.s:'',ult:'',div:0,ant}}
async function pagina(p,OPS,conocidas,previa){
 const t=await p.getTextContent(),I=t.items.map(i=>({s:i.str.trim(),x:i.transform[4],y:i.transform[5],h:i.height||Math.abs(i.transform[3])})).filter(i=>i.s);
 const n=I.find(i=>i.h>30&&i.x<60&&/^\d+ª$/.test(i.s)),f=I.find(i=>/^\d\d-\d\d-\d\d$/.test(i.s)&&i.x<80);
 // cada participante ocupa una franja; su referencia es el número de mantilla
 const M=I.filter(i=>/^\d+$/.test(i.s)&&i.x>70&&i.x<100&&i.h>12&&i.y<740).sort(orden);if(!M.length||!(n&&f)&&!previa)return null;
 const fecha=f?f.s.replace(/(..)-(..)-(..)/,'20$3$2$1'):previa.fecha,corre=dias(+fecha.slice(0,4),+fecha.slice(4,6),+fecha.slice(6));
 // si la hoja no lleva cabecera, sigue la carrera anterior
 if(!n||!f)return {id:previa.id,fecha,c:M.map(z=>caballo(z,I,M,corre)).filter(c=>c&&c.peso&&c.jin)};
 const hora=I.find(i=>/^\d{1,2}:\d\d$/.test(i.s)&&i.x<140),pista=(I.find(i=>/PISTA DE/.test(i.s))||{s:''}).s;
 const r={id:'P'+fecha+'-'+parseInt(n.s),fecha,n:parseInt(n.s),premio:texto(I.filter(i=>i.y>760&&Math.abs(i.x-n.x)>60&&i.x<420&&i.h>11&&i.h<15&&!/^\d{1,2}:\d\d$/.test(i.s))),Hora:hora?hora.s:'',Pista:/FIBRA/.test(pista)?'F':/HIERBA/.test(pista)?'H':/ARENA/.test(pista)?'A':'',Distancia:'',hip:'?',pdf:1,c:[]};
 // dibujos: logotipo del hipódromo (209x208) y pista con la distancia (430x160)
 let v=[];const ops=await p.getOperatorList();for(let i=0;i<ops.fnArray.length;i++){if(ops.fnArray[i]!==OPS.paintImageXObject)continue;const [k,w,h]=ops.argsArray[i],pide=()=>new Promise(ok=>p.objs.get(k,ok));
  if(w===430&&h===160)v=cifras(await pide());else if(w===209&&h===208)r.hip=logo(await pide())}
 const dd=distancia(v,conocidas&&conocidas(r.hip,r.Pista));if(dd){r.Distancia=String(dd.n);r.dudosa=!dd.seguro}
 r.c=M.map(z=>caballo(z,I,M,corre)).filter(Boolean);return r}
// Devuelve las carreras del programa. pdfjs: la biblioteca que abre el PDF. conocidas(hip,pista): distancias que se corren allí
M.leerPrograma=async function(datos,pdfjs,conocidas){
 const doc=await pdfjs.getDocument({data:datos,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,verbosity:0}).promise,out=[];
 for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i),r=await pagina(p,pdfjs.OPS,conocidas,out[out.length-1]);p.cleanup();if(!r)continue;
  const u=out.find(x=>x.id===r.id);if(u)u.c.push(...r.c.filter(c=>!u.c.some(z=>z.num===c.num)));else out.push(r)}
 if(doc.destroy)doc.destroy();
 return out};
Object.assign(M,{cifras,distancia,logo});
})(typeof module!=='undefined'?module.exports:(window.Programa={}));
