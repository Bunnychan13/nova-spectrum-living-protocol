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
