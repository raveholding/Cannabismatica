/* GENERADO con AlmacenRAVE/tools/control/armar.py: no editar a mano. */
/* Control de caja de Vincular Business para sistemas con caja propia (ONG y taller). Fuente: AlmacenRAVE/tools/control/control.js (no editar la copia).
   · Registra lo que se quita de una operación, lo que se borra sin cobrar y lo que quedó cargado al cerrar el sistema (en la auditoría de cada sistema).
   · Conteo a ciegas para quien no puede cerrar la caja. · Resumen por persona y pérdidas del mes para quien dirige.
   crear(ad): lineas()→[{k,n,q,u,v}] · hechas()→n · pausadas()→n · log(accion,detalle) · leer()→[{ts,user,a,d}] · quien() · gest() · ok() · plata(c) · centavos(t)
              caja()→{id,n}|null · esperado(id,ts)→{ef,tj,tr} · perdidas(a,b)→[[motivo,veces,centavos]] · clave,btn,pri,inp,vars,toast,que */
(function(){
if(window.VBControl)return;
function crear(ad){
const d=document,DIA=864e5,esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AC={q:'Control: producto quitado',m:'Control: cantidad bajada',s:'Control: sin cobrar',c:'Control: corregida y cobrada',p:'Control: sistema cerrado con productos',d:'Control: pausa descartada',mt:'Control: motivo',n1:'Control: primer conteo',n:'Control: caja contada'};
const n3=q=>Number(q||0).toLocaleString('es-AR',{maximumFractionDigits:3});
const it=l=>n3(l.q)+(l.u?' '+l.u:'')+' × '+l.n,sum=L=>L.reduce((a,l)=>a+l.v,0);
let T=null,ant=[],h0=0,p0=0,quien='',TAB='';try{TAB=sessionStorage.getItem('vbc.t')||Math.random().toString(36).slice(2,9);sessionStorage.setItem('vbc.t',TAB);}catch(e){TAB='x';}
const PK='vbc.op.'+ad.clave+'.',nuevo=()=>({id:'T-'+Math.random().toString(36).slice(2,8).toUpperCase(),q:0,b:new Map()});
const anota=(a,txt,v)=>ad.log(a,T.id+' · '+String(txt).slice(0,220)+' · '+ad.plata(v));
function guarda(L){try{const k=PK+TAB;if(!L.length){localStorage.removeItem(k);return;}localStorage.setItem(k,JSON.stringify({id:T.id,u:ad.quien(),ts:Date.now(),t:L.map(it).join(', ').slice(0,200),v:sum(L)}));}catch(e){}}
function perdidos(ini){try{for(let i=localStorage.length-1;i>=0;i--){const kk=localStorage.key(i)||'',j=kk.indexOf(PK);if(j<0)continue;const k=kk.slice(j),mio=k===PK+TAB;if(mio&&!ini)continue;let o=null;try{o=JSON.parse(localStorage.getItem(k));}catch(e){}if(!o){localStorage.removeItem(k);continue;}if(!mio&&Date.now()-o.ts<90000)continue;localStorage.removeItem(k);ad.log(AC.p,o.id+' · '+o.t+' (atendía '+o.u+') · '+ad.plata(+o.v||0));}}catch(e){}}
let ini=1,vez=0;
function mira(){if(!ad.ok()){return;}const q=ad.quien();const L=ad.lineas(),h=ad.hechas(),p=ad.pausadas();
 if(ini){ini=0;perdidos(true);h0=h;p0=p;}else if(++vez%40===0)perdidos(false);
 if(quien!==q){quien=q;}
 if(!T&&L.length)T=nuevo();if(!T){h0=h;p0=p;return;}
 const cobro=h>h0,pausa=p>p0,viejas=ant,cl=new Set(L.map(l=>l.k)),faltan=viejas.filter(l=>!cl.has(l.k));
 if(!L.length){if(cobro){if(T.q)anota(AC.c,'operación cobrada',0);}else if(!pausa&&faltan.length)anota(viejas.length===1&&T.q?AC.q:AC.s,faltan.map(it).join(', '),sum(faltan));T=null;}
 else{if(!cobro&&!pausa)faltan.forEach(l=>{T.q=1;anota(AC.q,it(l),l.v);});
  L.forEach(l=>{const b=T.b.get(l.k);if(!b||l.q>=b.q){T.b.set(l.k,{q:l.q,v:l.v,n:0});return;}if(++b.n>=5){const dq=Math.round((b.q-l.q)*1000)/1000;T.q=1;anota(AC.m,n3(dq)+(l.u?' '+l.u:'')+' × '+l.n,Math.round(b.v*dq/b.q));T.b.set(l.k,{q:l.q,v:l.v,n:0});}});}
 ant=L;h0=h;p0=p;guarda(L);}
setInterval(()=>{try{mira();}catch(e){}},700);
/* ---------- lectura ---------- */
const RX=/^(T-\w+) · ([\s\S]*) · (-?\$ ?[\d.,]+)$/;
function datos(a,b){const K={},U={},pg=new Set(),us=n=>U[n]||(U[n]={n,s:0,sv:0,c:0});const E=ad.leer();if(T)pg.add(T.id);E.forEach(e=>{if(e.a===AC.c){const m=RX.exec(e.d);if(m)pg.add(m[1]);}});
 E.forEach(e=>{if(e.ts<a||e.ts>=(b||Infinity)||![AC.q,AC.m,AC.s,AC.p,AC.d].includes(e.a))return;const m=RX.exec(e.d);if(!m)return;let u=e.user,t=m[2];const w=/ \(atendía (.*)\)$/.exec(t);if(w){u=w[1];t=t.slice(0,w.index);}const k=K[m[1]]||(K[m[1]]={u,ts:e.ts,p:{},b:null,a:''});k.ts=Math.max(k.ts,e.ts);const v=ad.centavos(m[3].replace('$',''))||0;
  if(e.a===AC.q||e.a===AC.m){const n=t.slice(t.indexOf('× ')+2);if(!k.p[n]||v>k.p[n][1])k.p[n]=[t,v];k.a=k.a||e.a;}else{k.b=[t,v];k.a=e.a;}});
 const mot=k=>{const m=E.find(e=>e.a===AC.mt&&e.user===k.u&&k.ts-e.ts>-3000&&k.ts-e.ts<15000);return m?m.d.split(' · ')[0]:''};
 const sin=[];Object.entries(K).forEach(([id,k])=>{const P=Object.entries(k.p).filter(([n])=>!(k.b&&k.b[0].includes(n))).map(x=>x[1]);if(k.b)P.unshift(k.b);k.q=P.map(x=>x[0]);k.v=P.reduce((x,y)=>x+y[1],0);k.mot=mot(k);const u=us(k.u);if(pg.has(id))u.c++;else{u.s++;u.sv+=k.v;sin.push(k);}});
 return{U:Object.values(U).sort((x,y)=>y.sv-x.sv),sin:sin.sort((x,y)=>y.ts-x.ts)};}
const COMO={[AC.q]:'quitó los productos',[AC.m]:'bajó cantidades',[AC.s]:'borró todo',[AC.p]:'se cerró el sistema',[AC.d]:'descartó una pausa'};
const hoy0=n=>{const x=new Date();x.setHours(0,0,0,0);return x.getTime()-(n-1)*DIA;},fh=t=>new Date(t).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const CX=/^(\S+) · efectivo (\$ ?[\d.,]+)(?: · tarjetas (\$ ?[\d.,]+))?(?: · transferencias (\$ ?[\d.,]+))?( · segundo conteo)?(?: · «([^»]*)»)?$/;
function conteos(dias){return ad.leer().filter(e=>e.a===AC.n&&e.ts>Date.now()-dias*DIA).map(e=>{const m=CX.exec(e.d);if(!m)return null;const c=x=>x?ad.centavos(x.replace('$','')):null;return{ts:e.ts,u:e.user,id:m[1],ef:c(m[2]),tj:c(m[3]),tr:c(m[4]),n:m[5]?2:1,no:m[6]||'',es:ad.esperado?ad.esperado(m[1],e.ts):null};}).filter(Boolean).sort((a,b)=>b.ts-a.ts);}
/* ---------- ventana ---------- */
const st=d.createElement('style');st.textContent=`.vbctrl{${ad.vars};position:fixed;inset:0;z-index:${ad.z||900};background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:14px}.vbctrl>div{background:var(--cF);color:var(--cT);border:1px solid var(--cL);border-radius:18px;width:min(900px,100%);max-height:calc(100dvh - 28px);overflow:auto;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,.35)}.vbc.vc-ch>div{width:min(460px,100%)}
.vbctrl h2{margin:0;font-size:1.2rem;flex:1}.vbctrl h3{font-size:1rem;margin:1.1rem 0 .5rem}.vbctrl .vc-f1{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.vbctrl .vc-tb{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0}.vbctrl .vc-tb button{all:unset;box-sizing:border-box;padding:9px 14px;min-height:40px;border:1px solid var(--cL);border-radius:10px;font-weight:700;font-size:.92rem;cursor:pointer}.vbctrl .vc-tb button[aria-pressed=true]{background:var(--cS);border-color:var(--cA)}.vbctrl .vc-tb button:focus-visible{outline:3px solid var(--cA)}
.vbctrl table{width:100%;border-collapse:collapse;font-size:.92rem}.vbctrl td,.vbctrl th{padding:9px 8px;border-bottom:1px solid var(--cL);text-align:left;vertical-align:top}.vbctrl .vc-r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.vbctrl .vc-w{overflow-x:auto}.vbctrl .vc-mal{color:#c62828;font-weight:800}html[data-theme=dark] .vbctrl .vc-mal,html[data-tema=oscuro] .vbctrl .vc-mal{color:#ff8a80}.vbctrl .vc-no{opacity:.8;font-size:.88rem;line-height:1.45}.vbctrl .vc-tot{font-size:1.7rem;font-weight:800}
.vbctrl .vc-bi{display:grid;grid-template-columns:auto 6.2rem 1fr;gap:7px 12px;align-items:center}.vbctrl .vc-bi label{margin:0;font-weight:700}.vbctrl .vc-bi input{text-align:center}.vbctrl input{box-sizing:border-box;font-size:16px}.vbctrl .vc-ca{display:block;margin-top:12px;font-weight:600}.vbctrl .vc-ca input{width:100%;margin-top:5px}
@media(max-width:640px){.vbctrl{padding:0;align-items:flex-end}.vbctrl>div{border-radius:18px 18px 0 0;max-height:94dvh;padding:16px}.vbctrl .vc-mv thead{display:none}.vbctrl .vc-mv tr{display:block;border-bottom:1px solid var(--cL);padding:9px 0}.vbctrl .vc-mv td{display:flex;justify-content:space-between;gap:14px;border:0;padding:3px 0;text-align:right;white-space:normal}.vbctrl .vc-mv td::before{content:attr(data-l);opacity:.75;text-align:left}}@media print{.vbctrl{display:none!important}}`;d.head.appendChild(st);
let w=null;function cierra(){if(w){w.remove();w=null;}}
function ventana(c,html){cierra();w=d.createElement('div');w.className='vbctrl '+(c||'');w.innerHTML='<div role="dialog" aria-modal="true" aria-label="Control de caja">'+html+'</div>';d.body.appendChild(w);const x=w.querySelector('[data-x]');if(x)x.onclick=cierra;w.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cierra();}else e.stopPropagation();});return w;}
const V={t:'res',d:7,m:0};
function abre(t){if(!ad.gest()||!ad.ok())return;if(t)V.t=t;const cab='<div class="vc-f1"><h2>🔎 Control de caja</h2><button type="button" class="'+ad.btn+'" data-x aria-label="Cerrar">✕</button></div><div class="vc-tb">'+[['res','Operaciones'],ad.esperado&&['con','Conteos'],['per','Pérdidas del mes']].filter(Boolean).map(([k,n])=>`<button type="button" data-t="${k}" aria-pressed="${V.t===k}">${n}</button>`).join('')+'</div>';let h='';
 const td=(l,x,c)=>`<td data-l="${l}" class="${c||''}">${x}</td>`,tb=(H,F)=>`<div class="vc-w"><table class="vc-mv"><thead><tr>${H.map(x=>`<th class="${x[1]||''}">${x[0]}</th>`).join('')}</tr></thead><tbody>${F.map(f=>'<tr>'+f.map((x,i)=>td(H[i][0],x,H[i][1])).join('')+'</tr>').join('')}</tbody></table></div>`;
 if(V.t==='res'){const D=datos(hoy0(V.d));h='<div class="vc-tb">'+[[1,'Hoy'],[7,'7 días'],[30,'30 días']].map(([k,n])=>`<button type="button" data-d="${k}" aria-pressed="${V.d===k}">${n}</button>`).join('')+'</div><h3>Por persona</h3>'+(D.U.length?tb([['Quién'],['Sin cobrar','vc-r'],['Importe','vc-r'],['Corregidas','vc-r']],D.U.map(u=>[esc(u.n),u.s?`<span class="vc-mal">${u.s}</span>`:'0',ad.plata(u.sv),u.c])):'<p>No hay productos quitados ni operaciones sin terminar.</p>')+(D.sin.length?`<h3>${esc(ad.que)} sin terminar</h3>`+tb([['Cuándo'],['Quién'],['Productos'],['Qué pasó'],['Importe','vc-r']],D.sin.slice(0,60).map(k=>[fh(k.ts),esc(k.u),esc(k.q.join(', ')),(COMO[k.a]||'')+(k.mot?'<br><b>'+esc(k.mot)+'</b>':''),ad.plata(k.v)])):'')+'<p class="vc-no">Una operación sin terminar no prueba nada por sí sola: la persona puede haberse arrepentido. Mirá si se repite siempre con el mismo usuario.</p>';}
 else if(V.t==='con'){const C=conteos(30),df=(c,e)=>c==null?'sin cargar':c===e?'coincide':`<span class="${c<e?'vc-mal':''}">${c<e?'faltan ':'sobran '}${ad.plata(Math.abs(c-e))}</span>`;h=C.length?C.slice(0,20).map(c=>`<h3>${esc(c.id)} · contó ${esc(c.u)} · ${fh(c.ts)}</h3>`+(c.no?`<p class="vc-no">«${esc(c.no)}»</p>`:'')+(c.es?tb([['Medio'],['Contó','vc-r'],['Debía haber','vc-r'],['Diferencia','vc-r']],[['Efectivo',c.ef,c.es.ef],['Tarjetas',c.tj,c.es.tj],['Transferencias',c.tr,c.es.tr]].map(x=>[x[0],x[1]==null?'—':ad.plata(x[1]),ad.plata(x[2]),df(x[1],x[2])])):`<p>Efectivo contado: <b>${ad.plata(c.ef)}</b></p>`)).join('')+'<p class="vc-no">Es lo que contó cada persona sin ver lo esperado. El cierre se hace como siempre, en Arqueo y cierre.</p>':'<p>Todavía nadie contó la caja a ciegas. Quien no puede cerrarla ve el botón «Contar la caja».</p>';}
 else{const n=new Date(),a=new Date(n.getFullYear(),n.getMonth()-V.m,1).getTime(),b=new Date(n.getFullYear(),n.getMonth()-V.m+1,1).getTime(),P=ad.perdidas(a,b),t=P.reduce((x,y)=>x+(y[2]||0),0),D=datos(a,b);h='<div class="vc-tb">'+[[0,'Este mes'],[1,'Mes pasado']].map(([k,x])=>`<button type="button" data-m="${k}" aria-pressed="${V.m===k}">${x}</button>`).join('')+`</div><div class="vc-tot ${t?'vc-mal':''}">${ad.plata(t)}</div>`+tb([['Motivo'],['Veces','vc-r'],['Importe','vc-r']],P.map(p=>[esc(p[0]),p[1],p[2]==null?'sin valuar':ad.plata(p[2])]))+`<p class="vc-no">${ad.notaP||''} Aparte, operaciones sin terminar: ${D.sin.length} por ${ad.plata(D.sin.reduce((x,k)=>x+k.v,0))}.</p>`;}
 ventana('',cab+h);w.querySelectorAll('[data-t]').forEach(x=>x.onclick=()=>abre(x.dataset.t));w.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{V.d=+x.dataset.d;abre();});w.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{V.m=+x.dataset.m;abre();});const f=w.querySelector('.vc-tb [aria-pressed=true]');if(f)f.focus();}
/* ---------- contar a ciegas ---------- */
const BI=[20000,10000,2000,1000,500,200,100,50];let ya={};
function contar(){const c=ad.caja();if(!c||!ad.ok())return ad.toast('No hay ninguna caja abierta.',1);const seg=ya[c.id+ad.quien()];
 ventana('vc-ch',`<div class="vc-f1"><h2>🧮 Contar la caja</h2><button type="button" class="${ad.btn}" data-x aria-label="Cerrar">✕</button></div><p class="vc-no">${esc(c.n)}</p>${seg?'<p><b>Segundo conteo.</b> El primero no coincidió. Contá de nuevo con tranquilidad: este es el que queda.</p>':''}<div class="vc-bi">${BI.map(v=>`<label for="vb${v}">${ad.plata(v*100)}</label><input class="${ad.inp}" id="vb${v}" data-v="${v}" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Cantidad de billetes de ${v}"><span class="vc-r"></span>`).join('')}</div><label class="vc-ca">Monedas y otros billetes ($)<input class="${ad.inp}" data-c="mo" inputmode="decimal" autocomplete="off"></label><p class="vc-f1" style="justify-content:space-between"><span>Efectivo contado</span><b class="vc-tot" data-tot>${ad.plata(0)}</b></p><label class="vc-ca">Total de tarjetas ($)<input class="${ad.inp}" data-c="tj" inputmode="decimal" autocomplete="off" placeholder="Si no hubo, dejalo vacío"></label><label class="vc-ca">Total de transferencias y QR ($)<input class="${ad.inp}" data-c="tr" inputmode="decimal" autocomplete="off" placeholder="Si no hubo, dejalo vacío"></label><label class="vc-ca">Algo para avisar (opcional)<input class="${ad.inp}" data-c="no" maxlength="120" autocomplete="off"></label><p class="vc-mal" role="alert" data-e></p><button type="button" class="${ad.pri}" data-ok style="width:100%;min-height:50px;margin-top:12px;justify-content:center">Entregar el conteo</button>`);
 const $=q=>w.querySelector(q),v=k=>$('[data-c='+k+']').value.trim(),tot=()=>BI.reduce((a,b)=>a+b*100*(parseInt($('#vb'+b).value,10)||0),0)+(v('mo')?ad.centavos(v('mo'))||0:0);
 w.addEventListener('input',e=>{const t=e.target;if(t.dataset.v){t.value=t.value.replace(/\D/g,'');t.nextElementSibling.textContent=t.value?ad.plata(+t.dataset.v*100*+t.value):'';}$('[data-tot]').textContent=ad.plata(tot());});
 let seguro=0;$('[data-ok]').onclick=()=>{const er=m=>{$('[data-e]').textContent=m;};if(!BI.some(b=>$('#vb'+b).value)&&!v('mo'))return er('Contá el efectivo (si no hay nada, poné 0 en Monedas).');for(const k of['mo','tj','tr'])if(v(k)&&!(ad.centavos(v(k))>=0))return er('Revisá los importes: hay uno que no es un número.');
  if(!seguro){seguro=1;er('');$('[data-ok]').textContent='Confirmar: '+ad.plata(tot())+' en efectivo';return;}
  const ef=tot(),tj=v('tj')?ad.centavos(v('tj')):null,tr=v('tr')?ad.centavos(v('tr')):null,E=ad.esperado(c.id,Date.now()),mal=E&&(ef!==E.ef||(tj!=null&&tj!==E.tj)||(tr!=null&&tr!==E.tr)),det=c.id+' · efectivo '+ad.plata(ef)+(tj!=null?' · tarjetas '+ad.plata(tj):'')+(tr!=null?' · transferencias '+ad.plata(tr):'');
  if(mal&&!seg){ya[c.id+ad.quien()]=1;ad.log(AC.n1,det);ad.toast('El conteo no coincide. Contá una vez más.',1);return contar();}
  const no=v('no').replace(/[«»<>·]/g,' ').slice(0,120);ad.log(AC.n,det+(seg?' · segundo conteo':'')+(no?' · «'+no+'»':''));delete ya[c.id+ad.quien()];cierra();ad.toast('Conteo entregado. Gracias.');};
 $('#vb20000').focus();}
function avisos(){const o=[];if(!ad.gest())return o;const D=datos(hoy0(1)).U.filter(u=>u.s>=3);D.forEach(u=>o.push({k:'sin:'+u.n+':'+u.s,t:u.n+' dejó '+u.s+' operaciones sin cobrar hoy.'}));if(ad.esperado)conteos(2).forEach(c=>{if(c.es&&c.ef!==c.es.ef)o.push({k:'con:'+c.ts,t:'El conteo de '+c.u+' en '+c.id+' dio '+(c.ef<c.es.ef?'un faltante':'un sobrante')+' de '+ad.plata(Math.abs(c.ef-c.es.ef))+'.'});});return o;}
return{abre,contar,datos,conteos,avisos,cierra,AC,mira,descartada:(L)=>{const t=T;T=nuevo();anota(AC.d,L.map(it).join(', '),sum(L));T=t;}};}
window.VBControl={crear};
})();
/* Control de caja · conexión con el sistema de la ONG (Cannabismática y Medicinal Terps). No cambia datos: sólo agrega a la auditoría. */
(function (g) {
'use strict';
var CM = g.CM, d = document; if (!CM || !g.VBControl || !CM.dispensaST) return;
/* quien cuenta a ciegas no ve lo esperado: se tapan esos importes en pantalla */
function tapaEsperado(r){if(!r)return;const E=/esperado|deber[ií]a haber|diferencia|^ingresos|^ventas|^aportes/i,X='Al cerrar',set=x=>{if(x&&x.textContent!==X&&/\d/.test(x.textContent))x.textContent=X;};
 r.querySelectorAll('.kpi,.kv>div,.it').forEach(k=>{const l=k.querySelector('.l,small,.tx,.kl')||k.firstElementChild;if(l&&E.test(l.textContent.trim())){const v=k.querySelector('.v,b:last-child');if(v&&!l.contains(v))set(v);}});
 r.querySelectorAll('table').forEach(t=>{const H=[...t.querySelectorAll('thead th')];H.forEach((h,i)=>{if(/esperado|diferencia/i.test(h.textContent))t.querySelectorAll('tbody tr').forEach(f=>set(f.children[i]));});});
 r.querySelectorAll('option').forEach(o=>{const n=o.textContent.replace(/ · esperado .*/,'');if(n!==o.textContent)o.textContent=n;});
 r.querySelectorAll('h2,h3').forEach(h=>{if(!/por medio|por rubro/i.test(h.textContent))return;let n=h.nextElementSibling;if(n&&!n.dataset.tap&&/\$/.test(n.textContent)){n.dataset.tap=1;n.innerHTML='<p class="hint muted">Se ve al cerrar la caja.</p>';}});}
var cobr = 0, paus = 0, au = CM.audit;
CM.audit = function (a) { if (/^(Dispensación|Donación voluntaria|Venta de mostrador)$/.test(a)) cobr++; else if (a === 'Dispensa en pausa') paus++; return au.apply(this, arguments); };
function lin(L) {
  return (L || CM.dispensaST.lines).filter(Boolean).map(function (r) {
    if (r.ins) { var x = CM.VTA && CM.VTA.prod(r.ins); return { k: 'V' + r.ins, n: x ? x.n : r.ins, q: +r.cant || 0, u: 'u.', v: Math.round((x ? x.precio || 0 : 0) * (+r.cant || 0)) }; }
    var l = CM.lote(r.lote) || {}; return { k: 'L' + r.lote, n: l.nombre || r.lote, q: +r.cant || 0, u: { g: 'Gr.', u: 'u.' }[l.unidad] || l.unidad || '', v: Math.round(((CM.sugLote ? CM.sugLote(l) : l.sug) || 0) * (+r.cant || 0)) };
  });
}
function pub() { return !d.getElementById('main') && !d.querySelector('main') || /^#\/(acceso|menu-publico-ver)/.test(g.location.hash); }
function ok() { return !!CM.db && !(CM.sesionOk && !CM.sesionOk()) && !pub(); }
function gest() { return CM.can('cierre', 'admin'); }
function ciego() { return !gest() && !(CM.db.cfg && CM.db.cfg.ctlVe) && CM.can('caja', 'ver'); }
CM.cajaCiega = ciego;
var T = function (x) { return Date.parse(x) || 0; };
var C = g.VBControl.crear({
  clave: 'ong', que: 'Dispensas y ventas', btn: 'btn sm', pri: 'btn pri', inp: 'in num', vars: '--cF:var(--s1);--cT:var(--tx);--cL:var(--bd2);--cS:var(--s2);--cA:var(--ac)',
  ok: ok, gest: gest, quien: function () { return CM.db.cfg.operador || ''; }, lineas: function () { return lin(); }, hechas: function () { return cobr; }, pausadas: function () { return paus; },
  log: function (a, t) { CM.audit(a, t); CM.save(); }, plata: function (c) { return CM.fmtMoney(c).replace(/\u00a0/g, ' ').replace(/,00$/, ''); }, centavos: CM.parseMonto,
  leer: function () { return (CM.db.audit || []).map(function (e) { return { ts: T(e.ts), user: e.user, a: e.accion, d: e.detalle || '' }; }); },
  caja: function () { var c = CM.cajaAbierta(); return c ? { id: c.id, n: CM.cajaNombre ? CM.cajaNombre(c) : c.id } : null; },
  esperado: function (id, ts) {
    var c = (CM.db.cajas || []).filter(function (x) { return x.id === id; })[0]; if (!c) return null;
    var t = CM.totCaja({ inicial: c.inicial }, CM.cajaMovs(c).filter(function (m) { return T(m.ts) <= ts; })), p = t.porMedio;
    return { ef: t.esperadoEf, tj: (p.debito || 0) + (p.credito || 0), tr: (p.transferencia || 0) + (p.mercadopago || 0) };
  },
  perdidas: function (a, b) {
    var f = [0, 0], G = {};
    (CM.db.cajas || []).forEach(function (c) { var x = c.cierre; if (x && x.dif < 0 && T(x.ts) >= a && T(x.ts) < b) { f[0]++; f[1] -= x.dif; } });
    (CM.db.movs || []).forEach(function (m) {
      if (m.tipo !== 'ajuste' || !(m.cant < 0) || T(m.ts) < a || T(m.ts) >= b) return;
      var v = /^VTA:/.test(m.lote), x = v ? CM.VTA && CM.VTA.prod(m.lote.slice(4)) : CM.lote(m.lote), p = !x ? 0 : v ? x.precio || 0 : (CM.sugLote ? CM.sugLote(x) : x.sug) || 0, k = m.motivo || 'Ajuste de stock', o = G[k] = G[k] || [0, 0];
      o[0]++; o[1] += Math.round(-m.cant * p);
    });
    return [['Faltantes de caja', f[0], f[1]]].concat(Object.keys(G).map(function (k) { return ['Stock: ' + k, G[k][0], G[k][1]]; }).sort(function (x, y) { return y[2] - x[2]; }));
  },
  notaP: 'Lo que salió del stock por ajuste se valúa al aporte sugerido o al precio de venta.', toast: function (m, x) { CM.toast(m, !!x); }
});
CM.control = C; CM.acts['ctl-abrir'] = function () { C.abre('res'); }; CM.acts['ctl-contar'] = function () { C.contar(); };
CM.acts['ctl-ciego'] = function () { if (!CM.need('ajustes', 'edit')) return; CM.db.cfg.ctlVe = !CM.db.cfg.ctlVe; CM.audit('Control: conteo a ciegas', CM.db.cfg.ctlVe ? 'desactivado' : 'activado'); CM.save(); CM.render(); };
var bot = function () {
  if (gest()) return '<div class="row" style="margin-top:8px"><button class="btn" data-act="ctl-abrir">🔎 Control de caja</button>' + (CM.can('ajustes', 'edit') ? '<button class="btn" data-act="ctl-ciego" aria-pressed="' + !CM.db.cfg.ctlVe + '">' + (CM.db.cfg.ctlVe ? 'Conteo a ciegas: apagado' : 'Conteo a ciegas: activado') + '</button>' : '') + '</div>';
  return CM.can('caja', 'oper') && CM.cajaAbierta() ? '<div class="row" style="margin-top:8px"><button class="btn pri" data-act="ctl-contar">🧮 Contar la caja</button></div>' : '';
};
['caja', 'cierre'].forEach(function (k) {
  var v = CM.VIEWS[k]; if (!v) return;
  CM.VIEWS[k] = function () {
    var h = v.apply(this, arguments), i = h.indexOf('</h1>');
    if (k === 'cierre' && ciego() && CM.cajaAbierta()) return h.slice(0, i > 0 ? i + 5 : 0) + '</div></div><section class="card" style="max-width:560px;margin-top:14px"><h2>Contá la caja</h2><p>Contá los billetes y entregá el conteo. El cierre lo hace quien tiene ese permiso.</p>' + bot() + '</section>';
    return i > 0 ? h.slice(0, i + 5) + bot() + h.slice(i + 5) : h;
  };
});
function tapa() { try { if (ok() && ciego()) { tapaEsperado(d.getElementById('main') || d.querySelector('main')); tapaEsperado(d.getElementById('modalRoot')); } } catch (e) { /* nada */ } }
CM.afterRender = (function (p) { return function (r) { if (p) p(r); tapa(); }; })(CM.afterRender);
var mr = d.getElementById('modalRoot'); if (mr) new MutationObserver(tapa).observe(mr, { childList: true, subtree: true });
var cx = CM.acts['cx-corte']; if (cx) CM.acts['cx-corte'] = function () { return ciego() ? C.contar() : cx.apply(this, arguments); };
var ds = CM.acts['dz-descartar']; if (ds) CM.acts['dz-descartar'] = function (t) { var id = t.getAttribute('data-id'), h = CM.dzPausas().filter(function (x) { return x.id === id; })[0]; ds.apply(this, arguments); if (h && !CM.dzPausas().some(function (x) { return x.id === id; })) C.descartada(lin(h.lines)); };
/* avisos en la campana, para quien dirige */
var ua = CM.uxAvisos; if (ua) CM.uxAvisos = function () { var a = ua.apply(this, arguments); try { if (ok() && gest()) { var n = C.avisos().length; if (n) a.push({ k: 'ctl', c: 'warn', n: n, t: 'Control de caja', h: '#/caja' }); } } catch (e) { /* nada */ } return a; };
})(window);
