/* Sistema VB ONG · Calculadora (Alt + C) · la misma de Almacén RAVE (V27.69 CajaCalculatorPro) · 2026-12-15
   Ventana flotante y arrastrable: calculadora comercial (memoria, IVA, porcentajes, historial), contador de billetes para el
   arqueo y calculador de margen. Capa: no toca dispensas, caja ni datos. Evaluador propio (sin eval). Atajo global Alt + C;
   también el botón «Calculadora» de la Dispensa y de la Caja. */
(function(){
if(typeof document==='undefined'||window.__vbCalc||!window.CM)return;window.__vbCalc=1;
const CM=window.CM;const user=()=>!document.body.classList.contains('pub')&&(!CM.sesionOk||CM.sesionOk())&&!!(CM.db&&CM.db.cfg&&CM.db.cfg.operador);
const KEY='vb.calc.v1',IVA=1.21,DEN=[20000,10000,2000,1000,500,200,100];
const CSS=`
.vbk-btn{margin-left:auto;display:inline-flex;align-items:center;gap:.45rem;min-height:40px;padding:.3rem .8rem;border-radius:12px;border:1px solid var(--bd,#E5E0D8);background:var(--s1,#fff);color:var(--tx,#1E242B);font-weight:600;font-size:.9rem;cursor:pointer;align-self:center;white-space:nowrap}
.vbk-btn:hover,.vbk-btn.on{border-color:var(--ac,#C8963E);background:var(--selbg,color-mix(in srgb,var(--ac,#C8963E) 10%,transparent))}
.vbk-btn svg{width:18px;height:18px;flex:none}
.vbk-btn kbd,.vbk kbd{font:600 .7rem/1 ui-monospace,Menlo,Consolas,monospace;padding:.18rem .4rem;border-radius:6px;border:1px solid var(--bd,#E5E0D8);background:var(--s2,#FAF9F6);color:var(--mu,#7a7468)}
.vbk{position:fixed;z-index:50;width:min(320px,94vw);background:var(--s1,#fff);color:var(--tx,#1E242B);border:1px solid var(--bd,#E5E0D8);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.28),0 4px 14px rgba(0,0,0,.12);font-family:inherit;user-select:none;-webkit-user-select:none;touch-action:none}
.vbk[hidden]{display:none}
.vbk *{box-sizing:border-box}
.vbk-bar{display:flex;align-items:center;gap:.5rem;padding:.55rem .7rem .55rem .9rem;border-bottom:1px solid var(--bd,#E5E0D8);background:var(--s2,#FAF9F6);border-radius:16px 16px 0 0;cursor:grab;touch-action:none}
.vbk.drag .vbk-bar{cursor:grabbing}
.vbk-bar b{flex:1;font-size:.9rem;font-weight:700}
.vbk-x{all:unset;cursor:pointer;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;font-size:1.05rem;color:var(--mu,#7a7468)}
.vbk-x:hover{background:rgba(127,127,127,.18)}
.vbk-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:.25rem;padding:.5rem .6rem 0}
.vbk-tab{all:unset;cursor:pointer;text-align:center;padding:.45rem .2rem;border-radius:10px;font-size:.84rem;font-weight:600;color:var(--mu,#7a7468);border:1px solid transparent}
.vbk-tab[aria-selected=true]{color:var(--tx,#1E242B);background:var(--s2,#FAF9F6);border-color:var(--bd,#E5E0D8);box-shadow:inset 0 -2px 0 var(--ac,#C8963E)}
.vbk-pane{padding:.6rem .7rem .75rem}
.vbk-pane[hidden]{display:none}
.vbk-disp{border:1px solid var(--bd,#E5E0D8);border-radius:12px;padding:.5rem .7rem;background:var(--s2,#FAF9F6);margin-bottom:.55rem;position:relative}
.vbk-top{display:flex;align-items:center;justify-content:space-between;min-height:24px;font-size:.74rem;color:var(--mu,#7a7468)}
.vbk-mem{font-weight:700;color:var(--actx,var(--ac-d,var(--ac,#B47B2B)))}
.vbk-hbtn{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:.25rem;padding:.15rem .45rem;border-radius:8px;font-weight:600}
.vbk-hbtn:hover,.vbk-hbtn[aria-expanded=true]{background:rgba(127,127,127,.16)}
.vbk-expr{min-height:1.3rem;text-align:right;font-size:.95rem;color:var(--mu,#7a7468);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:rtl}
.vbk-expr span{direction:ltr;unicode-bidi:plaintext}
.vbk-row{display:flex;align-items:center;gap:.4rem}
.vbk-tot{flex:1;text-align:right;font-family:inherit;font-size:1.7rem;font-weight:700;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vbk-tot.err{font-size:1rem;color:#c0392b;font-family:inherit}
.vbk-cp{all:unset;cursor:pointer;flex:none;min-width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;border:1px solid var(--bd,#E5E0D8);background:var(--s1,#fff);font-size:.9rem;padding:0 .35rem}
.vbk-cp:hover{border-color:var(--ac,#C8963E)}.vbk-cp.ok{color:#2c8f55;border-color:rgba(46,160,90,.6)}
.vbk-hist{position:absolute;left:0;right:0;top:100%;margin-top:4px;z-index:2;max-height:210px;overflow:auto;border:1px solid var(--bd,#E5E0D8);border-radius:12px;background:var(--s1,#fff);box-shadow:0 12px 30px rgba(0,0,0,.2)}
.vbk-hist[hidden]{display:none}
.vbk-hist button{all:unset;cursor:pointer;display:block;width:100%;box-sizing:border-box;padding:.45rem .7rem;border-bottom:1px solid var(--bd,#E5E0D8)}
.vbk-hist button:last-child{border-bottom:0}.vbk-hist button:hover{background:var(--selbg,color-mix(in srgb,var(--ac,#C8963E) 10%,transparent))}
.vbk-hist small{display:block;color:var(--mu,#7a7468);font-size:.74rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vbk-hist b{display:block;text-align:right;font-size:.95rem}
.vbk-hist p{margin:0;padding:.7rem;font-size:.82rem;color:var(--mu,#7a7468);text-align:center}
.vbk-fn{display:grid;grid-template-columns:repeat(6,1fr);gap:.3rem;margin-bottom:.35rem}
.vbk-keys{display:grid;grid-template-columns:repeat(4,1fr);gap:.35rem}
.vbk-k{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;min-height:42px;display:flex;align-items:center;justify-content:center;border-radius:11px;border:1px solid var(--bd,#E5E0D8);background:var(--s1,#fff);font-weight:600;font-size:1.02rem;transition:background .1s,transform .05s}
.vbk-k:hover{background:var(--selbg,color-mix(in srgb,var(--ac,#C8963E) 12%,transparent))}.vbk-k:active{transform:scale(.96)}
.vbk-k:focus-visible,.vbk-tab:focus-visible,.vbk-x:focus-visible,.vbk-cp:focus-visible,.vbk-hbtn:focus-visible,.vbk-btn:focus-visible{outline:2px solid var(--ac,#C8963E);outline-offset:1px}
.vbk-k.f{min-height:34px;font-size:.74rem;background:var(--s2,#FAF9F6);color:var(--tx,#1E242B)}
.vbk-k.op{background:var(--s2,#FAF9F6);color:var(--actx,var(--ac-d,var(--ac,#B47B2B)));font-size:1.15rem}
.vbk-k.ac{color:#c0392b}
.vbk-k.eq{background:var(--ac,#C8963E);border-color:var(--ac,#C8963E);color:var(--ac-ink,#fff);font-size:1.2rem}.vbk-k.eq:hover{background:var(--ac,#B47B2B);filter:brightness(.92);border-color:var(--ac,#B47B2B)}
.vbk-sum{display:flex;align-items:center;gap:.4rem;border:1px solid var(--bd,#E5E0D8);border-radius:12px;padding:.6rem .7rem;background:var(--s2,#FAF9F6);margin-bottom:.6rem}
.vbk-sum div{flex:1}.vbk-sum small{display:block;font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:var(--mu,#7a7468);font-weight:600}
.vbk-sum b{display:block;font-family:inherit;font-size:1.5rem;line-height:1.25}
.vbk-mini{all:unset;cursor:pointer;padding:.35rem .6rem;border-radius:9px;border:1px solid var(--bd,#E5E0D8);background:var(--s1,#fff);font-size:.8rem;font-weight:600}
.vbk-mini:hover{border-color:var(--ac,#C8963E)}
.vbk-den{display:grid;grid-template-columns:78px 1fr 92px;gap:.5rem;align-items:center;padding:.22rem 0}
.vbk-den label{font-weight:700;font-size:.92rem}
.vbk-den input,.vbk-f input{width:100%;min-height:38px;padding:.3rem .55rem;border:1px solid var(--bd,#E5E0D8);border-radius:9px;background:var(--s1,#fff);color:inherit;font:inherit;text-align:right;user-select:text;-webkit-user-select:text}
.vbk-den input:focus,.vbk-f input:focus{outline:2px solid var(--ac,#C8963E);outline-offset:0;border-color:var(--ac,#C8963E)}
.vbk-den output{text-align:right;font-size:.88rem;color:var(--mu,#7a7468);white-space:nowrap}.vbk-den output.on{color:var(--tx,#1E242B);font-weight:700}
.vbk-f{margin-bottom:.6rem}.vbk-f label{display:block;font-size:.8rem;font-weight:600;margin-bottom:.2rem;color:var(--mu,#7a7468)}
.vbk-q{display:flex;gap:.35rem;margin-top:.4rem}.vbk-q .vbk-mini{flex:1;text-align:center}.vbk-q .vbk-mini.on{background:var(--ac,#C8963E);border-color:var(--ac,#C8963E);color:var(--ac-ink,#fff)}
.vbk-res{border:1px solid var(--bd,#E5E0D8);border-radius:12px;padding:.7rem;background:var(--s2,#FAF9F6)}
.vbk-res .l{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:.15rem 0;font-size:.9rem}
.vbk-res .g{color:#1a8f5a;font-weight:700}
.vbk-res .p{font-family:inherit;font-size:1.5rem;font-weight:700}
.vbk-hint{font-size:.74rem;color:var(--mu,#7a7468);margin:.45rem 0 0;text-align:center}
@media(max-width:560px){.vbk{width:min(340px,96vw)}.vbk-k{min-height:46px}.vbk-btn kbd{display:none}}
`;
function style(){let st=document.getElementById('vbk-css');if(!st){st=document.createElement('style');st.id='vbk-css';document.head.appendChild(st);}if(st.textContent!==CSS)st.textContent=CSS;}

/* ---- utilidades ---- */
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const fmt=n=>'$ '+r2(n).toLocaleString('es-AR',{minimumFractionDigits:0,maximumFractionDigits:2});
const plain=n=>{const s=r2(n).toFixed(2).replace(/\.?0+$/,'');return s.replace('.',',');};
const parseNum=v=>{const s=String(v==null?'':v).trim().replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isNaN(n)?0:n;};
const OPS='+−×÷';
/* evaluador seguro: descenso recursivo, sin eval. Porcentajes relativos: 1000 + 10% = 1100 · 1000 − 15% = 850 · 200 × 10% = 20 */
function evaluate(src){
 let s=String(src).replace(/\s/g,'').replace(/÷/g,'/').replace(/×/g,'*').replace(/−/g,'-');
 let open=0;for(const ch of s){if(ch==='(')open++;else if(ch===')')open--;}
 s=s.replace(/[+\-*/,]+$/,'');while(open-->0)s+=')';
 if(!s)throw new Error('vacío');
 let i=0;const peek=()=>s[i];
 const number=()=>{const m=/^(\d+(?:,\d*)?|,\d+)/.exec(s.slice(i));if(!m)throw new Error('sintaxis');i+=m[0].length;return parseFloat(m[0].replace(',','.'));};
 const primary=()=>{let v;const c=peek();
  if(c==='('){i++;const r=expr();if(peek()!==')')throw new Error('sintaxis');i++;v=r.v;}
  else if(c==='-'){i++;const r=primary();return{v:-r.v,pct:r.pct};}
  else if(c==='+'){i++;return primary();}
  else v=number();
  let pct=false;while(peek()==='%'){i++;v=v/100;pct=true;}return{v,pct};};
 const term=()=>{let r=primary();let single=true;
  while(peek()==='*'||peek()==='/'){const op=s[i++];const b=primary();single=false;
   if(op==='*')r={v:r.v*b.v};else{if(b.v===0)throw new Error('div0');r={v:r.v/b.v};}}
  return{v:r.v,pct:single&&r.pct};};
 function expr(){let r=term();
  while(peek()==='+'||peek()==='-'){const op=s[i++];const b=term();const rhs=b.pct?r.v*b.v:b.v;r={v:op==='+'?r.v+rhs:r.v-rhs};}
  return r;}
 const out=expr();if(i!==s.length)throw new Error('sintaxis');
 if(!isFinite(out.v))throw new Error('div0');
 return r2(out.v);}

/* ---- estado (se recuerda en este equipo) ---- */
let st={x:null,y:null,tab:'calc',bills:{},mem:0,hist:[],open:false};
try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&typeof o==='object')st=Object.assign(st,o,{open:false});}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({x:st.x,y:st.y,tab:st.tab,bills:st.bills,mem:st.mem,hist:st.hist.slice(0,10)}));}catch(e){}};
let expr='',just=false,last=0,err='',histOpen=false,mg={cost:'',pct:''};
let root=null;

/* ---- calculadora ---- */
const isDigit=c=>/\d/.test(c||'');
const lastCh=()=>expr.slice(-1);
function press(k){err='';
 if(just&&(isDigit(k)||k===','||k==='('||k==='mr')){expr='';just=false;}else if(just)just=false;
 if(isDigit(k)){if(lastCh()===')'||lastCh()==='%')expr+='×';expr+=k;}
 else if(k===','){const seg=expr.split(/[+−×÷()%]/).pop();if(seg.includes(','))return;if(lastCh()===')'||lastCh()==='%')expr+='×';expr+=seg===''?'0,':',';}
 else if(OPS.includes(k)){if(!expr){if(k==='−')expr='−';return render();}
  const l=lastCh();if(l==='('){if(k==='−')expr+='−';}else if(OPS.includes(l)){expr=expr.slice(0,-1)+k;}else if(l===','){expr=expr.slice(0,-1)+k;}else expr+=k;}
 else if(k==='%'){if(isDigit(lastCh())||lastCh()===')')expr+='%';}
 else if(k==='()'){const open=(expr.match(/\(/g)||[]).length,close=(expr.match(/\)/g)||[]).length,l=lastCh();
  if(!expr||OPS.includes(l)||l==='(')expr+='(';else if(open>close&&(isDigit(l)||l===')'||l==='%'))expr+=')';else expr+='×(';}
 else if(k==='bs'){expr=expr.slice(0,-1);}
 else if(k==='ac'){expr='';last=0;}
 else if(k==='='){return equal();}
 else if(k==='mr'){if(st.mem){const l=lastCh();if(!expr||OPS.includes(l)||l==='(')expr+=plain(st.mem);}}
 render();}
function cur(){if(!expr)return last;try{return evaluate(expr);}catch(e){return null;}}
function pushHist(e,r){st.hist.unshift({e,r});st.hist=st.hist.slice(0,10);save();}
function equal(){if(!expr)return render();try{const r=evaluate(expr);pushHist(expr,r);last=r;expr=plain(r);just=true;err='';}catch(e){err=e.message==='div0'?'No se puede dividir por 0':'Revisá la cuenta';}render();}
function mem(op){const v=cur();if(op==='mc'){st.mem=0;}else if(v===null){err='Revisá la cuenta';return render();}else if(op==='m+')st.mem=r2(st.mem+v);else if(op==='m-')st.mem=r2(st.mem-v);save();render();}
function iva(dir){const v=cur();if(v===null||(!expr&&!last)){err=expr?'Revisá la cuenta':'';return render();}
 const r=r2(dir>0?v*IVA:v/IVA);pushHist(plain(v)+(dir>0?' +IVA':' −IVA'),r);last=r;expr=plain(r);just=true;err='';render();}
function copy(text,btn){const done=()=>{if(!btn)return;const o=btn.dataset.o||btn.textContent;btn.dataset.o=o;btn.classList.add('ok');btn.textContent='✓';btn.title='Copiado';clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.classList.remove('ok');btn.textContent=o;btn.title='Copiar';},1400);};
 const fb=()=>{const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){}ta.remove();};
 try{navigator.clipboard.writeText(text).then(done,fb);}catch(e){fb();}}
const E=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const q=sel=>root&&root.querySelector(sel);
function render(){if(!root)return;
 const m=q('.vbk-mem');m.hidden=!st.mem;m.textContent=st.mem?'M: '+fmt(st.mem):'';
 const v=expr?(()=>{try{return evaluate(expr);}catch(e){return null;}})():last;
 const t=q('.vbk-tot');if(err){t.className='vbk-tot err';t.textContent=err;}else{t.className='vbk-tot';t.textContent=fmt(v===null?(last||0):v);}
 q('.vbk-expr span').textContent=expr?expr.replace(/([+−×÷])/g,' $1 '):' ';
 q('.vbk-cp.main').dataset.val=plain(v===null?last:v);
 const h=q('.vbk-hist');h.hidden=!histOpen;q('.vbk-hbtn').setAttribute('aria-expanded',histOpen?'true':'false');
 if(histOpen)h.innerHTML=st.hist.length?st.hist.map((x,i)=>`<button type="button" data-hi="${i}"><small>${E(x.e.replace(/([+−×÷])/g,' $1 '))}</small><b>${fmt(x.r)}</b></button>`).join(''):'<p>Todavía no hay operaciones.</p>';}

/* ---- billetes ---- */
function billsTotal(){return DEN.reduce((a,d)=>a+d*(Math.max(0,parseInt(st.bills[d],10)||0)),0);}
function renderBills(){if(!root)return;let tot=0;DEN.forEach(d=>{const n=Math.max(0,parseInt(st.bills[d],10)||0);tot+=n*d;const o=q(`output[data-d="${d}"]`);if(o){o.textContent=fmt(n*d);o.classList.toggle('on',n>0);}});
 q('.vbk-btot').textContent=fmt(tot);const u=q('[data-k="toarq"]');if(u)u.hidden=!arqInput();}
const arqInput=()=>{const L=[...document.querySelectorAll('#arTot,input[data-aq="decl"]')].filter(x=>x.offsetParent!==null);return L[0]||null;};

/* ---- margen ---- */
function renderMargin(){if(!root)return;const c=parseNum(mg.cost),p=parseNum(mg.pct);const price=r2(c*(1+p/100)),gain=r2(price-c);
 q('.vbk-gain').textContent=(gain>=0?'+ ':'− ')+fmt(Math.abs(gain));q('.vbk-price').textContent=fmt(price);
 q('.vbk-real').textContent=price>0?(r2(gain/price*100)).toLocaleString('es-AR')+' %':'—';
 root.querySelectorAll('[data-pct]').forEach(b=>b.classList.toggle('on',parseNum(b.dataset.pct)===p&&mg.pct!==''));
 q('.vbk-cp.price').dataset.val=plain(price);}

/* ---- ventana ---- */
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/><path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01"/></svg>';
function build(){style();root=document.createElement('div');root.className='vbk';root.id='vbkalc';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','Herramientas de cálculo');
 const key=(k,l,c)=>`<button type="button" class="vbk-k ${c||''}" data-k="${k}">${l}</button>`;
 root.innerHTML=`<div class="vbk-bar"><span aria-hidden="true">${ICON.replace('<svg','<svg width="18" height="18"')}</span><b>Herramientas de cálculo</b><button type="button" class="vbk-x" data-k="close" aria-label="Cerrar (Esc)" title="Cerrar (Esc)">✕</button></div>
 <div class="vbk-tabs" role="tablist">${[['calc','Calc'],['bill','Billetes'],['marg','Margen']].map(([k,t])=>`<button type="button" role="tab" class="vbk-tab" data-tab="${k}" aria-selected="${st.tab===k}">${t}</button>`).join('')}</div>
 <div class="vbk-pane" data-pane="calc"><div class="vbk-disp"><div class="vbk-top"><span class="vbk-mem" hidden></span><button type="button" class="vbk-hbtn" aria-expanded="false" style="margin-left:auto"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>Historial</button></div><div class="vbk-hist" hidden></div>
 <div class="vbk-expr"><span>&nbsp;</span></div><div class="vbk-row"><div class="vbk-tot">$ 0</div><button type="button" class="vbk-cp main" title="Copiar" aria-label="Copiar resultado" data-k="copy">⧉</button></div></div>
 <div class="vbk-fn">${key('mc','MC','f')}${key('mr','MR','f')}${key('m+','M+','f')}${key('m-','M−','f')}${key('iva+','+IVA','f')}${key('iva-','−IVA','f')}</div>
 <div class="vbk-keys">${key('ac','AC','ac')}${key('()','( )','op')}${key('%','%','op')}${key('÷','÷','op')}${key('7','7')}${key('8','8')}${key('9','9')}${key('×','×','op')}${key('4','4')}${key('5','5')}${key('6','6')}${key('−','−','op')}${key('1','1')}${key('2','2')}${key('3','3')}${key('+','+','op')}${key('0','0')}${key(',',',')}${key('bs','⌫')}${key('=','=','eq')}</div>
 <p class="vbk-hint">Teclado: números, + − * /, % ( ), Enter y Retroceso</p></div>
 <div class="vbk-pane" data-pane="bill" hidden><div class="vbk-sum"><div><small>Total efectivo</small><b class="vbk-btot">$ 0</b></div><button type="button" class="vbk-mini" data-k="breset">Reset</button><button type="button" class="vbk-cp" data-k="bcopy" title="Copiar" aria-label="Copiar total">⧉</button></div>
 ${DEN.map(d=>`<div class="vbk-den"><label for="vbkb${d}">$ ${d.toLocaleString('es-AR')}</label><input id="vbkb${d}" data-d="${d}" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Cantidad de billetes de ${d}"><output data-d="${d}" for="vbkb${d}">$ 0</output></div>`).join('')}
 <button type="button" class="vbk-mini" data-k="toarq" hidden style="width:100%;margin-top:.5rem;text-align:center">Pasar al arqueo (efectivo contado)</button></div>
 <div class="vbk-pane" data-pane="marg" hidden><div class="vbk-f"><label for="vbkm-c">Costo del producto ($)</label><input id="vbkm-c" inputmode="decimal" autocomplete="off" placeholder="0" data-m="cost"></div>
 <div class="vbk-f"><label for="vbkm-p">Margen de ganancia (%)</label><input id="vbkm-p" inputmode="decimal" autocomplete="off" placeholder="0" data-m="pct"><div class="vbk-q">${[20,30,50].map(p=>`<button type="button" class="vbk-mini" data-pct="${p}">${p}%</button>`).join('')}</div></div>
 <div class="vbk-res"><div class="l"><span>Ganancia neta</span><b class="g vbk-gain">+ $ 0</b></div><div class="l"><span>Margen real sobre el precio</span><span class="vbk-real">—</span></div><div class="l" style="margin-top:.3rem;align-items:flex-end"><span>Precio sugerido</span><span style="display:flex;align-items:center;gap:.4rem"><b class="p vbk-price">$ 0</b><button type="button" class="vbk-cp price" data-k="mcopy" title="Copiar" aria-label="Copiar precio sugerido">⧉</button></span></div></div>
 <p class="vbk-hint">El margen se calcula sobre el costo: precio = costo + costo × margen.</p></div>`;
 document.body.appendChild(root);
 DEN.forEach(d=>{const i=root.querySelector(`input[data-d="${d}"]`);if(st.bills[d])i.value=st.bills[d];});
 tab(st.tab,true);place();render();renderBills();renderMargin();
 root.addEventListener('click',onClick);
 root.addEventListener('input',e=>{const t=e.target;if(t.dataset.d&&t.tagName==='INPUT'){t.value=t.value.replace(/\D/g,'').slice(0,5);st.bills[t.dataset.d]=t.value;save();renderBills();}
  else if(t.dataset.m){mg[t.dataset.m]=t.value.replace(/[^\d,.]/g,'');t.value=mg[t.dataset.m];renderMargin();}});
 root.querySelector('.vbk-bar').addEventListener('pointerdown',dragStart);}
function place(){const w=root.offsetWidth||320,h=root.offsetHeight||460;let x=st.x,y=st.y;
 if(x==null||y==null){x=Math.max(8,innerWidth-w-28);y=Math.max(8,Math.min(140,innerHeight-h-8));}
 x=Math.min(Math.max(8-w+80,x),innerWidth-80);y=Math.min(Math.max(0,y),innerHeight-48);root.style.left=x+'px';root.style.top=y+'px';}
function tab(k,quiet){st.tab=k;if(!root)return;root.querySelectorAll('.vbk-tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===k)));root.querySelectorAll('.vbk-pane').forEach(p=>p.hidden=p.dataset.pane!==k);if(k!=='calc'){histOpen=false;render();}if(k==='bill')renderBills();if(!quiet)save();}
function onClick(e){const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab)return tab(b.dataset.tab);
 if(b.dataset.hi!==undefined){const x=st.hist[+b.dataset.hi];if(x){expr=plain(x.r);just=false;last=x.r;histOpen=false;err='';render();}return;}
 if(b.classList.contains('vbk-hbtn')){histOpen=!histOpen;return render();}
 if(b.dataset.pct){mg.pct=b.dataset.pct;const i=q('[data-m="pct"]');i.value=mg.pct;return renderMargin();}
 const k=b.dataset.k;if(!k)return;
 if(k==='close')return setOpen(false);
 if(k==='copy')return copy(b.dataset.val||plain(cur()||0),b);
 if(k==='bcopy')return copy(String(billsTotal()),b);
 if(k==='mcopy')return copy(b.dataset.val||'0',b);
 if(k==='breset'){st.bills={};root.querySelectorAll('input[data-d]').forEach(i=>i.value='');save();return renderBills();}
 if(k==='toarq'){const i=arqInput();if(i){i.value=String(billsTotal());i.dispatchEvent(new Event('input',{bubbles:true}));try{CM.toast('Efectivo contado cargado en el arqueo');}catch(_){}}return;}
 if(k==='mc'||k==='m+'||k==='m-')return mem(k);
 if(k==='iva+')return iva(1);if(k==='iva-')return iva(-1);
 press(k);}
/* arrastre desde la barra superior (mouse, lápiz o dedo) */
let dg=null;
function dragStart(e){if(e.target.closest('button'))return;const r=root.getBoundingClientRect();dg={dx:e.clientX-r.left,dy:e.clientY-r.top,id:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);root.classList.add('drag');
 e.currentTarget.onpointermove=ev=>{if(!dg)return;st.x=ev.clientX-dg.dx;st.y=ev.clientY-dg.dy;place();};
 e.currentTarget.onpointerup=e.currentTarget.onpointercancel=ev=>{dg=null;root.classList.remove('drag');ev.currentTarget.onpointermove=ev.currentTarget.onpointerup=ev.currentTarget.onpointercancel=null;save();};}
function setOpen(v){if(v&&!root)build();if(!root)return;st.open=v;root.hidden=!v;if(v){place();render();renderBills();}
 document.querySelectorAll('.vbk-btn').forEach(b=>{b.classList.toggle('on',v);b.setAttribute('aria-pressed',String(v));});}
function toggle(){setOpen(!(root&&!root.hidden));}
CM.acts['calc-toggle']=()=>toggle();CM.calcToggle=toggle;CM.calcBtn=()=>{style();return`<button type="button" class="vbk-btn${root&&!root.hidden?' on':''}" data-act="calc-toggle" aria-pressed="${!!(root&&!root.hidden)}" title="Calculadora (Alt+C)">${ICON}Calculadora <kbd>Alt+C</kbd></button>`;};

/* ---- teclado: Alt+C global · Esc cierra · teclado físico sólo en Calc y sin campo enfocado ---- */
const typing=el=>!!el&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.isContentEditable);
document.addEventListener('keydown',e=>{
 if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.code==='KeyC'){if(!user())return;e.preventDefault();e.stopPropagation();return toggle();}
 if(!root||root.hidden)return;
 if(e.key==='Escape'){if(document.querySelector('.ov'))return;e.preventDefault();return setOpen(false);}
 if(st.tab!=='calc'||typing(document.activeElement)||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.ov'))return;
 const k=e.key;let m=null;
 if(/^\d$/.test(k))m=k;else if(k==='+')m='+';else if(k==='-')m='−';else if(k==='*'||k==='x'||k==='X')m='×';else if(k==='/')m='÷';else if(k===','||k==='.')m=',';else if(k==='%')m='%';else if(k==='('||k===')')m=k;else if(k==='Enter'||k==='=')m='=';else if(k==='Backspace')m='bs';else if(k==='Delete')m='ac';
 if(m===null)return;e.preventDefault();e.stopPropagation();
 if(m==='('||m===')'){const l=lastCh();if(just){expr='';just=false;}if(m==='('){if(isDigit(l)||l===')'||l==='%')expr+='×';expr+='(';}else if(((expr.match(/\(/g)||[]).length>(expr.match(/\)/g)||[]).length))expr+=')';render();return;}
 press(m);},true);
/* se cierra sola al salir de la sesión */
setInterval(()=>{try{if(root&&!root.hidden&&!user())setOpen(false);}catch(e){}},1500);

/* ---- botón en la Caja y en el arqueo ---- */
['caja','cierre'].forEach(k=>{const v=CM.VIEWS&&CM.VIEWS[k];if(!v)return;CM.VIEWS[k]=function(){const h=v.apply(this,arguments);try{const i=h.indexOf('</h1>');if(i>0)return h.slice(0,i+5)+'<div style="margin-top:8px">'+CM.calcBtn()+'</div>'+h.slice(i+5);}catch(e){}return h;};});
})();
