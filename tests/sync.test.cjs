'use strict';
// Two isolated clients. Intercept all requests, including the SDK, before navigation.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const sdk=`
export const initializeApp=getAuthStub, getAuth=getAuthStub, initializeFirestore=getAuthStub,
 persistentLocalCache=getAuthStub, persistentMultipleTabManager=getAuthStub, setPersistence=getAuthStub,
 serverTimestamp=getAuthStub;
function getAuthStub(){return {}}
export function onAuthStateChanged(_,f){window.signIn=f;f({uid:'test',email:'synthetic'})}
export const collection=(_,prefix,uid)=>uid,doc=(_,prefix,uid,name,key)=>key;
export function onSnapshot(uid,opts,next,error){
 if(uid!=='test')throw Error('Wrong account');
 window.listener=next;window.disconnect=error;
 window.pull=async()=>next({metadata:{},docs:Object.entries(await readServer()).map(([id,data])=>({id,data:()=>data}))});
 window.pull();
 return ()=>{};
}
export async function runTransaction(_,callback){
 const writes={};
 const result=await callback({
  get:async key=>{
   const data=(await readServer())[key];
   if(key===window.failKey)throw Error('synthetic failure');
   return {exists:()=>!!data,data:()=>data};
  },
  set:(key,value)=>{writes[key]=value}
 });
 if(window.pauseWrite)await new Promise(resolve=>window.releaseWrite=resolve);
 await commit(writes);
 return result;
}`;
const server={},errors=[];
const journal='liftlog.v1',queue=journal+'.cloud17',k='w_2026-12-01_Tuesday';
const record=(notes,n=1)=>({date:'2026-12-01',day:'Tuesday',notes,exercises:[{name:'Leg Press',
 sets:Array.from({length:n},()=>({weight:'45',reps:'10',rir:''}))}]});
const showHistory=async p=>{
 await p.evaluate(()=>{tab('history');const m=document.querySelector('#hMonth');m.value='2026-12';m.dispatchEvent(new Event('change'))});
};
const status=(p,value)=>p.waitForFunction(([key,badge])=>
 document.querySelector('[data-key="'+key+'"] .h-state')?.textContent===badge,[k,value]);
const get=p=>p.evaluate(()=>records());
const edit=(p,v)=>p.evaluate(([k,v])=>{applyRecord(k,v);return persist()},[k,v]);
const flush=p=>p.evaluate(()=>flush());
const pull=p=>p.evaluate(()=>window.pull());
const wait=p=>p.waitForFunction(()=>ready&&!busy);
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 async function client(seed={},offlineStart=false){
  const page=await browser.newPage({serviceWorkers:'block'});
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('readServer',()=>structuredClone(server));
  await page.exposeFunction('commit',writes=>Object.assign(server,writes));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),file=u.pathname.slice(1);
   if(u.host==='www.gstatic.com'&&offlineStart&&file.endsWith('firebase-auth.js')&&!u.search)return route.abort();
   if(u.host==='www.gstatic.com')return route.fulfill({contentType:'text/javascript',body:sdk});
   if(u.host==='localhost'&&['index.html','analytics.js','analytics-ui.js','history.js','instructions.js','analytics.css'].includes(file))
    return route.fulfill({path:path.join(__dirname,'..',file)});
   return route.abort();
  });
  await page.addInitScript(seed=>{
   if(localStorage.getItem('liftlog.v1')===null)
    for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v);
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    const budget=localStorage.getItem('testLimit');
    if(budget&&k==='liftlog.v1.cloud17'&&v.length+localStorage.getItem('liftlog.v1').length>+budget)
     throw new DOMException('Simulated storage limit','QuotaExceededError');
    if(window.blockKey===k)throw new DOMException('Test quota','QuotaExceededError');
    return set.call(this,k,v);
   };
  },seed);
  await page.goto('http://localhost/index.html');
  return page;
 }
 try{
  // A V2.2 journal fits, but writing a duplicate of every archive exceeds the limit.
  const prior={record:'previous',local:'a'.repeat(480000)};
  const archive={prior,first:{record:'first',local:'b'.repeat(620000)},second:{record:'second',local:'c'.repeat(660000)}};
  const workout=record('offline workout');
  const raw=JSON.stringify({archive,sessions:[workout],drafts:{'2026-12-01|Tuesday':workout},cardio:[]});
  server.archive_prior={value:prior};
  const large=await client({testLimit:'2500000',[journal]:raw,
   [queue]:JSON.stringify({uid:'test',base:{archive_prior:prior},pending:{}})});
  await large.waitForFunction(()=>ready||queueFailed);
  assert.equal(await large.evaluate(()=>document.querySelector('#cloudDetail').textContent.includes('could not be saved')),false,'Queue should fit without duplicating archives');
  assert.equal(await large.evaluate(()=>Object.keys(meta.pending).length),4);
  await large.reload();await wait(large);await flush(large);
  assert.equal(await large.evaluate(()=>Object.keys(meta.pending).length),0);
  assert.equal(await large.evaluate(q=>localStorage.getItem(q).length,queue)<10000,true);
  assert.equal(await large.evaluate(j=>localStorage.getItem(j),journal),raw);
  for(const name of ['first','second'])assert.deepEqual(JSON.parse(server['archive_'+name].value),archive[name]);
  assert.deepEqual(JSON.parse(server[k].value),workout);
  assert.deepEqual(JSON.parse(server['d_2026-12-01%7CTuesday'].value),workout);
  await large.reload();await wait(large);
  assert.equal(await large.evaluate(()=>Object.keys(meta.pending).length),0);
  await large.close();
  for(const id of Object.keys(server))delete server[id];
  const a=await client(),b=await client();await wait(a);await wait(b);
  await edit(a,record('base'));await flush(a);await pull(b);
  assert.deepEqual((await get(b))[k],record('base'));
  await showHistory(b);await status(b,'Synced');
  await b.context().setOffline(true);await edit(b,record('phone',2));await flush(b);
  assert.equal(JSON.parse(server[k].value).notes,'base');
  await status(b,'Pending');
  await b.reload();assert.equal((await get(b))[k].notes,'phone');
  await edit(a,record('mac'));await flush(a);
  await b.context().setOffline(false);await wait(b);await flush(b);await pull(a);
  await showHistory(a);await status(a,'Synced');
  const merged=await get(a);
  assert.equal(merged[k].notes,'phone');
  assert.deepEqual(Object.values(merged).filter(r=>r.record===k).map(r=>r.local.notes).sort(),['mac','phone']);
  assert.deepEqual(merged,await get(b));
  await a.evaluate(()=>window.pauseWrite=true);
  await edit(a,record('first'));const upload=flush(a);
  await a.waitForFunction(()=>window.releaseWrite);
  await edit(a,record('newer'));await a.evaluate(()=>{window.pauseWrite=false;window.releaseWrite()});
  await upload;await flush(a);assert.equal(JSON.parse(server[k].value).notes,'newer');
  await a.evaluate(k=>{window.failKey=k;db.custom={theme:'mint'}},k);
  await edit(a,record('retry'));await flush(a);
  assert.equal(JSON.parse(server.custom_theme.value),'mint');
  assert.deepEqual(await a.evaluate(()=>Object.keys(meta.pending)),[k]);
  await status(a,'Error');
  await a.evaluate(()=>window.failKey=null);await flush(a);
  await status(a,'Synced');
  await b.evaluate(()=>{tab('workout');document.querySelector('#notes').focus()});await pull(b);
  assert.equal((await get(b))[k].notes,'phone');
  await b.evaluate(()=>document.activeElement.blur());
  await b.waitForFunction(k=>records()[k].notes==='retry',k);
  await a.evaluate(()=>{window.oldListener=window.listener;window.signIn({uid:'different'})});
  await a.evaluate(()=>window.oldListener({metadata:{},docs:[{id:'custom_theme',data:()=>({value:'blue'})}]}));
  assert.equal((await get(a)).custom_theme,'mint');
  await a.evaluate(()=>window.signIn({uid:'test'}));await wait(a);
  await a.evaluate(()=>{window.disconnect(Error('offline'));window.dispatchEvent(new Event('online'))});await wait(a);
  await status(a,'Synced');
  await a.evaluate(()=>window.signIn(null));await status(a,'Local only');
  await a.evaluate(()=>window.signIn({uid:'test'}));await wait(a);
  await a.context().setOffline(true);await status(a,'Checking');
  await a.context().setOffline(false);await wait(a);await status(a,'Synced');
  const before=await get(a);
  server[k]={encoding:'json-v1',value:'{bad'};
  await pull(a);assert.deepEqual(await get(a),before);
  assert(await a.evaluate(k=>!!syncErrors[k],k));
  server[k]={value:record('recovered')};
  await a.evaluate(key=>window.blockKey=key,journal);await pull(a);
  assert.deepEqual(await get(a),before);
  await a.evaluate(()=>{window.blockKey=null;resumeSync(true)});
  await a.waitForFunction(k=>records()[k].notes==='recovered',k);
  await a.evaluate(key=>window.blockKey=key,queue);await edit(a,record('queue error'));await flush(a);
  assert.equal(server[k].value.notes,'recovered');
  await a.evaluate(()=>{window.blockKey=null;resumeSync(true)});await wait(a);await flush(a);
  assert.equal(JSON.parse(server[k].value).notes,'queue error');
  await edit(a,null);await flush(a);await pull(b);
  assert.equal((await get(b))[k],undefined);
  assert(Object.values(await get(b)).some(v=>v.record==='deleted sessions'&&v.local.notes==='queue error'));
  const deleted=Object.values(await get(b)).find(v=>v.record==='deleted sessions'&&v.local.notes==='queue error');
  await edit(b,record('replacement'));
  b.on('dialog',d=>d.accept());
  const importJSON=async data=>b.locator('#file').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await importJSON(deleted);
  await b.waitForFunction(k=>records()[k]?.notes==='queue error',k);
  assert(Object.values(await get(b)).some(v=>v.record===k&&v.local.notes==='replacement'));
  const stable=await get(b);
  await importJSON({version:3,sessions:[],drafts:{bad:{}}});
  await b.waitForFunction(()=>document.querySelector('#status').textContent.includes('Import failed'));
  assert.deepEqual(await get(b),stable);
  await b.evaluate(()=>{
   for(const [i,day] of ['Tuesday','Friday','Sunday'].entries()){
    if(planFor(day).work.reduce((n,s)=>n+s[1],0)!==[19,19,24][i])throw Error('Unexpected default set count');
   }
   for(const version of [1,2,3]){
    const fixture={version,sessions:[{day:'Sunday',date:'2025-01-05',exercises:[{name:'Legacy lift',sets:[{reps:8,weight:10,rir:2}]}]}]};
    const plan=migrationPlan(fixture,db);
    if(plan.counts.added!==1||migrationPlan(fixture,plan.out).counts.duplicates!==1)throw Error('Merge failed');
   }
  });
  const cold=await client({},true);
  await cold.waitForFunction(()=>!initializing&&!initialized);
  await cold.evaluate(()=>window.dispatchEvent(new Event('online')));await wait(cold);
  await a.evaluate(key=>window.blockKey=key,journal);
  await edit(a,record('unsaved'));await status(a,'Unsaved');
  await a.evaluate(()=>document.querySelector('#save').click());
  assert.match(await a.locator('#status').textContent(),/Could not save/);
  for(const key of [journal,queue]){
   const c=await client({[key]:'unreadable'});
   await c.waitForFunction(()=>initialized);
   assert.equal(await c.evaluate(key=>localStorage.getItem(key),key),'unreadable');
   assert.equal(await c.evaluate(()=>ready),false);
  }
  const local=record('local reversion');
  const stale=await client({
   [journal]:JSON.stringify({sessions:[local],drafts:{}}),
   [queue]:JSON.stringify({uid:'test',base:{[k]:local},pending:{[k]:{base:local,value:record('outdated edit')}}})
  });
  assert.equal(await stale.evaluate(k=>meta.pending[k]?.value.notes,k),'local reversion');
  await stale.close();
  assert.deepEqual(errors,[]);
  console.log('Two-client mock sync, offline conflict archives, delayed writes, retry, account isolation, deletion and storage failures passed.');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
