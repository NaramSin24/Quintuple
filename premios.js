// Nota de premios de la Quíntuple Plus (Loterías y Apuestas del Estado): recaudación, acertantes y premio por apuesta
(function(P){
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const num=s=>parseFloat(s.replace(/\./g,'').replace(',','.'));
P.leer=function(t){
 if(!/Qu[ií]ntuple\s*Plus/i.test(t)||!/recaudaci/i.test(t))return null;
 const d=t.match(/d[ií]a\s+(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})/i),m=d&&MES.indexOf(d[2].toLowerCase());if(!d||m<0)return null;
 const r=t.match(/([\d.]+,\d{2})\s*\.\s*-\s*euros/i)||t.match(/recaudaci[^0-9]{0,80}([\d.]+,\d{2})/i);
 const u=[1,2,3,4].map(k=>{const f=t.match(new RegExp(k+'\\s*ª\\s*\\(\\s*[45]\\s*Caballos[^)]*\\)\\s*(\\d[\\d.]*)\\s+(BOTE|PLUSBOTE|[\\d.]+,\\d{2})'));
  if(!f)return null;const n=+f[1].replace(/\./g,'');return [n,/BOTE/.test(f[2])?(n?0:null):num(f[2])]}); // con acertantes y «bote»: no se pagó
 if(u.every(x=>!x))return null;
 return {f:d[3]+String(m+1).padStart(2,'0')+d[1].padStart(2,'0'),rec:r?num(r[1]):0,u}};
// El texto del PDF, línea a línea
P.texto=async function(datos,pdfjs){
 const tarea=pdfjs.getDocument({data:datos,isEvalSupported:false});
 try{const doc=await tarea.promise;if(doc.numPages>4)return '';const L=[];
  for(let n=1;n<=doc.numPages;n++){const it=(await (await doc.getPage(n)).getTextContent()).items.filter(x=>x.str.trim()).map(x=>({s:x.str,x:x.transform[4],y:x.transform[5]})).sort((a,b)=>b.y-a.y);
   let fila=[],y=null;const cierra=()=>{if(fila.length)L.push(fila.sort((a,b)=>a.x-b.x).map(x=>x.s).join(' '))};
   for(const x of it){if(y===null||Math.abs(y-x.y)>3){cierra();fila=[];y=x.y}fila.push(x)}cierra()}
  return L.join('\n')}finally{await tarea.destroy()}};
})(typeof module!=='undefined'?module.exports:(window.Premios={}));
