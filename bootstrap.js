/**
 * NOVA native integration. This module has no imports at initialization time.
 * It remains usable even if the primary UI module fails to load.
 */
export const VERSION='0.5.0';
const IDS={wand:'nova-spectrum-wand',settings:'nova-spectrum-settings',floating:'nova-spectrum-floating',status:'nova-spectrum-status'};
const FLOAT_KEY='nova_spectrum_show_launcher_v2';
let modulePromise=null, Ui=null, failure='',attempts=0,timer=null,ready=false,loadAttempts=0;
const context=()=>{try{return globalThis.SillyTavern?.getContext?.()??null;}catch{return null;}};
const byId=id=>document.getElementById(id);
function showFloating(){try{return localStorage.getItem(FLOAT_KEY)!=='0';}catch{return true;}}
function status(message){
 const el=byId(IDS.status);
 if(el)el.textContent=message;
}
function reportError(error){
 failure=error?.message||String(error);
 status('Ошибка запуска NOVA: '+failure+' · Нажмите «Открыть NOVA» для повторной попытки.');
 console.error('[NOVA] UI startup failed',error);
 if(typeof globalThis.toastr?.error==='function')globalThis.toastr.error(failure,'NOVA');
}
async function loadUi(){
 if(Ui)return Ui;
 if(modulePromise)return modulePromise;
 if(!context())throw Error('SillyTavern ещё загружается. Попробуйте снова.');
 status('Загрузка интерфейса NOVA…');
 // Do not await host modules during startup. The versioned import invalidates stale UI cache.
 const uiUrl=new URL('./index.js?v=0.5.0',import.meta.url);
 if(loadAttempts++)uiUrl.searchParams.set('retry',String(loadAttempts));
 modulePromise=import(uiUrl.href).then(ui=>{
  Ui=ui;failure='';ui.setLauncherPreference?.(showFloating());status('NOVA '+VERSION+' · готова к работе.');return ui;
 }).catch(error=>{modulePromise=null;reportError(error);throw error;});
 return modulePromise;
}
export async function openNativeNova(settings=false){
 try{const ui=await loadUi();ui.openNova(settings);}
 catch(e){if(!failure)reportError(e);}
}
function nativeButton(label,icon,action){
 const el=document.createElement('div');el.className='menu_button interactable';el.setAttribute('role','button');el.tabIndex=0;
 el.style.width='fit-content';el.style.maxWidth='100%';
 const sym=document.createElement('span');sym.className=icon;sym.setAttribute('aria-hidden','true');
 el.append(sym,document.createTextNode(' '+label));
 el.addEventListener('click',action);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action(e);}});
 return el;
}
function addWand(){
 const menu=byId('extensionsMenu');if(!menu)return false;if(byId(IDS.wand))return true;
 const row=nativeButton('NOVA · Протокол Спектр','fa-solid fa-star-four-point',()=>openNativeNova());
 row.id=IDS.wand;row.className='list-group-item flex-container flexGap5 interactable';row.style.width='';row.title='Открыть NOVA';
 // Visible text and icon fallback, even if a Font Awesome pack lacks the four-pointed star.
 row.firstElementChild.textContent='✦';row.firstElementChild.className='';row.firstElementChild.style.fontSize='1.15em';
 menu.append(row);return true;
}
function addSettings(){
 const parent=byId('extensions_settings2')||byId('extensions_settings');if(!parent)return false;if(byId(IDS.settings))return true;
 const outer=document.createElement('div');outer.id=IDS.settings;outer.className='inline-drawer';
 outer.innerHTML=`<div class="inline-drawer-toggle inline-drawer-header"><b>✦ NOVA · Протокол Спектр</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div><div class="inline-drawer-content"><p id="${IDS.status}">NOVA ${VERSION} · загрузка</p><div data-nova-buttons></div><label class="checkbox_label"><input type="checkbox" data-nova-floating> Плавающая кнопка NOVA</label><details style="border:1px solid currentColor;border-radius:4px;padding:8px;margin:6px 0"><summary><b>Синхронизация и влияние на РП</b></summary><label class="checkbox_label"><input type="checkbox" data-nova-auto> Автоанализ после ответов</label><small>Дополнительные запросы к подключённой модели. Источники и состояние сохраняются в текущем чате.</small></details><details style="border:1px solid currentColor;border-radius:4px;padding:8px;margin:6px 0"><summary><b>Оформление</b></summary><select data-nova-theme><option value="auto">По роли</option><option value="bureau">Агитация Бюро</option><option value="archive">Закрытый архив</option><option value="public">Гражданская сводка</option><option value="curse">Искажённый сигнал</option></select></details><p>Обновлено 19.12.2026</p><p><a href="https://t.me/Usagi_s_Cabinet" target="_blank" rel="noopener noreferrer">Создано Usagi’s Cabinet</a></p></div>`;
 const buttons=outer.querySelector('[data-nova-buttons]');
 buttons.append(nativeButton('Открыть NOVA','fa-solid fa-star',()=>openNativeNova()),nativeButton('Профиль и режимы','fa-solid fa-gear',()=>openNativeNova(true)));
 const checkbox=outer.querySelector('[data-nova-floating]');checkbox.checked=showFloating();
 checkbox.addEventListener('change',()=>{try{localStorage.setItem(FLOAT_KEY,checkbox.checked?'1':'0');}catch{}Ui?.setLauncherPreference?.(checkbox.checked);const el=byId(IDS.floating);if(el)setImp(el,'display',checkbox.checked?'flex':'none');else addFloating();});
 const auto=outer.querySelector('[data-nova-auto]'),theme=outer.querySelector('[data-nova-theme]');
 const sync=()=>{const p=Ui?.getNovaPreferences?.();if(!p)return;if(auto)auto.checked=p.auto;if(theme)theme.value=p.theme;};
 if(auto)auto.addEventListener('change',()=>loadUi().then(ui=>ui.setNovaPreference('auto',auto.checked)).catch(()=>{}));
 if(theme)theme.addEventListener('change',()=>loadUi().then(ui=>ui.setNovaPreference('theme',theme.value)).catch(()=>{}));
 outer.addEventListener?.('click',()=>setTimeout(sync,0));
 parent.append(outer);if(context())loadUi().then(sync).catch(()=>{});
 status(Ui?'NOVA '+VERSION+' · готова к работе.':failure?'Ошибка запуска NOVA: '+failure:'NOVA '+VERSION+' · загрузка');
 return true;
}
const setImp=(el,k,v)=>{if(typeof el.style.setProperty==='function')el.style.setProperty(k,v,'important');else el.style[k.replace(/-([a-z])/g,(m,c)=>c.toUpperCase())]=v;};
function addFloating(){
 if(!document.body)return;
 const old=byId(IDS.floating);if(old){setImp(old,'display',showFloating()?'flex':'none');return;}
 const POS_KEY='nova_spectrum_launcher_pos_v1';
 const el=document.createElement('button');el.id=IDS.floating;el.type='button';el.title='Открыть NOVA · Протокол Спектр';el.setAttribute('aria-label','Открыть NOVA · Протокол Спектр');
 let sprite='';try{sprite=new URL('./nova-emotions.webp?v=0.5.0',import.meta.url).href;}catch{}
 const art=document.createElement('span');art.setAttribute('aria-hidden','true');
 Object.assign(art.style,{width:'44px',height:'44px',display:'block',pointerEvents:'none',backgroundImage:sprite?`url("${sprite}")`:'none',backgroundSize:'300% 200%',backgroundPosition:'0 0',backgroundRepeat:'no-repeat',filter:'drop-shadow(0 2px 4px #0008)'});
 const label=document.createElement('span');label.textContent='NOVA';
 Object.assign(label.style,{fontSize:'8px',fontWeight:'700',letterSpacing:'1.9px',lineHeight:'1',color:'#e9d1a5',pointerEvents:'none'});
 el.append(art,label);
 const css={position:'fixed',right:'10px',bottom:'calc(150px + env(safe-area-inset-bottom, 0px))',left:'auto',top:'auto',width:'60px',height:'62px',padding:'2px 0 5px',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'2px',border:'1.5px solid #e6c992',borderRadius:'18px',background:'radial-gradient(circle at 30% 20%,#5a4636,#1f1815)',boxShadow:'0 4px 18px #000a,0 0 16px #d5b47c55,inset 0 0 0 3px #cfa76f24',zIndex:'2147483500',cursor:'pointer',touchAction:'none',userSelect:'none',webkitTapHighlightColor:'transparent',margin:'0',opacity:'1',visibility:'visible'};
 for(const [k,v] of Object.entries(css))setImp(el,k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v);
 setImp(el,'display',showFloating()?'flex':'none');
 // сохранённое положение (перетаскивание)
 const place=(x,y)=>{const w=globalThis.innerWidth||800,h=globalThis.innerHeight||600;x=Math.max(4,Math.min(w-64,x));y=Math.max(4,Math.min(h-66,y));setImp(el,'left',x+'px');setImp(el,'top',y+'px');setImp(el,'right','auto');setImp(el,'bottom','auto');};
 try{const pos=JSON.parse(localStorage.getItem(POS_KEY)||'null');if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y))place(pos.x,pos.y);}catch{}
 let drag=null,moved=false;
 el.addEventListener('pointerdown',e=>{const r=el.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top,sx:e.clientX,sy:e.clientY};moved=false;try{el.setPointerCapture(e.pointerId);}catch{}});
 el.addEventListener('pointermove',e=>{if(!drag)return;if(Math.abs(e.clientX-drag.sx)+Math.abs(e.clientY-drag.sy)>8)moved=true;if(moved)place(e.clientX-drag.dx,e.clientY-drag.dy);});
 const end=()=>{if(drag&&moved){const r=el.getBoundingClientRect();try{localStorage.setItem(POS_KEY,JSON.stringify({x:r.left,y:r.top}));}catch{}}drag=null;};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
 el.addEventListener('click',()=>{if(moved){moved=false;return;}openNativeNova();});
 globalThis.addEventListener?.('resize',()=>{try{const r=el.getBoundingClientRect();if(r.left>0||r.top>0)place(r.left,r.top);}catch{}});
 document.body.append(el);
}
export function ensureNativeEntries(){
 addFloating();
 return {wand:addWand(),settings:addSettings()};
}
function start(){
 attempts++;
 const entries=ensureNativeEntries();const c=context();
 if(c&&!ready){
  ready=true;
  const types=c.event_types??c.eventTypes??{};
  const refresh=()=>ensureNativeEntries();
  for(const key of ['APP_INITIALIZED','APP_READY','CHAT_CHANGED']){
   if(types[key]&&typeof c.eventSource?.on==='function')c.eventSource.on(types[key],refresh);
  }
  // Fire-and-forget: initialization failures are surfaced in the native settings panel.
  loadUi().catch(()=>{});
 }
 if((!entries.wand||!entries.settings||!ready)&&attempts<80)timer=setTimeout(start,250);
}
if(typeof document!=='undefined'&&typeof setInterval==='function'){const t=setInterval(()=>{try{if(document.body&&!byId(IDS.floating)&&showFloating())addFloating();}catch{}},4000);t?.unref?.();}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
