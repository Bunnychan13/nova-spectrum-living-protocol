import {test} from 'node:test';
import assert from 'node:assert/strict';
test('native controls mount idempotently and survive without the main UI',async()=>{
 const nodes=new Map();
 function el(tag='div'){
  const item={tag,style:{},children:[],handlers:{},textContent:'',append(...arr){for(const x of arr){this.children.push(x);if(x.id)nodes.set(x.id,x);}},setAttribute(){},addEventListener(k,f){this.handlers[k]=f;},querySelector(s){return this.slots?.[s];},get firstElementChild(){return this.children[0];}};
  Object.defineProperty(item,'innerHTML',{set(html){this.html=html;const b=el(),c=el('input');this.slots={'[data-nova-buttons]':b,'[data-nova-floating]':c};const status=el();status.id='nova-spectrum-status';nodes.set(status.id,status);},get(){return this.html;}});
  return item;
 }
 const body=el(),wand=el(),settings=el();
 nodes.set('extensionsMenu',wand);nodes.set('extensions_settings2',settings);
 let ready;
 globalThis.document={body,readyState:'loading',addEventListener(k,f){ready=f;},getElementById(id){return nodes.get(id)||null;},createElement:el,createTextNode:t=>({textContent:t})};
 const {ensureNativeEntries,openNativeNova}=await import('./bootstrap.js');
 assert.equal(typeof ready,'function');
 assert.deepEqual(ensureNativeEntries(),{wand:true,settings:true});
 ensureNativeEntries();
 assert.equal(wand.children.length,1);assert.equal(settings.children.length,1);assert.equal(body.children.length,1);
 assert.ok(nodes.get('nova-spectrum-wand'));assert.ok(nodes.get('nova-spectrum-floating'));assert.ok(nodes.get('nova-spectrum-settings'));
 await openNativeNova();
 assert.match(nodes.get('nova-spectrum-status').textContent,/ещё загружается/);
 delete globalThis.document;
});
