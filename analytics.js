'use strict';

const JournalAnalytics = (() => {
  const config = Object.freeze({period:'4', standardReps:12, extendedReps:15, window:3, minimumTrend:6,
    strengthChange:5, planThreshold:.8, priorityThreshold:.8, durationTargets:Object.freeze({Tuesday:60,Friday:60}),
    sundayReference:60, longMinutes:10, efficiencyChange:.1, cardioChange:.2, cardioMinutes:15, highlights:5});
  const routines = {Tuesday:1,Friday:4,Sunday:6};
  const activities = ['StairMaster','Incline Walking','Outdoor Walking','Indoor Running','Outdoor Running'];
  const taxonomy = {
    Chest:['Pectorals'], Shoulders:['Anterior deltoids','Lateral deltoids','Posterior deltoids'],
    Back:['Lats','Upper/middle back'], Arms:['Biceps','Triceps'],
    'Lower body':['Quadriceps','Hamstrings','Glutes','Calves','Adductors','Hip flexors'],
    Core:['Abdominals','Obliques','Spinal erectors']
  };
  const parents = Object.fromEntries(Object.entries(taxonomy).flatMap(([p,children])=>children.map(child=>[child,p])));
  const priorities = new Set(['Chest','Shoulders','Biceps','Triceps','Quadriceps','Hamstrings','Glutes']);
  const mapping = {
    'Machine Abdominal Crunch':['Abdominals', 'Obliques'],
    'Lying Leg Curl':['Hamstrings', 'Calves'],
    'Assisted Pull-Up':['Lats', 'Biceps|Upper/middle back'],
    'Cable Lateral Raise':['Lateral deltoids', 'Upper/middle back'],
    'Reverse Pec Deck Fly':['Posterior deltoids', 'Upper/middle back'],
    'Seated Dumbbell Overhead Triceps Extension':['Triceps', ''],
    'Incline Dumbbell Curl':['Biceps', ''],
    'Dumbbell Hammer Curl':['Biceps', ''],
    'Dumbbell Flat Bench Press':['Pectorals','Anterior deltoids|Triceps'],
    'Incline Dumbbell Press':['Pectorals','Anterior deltoids|Triceps'],
    'Machine Chest Press':['Pectorals','Anterior deltoids|Triceps'],
    'Pec Deck Fly':['Pectorals','Anterior deltoids'],
    'Cable Fly':['Pectorals','Anterior deltoids'],
    'Dumbbell Pullover':['Pectorals|Lats','Triceps'],
    'Machine Shoulder Press':['Anterior deltoids|Lateral deltoids','Triceps'],
    'Seated Dumbbell Shoulder Press':['Anterior deltoids|Lateral deltoids','Triceps|Upper/middle back'],
    'Dumbbell Lateral Raise':['Lateral deltoids','Upper/middle back'],
    'Dumbbell Rear Delt Fly':['Posterior deltoids','Upper/middle back'],
    'Cable Face Pull':['Posterior deltoids|Upper/middle back',''],
    'Machine Lat Row':['Lats','Upper/middle back|Biceps|Posterior deltoids'],
    'Dumbbell Bent-Over Row':['Lats|Upper/middle back','Biceps|Posterior deltoids'],
    'Lat Row':['Lats','Upper/middle back|Biceps|Posterior deltoids'],
    'Chest-Supported Dumbbell Row':['Lats|Upper/middle back','Posterior deltoids|Biceps'],
    'Single-Arm Dumbbell Row':['Lats|Upper/middle back','Posterior deltoids|Biceps|Obliques'],
    'Lat Pulldown':['Lats','Biceps|Upper/middle back'],
    'Machine Biceps Curl':['Biceps',''],
    'Dumbbell Biceps Curl':['Biceps',''],
    'Machine Triceps Extension':['Triceps',''],
    'Cable Triceps Pushdown':['Triceps',''],
    'Overhead Cable Triceps Extension':['Triceps',''],
    'Leg Press':['Quadriceps|Glutes','Adductors'],
    'Dumbbell Goblet Squat':['Quadriceps|Glutes','Adductors|Abdominals'],
    'Bulgarian Split Squat':['Quadriceps|Glutes','Adductors|Abdominals'],
    'Dumbbell Romanian Deadlift':['Hamstrings|Glutes','Spinal erectors|Adductors'],
    'Seated Leg Curl':['Hamstrings','Calves'],
    'Machine Leg Extension':['Quadriceps',''],
    'Hack Squat':['Quadriceps|Glutes','Adductors'],
    'Hip Thrust Machine':['Glutes','Hamstrings'],
    'Standing Calf Raise':['Calves',''],
    'Dumbbell Standing Calf Raise':['Calves',''],
    'Seated Calf Raise':['Calves',''],
    'Seated Dumbbell Calf Raise':['Calves',''],
    "Captain's Chair Knee Raise":['Abdominals','Hip flexors'],
    'Hanging Knee Raise':['Abdominals|Hip flexors','Obliques'],
    'Cable Crunch':['Abdominals','Obliques'],
    'Plank':['Abdominals','Glutes|Anterior deltoids'],
    "Farmer's Carry":['Upper/middle back','Abdominals|Obliques'],
    'Suitcase Carry':['Obliques','Upper/middle back|Abdominals']
  };
  const aliases = {'Dumbbell Rear Delt Fly (standing)':'Dumbbell Rear Delt Fly','Machine Biceps Curl (Hammer Strength)':'Machine Biceps Curl',
    'Standing Machine Calf Raise':'Standing Calf Raise','Seated Machine Calf Raise':'Seated Calf Raise'};
  const bodyweight = new Set(["Captain's Chair Knee Raise",'Hanging Knee Raise']);
  const timed = new Set(['Plank',"Farmer's Carry",'Suitcase Carry']);
  const calendarDay = 86400000;
  const localDate = (d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const utc = d=>Date.parse(d+'T00:00:00Z');
  const iso = ms=>new Date(ms).toISOString().slice(0,10);
  const validDate = d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(utc(d))&&iso(utc(d))===d;
  const addDays = (d,n)=>iso(utc(d)+n*calendarDay);
  const days = (a,b)=>(utc(b)-utc(a))/calendarDay+1;
  const monday = d=>addDays(d,-(new Date(utc(d)).getUTCDay()+6)%7);
  function shiftMonths(date, amount){
    const d = new Date(utc(date)), day=d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+amount);
    const end = new Date(d); end.setUTCMonth(end.getUTCMonth()+1,0);
    d.setUTCDate(Math.min(day,end.getUTCDate()));
    return iso(+d);
  }
  function range(period, today, extent, from, to){
    const start = period==='all'?extent[0]:period==='custom'?from:period==='6m'?shiftMonths(today,-6):period==='1y'?shiftMonths(today,-12):addDays(today,1-Number(period)*7);
    const end = period==='all'?extent[1]:period==='custom'?to:today;
    return validDate(start)&&validDate(end)&&start<=end?{start,end,days:days(start,end),period}:null;
  }
  const inRange = (d,r)=>d>=r.start&&d<=r.end;
  const known = name=>Object.hasOwn(mapping,name);
  const canonical = name=>Object.hasOwn(aliases,name)?aliases[name]:name;
  const numeric = x=> (typeof x==='number'||typeof x==='string'&&x.trim()!=='')&&Number.isFinite(Number(x))?Number(x):null;
  const positive = x=>numeric(x)>0?numeric(x):null;
  const nonnegative = x=>numeric(x)!==null&&numeric(x)>=0?numeric(x):null;
  const missing = x=>x==null||typeof x==='string'&&x.trim()==='';
  const sum = values=>values.reduce((a,b)=>a+b,0);
  const mean = values=>values.length?sum(values)/values.length:null;
  const median = values=>{
    const x=[...values].sort((a,b)=>a-b),i=Math.floor(x.length/2);
    return x.length?(x[i]+x[Math.ceil(x.length/2)-1])/2:null;
  };
  const max = values=>values.length?Math.max(...values):null;
  const unit = x=>typeof x==='string'?({lb:'lb',lbs:'lb',kg:'kg',mi:'mi',mile:'mi',miles:'mi',km:'km'})[x.trim().toLowerCase()]||null:null;
  function estimate(load,reps){
    if(!(load>0)||!Number.isInteger(reps)||reps<1||reps>config.extendedReps)return null;
    const value=reps===1?load:load*(1+reps/30);
    return Number.isFinite(value)?value:null;
  }
  const list = x=>Array.isArray(x)?x:[];
  const sortRecords = (a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id);
  function planMap(plan){
    if(!Array.isArray(plan?.work)||!plan.work.length)return null;
    const map=new Map();
    for(const item of plan.work){
      if(!Array.isArray(item)||typeof item[0]!=='string'||!Number.isInteger(item[1])||item[1]<1)return null;
      const name=canonical(item[0]);
      map.set(name,(map.get(name)||0)+item[1]);
    }
    return map;
  }
  function sessionPlan(raw){
    const plan=planMap(raw.planSnapshot);
    if(!plan)return null;
    for(const entry of list(raw.exercises)){
      if(!entry?.substituteFor||!entry.name)continue;
      const original=canonical(entry.substituteFor),name=canonical(entry.name);
      const available=plan.get(original)||0,number=entry.spec?.[1];
      if(!available||!Number.isInteger(number)||number<1)continue;
      const moved=Math.min(number,available);
      if(available>moved)plan.set(original,available-moved);
      else plan.delete(original);
      plan.set(name,(plan.get(name)||0)+moved);
    }
    return plan;
  }
  function normalize(db,options={}){
    const customGroups=new Map();
    for(const [key,e] of Object.entries(db.custom||{})){
      if(!key.startsWith('exercise_')||!e?.name||known(canonical(e.name))||!Object.hasOwn(parents,e.primary))continue;
      customGroups.set(canonical(e.name),[e.primary,e.secondary!==e.primary&&Object.hasOwn(parents,e.secondary)?e.secondary:'']);
    }
    const quality={strengthSaved:list(db.sessions).length,cardioSaved:list(db.cardio).length,invalidStrength:0,invalidCardio:0,
      incompleteSets:0,invalidReps:0,timedSets:0,missingLoad:0,invalidLoad:0,unknownLoadUnits:0,unknownDistanceUnits:0,
      bodyweight:0,ambiguousBodyweightLoad:0,duplicates:0,identityCollisions:0,
      drafts:Object.keys(db.drafts||{}).length+Number(!!db.cardioDraft),archives:Object.keys(db.archive||{}).length,
      conflicts:options.conflicts??null,unknownExercises:new Set()};
    const seen=new Map(),strength=[],cardio=[],exerciseSessions=new Map();
    function distinct(id,record){
      const fingerprint=JSON.stringify(record,(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?
        Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
      if(!seen.has(id))seen.set(id,new Set());
      const representations=seen.get(id);
      if(representations.has(fingerprint)){quality.duplicates++;return null}
      if(representations.size)quality.identityCollisions++;
      representations.add(fingerprint);
      return representations.size===1?id:id+'#'+representations.size;
    }
    for(const raw of list(db.sessions)){
      if(!validDate(raw?.date)||typeof raw.day!=='string'||!Array.isArray(raw.exercises)){quality.invalidStrength++;continue}
      const id=distinct('w_'+raw.date+'_'+raw.day,raw);
      if(!id)continue;
      const actual=new Map(),occurrences=[];
      for(const entry of raw.exercises){
        if(typeof entry?.name!=='string'||!entry.name.trim())continue;
        const name=canonical(entry.name), storedMode=entry.spec?.[4];
        const mode=bodyweight.has(name)?'body':storedMode||(timed.has(name)?'time':known(name)?'load':'unknown');
        const sets=[];
        for(const [index,item] of list(entry.sets).entries()){
          if(!item)continue;
          const reps=positive(item.reps);
          if(missing(item.reps)){quality.incompleteSets++;continue}
          if(!Number.isSafeInteger(reps)){quality.invalidReps++;continue}
          if(mode==='time'){quality.timedSets++;continue}
          const load=nonnegative(item.weight);
          if(mode==='load'&&!load){
            if(missing(item.weight))quality.missingLoad++;
            else if(load===null)quality.invalidLoad++;
            else quality.zeroLoad=(quality.zeroLoad||0)+1;
          }
          const unweighted=mode==='body'&&(missing(item.weight)||load===0);
          if(mode==='body'){
            quality.bodyweight++;
            if(load>0)quality.ambiguousBodyweightLoad++;
            if(!unweighted&&load===null)quality.invalidLoad++;
          }
          const sourceUnit=item.weightUnit??item.unit??entry.weightUnit??entry.unit??raw.weightUnit;
          const stated=unit(sourceUnit);
          const loadUnit=stated==='lb'||stated==='kg'?stated:sourceUnit==null&&['load','assist'].includes(storedMode)?'lb':null;
          if(load>0&&!loadUnit&&mode!=='body')quality.unknownLoadUnits++;
          sets.push({index,reps,load,unit:loadUnit,mode,unweighted,rir:nonnegative(item.rir)});
        }
        if(!sets.length)continue;
        if(!known(name)&&!customGroups.has(name))quality.unknownExercises.add(name);
        if(!actual.has(name))actual.set(name,[]);
        actual.get(name).push(...sets);
        occurrences.push({name,mode,sets});
      }
      if(!occurrences.length){quality.invalidStrength++;continue}
      const workout={id,date:raw.date,routine:raw.day,
        effectiveFrom:validDate(raw.planSnapshot?.effectiveFrom)?raw.planSnapshot.effectiveFrom:null,duration:positive(raw.durationSeconds),actual,occurrences,
        count:sum(occurrences.map(e=>e.sets.length)),originalPlan:planMap(raw.planSnapshot),plan:sessionPlan(raw)||planMap(options.historicalPlans?.[raw.date]?.[raw.day])};
      strength.push(workout);
      for(const [name,sets] of actual){
        if(!exerciseSessions.has(name))exerciseSessions.set(name,[]);
        exerciseSessions.get(name).push({id,date:raw.date,routine:raw.day,sets});
      }
    }
    for(const raw of list(db.cardio)){
      const duration=positive(raw?.durationSeconds);
      if(!validDate(raw?.date)||!activities.includes(raw.type)||typeof raw.id!=='string'||!duration||!Number.isInteger(duration)||duration>86400){quality.invalidCardio++;continue}
      const id=distinct('c_'+raw.id,raw);
      if(!id)continue;
      const distance=positive(raw.distance), declared=raw.distanceUnit??raw.unit;
      const stated=unit(declared);
      const distanceUnit=declared==null?'mi':stated==='mi'||stated==='km'?stated:null;
      if(distance&&!distanceUnit)quality.unknownDistanceUnits++;
      cardio.push({id,date:raw.date,type:raw.type,duration,distance,distanceUnit,
        speed:nonnegative(raw.speed),speedUnit:raw.speedUnit==null?'mph':/^(mph|km\/h|kph)$/i.test(raw.speedUnit)?raw.speedUnit:null,
        level:nonnegative(raw.level),incline:nonnegative(raw.incline),steps:nonnegative(raw.steps),
        floors:nonnegative(raw.floors),hr:positive(raw.hr)<=300?positive(raw.hr):null,rpe:positive(raw.rpe)<=10?positive(raw.rpe):null});
    }
    strength.sort(sortRecords); cardio.sort(sortRecords);
    for(const sessions of exerciseSessions.values())sessions.sort(sortRecords);
    const dates=[...strength,...cardio].map(s=>s.date).sort();
    const data={customGroups,strength,cardio,exerciseSessions,quality,extent:[dates[0],dates.at(-1)],verifiedWeeks:options.verifiedWeeks||{}};
    data.prs=personalRecords(data.exerciseSessions);
    return data;
  }
  function performance(session,mode,measurement='lb'){
    const loaded=session.sets.filter(s=>s.mode==='load'&&s.load>0&&(s.unit||'recorded')===measurement);
    const body=session.sets.filter(s=>s.unweighted);
    const reps=session.sets.some(s=>s.mode==='body')?body:session.sets;
    const eligible=loaded.filter(s=>s.reps<=config.standardReps);
    const extended=loaded.filter(s=>s.reps>config.standardReps&&s.reps<=config.extendedReps);
    if(mode==='reps')return {value:max(reps.map(s=>s.reps)),sets:reps,total:sum(reps.map(s=>s.reps))};
    if(mode==='weight')return {value:max(loaded.map(s=>s.load)),sets:loaded};
    if(mode==='volume'){
      const volume=sum(loaded.map(s=>s.load*s.reps));
      return {value:loaded.length&&Number.isFinite(volume)?volume:null,sets:loaded};
    }
    if(measurement==='recorded')return {value:null,sets:[]};
    return {value:max(eligible.map(s=>estimate(s.load,s.reps)).filter(Number.isFinite)),sets:eligible,
      extended:max(extended.map(s=>estimate(s.load,s.reps)).filter(Number.isFinite))};
  }
  function progression(sessions,mode,measurement){
    const points=sessions.map(s=>({...s,...performance(s,mode,measurement),allSets:s.sets}));
    const comparable=points.filter(p=>p.value!==null);
    const canCompare=mode==='reps'||measurement!=='recorded';
    const w=config.window;
    const baseline=canCompare&&comparable.length>=config.minimumTrend?median(comparable.slice(0,w).map(p=>p.value)):null;
    const recent=baseline>0?median(comparable.slice(-w).map(p=>p.value)):null;
    comparable.forEach((p,i)=>{p.average=canCompare&&i>=w-1?mean(comparable.slice(i-w+1,i+1).map(x=>x.value)):null});
    return {points,comparable:canCompare?comparable.length:0,baseline,recent,
      change:baseline>0?(recent-baseline)*100/baseline:null,
      observed:canCompare&&comparable.length>1?(comparable.at(-1).value-comparable[0].value)*100/comparable[0].value:null};
  }
  const greater=(a,b)=>b!==undefined&&a-b>1e-9*Math.max(1,Math.abs(b));
  function personalRecords(exercises){
    const events=[];
    for(const [name,sessions] of exercises){
      const best=new Map();
      for(let start=0;start<sessions.length;){
        let end=start+1;
        while(end<sessions.length&&sessions[end].date===sessions[start].date)end++;
        const candidates=new Map();
        for(const session of sessions.slice(start,end))for(const set of session.sets){
          const add=(category,measurement,value,load=null)=>{
            if(!Number.isFinite(value))return;
            const key=JSON.stringify([category,measurement,load]);
            if(!candidates.has(key)||value>candidates.get(key).value)candidates.set(key,{category,measurement,value,load,set,id:session.id,routine:session.routine});
          };
          if(set.unweighted)add('Bodyweight repetitions','reps',set.reps);
          if(set.mode!=='load'||!set.unit||!(set.load>0))continue;
          add('Maximum load',set.unit,set.load);
          add('Repetitions at load',set.unit,set.reps,set.load);
          if(set.reps<=config.standardReps)add('Estimated strength',set.unit,estimate(set.load,set.reps));
        }
        const byCategory=new Map();
        for(const [key,c] of candidates){
          const previous=best.get(key);
          if(greater(c.value,previous)){
            const group=c.category+'|'+c.measurement;
            if(!byCategory.has(group))byCategory.set(group,[]);
            byCategory.get(group).push({...c,previous});
          }
          if(previous===undefined||c.value>previous)best.set(key,c.value);
        }
        for(const evidence of byCategory.values())events.push({name,date:sessions[start].date,category:evidence[0].category,unit:evidence[0].measurement,evidence});
        start=end;
      }
    }
    return events.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name)||a.category.localeCompare(b.category));
  }
  function membership(name,groups){
    const record=known(name)?mapping[name]:groups?.get(name)||['',''];
    const [direct,secondary]=record.map(value=>value?value.split('|'):[]);
    return {direct,secondary};
  }
  function muscles(sessions,groups){
    const totals=new Map();
    function add(name,kind,count,date){
      if(!totals.has(name))totals.set(name,{direct:0,secondary:0,directDates:new Set(),secondaryDates:new Set()});
      const row=totals.get(name);
      row[kind]+=count; row[kind+'Dates'].add(date);
    }
    for(const session of sessions)for(const [name,sets] of session.actual){
      const {direct,secondary}=membership(name,groups);
      const d=new Set(direct.flatMap(group=>[group,parents[group]]));
      const s=new Set(secondary.flatMap(group=>[group,parents[group]]));
      for(const group of d)add(group,'direct',sets.length,session.date);
      for(const group of s)if(!d.has(group))add(group,'secondary',sets.length,session.date);
    }
    return totals;
  }
  function planCompletion(session,plan=session.plan){
    if(!plan)return null;
    let planned=0,credit=0,performed=0;
    const rows=[];
    for(const [name,target] of plan){
      const actual=session.actual.get(name)?.length||0;
      planned+=target;credit+=Math.min(target,actual);performed+=Number(actual>0);
      rows.push({name,target,actual,credit:Math.min(target,actual)});
    }
    const extras=[...session.actual].filter(([name])=>!plan.has(name)).map(([name,sets])=>({name,sets:sets.length}));
    return {planned,credit,performed,exercises:plan.size,rows,extras,actual:session.count,
      extraSets:session.count-credit,skipped:rows.filter(row=>!row.actual),ratio:planned?credit/planned:null};
  }
  function plannedMuscles(plans,customGroups){
    const totals=new Map();
    for(const plan of plans)for(const [exercise,target] of plan){
      const groups=new Set(membership(exercise,customGroups).direct.flatMap(group=>[group,parents[group]]));
      for(const name of groups)totals.set(name,(totals.get(name)||0)+target);
    }
    return totals;
  }
  function duration(sessions){
    const valid=sessions.filter(s=>s.duration!==null),values=valid.map(s=>s.duration);
    const seconds=sum(values);
    return {count:valid.length,mean:mean(values),median:median(values),min:values.length?Math.min(...values):null,
      max:max(values),seconds,density:seconds?sum(valid.map(s=>s.count))*3600/seconds:null,valid};
  }
  function weeks(data,r,today){
    const byWeek=new Map();
    for(const s of data.strength){
      const key=monday(s.date);
      if(!byWeek.has(key))byWeek.set(key,[]);
      byWeek.get(key).push(s);
    }
    const result=[];
    for(let start=monday(r.start);start<=r.end;start=addDays(start,7)){
      const end=addDays(start,6),complete=end<today,full=start>=r.start&&end<=r.end&&complete;
      const context=byWeek.get(start)||[];
      const evidence=Object.hasOwn(data.verifiedWeeks,start)?data.verifiedWeeks[start]:null;
      const verified=evidence&&Array.isArray(evidence.schedule);
      const schedule=verified?evidence.schedule.filter(day=>Object.hasOwn(routines,day)):Object.keys(routines);
      const matched=new Set();
      const opportunities=schedule.map(routine=>{
        const date=addDays(start,routines[routine]);
        const workout=context.filter(s=>s.routine===routine&&!matched.has(s.id)&&s.date<=today)
          .sort((a,b)=>Math.abs(utc(a.date)-utc(date))-Math.abs(utc(b.date)-utc(date))||sortRecords(a,b))[0];
        if(workout)matched.add(workout.id);
        const status=date>today?'Pending':workout?workout.date===date?'Completed':'Rescheduled':complete?'Missed':'Pending';
        const plan=workout?.plan||planMap(evidence?.plans?.[routine]);
        return {routine,date,workout,status,plan};
      });
      const actual=context.filter(s=>inRange(s.date,r));
      const scoped=opportunities.filter(o=>inRange(o.date,r));
      const covered=actual.map(s=>planCompletion(s)).filter(Boolean);
      result.push({start,end,complete,full,verified:!!verified,actual,opportunities:scoped,covered,
        extras:actual.filter(s=>!matched.has(s.id)),sets:sum(actual.map(s=>s.count)),
        eligible:scoped.filter(o=>o.date<=today),verifiedPlans:!!verified&&opportunities.length>0&&opportunities.every(o=>o.plan)});
    }
    return result;
  }
  function cardioStats(sessions){
    const seconds=sum(sessions.map(s=>s.duration)), distances=new Map();
    for(const s of sessions){
      if(!s.distance||!s.distanceUnit)continue;
      if(!distances.has(s.distanceUnit))distances.set(s.distanceUnit,{distance:0,seconds:0,count:0});
      const m=distances.get(s.distanceUnit);
      m.distance+=s.distance;m.seconds+=s.duration;m.count++;
    }
    return {count:sessions.length,seconds,mean:mean(sessions.map(s=>s.duration)),distances};
  }
  function report(data,r,today){
    const strength=data.strength.filter(s=>inRange(s.date,r)),cardio=data.cardio.filter(s=>inRange(s.date,r));
    const weekly=weeks(data,r,today),opportunities=weekly.flatMap(w=>w.eligible),matched=opportunities.filter(o=>o.workout);
    const prs=data.prs.filter(s=>inRange(s.date,r));
    const sets=sum(strength.map(s=>s.count));
    return {data,r,today,strength,cardio,weekly,prs,sets,weeklyAverage:sets*7/r.days,duration:duration(strength),
      adherence:opportunities.length?matched.length/opportunities.length:null,matched:matched.length,opportunities:opportunities.length,
      missed:opportunities.filter(o=>o.status==='Missed').length,pending:weekly.flatMap(w=>w.opportunities).filter(o=>o.status==='Pending').length,
      extra:sum(weekly.map(w=>w.extras.length)),scheduleVerified:weekly.length>0&&weekly.every(w=>w.verified),
      muscle:muscles(strength,data.customGroups),cardioTotals:cardioStats(cardio)};
  }
  function insights(result){
    const {data,r,weekly,strength,cardioTotals,prs,today}=result,found=[];
    function add(rule,section,title,text,evidence,period=r,related=null,status='Observation'){
      found.push({rule,section,category:section,title,text,evidence,period,related,status});
    }
    const prByExercise=new Map();
    for(const pr of prs)prByExercise.set(pr.name,(prByExercise.get(pr.name)||0)+1);
    for(const [name,count] of prByExercise)add('pr','Strength',name+' set new records',count+' qualifying PR events in this period.',{count},r,name);
    for(const [name,history] of data.exerciseSessions){
      const sessions=history.filter(s=>inRange(s.date,r));
      const isBody=sessions.some(s=>s.sets.some(set=>set.mode==='body'));
      for(const measurement of isBody?['reps']:new Set(sessions.flatMap(s=>s.sets.map(set=>set.unit).filter(Boolean)))){
        const trend=progression(sessions,isBody?'reps':'e1rm',measurement);
        const recent=trend.points.filter(p=>p.value>0).slice(-config.minimumTrend);
        if(recent.length===config.minimumTrend&&new Set(recent.map(p=>p.date)).size===recent.length&&
           Math.max(...recent.map(p=>p.value))<=1.02*Math.min(...recent.map(p=>p.value))){
          add('plateau','Strength',name+' · possible plateau',
            (isBody?'Best unweighted reps':'Estimated strength ('+measurement+')')+' stayed within 2% over six comparable sessions. Review the sets before changing your target.',
            recent,{start:recent[0].date,end:recent.at(-1).date},name);
          continue;
        }
        if(trend.change===null||Math.abs(trend.change)+1e-9<config.strengthChange)continue;
        const label=isBody?'best-set reps':'estimated strength ('+measurement+')';
        add(trend.change>0?'strength-up':'strength-down','Strength',name+' performance '+(trend.change>0?'increased':'decreased'),
          label+' changed '+trend.change.toFixed(1)+'% between the first and last three-session medians.',trend,r,name);
      }
    }
    // Use only the prescribed work on recorded days. Missing days carry no inferred plan.
    const covered=strength.filter(s=>s.plan);
    const skipped=new Map();
    for(const session of covered)for(const row of planCompletion(session).skipped){
      if(!skipped.has(row.name))skipped.set(row.name,new Set());
      skipped.get(row.name).add(session.date);
    }
    for(const [name,dates] of skipped)if(dates.size>=2)
      add('skips','Consistency',name+' · no sets recorded','Planned on '+dates.size+' recorded training days with no sets logged. Check History for omissions.',[...dates]);
    if(covered.length>=2){
      const targets=plannedMuscles(covered.map(s=>s.plan),data.customGroups),actual=muscles(covered,data.customGroups);
      const gaps=[];
      for(const [name,target] of targets){
        const count=actual.get(name)?.direct||0;
        if(priorities.has(name)&&count/target<config.priorityThreshold)gaps.push(name+' '+count+'/'+target);
      }
      if(gaps.length)add('balance','Muscles','Priority muscles below 80% of plan',
        'Direct sets on days with a saved plan · '+gaps.join(' · '),gaps);
    }
    for(const week of weekly.filter(w=>w.full&&w.verified)){
      const period={start:week.start,end:week.end};
      if(week.opportunities.length&&week.opportunities.every(o=>o.workout))
        add('consistent-week','Consistency','All scheduled workouts completed','Every verified opportunity was matched.',{count:week.opportunities.length},period);
      if(!week.verifiedPlans)continue;
      const totals=week.opportunities.map(o=>o.workout?planCompletion(o.workout,o.plan):{planned:sum([...o.plan.values()]),credit:0});
      const planned=sum(totals.map(t=>t.planned)),credit=sum(totals.map(t=>t.credit));
      if(planned&&credit/planned<config.planThreshold)add('below-plan','Consistency','Working-set completion below plan',
        credit+' of '+planned+' planned sets were credited.',{credit,planned},period);
      const plannedGroups=plannedMuscles(week.opportunities.map(o=>o.plan),data.customGroups),actual=muscles(week.actual,data.customGroups);
      for(const [name,target] of plannedGroups){
        const count=actual.get(name)?.direct||0;
        if(priorities.has(name)&&count/target<config.priorityThreshold)add('muscle-coverage','Muscles',name+' direct sets below plan',
          count+' of '+target+' planned direct sets were recorded.',{count,target},period,name);
      }
    }
    for(const routine of Object.keys(routines)){
      const valid=strength.filter(s=>s.routine===routine&&s.duration!==null);
      const recent=valid.slice(-config.window),target=config.durationTargets[routine];
      const recentMedian=median(recent.map(s=>s.duration))/60;
      if(target&&recent.length===config.window&&recentMedian>=target+config.longMinutes)
        add('long-duration','Consistency',routine+' workouts ran longer',
          'Median of the latest three timed workouts was '+recentMedian.toFixed(1)+' minutes versus a '+target+' minute target.',{recentMedian,target});
      if(valid.length<config.minimumTrend)continue;
      const first=valid.slice(0,config.window),six=[...first,...recent];
      // Comparable sessions share the same performed exercises, tracking modes and load conventions.
      const signature=s=>JSON.stringify([...s.actual].map(([n,sets])=>[n,[...new Set(sets.map(x=>x.mode+':'+(x.unit||'')))].sort()]).sort());
      if(!six.every(s=>signature(s)===signature(first[0])))continue;
      const baseTime=median(first.map(s=>s.duration)),lastTime=median(recent.map(s=>s.duration));
      const baseSets=median(first.map(s=>s.count)),lastSets=median(recent.map(s=>s.count));
      if(lastTime/baseTime<=1-config.efficiencyChange&&Math.abs(lastSets-baseSets)/baseSets<=config.efficiencyChange)
        add('shorter-duration','Consistency',routine+' workouts took less recorded time',
          'Median duration fell from '+(baseTime/60).toFixed(1)+' to '+(lastTime/60).toFixed(1)+' minutes with similar set counts.',{baseTime,lastTime,baseSets,lastSets});
    }
    if(r.period!=='all'&&r.end<=today){
      const previous={start:addDays(r.start,-r.days),end:addDays(r.start,-1)};
      const before=cardioStats(data.cardio.filter(c=>inRange(c.date,previous))).seconds;
      const increase=cardioTotals.seconds-before;
      if(before>0&&increase/before>=config.cardioChange&&increase>=config.cardioMinutes*60)
        add('cardio-increase','Cardio','Recorded cardio time increased',
          (cardioTotals.seconds/60).toFixed(1)+' vs '+(before/60).toFixed(1)+' minutes in the preceding '+r.days+' days.',{before,after:cardioTotals.seconds,previous});
    }
    return found;
  }
  return {config,activities,taxonomy,priorities,mapping,canonical,normalize,localDate,validDate,range,addDays,monday,
    shiftMonths,inRange,estimate,performance,progression,personalRecords,planMap,sessionPlan,planCompletion,plannedMuscles,muscles,
    duration,cardioStats,report,insights,mean,median,sum};
})();
if(typeof module!=='undefined')module.exports=JournalAnalytics;
