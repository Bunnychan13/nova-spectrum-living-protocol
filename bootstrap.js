/**
 * NOVA native integration. This module has no imports at initialization time.
 * It remains usable even if the primary UI module fails to load.
 */
export const VERSION='0.5.1';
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
 const uiUrl=new URL('./index.js?v=0.5.1',import.meta.url);
 if(loadAttempts++)uiUrl.searchParams.set('retry',String(loadAttempts));
 modulePromise=import(uiUrl.href).then(ui=>{
  Ui=ui;failure='';ui.setLauncherPreference?.(showFloating());const legacy=byId(IDS.floating);if(legacy)legacy.style.display='none';status('NOVA '+VERSION+' · готова к работе.');return ui;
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
 checkbox.addEventListener('change',()=>{try{localStorage.setItem(FLOAT_KEY,checkbox.checked?'1':'0');}catch{}const el=byId(IDS.floating);if(Ui){Ui.setLauncherPreference?.(checkbox.checked);if(el)el.style.display='none';}else if(el)el.style.display=checkbox.checked?'flex':'none';});
 const auto=outer.querySelector('[data-nova-auto]'),theme=outer.querySelector('[data-nova-theme]');
 const sync=()=>{const p=Ui?.getNovaPreferences?.();if(!p)return;if(auto)auto.checked=p.auto;if(theme)theme.value=p.theme;};
 if(auto)auto.addEventListener('change',()=>loadUi().then(ui=>ui.setNovaPreference('auto',auto.checked)).catch(()=>{}));
 if(theme)theme.addEventListener('change',()=>loadUi().then(ui=>ui.setNovaPreference('theme',theme.value)).catch(()=>{}));
 outer.addEventListener?.('click',()=>setTimeout(sync,0));
 parent.append(outer);if(context())loadUi().then(sync).catch(()=>{});
 status(Ui?'NOVA '+VERSION+' · готова к работе.':failure?'Ошибка запуска NOVA: '+failure:'NOVA '+VERSION+' · загрузка');
 return true;
}
function addFloating(){
 if(!document.body||byId(IDS.floating))return;
 const el=document.createElement('button');el.id=IDS.floating;el.type='button';el.title='Открыть NOVA · Протокол Спектр';el.setAttribute('aria-label','Открыть NOVA · Протокол Спектр');el.textContent='✦';
 Object.assign(el.style,{position:'fixed',left:'12px',bottom:'calc(84px + env(safe-area-inset-bottom, 0px))',width:'40px',height:'40px',border:'1px solid #d2ae75',borderRadius:'50%',background:'#312722',color:'#f9dab0',fontSize:'24px',lineHeight:'1',alignItems:'center',justifyContent:'center',display:!Ui&&showFloating()?'flex':'none',padding:'0',boxShadow:'0 2px 9px #0006',zIndex:'2147483500',cursor:'pointer',touchAction:'manipulation'});
 el.addEventListener('click',()=>openNativeNova());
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
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
