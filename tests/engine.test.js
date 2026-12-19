import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.js';
const subject=(kind,mode='bureau')=>{let s=E.fresh();s.enabled=true;s.profile.kind=kind;s.profile.mode=mode;E.normalizeMode(s);return s;};
test('routine exactly once each morning for both sensory species',()=>{
 for(const kind of ['hound','canary']){const s=subject(kind);s.time.period='Утро';assert.equal(E.routine(s),true);assert.equal(s.tasks.length,4);assert.equal(E.routine(s),false);s.time.day++;assert.equal(E.routine(s),true);assert.equal(s.tasks.length,8);}
});
test('civilian and curse have no Bureau duties',()=>{for(const kind of ['civilian','curse']){const s=subject(kind);s.time.period='Утро';assert.equal(E.routine(s),false);E.incident(s,()=>0);assert.equal(s.tasks.length,0);assert.equal(s.incidents.length,1);}});
test('hidden role cannot see Bureau incidents or inject tasks',()=>{const s=subject('hound');E.incident(s,()=>0);assert.match(E.buildPrompt(s),/Незавершённые цели/);s.profile.mode='hidden';assert.equal(E.visibleEvent(s,s.incidents[0]),false);assert.doesNotMatch(E.buildPrompt(s),/Незавершённые цели|Неясная сигнатура/);});
test('incident is pending and inserted into prompt',()=>{let s=subject('canary');const event=E.incident(s,()=>0);assert.equal(event.status,'pending');assert.match(E.buildPrompt(s),/Возможные завязки/);event.status='observed';assert.doesNotMatch(E.buildPrompt(s),/Возможные завязки/);});
test('state changes are bounded and not fabricated from empty metrics',()=>{let s=subject('resonator');s.metrics.stability=90;E.applyAnalysis(s,{deltas:{stability:10000,potential:10,unknown:555}});assert.equal(s.metrics.stability,100);assert.equal(s.metrics.potential,undefined);assert.equal(s.metrics.unknown,undefined);});
test('archive import, regex matching, closed access',()=>{let s=subject('resonator');s.archive=E.importArchive({entries:{0:{comment:'Проклятия',key:['/прокляти[ея]/i'],content:'Лор'},1:{comment:'Disabled',key:['проклятие'],content:'x',disable:true}}});assert.deepEqual(E.matchKeys(s.archive.items,'Появилось проклятие'),['0']);assert.equal(s.archive.items.length,1);assert.equal(E.archiveVisible(s,'0'),false);s.archive.levels[0]=2;assert.equal(E.archiveVisible(s,'0'),false);s.profile.clearance=2;assert.equal(E.archiveVisible(s,'0'),true);s.profile.mode='hidden';assert.equal(E.archiveVisible(s,'0'),false);s.archive.publicIds.push('0');assert.equal(E.archiveVisible(s,'0'),true);});
test('unrelated chats disabled and parsing rejects invalid text',()=>{assert.equal(E.buildPrompt(E.fresh()),'');assert.throws(()=>E.parseReport('not json'));assert.deepEqual(E.parseReport('```json\n{"deltas":{}}\n```'),{deltas:{}});});
test('canon profiles are distinct from generations',()=>{assert.ok(E.PROFILES.hound.includes('Бета — тактик'));assert.ok(E.PROFILES.canary.includes('Территориальный'));assert.ok(E.PROFILES.resonator.includes('Манипулятор спектра (Shaper)'));});
test('v1 metadata migrates with new collections and preserves old values',()=>{
 const s=E.hydrate({version:1,enabled:true,profile:{name:'A',kind:'hound',mode:'bureau'},metrics:{stability:61}});
 assert.equal(s.version,4);assert.equal(s.profile.name,'A');assert.equal(s.metrics.stability,61);assert.deepEqual(s.achievements,[]);assert.deepEqual(s.people,[]);
});
test('completion, chronology, telemetry history and relationship updates',()=>{
 const s=subject('canary');s.time.period='Утро';E.routine(s);s.metrics.stability=60;
 E.snapshot(s);E.applyAnalysis(s,{deltas:{stability:4},people:[{name:'Куратор',role:'Куратор',note:'Назначен'}],facts:['Состоялся осмотр'],condition:'Стабильно'});
 assert.equal(s.readings.length,2);assert.equal(s.people.length,1);assert.equal(s.facts.length,1);assert.equal(s.medical.condition,'Стабильно');
 for(const t of s.tasks)E.completeTask(s,t.id);
 assert.equal(s.achievements[0].id,'routine-first');
 assert.ok(s.tasks.every(t=>t.progress===100));
});
test('proposal access, task and lore context are explicit and isolated',()=>{
 const s=subject('hound');s.archive=E.importArchive({entries:{0:{comment:'Гончие',key:['гончая'],content:'Лор о следах'},1:{comment:'Тайна',key:['гончая'],content:'СЕКРЕТ'}}});s.matches=['0','1'];
 assert.match(E.activeLore(s),/Лор о следах/);assert.doesNotMatch(E.activeLore(s),/СЕКРЕТ/);
 const event=E.proposal(s,{title:'Новая сигнатура',description:'Неподтверждённое сообщение',rank:'II',goal:'Проверить сигнал'});
 assert.equal(event.status,'pending');assert.equal(s.tasks[0].id,event.id+'-task');E.remember(s,'Служебное дело');
 s.profile.mode='public';assert.equal(E.activeLore(s),'');assert.doesNotMatch(E.buildPrompt(s),/Новая сигнатура|Служебное дело/);
});
test('null malformed report list items do not crash',()=>{
 const s=subject('resonator');assert.doesNotThrow(()=>E.applyAnalysis(s,{incidents:[null],assignments:[null],news:[null],progress:[null],people:[null]}));
});
test('role identification requires evidence, preserves manually confirmed profile',()=>{
 const s=E.fresh();s.enabled=true; E.applyAnalysis(s,{profile:{kind:'canary',mode:'bureau'}});assert.equal(s.profile.kind,'unknown');
 E.applyAnalysis(s,{profile:{kind:'canary',mode:'bureau',evidence:'Персона указана как Канарейка',subtype:'Стабилизатор'},date:'15 октября 2024',initialMetrics:{stability:72}});
 assert.equal(s.profile.kind,'canary');assert.equal(s.profile.mode,'bureau');assert.equal(s.metrics.stability,72);assert.equal(s.time.date,'15 октября 2024');
 s.profileLocked=true;E.applyAnalysis(s,{profile:{kind:'hound',mode:'bureau',evidence:'Другой персонаж'}});assert.equal(s.profile.kind,'canary');
});

test('model fills missing values, local fallback is marked and may be refined',()=>{
 const s=subject('canary');E.applyProfile(s,{initialMetrics:{potential:'75%',sync:61}});
 assert.equal(s.metrics.potential,75);assert.equal(s.metricSources.potential,'model');
 E.fillMissingMetrics(s,{},true);assert.equal(E.missingMetrics(s).length,0);assert.equal(s.metricSources.reserve,'estimated');
 E.fillMissingMetrics(s,{initialMetrics:{reserve:83}});assert.equal(s.metrics.reserve,83);assert.equal(s.metricSources.reserve,'model');
});
test('news excludes rumors and changes an announcement into observed event',()=>{
 const s=subject('civilian');assert.equal(E.addNews(s,{title:'Слух о Бюро',description:'Сплетни'}),false);
 E.addNews(s,{title:'Выставка',description:'Завтра',kind:'scheduled'});E.addNews(s,{title:'Выставка',description:'Открылась',kind:'observed'});
 assert.equal(s.news.length,1);assert.equal(s.news[0].kind,'observed');assert.match(E.buildPrompt(s),/Состоялось/);
});
test('recover fenced JSON with trailing comma and reject truncated report',()=>{
 assert.deepEqual(E.parseReport('Предисловие: {"initialMetrics":{"sync":60,},}'),{initialMetrics:{sync:60}});
 assert.throws(()=>E.parseReport('{"profile":'));
});

test('daytime first synchronization creates sensory routine without erasing known medical status',()=>{
 const s=subject('canary');s.time.period='День';s.medical.collar='Активен';s.medical.inhibitor='Принят';
 assert.equal(E.routine(s),true);assert.equal(s.medical.collar,'Активен');assert.equal(s.medical.inhibitor,'Принят');
 assert.equal(E.routine(s),false);assert.equal(s.tasks.length,4);
 s.time.day++;assert.equal(E.routine(s),true);assert.equal(s.medical.inhibitor,'Не отмечено');
});
