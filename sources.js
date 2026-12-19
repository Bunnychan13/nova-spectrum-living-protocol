// Independent SillyTavern integration. Source choices are stored per chat.
export const CARD='__card', PERSONA='__persona';
export const bookKey=name=>'book/'+name;
export function discoverSources(c,api={}){
 const ch=c?.characters?.[c.characterId], p=c?.powerUserSettings||{};
 const rows=new Map();
 const put=(name,origin,linked=true)=>{if(typeof name==='string'&&name.trim()&&!rows.has(bookKey(name)))rows.set(bookKey(name),{key:bookKey(name),name,origin,linked});};
 const d=ch?.data||ch||{};
 rows.set(CARD,{key:CARD,name:'Карточка персонажа',origin:'персонаж',linked:true});
 rows.set(PERSONA,{key:PERSONA,name:'Описание персоны',origin:'персона',linked:true});
 put(d.extensions?.world,'персонаж');
 const avatar=String(ch?.avatar||'').replace(/\.[^.]+$/,'');
 for(const item of api.world_info?.charLore||[])if(item.name===avatar)for(const name of item.extraBooks||[])put(name,'персонаж');
 put(c?.chatMetadata?.world_info,'чат');
 put(p.persona_description_lorebook,'персона');
 for(const name of api.selected_world_info||[])put(name,'глобальный');
 for(const name of api.world_names||[])put(name,'доступный',false);
 return [...rows.values()];
}
export const isSelected=(s,row)=>Object.hasOwn(s.sourceChoices||{},row.key)?!!s.sourceChoices[row.key]:row.linked;
export function cardText(c){const ch=c?.characters?.[c.characterId],d=ch?.data||ch||{};return [d.name||c?.name2,d.description,d.personality,d.scenario].filter(x=>typeof x==='string'&&x.trim()).join('\n').slice(0,8000);}
export function personaText(c){return String(c?.powerUserSettings?.persona_description||'').slice(0,6500);}
export function mergeBook(archive,next,name){
 const prefix=bookKey(name)+'/';
 const old=archive.items.filter(x=>x.book===name||x.id.startsWith(prefix));
 const legacy=archive.worldName===name?archive.items.filter(x=>!x.book):[];
 const oldById=new Map([...old,...legacy].map(x=>[x.id.startsWith(prefix)?x.id:prefix+x.id,x]));
 const items=next.items.map(x=>({...x,id:prefix+x.id,book:name}));
 const kept=archive.items.filter(x=>!old.includes(x)&&!legacy.includes(x));
 const levels={...archive.levels}, publicIds=new Set(archive.publicIds);
 for(const x of [...old,...legacy]){delete levels[x.id];publicIds.delete(x.id);}
 for(const x of items){const prev=oldById.get(x.id), shortId=x.id.slice(prefix.length);if(prev){if(Object.hasOwn(archive.levels,prev.id))levels[x.id]=archive.levels[prev.id];if(archive.publicIds.includes(prev.id))publicIds.add(x.id);}else if(Object.hasOwn(next.levels,shortId))levels[x.id]=next.levels[shortId];}
 return {...archive,name:'Подключённые источники',items:[...kept,...items].slice(0,2500),levels,publicIds:[...publicIds],worldName:undefined};
}
export function sourceExcerpt(s,rows,c,scene){
 let out=[]; if(rows.some(r=>r.key===PERSONA&&isSelected(s,r)))out.push('ПЕРСОНА ИГРОКА: '+personaText(c));
 if(rows.some(r=>r.key===CARD&&isSelected(s,r)))out.push('КАРТОЧКА БОТА (не игрок): '+cardText(c));
 const picked=new Set(rows.filter(r=>r.key.startsWith('book/')&&isSelected(s,r)).map(r=>r.name));
 const words=String(scene+' '+c?.name1+' '+c?.name2+' '+personaText(c)).toLowerCase();
 const ranked=s.archive.items.filter(x=>!x.book||x.book.startsWith('JSON: ')||picked.has(x.book)).map(x=>({x,score:x.keys.reduce((n,k)=>n+(k.length>2&&words.includes(k.toLowerCase())?1:0),0)})).sort((a,b)=>b.score-a.score);
 let budget=16000;
 for(const {x} of ranked){if(budget<250)break;const entry=('Лорбук '+(x.book||s.archive.name)+': '+x.title+'\n'+x.content.slice(0,1800)).slice(0,budget);out.push(entry);budget-=entry.length;}
 return out.join('\n\n');
}
