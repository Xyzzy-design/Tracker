'use strict';
// Run with Playwright available via NODE_PATH, and point to an archived previous shell.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const [priorIndex,priorWorker,fixturePath,screenshotDir]=process.argv.slice(2);
assert(priorIndex&&priorWorker,'Pass the previous index, service worker');
const root=path.resolve(__dirname,'..');
const historical=fixturePath?JSON.parse(fs.readFileSync(fixturePath,'utf8')):{
 version:3,drafts:{},custom:{},archive:{},cardio:[{id:'test',type:'Outdoor Running',date:'2026-11-04',durationSeconds:600,distance:1,notes:''}],
 sessions:[{day:'Tuesday',date:'2026-11-03',exercises:[
  {name:"Captain's Chair Knee Raise",sets:[{weight:'',reps:'12'}]},
  {name:'Leg Press',spec:['Leg Press',1,8,12,'load',''],sets:[{weight:'45',reps:'10'}]}
 ]}]
};
const version=fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/shell-v([\d.]+)/)[1];
const runtime=new Set(['index.html','sw.js','manifest.json','analytics.js','analytics-ui.js','history.js','instructions.js','analytics.css','icon-192.png','icon-512.png','apple-touch-icon.png']);
for(const file of fs.readdirSync(path.join(root,'guides')))if(file.endsWith('.webp'))runtime.add('guides/'+file);
const mime={webp:'image/webp',html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',png:'image/png'};
let previous=true;
const server=http.createServer((req,res)=>{
 const name=req.url==='/'?'index.html':req.url.slice(1);
 if(!runtime.has(name)){res.writeHead(404);res.end();return}
 const file=previous&&name==='index.html'?priorIndex:previous&&name==='sw.js'?priorWorker:path.join(root,name);
 res.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)],'Cache-Control':'no-store'});
 res.end(fs.readFileSync(file));
});
const selectors={nav:section=>'.analytics-nav [data-go="'+section+'"]', control:name=>'[data-control="'+name+'"]'};
const run=async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:932},timezoneId:'America/Chicago'});
  await context.route('https://**/*',request=>request.abort());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',d=>d.accept());
  await page.clock.setFixedTime(new Date('2026-12-04T21:00:00Z'));
  await page.goto(url);
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  await page.evaluate(backup=>{
   delete backup.version;
   backup.custom??={};
   backup.custom.plan_Friday={warm:[],work:[['Chest-Supported Dumbbell Row',2,8,12,'load','Custom']]};
   const record=backup.sessions[0],id='w_'+record.date+'_'+record.day;
   localStorage.setItem('liftlog.v1',JSON.stringify(backup));
   localStorage.setItem('liftlog.v1.cloud17',JSON.stringify({uid:'test-only',base:{[id]:null},pending:{[id]:{base:null,value:record}}}));
   localStorage.setItem('exercisejournal.theme','violet');
  },historical);
  await page.reload();
  const snapshot=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
  const before=await snapshot();
  previous=false;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
  await page.locator('#pwaUpdate').click();
  await page.waitForFunction(v=>document.querySelector('.header-title').textContent.includes(v),version);
  assert.deepEqual(await snapshot(),before);
  const assets=await page.evaluate(async v=>{const cache=await caches.open('exercise-journal-shell-v'+v);return (await cache.keys()).map(r=>new URL(r.url).pathname)},version);
  for(const file of ['index.html','analytics.js','analytics-ui.js','history.js','instructions.js','analytics.css'])assert(assets.includes('/'+file));
  await context.setOffline(true);
  await page.reload();
  await page.locator('[data-tab=progress]').click();
  await page.locator(selectors.control('period')).selectOption('all');
  const content=page.locator('[data-analytics-content]');
  if(fixturePath)assert.match(await content.textContent(),/140/);
  for(const section of ['Strength','Muscles','Consistency','Cardio','Insights','Overview']){
   await page.locator(selectors.nav(section)).click();
   assert(await content.locator('h3').count()>0,section+errors.join(' '));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.locator(selectors.nav('Strength')).click();
  await page.locator(selectors.control('exercise')).selectOption("Captain's Chair Knee Raise");
  assert.match(await content.textContent(),/Best-set reps/);
  await page.locator(selectors.control('exercise')).selectOption('Lat Row');
  assert.match(await content.textContent(),/no recorded working sets/);
  await page.locator(selectors.nav('Consistency')).click();
  await page.locator('.analytics-calendar [data-day]').last().click();
  await page.locator(selectors.nav('Cardio')).click();
  await page.locator(selectors.control('activity')).selectOption('Outdoor Running');
  await page.locator(selectors.control('cardioMetric')).selectOption('pace');
  await page.locator(selectors.control('period')).selectOption('custom');
  await page.locator(selectors.control('from')).fill('2026-11-01');
  await page.locator(selectors.control('to')).fill('2026-12-01');
  assert.deepEqual(await snapshot(),before,'Analytics must not write journal, theme, or outbox');
  await context.setOffline(false);
  await page.locator('[data-tab=workout]').click();
  await page.locator('#day').selectOption('Friday');
  await page.locator('#date').fill('2026-12-11');
  assert.match(await page.locator('#exercises').textContent(),/Chest-Supported Dumbbell Row/);
  await page.locator('.exercise [data-f=weight]').first().fill('45');
  await page.locator('.exercise [data-f=reps]').first().fill('10');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('liftlog.v1')).sessions.some(s=>s.date==='2026-12-11'));
  assert(saved);
  await page.locator('#timerStart').click();await page.locator('#timerPause').click();await page.locator('#timerFinish').click();
  await page.locator('#day').selectOption('Tuesday');
  await page.locator('#date').fill('2026-12-08');
  await page.locator('#warmPanel [data-warm]').first().check();
  assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('liftlog.v1')).drafts['2026-12-08|Tuesday'].warm[0].done));

  assert.equal(await page.locator('#exercises .exercise').count(),7);
  await page.locator('#addKneeRaise').click();
  assert.equal(await page.locator('#exercises .exercise').count(),8);
  assert(await page.locator('#optionalFinisher').isHidden());
  await page.locator('[data-tab=cardio]').click();
  await page.locator('#cNew').click();
  await page.locator('#cDuration').fill('20');await page.locator('#cSave').click();
  await page.locator('[data-tab=history]').click();
  const historyBefore=await snapshot();
  await context.setOffline(true);
  const cards=page.locator('#records .h-record');
  assert.equal(await page.locator('#hMonth').inputValue(),'2026-12');
  assert.match(await cards.first().textContent(),/1\/2 planned sets/);
  await cards.first().locator('summary').first().click();
  assert.match(await cards.first().textContent(),/45 lb × 10/);
  assert.match(await cards.first().textContent(),/1 remaining/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.HISTORY_PREVIEW)await page.screenshot({path:process.env.HISTORY_PREVIEW});
  await page.locator('#hFilter').click();
  await page.locator('#hStatus').selectOption('Incomplete');
  assert.equal(await cards.count(),2); // Partial workout and saved warm-up only.
  assert.match(await cards.last().textContent(),/0\/19 planned sets/);
  await page.locator('#hReset').click();
  await page.locator('#hKinds').getByText('Cardio').click();
  assert(await cards.count()>=1);
  await page.locator('#hKinds').getByText('All').click();
  await page.locator('#hPrev').click();
  assert.equal(await page.locator('#hMonth').inputValue(),'2026-11');
  if(!fixturePath){
   assert.deepEqual(await cards.evaluateAll(all=>all.map(d=>d.dataset.key)),['c_test','w_2026-11-03_Tuesday']);
   assert(!/planned sets/.test(await cards.last().textContent()));
  }
  await page.locator('#hFrom').fill('2026-12-11');
  await page.locator('#hTo').fill('2026-12-11');
  assert.equal(await cards.count(),1);
  await page.locator('#hReset').click();
  assert.deepEqual(await snapshot(),historyBefore,'Reviewing History must not write storage');
  await cards.first().locator('summary').first().click();
  await context.setOffline(false);
  await cards.first().getByText('Edit',{exact:true}).click();
  assert.equal(await page.locator('#date').inputValue(),'2026-12-11');
  await page.locator('[data-tab=more]').click();
  await page.locator('[data-tab=pool]').click();
  await page.evaluate(()=>{
   db.custom.exercise_Synthetic={name:'Synthetic',category:'Other',spec:['Synthetic',3,8,12,'load','']};
   renderPool();
  });
  await page.locator('#poolSearch').fill('Synthetic');
  await page.locator('#poolList').getByText('Synthetic',{exact:true}).click();
  await page.getByText('Muscle assignments',{exact:true}).click();
  await page.locator('[data-muscle=primary]').selectOption('Lateral deltoids');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('liftlog.v1')).custom.exercise_Synthetic.primary),'Lateral deltoids');
  await page.locator('#poolSearch').fill('Lat Row');
  assert.match(await page.locator('#poolList').textContent(),/Lat Row/);
  await page.locator('[data-tab=more]').click();
  await page.locator('[data-tab=plans]').click();
  await page.locator('#planSegments [data-value=Friday]').click();
  assert.match(await page.locator('#planList').textContent(),/Chest-Supported Dumbbell Row/);
  await page.locator('#resetPlan').click();
  assert.match(await page.locator('#planList').textContent(),/Lat Row/);
  const order=()=>page.locator('[data-plan-group=work] .plan-drag').evaluateAll(a=>a.map(b=>b.getAttribute('aria-label')));
  const initial=await order();
  assert.equal(await page.evaluate(()=>db.custom.plan_Friday.effectiveFrom),'2026-12-04');
  const handles=page.locator('[data-plan-group=work] .plan-drag');
  await handles.first().press('ArrowDown');
  assert.deepEqual(await order(),[initial[1],initial[0],...initial.slice(2)]);
  await handles.first().dragTo(handles.nth(1),{targetPosition:{x:8,y:32}});
  assert.deepEqual(await order(),initial);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('liftlog.v1')).drafts['2026-12-11|Friday'].exercises[0].name),'Chest-Supported Dumbbell Row');
  await page.locator('[data-tab=more]').click();
  await page.locator('[data-tab=data]').click();
  const download=page.waitForEvent('download');
  await page.locator('#json').click();
  assert.match((await download).suggestedFilename(),/^exercise-journal-.*\.json$/);
  const sampleBackup={version:3,sessions:[{date:'2025-05-06',day:'Tuesday',notes:'Synthetic browser import',
    exercises:[{name:'Leg Press',sets:[{weight:'45',reps:'8'}]}]}]};
  await page.locator('#file').setInputFiles({name:'synthetic-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(sampleBackup))});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('liftlog.v1')).sessions.some(s=>s.date==='2025-05-06'));
  for(const theme of ['blue','mint','violet']){
   await page.locator('#theme').evaluate((select,value)=>{select.value=value;select.dispatchEvent(new Event('change'))},theme);
   assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  }
  // Verify every illustration through the installed worker with the network off.
  await context.setOffline(true);
  await page.reload();
  await page.evaluate(async()=>{
    const active=Object.values(groups19).flat();
    for(const name of [...active,...archived19]){
      const entry=ExerciseGuide.guides[name];
      if(!entry?.[0]||!entry[2]||!entry[3]||(active.includes(name)&&!entry[1].includes('|')))throw Error('Missing instruction for '+name);
    }
    for(const src of ExerciseGuide.assets){
      const img=new Image();img.src=src;
      try{await img.decode()}catch(error){throw new Error('Offline guide '+src+': '+error.message)}
      if(img.naturalWidth!==512)throw Error(src);
    }
  });
  const rowName='Dumbbell Bent-Over Row';
  const openFriday=async()=>{
    await page.locator('[data-tab=workout]').click();
    await page.locator('#day').selectOption('Friday');
    await page.locator('#date').fill('2026-12-18');
  };
  await openFriday();
  const lat=page.locator('.exercise').filter({has:page.getByRole('heading',{name:/Lat Row$/})});
  const row=page.locator('.exercise').filter({has:page.getByRole('heading',{name:/Dumbbell Bent-Over Row/})});
  const beforeSwap=await page.evaluate(()=>planFor('Friday'));
  await lat.locator('[data-swap]').click();
  assert.equal(await page.locator('#swapChoice optgroup').first().getAttribute('label'),'Similar movements');
  assert.equal(await page.locator('#swapChoice option[value="Lat Pulldown"]').count(),0);
  await page.locator('#swapCancel').click();
  assert.equal(await row.count(),0);
  await lat.locator('[data-f=weight]').first().fill('100');
  await lat.locator('[data-f=reps]').first().fill('10');
  await lat.locator('[data-swap]').click();
  await page.locator('#swapChoice').selectOption(rowName);
  assert.match(await page.locator('#swapPreview').textContent(),/2 × 8–12/);
  await page.locator('#swapApply').click();
  assert.equal(await lat.locator('[data-f=reps]').count(),1);
  assert.equal(await lat.locator('[data-f=weight]').first().inputValue(),'100');
  assert.equal(await row.locator('[data-f=reps]').count(),2);
  assert.equal(await row.locator('[data-f=weight]').first().inputValue(),'');
  await row.locator('summary').click();
  // Opening <details> can precede Chromium scheduling its lazy image requests.
  const pictures=row.locator('.instruction img');
  assert.equal(await pictures.count(),2);
  for(const picture of await pictures.all()){
    const src=await picture.getAttribute('src');
    try{
      await picture.scrollIntoViewIfNeeded({timeout:5000});
      await page.waitForFunction(img=>img.complete,await picture.elementHandle(),{timeout:5000});
      await picture.evaluate(async img=>{
        if(!img.naturalWidth||!img.naturalHeight)throw Error('Image did not load');
        await img.decode();
      });
      assert(await picture.isVisible(),'Image hidden');
    }catch(error){throw new Error('Workout instruction '+src+': '+error.message)}
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.GUIDE_PREVIEW)await row.screenshot({path:process.env.GUIDE_PREVIEW});
  await row.locator('[data-f=weight]').first().fill('30');
  await row.locator('[data-f=reps]').first().fill('9');
  await page.reload();await openFriday();
  assert.equal(await row.locator('[data-f=reps]').first().inputValue(),'9');
  assert.deepEqual(await page.evaluate(()=>planFor('Friday')),beforeSwap);
  assert.deepEqual(await page.evaluate(()=>draft.planSnapshot),beforeSwap);
  assert.deepEqual(await page.evaluate(()=>[...JournalAnalytics.sessionPlan(draft)].filter(([n])=>n.includes('Row'))),[['Lat Row',1],[rowName,2]]);
  await page.locator('[data-tab=history]').click();
  assert.match(await page.locator('#records').textContent(),/Lat Row → Dumbbell Bent-Over Row/);
  await openFriday();
  const press=page.locator('.exercise').first();
  await press.locator('[data-swap]').click();
  await page.locator('#swapChoice').selectOption('Seated Dumbbell Shoulder Press');
  await page.locator('#swapApply').click();
  assert.match(await press.locator('h3').textContent(),/Seated Dumbbell Shoulder Press/);
  assert.deepEqual(await page.evaluate(()=>planFor('Friday')),beforeSwap);
  console.log('Offline instruction images, cancelled, full and partial substitutions, preserved plans and history passed.');
  const togglePool=async (name,archive)=>{
   await page.locator('[data-tab=more]').click();
   await page.locator('[data-tab=pool]').click();
   await page.locator('#poolFilter').selectOption(archive?'All':'Archived');
   await page.locator('#poolSearch').fill(name);
   await page.locator('#poolList').getByText(name,{exact:true}).click();
   await page.locator('#poolList').getByRole('button',{name:archive?'Archive':'Restore',exact:true}).click();
   await page.locator('[data-tab=workout]').click();
   assert.equal(await page.locator('#addToday option[value="'+name+'"]').count(),archive?0:1);
  };
  await togglePool('Dumbbell Hammer Curl',true);
  await page.reload();await openFriday();
  await press.locator('[data-swap]').click();
  assert.equal(await page.locator('#swapChoice option[value="Dumbbell Hammer Curl"]').count(),0);
  await page.locator('#swapCancel').click();
  await togglePool('Dumbbell Hammer Curl',false);
  assert.equal(await page.locator('#addToday option[value="Hack Squat"]').count(),1);
  const pull=page.locator('.exercise').filter({hasText:'Lat Pulldown'}).first();
  await pull.locator('[data-swap]').click();
  assert.equal(await page.locator('#swapChoice').inputValue(),'Assisted Pull-Up');
  await page.locator('#swapApply').click();
  const assisted=page.locator('.exercise').filter({hasText:'Assisted Pull-Up'}).first();
  await assisted.locator('[data-f=weight]').first().fill('40');
  await assisted.locator('[data-f=reps]').first().fill('8');
  assert.match(await assisted.textContent(),/Assist \(lb\)/);
  await page.locator('[data-tab=history]').click();
  assert.match(await page.locator('#records').textContent(),/40 lb assist × 8/);
  await page.locator('[data-tab=progress]').click();
  await page.locator(selectors.control('period')).selectOption('all');
  await page.locator(selectors.nav('Strength')).click();
  await page.locator(selectors.control('exercise')).selectOption('Assisted Pull-Up');
  assert.match(await content.textContent(),/Least assistance/);
  assert.match(await content.textContent(),/40 lb assist/);
  console.log('Archive, restore and assisted pull-up tracking passed.');
  assert.deepEqual(errors,[]);
  console.log('Local browser upgrade, offline operation, read-only Analytics, existing recording, timer, warm-up, history, pool, plans, backup and themes passed.');
  await context.close();

  const sample=(size)=>({
   drafts:{},archive:{},custom:{},
   sessions:Array.from({length:size},(_,i)=>{
    const date=new Date(Date.UTC(2026,11,4)-(size-i-1)*2*86400000).toISOString().slice(0,10);
    const plan=[['Machine Shoulder Press',3,8,12,'load'],['Lat Row',3,8,12,'load'],
     ['Leg Press',4,8,12,'load'],['Dumbbell Flat Bench Press',4,8,12,'load'],['Seated Leg Curl',4,8,12,'load'],
     ['Dumbbell Lateral Raise',4,8,12,'load']];
    return {date,day:['Tuesday','Friday','Sunday'][i%3],durationSeconds:3500-i%150,planSnapshot:{work:plan},
     exercises:plan.map(spec=>({name:spec[0],spec,sets:Array.from({length:spec[1]},()=>({weight:45+Math.floor(i/4)%22,reps:8+i%5}))}))};
   }),
   cardio:[{id:'a',type:'Outdoor Running',date:'2026-12-01',durationSeconds:1800,distance:3},{id:'b',type:'Incline Walking',date:'2026-11-15',durationSeconds:2100,speed:3.2,incline:0}]
  });
  const performance=[];
  for(const size of [0,156,468,780,2000]){
   const c=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
   await c.route('https://**/*',r=>r.abort());
   const p=await c.newPage();
   await p.clock.setFixedTime(new Date('2026-12-04T21:00:00Z'));
   await p.goto(url);
   await p.evaluate(journal=>localStorage.setItem('liftlog.v1',JSON.stringify(journal)),size?sample(size):historical);
   await p.reload();
   const measure=async(selector,value)=>p.evaluate(({selector,value})=>{
    const element=document.querySelector(selector),start=performance.now();
    if(!element)throw Error('Missing interaction target '+selector);
    if(value!==undefined){element.value=value;element.dispatchEvent(new Event('change',{bubbles:true}))}else element.click();
    return Math.round((performance.now()-start)*10)/10;
   },{selector,value});
   const open=await measure('[data-tab=progress]');
   const filter=await measure(selectors.control('period'),'all');
   const section=await measure(selectors.nav('Strength'));
   const exercise=await measure(selectors.control('exercise'),'Lat Row');
   performance.push({sessions:size||historical.sessions.length,open,filter,section,exercise});
   if(size===156&&screenshotDir){
    await p.locator(selectors.control('period')).selectOption('4');
    for(const section of ['Overview','Strength','Muscles','Consistency','Cardio','Insights']){
     await p.locator(selectors.nav(section)).click();
     await p.screenshot({path:path.join(screenshotDir,'exercise-journal-v2-'+section.toLowerCase()+'.png'),fullPage:false});
    }
    await p.setViewportSize({width:390,height:932});
    await p.locator(selectors.nav('Overview')).click();
    await p.screenshot({path:path.join(screenshotDir,'exercise-journal-v2-mobile.png')});
   }
   await c.close();
  }
  console.log('Synchronous browser interaction times in ms: '+JSON.stringify(performance));
  for(const [timezoneId,instant,date] of [['America/Chicago','2026-12-05T05:59:00Z','2026-12-04'],['Asia/Tokyo','2026-12-04T15:01:00Z','2026-12-05']]){
   const c=await browser.newContext({timezoneId,serviceWorkers:'block'});await c.route('https://**/*',r=>r.abort());
   const p=await c.newPage();await p.clock.setFixedTime(new Date(instant));await p.goto(url);await p.locator('[data-tab=progress]').click();
   assert((await p.locator('[data-period]').textContent()).includes(date));
   await c.close();
  }
  console.log('Both timezone date filters passed.');
 }finally{await browser.close()}
};
run().catch(error=>{console.error(error.stack);process.exitCode=1}).finally(()=>server.close());
