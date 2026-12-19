import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../engine.js';
test('extension renders mock chat, registers hooks and injects active state',async()=>{
 const state=fresh();state.enabled=true;state.profile.kind='hound';state.profile.mode='bureau';
 const listeners={},prompts=[],meta={nova_spectrum_living_protocol_v1:state};
 const node=()=>({append(){},attachShadow(){const r=node();globalThis.mockRoot=r;return r;},addEventListener(){},innerHTML:''});
 const body=node();body.dataset={};body.append=()=>{};
 globalThis.document={body,createElement:()=>node()};
 globalThis.SillyTavern={getContext:()=>({getCurrentChatId:()=> 'mockchat',chatMetadata:meta,chat:[],event_types:{CHAT_CHANGED:'chat',MESSAGE_RECEIVED:'message',MESSAGE_SENT:'sent',APP_READY:'ready'},eventSource:{on:(n,f)=>listeners[n]=f},setExtensionPrompt:(...a)=>prompts.push(a),saveMetadata:()=>Promise.resolve()})};
 await import('../index.js');
 assert.ok(listeners.chat);assert.ok(listeners.message);
 assert.match(prompts.at(-1)[1],/Гончая/);
 // When the user switches to an unrelated chat, no state injection remains.
 meta.nova_spectrum_living_protocol_v1=undefined;
 listeners.chat();
 assert.equal(prompts.at(-1)[1],'');
 delete globalThis.document;delete globalThis.SillyTavern;delete globalThis.mockRoot;
});
test('dashboard renders, controls operate and model response changes saved chat state',async()=>{
 const state=fresh();state.enabled=true;state.profile.kind='canary';state.profile.mode='bureau';state.time.period='Утро';state.metrics.stability=65;
 const listeners={},prompts=[],meta={nova_spectrum_living_protocol_v1:state},created=[];
 const node=()=>{const r={handlers:{},style:{},dataset:{},children:[],append(...a){this.children.push(...a)},attachShadow(){const r=node();globalThis.mockRoot=r;return r;},addEventListener(k,f){this.handlers[k]=f;},innerHTML:''};created.push(r);return r;};
 const body=node();globalThis.document={body,createElement:()=>node(),baseURI:'http://localhost/'};
 const context={getCurrentChatId:()=> 'mockchat2',chatMetadata:meta,chat:[{name:'NPC',mes:'Наступило утро. Канарейка прошла осмотр.',send_date:'1'}],event_types:{CHAT_CHANGED:'chat',MESSAGE_RECEIVED:'message',MESSAGE_SENT:'sent'},eventSource:{on:(n,f)=>listeners[n]=f},setExtensionPrompt:(...a)=>prompts.push(a),saveMetadata:()=>Promise.resolve(),generateRaw:async()=>JSON.stringify({deltas:{stability:4},period:'Утро',facts:['Пройден осмотр']})};
 globalThis.SillyTavern={getContext:()=>context};
 const ui=await import('../index.js?test=dashboard');
 ui.openNova();
 const root=globalThis.mockRoot,mount=root.children[1];
 assert.match(mount.innerHTML,/Оперативная лента/);assert.doesNotMatch(mount.innerHTML,/bottom-nav|side-nav/);assert.match(mount.innerHTML,/nova-pixel/);assert.match(mount.innerHTML,/syncAll/);assert.match(mount.innerHTML,/Медконтроль/);assert.match(mount.innerHTML,/core-banner/);ui.closeNova();assert.doesNotMatch(mount.innerHTML,/nova-launcher/);ui.setLauncherPreference(false);assert.doesNotMatch(mount.innerHTML,/nova-launcher/);ui.setLauncherPreference(true);ui.openNova();
 const click=(action,extra={})=>root.handlers.click({target:{closest:s=>s==='[data-action]'?{dataset:{action,...extra}}:null}});
 click('routine');click('nav',{tab:'tasks'});
 assert.match(mount.innerHTML,/Проверка ошейника/);
 const id=meta.nova_spectrum_living_protocol_v1.tasks.find(t=>t.title==='Проверка ошейника').id;
 click('taskDone',{id});assert.equal(meta.nova_spectrum_living_protocol_v1.medical.collar,'Активен');
 click('analyze');await new Promise(r=>setTimeout(r,10));
 assert.equal(meta.nova_spectrum_living_protocol_v1.metrics.stability,69);
 assert.equal(meta.nova_spectrum_living_protocol_v1.facts[0].text,'Пройден осмотр');assert.equal(meta.nova_spectrum_living_protocol_v1.metrics.reserve,65);assert.equal(meta.nova_spectrum_living_protocol_v1.metricSources.reserve,'estimated');
 click('nav',{tab:'settings'});assert.match(mount.innerHTML,/Оформление/);
 root.handlers.change({target:{dataset:{},name:'p:kind',value:'curse',tagName:'SELECT'}});
 assert.equal(meta.nova_spectrum_living_protocol_v1.profile.mode,'curse');
 click('nav',{tab:'home'});assert.match(mount.innerHTML,/Внутреннее восприятие/);
 assert.doesNotMatch(mount.innerHTML,/Назначения ·/);
 await new Promise(r=>setTimeout(r,350));
 delete globalThis.document;delete globalThis.SillyTavern;delete globalThis.mockRoot;
});
test('automatically selected linked lorebooks, independent IDs and saved checkbox overrides',async()=>{
 const S=await import('../sources.js'), E=await import('../engine.js');
 const c={characterId:0,characters:[{avatar:'Amory.png',data:{extensions:{world:'Spectrum'},description:'Куратор'}}],powerUserSettings:{persona_description_lorebook:'Iris',persona_description:'Ирис — Канарейка'},chatMetadata:{world_info:'Scene'}};
 const rows=S.discoverSources(c,{world_info:{charLore:[{name:'Amory',extraBooks:['Team']}]},world_names:['Spectrum','Iris','Scene','Team','Unrelated']});
 const s=E.fresh();assert.deepEqual(rows.filter(r=>S.isSelected(s,r)).map(r=>r.name),['Карточка персонажа','Описание персоны','Spectrum','Team','Scene','Iris']);
 const data={entries:{0:{uid:0,comment:'Гончие',key:['Гончая'],content:'Лор'}}};
 s.archive=S.mergeBook(s.archive,E.importArchive(data),'Spectrum');s.archive=S.mergeBook(s.archive,E.importArchive(data),'Iris');
 assert.equal(new Set(s.archive.items.map(x=>x.id)).size,2);
 s.sourceChoices[S.bookKey('Iris')]=false;
 assert.equal(rows.find(r=>r.name==='Iris').linked,true);assert.equal(S.isSelected(s,rows.find(r=>r.name==='Iris')),false);
 assert.doesNotMatch(S.sourceExcerpt(s,rows,c,'Гончая'),/Лорбук Iris:/);assert.match(S.sourceExcerpt(s,rows,c,'Гончая'),/Ирис — Канарейка/);
});

test('persona portrait belongs to the identity and never leaks another persona portrait',async()=>{
 const S=await import('../sources.js');
 const context={name1:'Никс Кальдер',userAvatar:'iris.png',powerUserSettings:{personas:{'iris.png':'Ирис Рен','nyx.png':'Никс Кальдер'}}};
 assert.equal(S.personaAvatar(context,'Никс Кальдер'),'nyx.png');
 assert.equal(S.personaAvatar(context,'Ирис Рен'),'iris.png');
 assert.equal(S.personaAvatar(context,'Незнакомый персонаж'),'');
 assert.equal(S.localAvatarUrl('nyx.png','http://localhost/'),'http://localhost/User%20Avatars/nyx.png');
 assert.equal(S.localAvatarUrl('https://unrelated.example/file.png','http://localhost/'),'');
});
