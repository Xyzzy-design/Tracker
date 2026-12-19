'use strict';
const A=require('../analytics.js'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),fs=require('node:fs');
const benchmark=JSON.parse(execFileSync('python3',[__dirname+'/benchmark.py',...process.argv.slice(2)],{encoding:'utf8'}));
const near=(a,b)=>assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)), 'Calculated value outside reference tolerance');
const bench=benchmark.synthetic;
const exercise=(name,loads,mode='load')=>({name,spec:[name,3,8,12,mode],sets:loads.map(([weight,reps])=>({weight,reps}))});
const workout=(date,exercises,day='Tuesday',more={})=>({date,day,exercises,...more});
const cardio=(id,date,durationSeconds,distance,type='Outdoor Running')=>({id,date,durationSeconds,distance,type});
const data=(sessions=[],cardio=[])=>({sessions,cardio,drafts:{},archive:{}});
const report=(db,period='all',today='2026-03-30',from,to,options)=>{
 const n=A.normalize(db,options);
 return A.report(n,A.range(period,today,n.extent,from,to),today);
};
const chest='Dumbbell Flat Bench Press',shoulder='Machine Shoulder Press',chair="Captain's Chair Knee Raise";
const points=[[40,8],[40,10],[40,10],[45,8],[45,10],[40,12]].map((set,i)=>workout(A.addDays('2026-02-03',i*7),[exercise(chest,[set])]));
const plain=A.normalize(data(points));
assert.equal(plain.prs.length,bench.pr);
assert.equal(A.report(plain,A.range('custom','2026-03-30',plain.extent,'2026-03-10','2026-03-10'),'2026-03-30').prs.length,1);
assert.equal(A.estimate(40,12),bench.e1rm);assert.equal(A.estimate(40,1),bench.single);
near(A.estimate(40,13),57.333333333333336);assert.equal(A.estimate(40,20),null);
const rich=report(data([workout('2026-02-03',[
 exercise(chest,[[45,12],[45,10],[45,8]]),exercise(chair,[['',15],[10,20]],'body'),
 exercise(shoulder,[[25,12],[25,12],[25,12]]),exercise('Unknown',[[null,8],[45,'']])
])],[cardio('one','2026-02-03',1800,3),cardio('two','2026-02-03',1200,1)]));
assert.equal(rich.sets,9);
assert.equal(rich.duration.mean,null);
const chestSession=rich.data.exerciseSessions.get(chest)[0];
assert.equal(A.performance(chestSession,'volume').value,bench.volume);
near(A.performance(chestSession,'e1rm').value,63);
assert.equal(A.performance(rich.data.exerciseSessions.get(chair)[0],'e1rm').value,null);
assert.equal(A.performance(rich.data.exerciseSessions.get(chair)[0],'reps').value,15);
assert.equal(rich.muscle.get('Shoulders').direct,bench.direct);
assert.equal(rich.muscle.get('Pectorals').direct,bench.direct);
assert.equal(rich.muscle.get('Triceps').secondary,bench.secondary*2);
const distance=rich.cardioTotals.distances.get('mi');
near(1800/60/3,bench.pace);near(distance.seconds/60/distance.distance,12.5);
const legPlan={work:[['Leg Press',3],['Machine Leg Extension',3],['Seated Leg Curl',3]]};
const sets=n=>Array.from({length:n},()=>[45,10]);
const leg=workout('2026-02-03',[exercise('Leg Press',sets(4)),exercise('Machine Leg Extension',sets(2)),exercise('Seated Leg Curl',sets(3))],'Tuesday',{planSnapshot:legPlan,durationSeconds:2700});
const legReport=report(data([leg]));
near(A.planCompletion(legReport.strength[0]).ratio,bench.planned);
assert.equal(legReport.duration.density,12);
assert.equal(A.planCompletion(rich.strength[0]),null);
const week=report(data([
 workout('2026-02-04',[exercise(chest,sets(1))]),workout('2026-02-05',[exercise(chest,sets(1))]),
 workout('2026-02-06',[exercise(chest,sets(1))],'Friday')]),'custom','2026-02-09','2026-02-02','2026-02-08');
near(week.adherence,bench.schedule);assert.equal(week.extra,1);assert.equal(week.missed,1);
assert.equal(week.weekly[0].opportunities[0].status,'Rescheduled');assert.equal(week.scheduleVerified,false);
const boundary=report(data([workout('2026-02-04',[exercise(chest,sets(1))])]),'custom','2026-02-05','2026-02-03','2026-02-03');
assert.equal(boundary.matched,1);assert.equal(boundary.strength.length,0);assert.equal(boundary.weekly[0].full,false);
assert.equal(A.range('4','2026-01-01',[]).start,'2025-12-05');
assert.equal(A.range('8','2026-01-01',[]).days,56);
assert.equal(A.range('12','2026-01-01',[]).days,84);
assert.equal(A.shiftMonths('2024-08-31',-6),'2024-02-29');
assert.equal(A.shiftMonths('2024-02-29',-12),'2023-02-28');
assert.equal(A.monday('2026-02-08'),'2026-02-02');
assert.equal(A.range('custom','2026-01-01',[],'2026-02-29','2026-03-01'),null);
assert.equal(A.range('custom','2026-01-01',[],'2026-02-01','2026-02-01').days,1);
const future=report(data([]),'custom','2026-02-06','2026-02-02','2026-02-08');
assert.equal(future.opportunities,2);assert.equal(future.missed,0);assert.equal(future.pending,3);
const strengthTrend=(last,n=6)=>report(data(Array.from({length:n},(_,i)=>workout(A.addDays('2026-01-06',i*7),[exercise(chest,[[i<3?100:last,1]])]))));
assert(!A.insights(strengthTrend(104.9)).some(i=>i.rule==='strength-up'));
assert(A.insights(strengthTrend(105)).some(i=>i.rule==='strength-up'));
assert(A.insights(strengthTrend(95)).some(i=>i.rule==='strength-down'));
assert(!A.insights(strengthTrend(110,5)).some(i=>i.rule==='strength-up'));
const verified={verifiedWeeks:{'2026-02-02':{schedule:['Tuesday'],plans:{Tuesday:{work:[[chest,100]]}}}}};
const below=(count,today,opts)=>report(data([workout('2026-02-03',[exercise(chest,sets(count))])]),'custom',today,'2026-02-02','2026-02-08',opts);
assert(A.insights(below(79,'2026-02-09',verified)).some(i=>i.rule==='below-plan'));
assert(A.insights(below(79,'2026-02-09',verified)).some(i=>i.rule==='muscle-coverage'));
assert(!A.insights(below(80,'2026-02-09',verified)).some(i=>i.rule==='below-plan'));
assert(!A.insights(below(79,'2026-02-07',verified)).some(i=>i.rule==='below-plan'));
assert(!A.insights(below(79,'2026-02-09')).some(i=>i.rule==='below-plan'));
const cardioChange=(past,now)=>A.insights(report(data([],[cardio('one','2026-01-05',past*60,1),cardio('two','2026-02-02',now*60,1)]),'custom','2026-02-28','2026-02-01','2026-02-28'));
assert(!cardioChange(20,25).some(i=>i.rule==='cardio-increase'));
assert(cardioChange(80,100).some(i=>i.rule==='cardio-increase'));
const exclusions=data([leg,structuredClone(leg),{...leg,notes:'distinct'},{...leg,date:'2026-02-04',exercises:[exercise('Unknown',[[null,8],[45,''],[-1,6],[0,4],[1,-1]])]}]);
exclusions.drafts.a=leg;exclusions.archive.a={local:leg};exclusions.cardioDraft={type:'StairMaster'};
const before=JSON.stringify(exclusions),normalized=A.normalize(exclusions,{conflicts:1});
assert.equal(normalized.strength.length,3);assert.equal(normalized.quality.duplicates,1);assert.equal(normalized.quality.identityCollisions,1);
assert.equal(normalized.quality.drafts,2);assert.equal(normalized.quality.archives,1);assert.equal(normalized.quality.conflicts,1);
assert(normalized.quality.unknownExercises.has('Unknown'));assert.equal(normalized.quality.invalidReps,1);assert.equal(JSON.stringify(exclusions),before);
assert.equal(A.canonical('Dumbbell Rear Delt Fly (standing)'),'Dumbbell Rear Delt Fly');
assert.notEqual(A.canonical('Machine Lat Row'),A.canonical('Chest-Supported Dumbbell Row'));
const mixed=report(data([workout('2026-02-03',[exercise(chest,[[40,12],[41,13],[42,20]])])]));
const e=A.performance(mixed.data.exerciseSessions.get(chest)[0],'e1rm');
assert.equal(e.value,56);near(e.extended,41*(1+13/30));
const sameDate=report(data([
 workout('2026-02-03',[exercise(chest,[[40,8]])]),
 workout('2026-02-10',[exercise(chest,[[40,10]])]),
 workout('2026-02-10',[exercise(chest,[[40,11]])],'Friday')
]));
assert.equal(sameDate.prs.length,2);
assert.equal(sameDate.prs.find(p=>p.category==='Repetitions at load').evidence[0].value,11);
const weightedBody=report(data([
 workout('2026-02-03',[exercise(chair,[[0,12]],'body')]),
 workout('2026-02-10',[exercise(chair,[[5,20]],'body')]),
 workout('2026-02-17',[exercise(chair,[[0,14]],'body')])
]));
assert.equal(weightedBody.data.quality.ambiguousBodyweightLoad,1);
assert.equal(weightedBody.prs.length,1);
assert.equal(weightedBody.prs[0].evidence[0].previous,12);
const durationHistory=(routine,first,last)=>report(data(Array.from({length:6},(_,i)=>workout(A.addDays('2026-01-06',7*i),
 [exercise(chest,sets(3))],routine,{durationSeconds:i<3?first:last}))));
assert(A.insights(durationHistory('Tuesday',5000,4500)).some(i=>i.rule==='shorter-duration'));
assert(A.insights(durationHistory('Friday',4400,4200)).some(i=>i.rule==='long-duration'));
assert(!A.insights(durationHistory('Sunday',4400,4400)).some(i=>i.rule==='long-duration'));
assert.equal(A.insights(report(data([]),'custom','2026-02-28','2026-02-01','2026-02-28')).length,0);
const source=fs.readFileSync(__dirname+'/../index.html','utf8');
const catalog=source.match(/const groups19=(\{.*?\});/)[1];
const active=require('node:vm').runInNewContext('('+catalog+')');
assert.equal(Object.values(active).flat().length,34);
for(const name of Object.values(active).flat())assert.ok(A.mapping[name],'Missing active exercise muscle mapping');

if(benchmark.historical){
 const fixture=JSON.parse(fs.readFileSync(process.argv[2])),before=JSON.stringify(fixture),r=report(fixture),q=r.data.quality,b=benchmark.historical;
 assert.equal(r.strength.length,b.strength);assert.equal(r.cardio.length,b.cardio);assert.equal(r.sets,b.sets);
 assert.equal(r.duration.count,b.durationCount);near(r.duration.mean,b.durationMean);
 assert.equal(r.strength.filter(s=>s.plan).length,b.planCount);assert.equal(q.bodyweight,b.bodyweight);
 assert.equal(q.missingLoad,b.missingLoad);assert.equal(q.invalidLoad,b.invalidLoad);
 assert.equal(r.cardioTotals.seconds,b.cardioSeconds);assert.equal(r.cardio.filter(c=>c.distance).length,b.cardioDistanceCount);
 const frequency={},maximum={},estimates={},volumes={};let reps=0,knownSets=0;
 for(const [name,sessions] of r.data.exerciseSessions){
  frequency[name]=sessions.length;
  for(const session of sessions){
   const est=A.performance(session,'e1rm','lb').value,vol=A.performance(session,'volume','lb').value;
   if(est!==null)estimates[name]=Math.max(estimates[name]||0,est);
   if(vol!==null)volumes[name]=(volumes[name]||0)+vol;
  }
  for(const session of sessions)for(const set of session.sets){
   reps+=set.reps;
   if(set.mode==='load'&&set.load>0&&set.unit==='lb'){knownSets++;maximum[name]=Math.max(maximum[name]||0,set.load)}
  }
 }
 assert.deepEqual(frequency,b.frequency);assert.deepEqual(maximum,b.loadMax);assert.equal(reps,b.repetitions);assert.equal(knownSets,b.unitsKnownSets);
 assert.deepEqual(Object.keys(estimates).sort(),Object.keys(b.estimates).sort());
 for(const [name,n] of Object.entries(b.estimates))near(estimates[name],n);
 assert.deepEqual(volumes,b.volumes);
 assert.equal(r.muscle.get('Lats').direct,b.directLats);
 const planResults=r.strength.map(s=>A.planCompletion(s)).filter(Boolean);
 assert.equal(A.sum(planResults.map(p=>p.planned)),b.planned);
 assert.equal(A.sum(planResults.map(p=>p.credit)),b.credited);
 assert.equal(JSON.stringify(fixture),before);
 console.log('Historical independent reference matched: '+JSON.stringify({saved:q.strengthSaved,eligible:r.strength.length,cardio:r.cardio.length,sets:r.sets,reps,plans:b.planCount,durations:b.durationCount,unknownUnits:q.unknownLoadUnits,mappedExercises:r.data.exerciseSessions.size,comparableExercises:[...r.data.exerciseSessions].filter(([,history])=>['lb','kg'].some(u=>A.progression(history,'e1rm',u).comparable>=6)||history.some(s=>s.sets.some(t=>t.mode==='body'))&&A.progression(history,'reps','recorded').comparable>=6).length,prs:r.prs.length,drafts:q.drafts,archives:q.archives,duplicate:q.duplicates}));
}


const steady=strengthTrend(100);
assert(A.insights(steady).some(i=>i.rule==='plateau'));
assert(!A.insights(strengthTrend(100,5)).some(i=>i.rule==='plateau'));
const custom='Cable side raise';
const mapped=data(['2026-02-03','2026-02-10'].map(date=>workout(date,[exercise(custom,sets(2))],'Tuesday',
 {planSnapshot:{work:[[custom,2],[chest,3]]}})));
mapped.custom={['exercise_'+custom]:{name:custom,primary:'Lateral deltoids',secondary:'Triceps'}};
const customReport=report(mapped);
assert.equal(customReport.muscle.get('Shoulders').direct,4);
assert.equal(customReport.muscle.get('Triceps').secondary,4);
assert(!customReport.data.quality.unknownExercises.has(custom));
assert(A.insights(customReport).some(i=>i.rule==='skips'));
assert(A.insights(customReport).some(i=>i.rule==='balance'));
assert(report(data(mapped.sessions)).data.quality.unknownExercises.has(custom));
console.log('Analytics benchmarks, insights and boundary tests passed.');

const bentRow='Dumbbell Bent-Over Row';
const partialSwap=workout('2026-12-18',[
 exercise('Lat Row',[[100,10]]),
 {...exercise(bentRow,[[30,9],[30,8]]),spec:[bentRow,2,8,12,'load'],substituteFor:'Lat Row'}
],'Friday',{planSnapshot:{work:[['Lat Row',3]]}});
const swapped=report(data([partialSwap]));
assert.equal(A.planCompletion(swapped.strength[0]).credit,3);
assert.deepEqual([...swapped.strength[0].originalPlan],[['Lat Row',3]]);
assert.equal(swapped.muscle.get('Lats').direct,3);
assert.equal(swapped.muscle.get('Upper/middle back').direct,2);
assert.equal(swapped.data.exerciseSessions.get(bentRow)[0].sets.length,2);
assert.equal(swapped.data.exerciseSessions.get('Lat Row')[0].sets.length,1);

const assists=report(data([50,60,20,0].map((lb,i)=>workout('2026-02-0'+(i+1),
  [exercise('Assisted Pull-Up',[[lb,8]],'assist')]))));
assert.equal(assists.prs.length,0);
assert.equal(assists.muscle.get('Lats').direct,4);
const assistedSessions=assists.data.exerciseSessions.get('Assisted Pull-Up');
assert.equal(assistedSessions.at(-1).sets[0].load,0);
assert.equal(A.performance(assistedSessions[0],'e1rm','lb').value,null);
assert.equal(A.performance(assistedSessions[0],'volume','lb').value,null);
