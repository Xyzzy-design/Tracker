'use strict';

const AnalyticsView = (() => {
  const A=JournalAnalytics;
  const sections=['Overview','Strength','Muscles','Consistency','Cardio','Insights'];
  const periods=[['4','Last 4 weeks'],['8','Last 8 weeks'],['12','Last 12 weeks'],['6m','Last 6 months'],['1y','Last 1 year'],['all','All time'],['custom','Custom date range']];
  const activityLabels={'Incline Walking':'Walking · Indoor / Treadmill','Outdoor Walking':'Walking · Outdoor','Indoor Running':'Running · Indoor','Outdoor Running':'Running · Outdoor'};
  const strengthMetrics={e1rm:'Estimated strength',weight:'Heaviest working load',reps:'Best-set repetitions',volume:'Recorded load × reps'};
  const cardioMetrics={StairMaster:[['duration','Duration','min'],['level','Machine level','level'],['steps','Speed','steps/min'],['floors','Floors','floors']],
    'Incline Walking':[['duration','Duration','min'],['speed','Speed','mph'],['incline','Incline','%']],
    'Outdoor Walking':[['duration','Duration','min'],['distance','Distance','mi'],['pace','Pace','min/mi']],
    'Indoor Running':[['duration','Duration','min'],['distance','Distance','mi'],['pace','Pace','min/mi']],
    'Outdoor Running':[['duration','Duration','min'],['distance','Distance','mi'],['pace','Pace','min/mi']]};
  const enc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format=(n,digits=1)=>n==null?'N/A':new Intl.NumberFormat(undefined,{maximumFractionDigits:digits}).format(n);
  const pc=(n,digits=1)=>n==null?'N/A':format(n*100,digits)+'%';
  const min=s=>s==null?'N/A':format(s/60)+' min';
  const count=(rows,key)=>new Set(rows.map(row=>row[key])).size;
  const option=(id,label,value)=>`<option value="${enc(id)}"${id===value?' selected':''}>${enc(label)}</option>`;
  const noData=(s)=>`<p class="analytics-muted">${enc(s)}</p>`;
  const heading=(h,content)=>`<section class="analytics-panel"><h3>${enc(h)}</h3>${content}</section>`;
  const details=(title,content)=>`<details class="analytics-disclosure"><summary>${enc(title)}</summary>${content}</details>`;
  const action=(section,label,exercise)=>`<button type="button" data-go="${enc(section)}"${exercise?` data-exercise="${enc(exercise)}"`:''}>${enc(label)}</button>`;
  const metric=(label,value,note='')=>`<div class="analytics-kpi"><span>${enc(label)}</span><strong>${enc(value)}</strong>${note?`<small>${enc(note)}</small>`:''}</div>`;
  const grid=(...cards)=>`<div class="analytics-kpis">${cards.join('')}</div>`;
  function table(headers,rows){
    return `<div class="analytics-table" tabindex="0"><table><thead><tr>${headers.map(h=>`<th scope="col">${enc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((cell,i)=>i?`<td>${enc(cell)}</td>`:`<th scope="row">${enc(cell)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function chart(title,unit,rows,series=[['value','Recorded']],reference=null,kind='line'){
    const values=rows.flatMap(r=>series.map(([key])=>r[key])).filter(Number.isFinite);
    if(!values.length)return noData('No eligible measurements in this period.');
    const timed=rows.every(r=>A.validDate(r.date));
    const position=(r,i)=>timed?Date.parse(r.date+'T00:00Z'):i;
    const first=position(rows[0],0),last=position(rows.at(-1),rows.length-1);
    const x=(r,i)=>52+(last===first?132:(position(r,i)-first)/(last-first)*264);
    const peak=Math.max(1,reference||0,values.reduce((n,v)=>Math.max(n,v),0))*1.05;
    const y=(n)=>135-n/peak*112;
    let shapes='';
    for(const [index,[key,label]] of series.entries()){
      let path='',drawing=false;
      for(const [i,row] of rows.entries()){
        const value=row[key];
        if(!Number.isFinite(value)){drawing=false;continue}
        const cx=x(row,i),cy=y(value);
        if(kind==='bar'&&rows.length<=24){
          const width=Math.max(2,Math.min(18,240/rows.length/series.length)),offset=(index-(series.length-1)/2)*width;
          shapes+=`<rect class="series-${index}" x="${cx+offset-width*.43}" y="${cy}" width="${width*.86}" height="${135-cy}"><title>${enc(row.label||row.date)} · ${enc(label)} · ${format(value)}</title></rect>`;
        }else{
          if(index!==2)path+=(drawing?'L':'M')+cx+' '+cy;
          drawing=true;
          shapes+=`<circle class="series-${index}" cx="${cx}" cy="${cy}" r="${index===2?4:2.7}"><title>${enc(row.label||row.date)} · ${enc(label)} · ${format(value)}</title></circle>`;
        }
      }
      if(path)shapes+=`<path class="series-${index}" d="${path}"/>`;
    }
    const axis=[0,peak/2,peak].map(n=>`<line x1="49" x2="318" y1="${y(n)}" y2="${y(n)}"/><text x="45" y="${y(n)+4}" text-anchor="end">${format(n)}</text>`).join('');
    const labels=rows.length===1?`<text x="184" y="154" text-anchor="middle">${enc(rows[0].date||rows[0].label)}</text>`:
      `<text x="52" y="154">${enc(rows[0].date||rows[0].label)}</text><text x="316" y="154" text-anchor="end">${enc(rows.at(-1).date||rows.at(-1).label)}</text>`;
    return `<figure class="analytics-chart"><figcaption>${enc(title)} · ${enc(unit)}</figcaption>
      <svg viewBox="0 0 340 164" role="img" aria-label="${enc(title+' in '+unit)}">${axis}${reference!==null?`<line class="reference" x1="49" x2="318" y1="${y(reference)}" y2="${y(reference)}"/>`:''}${shapes}${labels}</svg>
      <p class="analytics-key">${series.map(([key,label],i)=>values.length&&rows.some(r=>Number.isFinite(r[key]))?`<span><i class="series-${i}"></i>${enc(label)}</span>`:'').join('')}${reference!==null?`<span>– – ${format(reference)} ${enc(unit)} target/reference</span>`:''}</p>
      ${details('Chart data',table(['Date',...series.map(s=>s[1])],rows.map(r=>[r.label||r.date,...series.map(([key])=>format(r[key],2))])))}</figure>`;
  }
  function weekLabel(w){return w.start+(w.full?'':' (partial)')}
  const weekRows=r=>r.weekly.map(w=>({date:w.start,label:weekLabel(w),value:w.sets}));
  function planSummary(r){
    const covered=r.strength.map(s=>({date:s.date,routine:s.routine,result:A.planCompletion(s)})).filter(s=>s.result);
    const totals=covered.reduce((out,{result})=>{
      for(const k of Object.keys(out))out[k]+=result[k];
      return out;
    },{planned:0,credit:0,actual:0,performed:0,exercises:0,extraSets:0});
    return {covered,totals};
  }
  function planChart(r){
    const rows=r.weekly.map(w=>{
      if(w.full&&w.verifiedPlans){
        const planned=A.sum(w.opportunities.map(o=>A.sum([...o.plan.values()])));
        return {date:w.start,label:weekLabel(w)+' · verified week',actual:w.sets,planned};
      }
      return {date:w.start,label:weekLabel(w)+(w.covered.length?' · covered sessions':''),actual:w.covered.length?A.sum(w.covered.map(p=>p.actual)):null,
        planned:w.covered.length?A.sum(w.covered.map(p=>p.planned)):null};
    });
    return chart('Planned vs actual','sets',rows,[['actual','Actual in covered scope'],['planned','Planned in covered scope']],null,'bar');
  }
  function insightCards(rows){
    if(!rows.length)return noData('No qualifying observations for this period. Some rules require comparable sessions or verified historical plans.');
    return rows.map(i=>`<article class="analytics-insight"><small>${enc(i.status)} · ${enc(i.category)} · ${enc(i.period.start)} – ${enc(i.period.end)}</small><h4>${enc(i.title)}</h4><p>${enc(i.text)}</p>${action(i.section,'View '+i.section,i.section==='Strength'?i.related:null)}</article>`).join('');
  }
  function quality(r){
    const q=r.data.quality,p=planSummary(r).covered.length;
    const limited=[...r.data.exerciseSessions].filter(([,history])=>{
      const sessions=history.filter(s=>A.inRange(s.date,r.r));
      if(!sessions.length)return false;
      if(sessions.some(s=>s.sets.some(t=>t.mode==='body')))return A.progression(sessions,'reps','recorded').comparable<6;
      return !['lb','kg'].some(unit=>A.progression(sessions,'e1rm',unit).comparable>=6);
    }).length;
    return details('Data quality',table(['Indicator','Count'],[
      ['Eligible strength sessions',r.strength.length],['Eligible cardio sessions',r.cardio.length],['Valid working sets',r.sets],
      ['Strength duration coverage',r.duration.count+' / '+r.strength.length],['Historical plan coverage',p+' / '+r.strength.length],
      ['Exercises with limited comparable history',limited],['Saved strength records without eligible data (all history)',q.invalidStrength],
      ['Invalid cardio sessions (all history)',q.invalidCardio],['Bodyweight working sets (all history)',q.bodyweight],
      ['Ambiguous resistance on bodyweight sets (all history)',q.ambiguousBodyweightLoad],
      ['Missing / invalid / zero weighted load (all history)',[q.missingLoad,q.invalidLoad,q.zeroLoad||0].join(' / ')],
      ['Unknown load units (all history)',q.unknownLoadUnits],['Unknown distance units (all history)',q.unknownDistanceUnits],
      ['Incomplete / invalid reps / timed values (all history)',[q.incompleteSets,q.invalidReps,q.timedSets].join(' / ')],
      ['Unmapped exercises (all history)',q.unknownExercises.size],['Excluded duplicate copies (all history)',q.duplicates],
      ['Distinct records sharing canonical key (all history)',q.identityCollisions],['Excluded drafts (all history)',q.drafts],
      ['Excluded archives (all history)',q.archives],['Current sync conflict indicators',q.conflicts??'Unavailable']
    ])+(q.unknownExercises.size?noData('Unmapped: '+[...q.unknownExercises].join(', ')):'')+
      noData('Saved local workouts count before sync. Drafts, conflict archives and warm-ups are outside totals. Sync status reflects current app indicators.'));
  }
  function weeklySummary(r){
    const w=r.weekly.at(-1);
    if(!w)return '';
    const from=w.start<r.r.start?r.r.start:w.start;
    const credit=A.sum(w.covered.map(p=>p.credit)),target=A.sum(w.covered.map(p=>p.planned));
    const cardio=A.sum(r.cardio.filter(c=>c.date>=from).map(c=>c.duration));
    return '<p><strong>'+from+' – '+r.r.end+'</strong><br>'+w.actual.length+' strength sessions · '+w.sets+' sets · '+
      min(cardio)+' cardio · '+r.prs.filter(p=>p.date>=from).length+' PRs'+
      (target?'<br>'+credit+'/'+target+' planned sets in '+w.covered.length+' sessions with saved plans':'')+'</p>';
  }
  function overview(r,observations){
    const title=r.scheduleVerified?'Training adherence':'Current-schedule comparison';
    return heading('Overview',grid(
      metric('Strength sessions',r.strength.length, count(r.strength,'date')+' strength days'),
      metric(title,pc(r.adherence),r.matched+' / '+r.opportunities+' elapsed opportunities'),
      metric('Working sets',r.sets,format(r.weeklyAverage)+' per equivalent week'),
      metric('Avg. strength duration',min(r.duration.mean),r.duration.count+' timed sessions'),
      metric('New PR events',r.prs.length,count(r.prs,'name')+' exercises'),
      metric('Cardio time',min(r.cardioTotals.seconds),r.cardio.length+' sessions')
    )+`<div class="analytics-actions">${action('Strength','Explore strength')}${action('Consistency','View training calendar')}</div>`)
      +heading('Weekly training',weeklySummary(r)+`<div class="analytics-columns">${chart('Completed working sets','sets',weekRows(r),undefined,null,'bar')}${planChart(r)}</div>`
      +noData('Partial weeks and session snapshot coverage are labeled. A snapshot establishes the plan for that workout.'))
      +heading('Recent insights',insightCards(observations.slice(0,A.config.highlights)))+quality(r);
  }
  function setEvidence(set){
    const load=set.load==null?'':format(set.load,2)+' '+(set.unit||'recorded load')+(set.mode==='assist'?' assist × ':' × ');
    return load+set.reps+' reps'+(set.rir!=null?' · RIR '+format(set.rir):'');
  }
  function strength(r,state,active){
    const names=[...new Set([...r.data.exerciseSessions.keys(),...active])].sort((a,b)=>a.localeCompare(b));
    if(!names.includes(state.exercise))state.exercise=names.find(n=>r.data.exerciseSessions.has(n))||names[0]||'';
    const all=r.data.exerciseSessions.get(state.exercise)||[];
    const sessions=all.filter(s=>A.inRange(s.date,r.r));
    if(all.some(s=>s.sets.some(t=>t.mode==='assist'))||(!all.length&&state.exercise==='Assisted Pull-Up')){
      const selector='<label>Exercise<select data-control="exercise">'+names.map(n=>option(n,n,state.exercise)).join('')+'</select></label>';
      const entries=sessions.flatMap(s=>s.sets.filter(t=>t.mode==='assist'&&t.unit&&t.load!=null).map(t=>({date:s.date,...t})));
      const best=new Map();
      for(const t of entries){
        const key=t.unit+'-'+t.reps;
        if(!best.has(key)||t.load<=best.get(key).load)best.set(key,t);
      }
      return heading('Exercise progression',selector+noData('Compare the same reps on the same machine at a similar bodyweight. Less assistance means more work.')+
        (best.size?table(['Reps','Least assistance','Date'],[...best.values()].sort((x,y)=>x.reps-y.reps).map(t=>[t.reps,format(t.load,2)+' '+t.unit,t.date])):noData('No comparable assistance recorded.')))+
        heading('Recorded sets',table(['Date','Sets'],sessions.slice().reverse().map(s=>[s.date,s.sets.map(setEvidence).join(' / ')])));
    }
    const isBody=all.some(s=>s.sets.some(t=>t.mode==='body'))||["Captain's Chair Knee Raise",'Hanging Knee Raise'].includes(state.exercise);
    const choices=[...new Set(sessions.flatMap(s=>s.sets.filter(t=>t.mode==='load'&&t.load>0).map(t=>t.unit||'recorded')))].sort();
    if(!choices.includes(state.measurement))state.measurement=choices.find(u=>u!=='recorded')||choices[0]||'recorded';
    const mode=isBody?'reps':state.metric;
    const trend=A.progression(sessions,mode,state.measurement);
    const h=trend.points.filter(p=>p.value!==null),loads=sessions.flatMap(s=>A.performance(s,'weight',state.measurement).sets);
    const selectedLatest=[...sessions].reverse().map(s=>A.performance(s,'weight',state.measurement)).find(s=>s.value!==null);
    const reps=sessions.flatMap(s=>A.performance(s,'reps').sets),allSets=sessions.flatMap(s=>s.sets);
    const best=[...h].sort((a,b)=>b.value-a.value)[0];
    const bestSet=best&&mode!=='volume'?[...best.sets].sort((a,b)=>mode==='reps'?b.reps-a.reps:mode==='weight'?b.load-a.load:A.estimate(b.load,b.reps)-A.estimate(a.load,a.reps))[0]:null;
    const unit=mode==='reps'?'reps':state.measurement==='recorded'?'recorded load':state.measurement;
    const chartUnit=mode==='volume'?unit+' × reps':unit;
    const graph=chart(strengthMetrics[mode],chartUnit,trend.points,[['value','Recorded session'],['average','3-session average'],['extended','Extended estimate · lower confidence']]);
    const selectedPrs=r.prs.filter(p=>p.name===state.exercise);
    const pageSize=24, lastPage=Math.max(0,Math.ceil(trend.points.length/pageSize)-1);
    const page=Math.min(state.sessionPage,lastPage),start=page*pageSize;
    const evidenceRows=trend.points.slice(-start-pageSize,trend.points.length-start).reverse();
    const paging=lastPage>0?`<div class="analytics-actions"><button type="button" data-session-page="${page-1}" ${page===0?'disabled':''}>Newer</button>
      <span>Page ${page+1} of ${lastPage+1}</span><button type="button" data-session-page="${page+1}" ${page===lastPage?'disabled':''}>Older</button></div>`:'';
    const evidence=`<details data-session-evidence class="analytics-disclosure" ${state.sessionEvidence?'open':''}><summary>Supporting workout sets</summary>${paging}${evidenceRows.map(s=>details(s.date+' · '+s.routine+' · '+(s.value==null?'N/A':format(s.value,2)+' '+chartUnit),
      table(['Set','Recorded performance'],s.allSets.map((t,i)=>[i+1,setEvidence(t)])))).join('')}</details>`;
    const prTable=p=>details(p.date+' · '+p.category,table(['Supporting set','Previous','New','Change'],p.evidence.map(e=>[
      e.routine+' · '+setEvidence(e.set),format(e.previous,2),format(e.value,2),'+'+format(e.value-e.previous,2)+' · '+pc((e.value-e.previous)/e.previous)
    ])));
    return heading('Exercise progression',`<div class="analytics-controls"><label>Exercise<select data-control="exercise">${names.map(n=>option(n,n,state.exercise)).join('')}</select></label>
      ${isBody?'':`<label>Metric<select data-control="metric">${Object.entries(strengthMetrics).map(([k,l])=>option(k,l,state.metric)).join('')}</select></label>
      <label>Load units<select data-control="measurement">${(choices.length?choices:['recorded']).map(n=>option(n,n==='recorded'?'Recorded load · units unknown':n,state.measurement)).join('')}</select></label>`}</div>`
      +(sessions.length?grid(metric('Exercise sessions',sessions.length),metric('Completed sets',allSets.length),
        metric('Total recorded reps',A.sum(allSets.map(s=>s.reps))),metric('Best-set reps',format(reps.length?Math.max(...reps.map(s=>s.reps)):null)),
        ...(isBody?[metric('Avg. unweighted reps per set',format(A.mean(reps.map(s=>s.reps))))]:[
          metric('Latest session max load',selectedLatest?format(selectedLatest.value)+' '+(state.measurement==='recorded'?'recorded':state.measurement):'N/A'),
          metric('Highest recorded load',loads.length?format(Math.max(...loads.map(s=>s.load)))+' '+(state.measurement==='recorded'?'recorded':state.measurement):'N/A')
        ]))+
        (best?noData((bestSet?'Best set: '+setEvidence(bestSet)+' · ':'Best session: ')+best.date+' · '+format(best.value,2)+' '+chartUnit):'')
        +(trend.change===null?noData((trend.observed===null?'':'First-to-latest observed change '+pc(trend.observed/100)+'. ')+'A smoothed trend requires six comparable sessions.') :noData('Smoothed change '+pc(trend.change/100)+' · medians '+format(trend.baseline,2)+' → '+format(trend.recent,2)+' '+chartUnit+'.'))+
        graph+noData(isBody?'Positive historical resistance is shown in supporting sets and excluded from unweighted progression.':'Estimated strength is Epley; 13–15 reps are lower confidence. Unknown-unit records use a neutral load label and have no smoothed trend or weight-based PR.')
        +evidence
      :noData(all.length?'No sessions for this exercise in the selected period.':'This exercise has no recorded working sets.')))
      +heading('Personal records',noData(r.prs.length+' events across '+count(r.prs,'name')+' exercises in this period. First comparable efforts establish baselines.')
      +(selectedPrs.length?selectedPrs.map(prTable).join(''):noData('No qualifying records for this exercise and period.'))
      +(r.prs.length?details('All period PRs',r.prs.slice().reverse().map(p=>`<div class="analytics-pr"><strong>${enc(p.name)}</strong>${prTable(p)}</div>`).join('')):''));
  }
  function muscleDashboard(r,state,plans){
    const historical=A.plannedMuscles(r.strength.map(s=>s.plan).filter(Boolean),r.data.customGroups);
    const covered=A.muscles(r.strength.filter(s=>s.plan),r.data.customGroups);
    const reference=A.plannedMuscles(plans.map(A.planMap).filter(Boolean),r.data.customGroups);
    const rows=(groups)=>groups.map(name=>{
      const row=r.muscle.get(name);
      return [name+(A.priorities.has(name)?' · Priority':''),row?.direct||0,row?.secondary||0,
        row?.directDates.size||0,row?.secondaryDates.size||0,
        historical.has(name)?(covered.get(name)?.direct||0)+' / '+historical.get(name):'N/A',reference.get(name)||'—'];
    });
    const groups=Object.keys(A.taxonomy),all=[...groups,...Object.values(A.taxonomy).flat()];
    const headers=['Muscle','Direct','Secondary','Direct days','Secondary days','Covered actual / plan','Current weekly reference'];
    const weekly=r.weekly.map(w=>{
      const m=A.muscles(w.actual,r.data.customGroups).get(state.muscle);
      return {date:w.start,label:weekLabel(w),value:m?.direct||0,secondary:m?.secondary||0};
    });
    return heading('Muscle volume',table(headers,rows(groups))
      +noData('Covered actual and planned sets use the same sessions with historical plans. The current weekly reference comes from My Plans. Direct sets and secondary exposures can overlap across muscle groups.')
      +groups.map(group=>details(group+' subgroups',table(headers,rows(A.taxonomy[group])))).join(''))
      +heading('Weekly muscle exposure',`<label>Muscle<select data-control="muscle">${all.map(n=>option(n,n,state.muscle)).join('')}</select></label>`
      +chart(state.muscle,'sets',weekly,[['value','Direct'],['secondary','Secondary']],null,'bar'));
  }
  function calendar(r,state){
    const date=r.r.end.slice(0,7);
    if(!state.month||state.month<r.r.start.slice(0,7)||state.month>date)state.month=date;
    const month=state.month+'-01',first=A.monday(month);
    const opportunities=new Map(r.weekly.flatMap(w=>w.opportunities).map(o=>[o.date,o]));
    const extra=new Set(r.weekly.flatMap(w=>w.extras).map(s=>s.id));
    const rescheduled=new Set(r.weekly.flatMap(w=>w.opportunities).filter(o=>o.status==='Rescheduled').map(o=>o.workout.id));
    const records=new Map();
    for(const row of [...r.strength,...r.cardio]){
      if(!records.has(row.date))records.set(row.date,[]);
      records.get(row.date).push(row);
    }
    const cells=[];
    for(let i=0;i<42;i++){
      const day=A.addDays(first,i),rows=records.get(day)||[],op=opportunities.get(day);
      if(day.slice(0,7)!==state.month||!A.inRange(day,r.r)){cells.push('<span></span>');continue}
      const strength=rows.some(s=>s.routine),cardio=rows.some(s=>s.type);
      const label=[strength?'Strength':'',cardio?'Cardio':'',rows.some(s=>extra.has(s.id))?'Extra':'',rows.some(s=>rescheduled.has(s.id))?'Rescheduled workout':'',op?.status||''].filter(Boolean).join(' · ')||'Rest';
      cells.push(`<button type="button" data-day="${day}" aria-label="${day} · ${enc(label)}" aria-pressed="${day===state.day}"><b>${Number(day.slice(-2))}</b><small>${strength?'S':''}${cardio?'C':''}${op?` · ${enc(op.status[0])}`:''}</small></button>`);
    }
    const selected=state.day&&A.inRange(state.day,r.r)?state.day:null, matched=selected&&opportunities.get(selected);
    const selectedRows=selected?records.get(selected)||[]:[];
    const recordDetails=selectedRows.map(s=>{
      const label=s.routine||activityLabels[s.type]||s.type;
      const body=s.routine?table(['Exercise','Working sets'],[...s.actual].map(([name,sets])=>[name,sets.length])):
        table(['Metric','Recorded'],[['Duration',min(s.duration)],['Distance',s.distance?format(s.distance,2)+' '+(s.distanceUnit||'units unknown'):'N/A']]);
      return details(label+' · '+min(s.duration)+(s.routine?' · '+s.count+' sets':''),body);
    }).join('');
    return `<label>Calendar month<input type="month" data-control="month" value="${state.month}" min="${r.r.start.slice(0,7)}" max="${date}"></label>
      <div class="analytics-calendar">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<strong>${x}</strong>`).join('')}${cells.join('')}</div>
      ${noData('S strength · C cardio · scheduled: C completed, R rescheduled, P pending, M missed')}
      ${selected?`<h4>${selected}</h4>${matched?noData(matched.routine+' · '+matched.status+(matched.workout?' · workout '+matched.workout.date:'')):''}
        ${selectedRows.length?table(['Activity','Details','Recorded duration'],selectedRows.map(s=>[s.routine||activityLabels[s.type]||s.type,
        s.routine?s.count+' sets'+(extra.has(s.id)?' · Extra':rescheduled.has(s.id)?' · Rescheduled':''):'Cardio',min(s.duration)]))+recordDetails:noData(matched?'No recorded workout on this date.':'Rest day · no recorded activity.')}`:noData('Choose a date to inspect workouts or scheduled opportunities.')}`;
  }
  function consistency(r,state,currentPlan){
    const {covered,totals}=planSummary(r),d=r.duration;
    const plans=covered.map(({date,routine,result})=>details(date+' · '+routine+' · '+pc(result.ratio),table(['Exercise','Planned','Actual','Credited'],
      [...result.rows.map(row=>[row.name,row.target,row.actual,row.credit]),...result.extras.map(e=>[e.name+' · Extra',0,e.sets,0])])
      +noData(result.skipped.length+' skipped exercises · '+result.extraSets+' sets outside the credited target.'))).join('');
    const changes=[],last=new Map();
    for(const session of r.strength){
      if(!session.plan)continue;
      const template=session.originalPlan||session.plan;
      const signature=JSON.stringify([session.effectiveFrom,...template]);
      if(last.get(session.routine)===signature)continue;
      last.set(session.routine,signature);
      changes.push([session.date,session.routine+(session.effectiveFrom?' · plan dated '+session.effectiveFrom:''),[...template].map(([name,n])=>name+' × '+n).join(' · ')]);
    }
    const durRows=r.strength.filter(s=>state.routine==='All'||s.routine===state.routine).map(s=>({date:s.date,value:s.duration===null?null:s.duration/60}));
    const routineRows=['Tuesday','Friday','Sunday'].map(name=>{const v=A.duration(r.strength.filter(s=>s.routine===name));return [name,min(v.mean),v.count,'60 min '+(name==='Sunday'?'reference':'target')]});
    return heading('Training consistency',grid(metric('Strength training days',count(r.strength,'date')),metric('Cardio training days',count(r.cardio,'date')),
      metric('Distinct training days',count([...r.strength,...r.cardio],'date')),metric('Scheduled opportunities matched',r.matched+' / '+r.opportunities),
      metric('Extra strength sessions',r.extra),metric('Missed / pending',r.missed+' / '+r.pending))
      +noData(r.scheduleVerified?'Verified schedule. The current week is provisional.':'Current Tuesday / Friday / Sunday schedule comparison. Historical schedule coverage is incomplete; open weeks remain provisional.')
      +calendar(r,state)+chart('Strength workouts per week','sessions',r.weekly.map(w=>({date:w.start,label:weekLabel(w),value:w.actual.length})),undefined,null,'bar'))
      +heading('Planned vs actual',noData('Historical plan coverage · '+covered.length+' of '+r.strength.length+' sessions.')
      +(covered.length?grid(metric('Actual sets · covered',totals.actual),metric('Planned sets',totals.planned),
        metric('Credited sets',totals.credit),metric('Working-set completion',pc(totals.credit/totals.planned)),
        metric('Exercise completion',pc(totals.performed/totals.exercises)),metric('Extra sets · covered',totals.extraSets))+plans
        :noData('Historical plan completion is unavailable for this period.'))
      +(changes.length?details('Plan changes seen in saved workouts',table(['First seen in range','Routine','Prescribed sets'],changes)):'')
      +planChart(r)+details('Current plan reference for sessions without a historical plan',
        table(['Date / routine','Actual sets','Current reference sets','Credited against current reference'],r.strength.filter(s=>!s.plan).map(s=>{
          const p=A.planCompletion(s,A.planMap(currentPlan(s.routine)));
          return [s.date+' · '+s.routine,s.count,p?.planned??'N/A',p?.credit??'N/A'];
        }))))
      +heading('Workout duration',grid(metric('Average',min(d.mean)),metric('Median',min(d.median)),metric('Min / max',min(d.min)+' / '+min(d.max)),
        metric('Total recorded time',min(d.seconds)),metric('Duration coverage',d.count+' / '+r.strength.length),metric('Sets per recorded hour',format(d.density)))
      +table(['Routine','Average','Timed','Benchmark'],routineRows)
      +`<label>Duration trend<select data-control="routine">${['All','Tuesday','Friday','Sunday'].map(n=>option(n,n,state.routine)).join('')}</select></label>`
      +chart('Recorded strength duration','min',durRows,undefined,state.routine==='Sunday'?A.config.sundayReference:A.config.durationTargets[state.routine]??null)
      +noData('Sets per recorded hour uses total eligible sets divided by total recorded hours.'));
  }
  function cardioDashboard(r,state){
    const stats=r.cardioTotals;
    const weekly=new Map(),monthly=new Map();
    for(const s of r.cardio){
      const week=A.monday(s.date),month=s.date.slice(0,7);weekly.set(week,(weekly.get(week)||0)+s.duration/60);monthly.set(month,(monthly.get(month)||0)+s.duration/60);
    }
    const activity=r.cardio.filter(s=>s.type===state.activity),performance=A.cardioStats(activity);
    const options=[...cardioMetrics[state.activity],['hr','Recorded heart rate','bpm'],['rpe','Recorded RPE','RPE']];
    const [key,label,defaultUnit]=options.find(m=>m[0]===state.cardioMetric)||options[0];
    const units=key==='speed'?[...new Set(activity.map(s=>s.speedUnit).filter(Boolean))]:['distance','pace'].includes(key)?[...performance.distances.keys()]:[defaultUnit];
    if(!units.includes(state.cardioUnit))state.cardioUnit=units[0]||defaultUnit;
    const displayUnit=key==='pace'?'min/'+state.cardioUnit:state.cardioUnit;
    const points=activity.map(s=>({date:s.date,value:key==='duration'?s.duration/60:key==='pace'?s.distance&&s.distanceUnit===state.cardioUnit?s.duration/60/s.distance:null:
      key==='distance'?s.distanceUnit===state.cardioUnit?s.distance:null:key==='speed'?s.speedUnit===state.cardioUnit?s.speed:null:s[key]}));
    const distance=[...stats.distances].map(([unit,v])=>format(v.distance,2)+' '+unit).join(' · ')||'N/A';
    return heading('Cardio summary',grid(metric('Sessions',stats.count),metric('Total recorded time',min(stats.seconds)),
      metric('Average duration',min(stats.mean)),metric('Recorded distance',distance))
      +chart('Weekly cardio duration','min',r.weekly.map(w=>({date:w.start,label:weekLabel(w),value:weekly.get(w.start)||0})),undefined,null,'bar')
      +details('Monthly cardio duration',chart('Monthly cardio duration','min',[...monthly].map(([label,value])=>({label,value})),undefined,null,'bar'))
      +table(['Activity','Sessions','Recorded time','Session share','Time share'],A.activities.map(type=>{
        const m=A.cardioStats(r.cardio.filter(c=>c.type===type));
        return [activityLabels[type]||type,m.count,min(m.seconds),stats.count?pc(m.count/stats.count):'N/A',stats.seconds?pc(m.seconds/stats.seconds):'N/A'];
      })))
      +heading('Activity performance',`<div class="analytics-controls"><label>Activity<select data-control="activity">${A.activities.map(t=>option(t,activityLabels[t]||t,state.activity)).join('')}</select></label>
      <label>Metric<select data-control="cardioMetric">${options.map(([k,l])=>option(k,l,key)).join('')}</select></label>
      ${units.length>1?`<label>Units<select data-control="cardioUnit">${units.map(n=>option(n,n,state.cardioUnit)).join('')}</select></label>`:''}</div>`
      +chart(label,displayUnit,points)
      +noData('Coverage · '+points.filter(p=>Number.isFinite(p.value)).length+' of '+activity.length+' sessions for this metric.')
      +(performance.distances.size&&state.activity!=='StairMaster'&&state.activity!=='Incline Walking'
        ?table(['Distance unit','Recorded distance','Weighted pace','Eligible sessions'],[...performance.distances].map(([unit,m])=>[
          unit,format(m.distance,2),format(m.seconds/60/m.distance,2)+' min/'+unit,m.count+' / '+activity.length])):'')
      +details('Activity bests in this period',table(['Metric','Best'],options.map(([metric,name,units])=>{
        if(metric==='pace'||metric==='distance'){
          const results=[...performance.distances.keys()].map(unit=>{
            const eligible=activity.filter(s=>s.distance&&s.distanceUnit===unit);
            return metric==='pace'?format(Math.min(...eligible.map(s=>s.duration/60/s.distance)),2)+' min/'+unit:format(Math.max(...eligible.map(s=>s.distance)),2)+' '+unit;
          });
          return [name,results.join(' · ')||'N/A'];
        }
        if(metric==='speed'){
          const knownUnits=new Set(activity.filter(s=>s.speed!=null&&s.speedUnit).map(s=>s.speedUnit));
          return [name,[...knownUnits].map(unit=>format(Math.max(...activity.filter(s=>s.speed!=null&&s.speedUnit===unit).map(s=>s.speed)),2)+' '+unit).join(' · ')||'N/A'];
        }
        if(metric==='hr'||metric==='rpe')return [name,'—'];
        const values=activity.map(s=>metric==='duration'?s.duration/60:s[metric]).filter(Number.isFinite);
        return [name,values.length?format(Math.max(...values),2)+' '+units:'N/A'];
      })))
      +noData('Pace divides total eligible minutes by total recorded distance per activity and unit. Missing treadmill distance remains unavailable.'));
  }
  function mount(root,source){
    const state={section:'Overview',period:A.config.period,from:'',to:'',exercise:null,metric:'e1rm',measurement:null,muscle:'Shoulders',month:null,day:null,
      routine:'All',activity:'StairMaster',cardioMetric:'duration',cardioUnit:null,sessionPage:0,sessionEvidence:false};
    root.innerHTML=`<section class="analytics-panel analytics-header"><h2>Analytics</h2><div class="analytics-controls">
      <label>Date range<select data-control="period">${periods.map(([k,l])=>option(k,l,state.period)).join('')}</select></label>
      <div class="analytics-controls" data-custom hidden><label>From<input type="date" data-control="from"></label><label>To<input type="date" data-control="to"></label></div>
      </div><p data-period class="analytics-muted"></p><div class="analytics-nav" aria-label="Analytics sections">${sections.map(n=>action(n,n)).join('')}</div></section><div data-analytics-content></div>`;
    const content=root.querySelector('[data-analytics-content]');
    let cached=null,visibleReport=null;
    function render(refresh=false){
      if(refresh||!cached){
        const input=source();
        cached={input,data:A.normalize(input.db,{conflicts:input.conflicts}),results:new Map()};
      }
      const today=A.localDate();
      const r=A.range(state.period,today,cached.data.extent,state.from,state.to);
      root.querySelector('[data-custom]').hidden=state.period!=='custom';
      for(const button of root.querySelectorAll('.analytics-nav button'))button.setAttribute('aria-pressed',String(button.dataset.go===state.section));
      root.querySelector('[data-period]').textContent=r?(r.start+' through '+r.end+(r.period==='all'?' · recorded data span':'')):'';
      if(!r){content.innerHTML=heading(state.section,noData(state.period==='custom'?'Select a valid inclusive start and end date.':'No eligible records yet. Choose another date range or record a workout.'));return}
      const key=[r.period,r.start,r.end,today].join('|');
      if(!cached.results.has(key)){
        const result=A.report(cached.data,r,today);
        cached.results.set(key,{result});
        if(cached.results.size>8)cached.results.delete(cached.results.keys().next().value);
      }
      visibleReport=cached.results.get(key);
      const {result}=visibleReport,input=cached.input;
      const observations=()=>visibleReport.insights??=A.insights(result);
      switch(state.section){
        case 'Overview':content.innerHTML=overview(result,observations());break;
        case 'Strength':content.innerHTML=strength(result,state,input.active);break;
        case 'Muscles':content.innerHTML=muscleDashboard(result,state,['Tuesday','Friday','Sunday'].map(input.currentPlan));break;
        case 'Consistency':content.innerHTML=consistency(result,state,input.currentPlan);break;
        case 'Cardio':content.innerHTML=cardioDashboard(result,state);break;
        case 'Insights':content.innerHTML=heading('Insights',insightCards(observations()));break;
      }
    }
    root.addEventListener('change',event=>{
      const key=event.target.dataset.control;
      if(!key)return;
      state[key]=event.target.value;
      if(key==='period'||key==='from'||key==='to'){state.day=null;state.month=null;state.sessionPage=0}
      if(key==='exercise'){state.measurement=null;state.sessionPage=0;state.sessionEvidence=false}
      if(key==='activity'){state.cardioMetric='duration';state.cardioUnit=null}
      if(key==='month')state.day=null;
      render();
      content.querySelector(`[data-control="${key}"]`)?.focus({preventScroll:true});
    });
    root.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.go){
        const navigate=!!button.closest('[data-analytics-content]');
        state.section=button.dataset.go;
        if(button.dataset.exercise){state.exercise=button.dataset.exercise;state.measurement=null;state.sessionPage=0;state.sessionEvidence=false}
        render();
        if(navigate)root.querySelector(`.analytics-nav [data-go="${state.section}"]`).focus();
      }else if(button?.dataset.sessionPage!==undefined){
        state.sessionPage=Number(button.dataset.sessionPage);state.sessionEvidence=true;render();
        content.querySelector('[data-session-evidence] summary')?.focus({preventScroll:true});
      }else if(button?.dataset.day){
        state.day=button.dataset.day;render();content.querySelector(`[data-day="${state.day}"]`)?.focus({preventScroll:true});
      }
    });
    return {render, invalidate(){cached=null}};
  }
  return {mount};
})();
