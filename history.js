'use strict';
// History is a read-only view until an explicit edit or confirmed deletion.
const JournalHistory=(()=>{
  const A=JournalAnalytics;
  let month='',kind='All',rows=[],frame=0;
  const label=(date,options)=>new Date(date+'T12:00:00').toLocaleDateString('en-US',options);
  function duration(seconds){
    if(!(seconds>0))return 'No duration';
    const minutes=Math.floor(seconds/60),hours=Math.floor(minutes/60);
    return hours?hours+'h '+minutes%60+'m':minutes?minutes+' min':seconds+' sec';
  }
  function state(row,local,currentStorage){
    const {key:k,value:v}=row;
    if(!local||!equal(local.get(k),v))return ['Unsaved','Local save not confirmed. Export a backup now.'];
    if(queueFailed||metadataBlocked||syncErrors[k]||connectionFailed||user&&meta.uid!==user.uid)
      return ['Error','Saved locally. Check Cloud Sync for details.'];
    if(initialized&&!user&&!meta.uid)return ['Local only','Saved on this device. Sign in to sync.'];
    if(meta.pending[k]||Object.hasOwn(conflicts,k))return ['Pending','Saved locally. Waiting for cloud confirmation.'];
    if(initialized&&!user)return ['Local only','Saved locally. Sign in to check the cloud copy.'];
    if(!ready||!user||!navigator.onLine||deferredSnapshot||!currentStorage||!equal(meta.base[k],v))
      return ['Checking','Saved locally. Cloud copy unverified.'];
    return ['Synced','Saved locally and confirmed by the cloud.'];
  }
  function journalRows(source){
    return [
      ...source.sessions.map(value=>({value,key:'w_'+value.date+'_'+value.day,strength:true})),
      ...source.cardio.map(value=>({value,key:'c_'+encodeURIComponent(value.id),strength:false}))
    ];
  }
  function completion(v){
    const actual=new Map();
    let count=0;
    for(const e of v.exercises){
      const n=A.canonical(e.name);
      const sets=e.sets.filter(s=>Number.isSafeInteger(+s.reps)&&+s.reps>0);
      if(sets.length)actual.set(n,[...(actual.get(n)||[]),...sets]);
      count+=sets.length;
    }
    return {count,exercises:actual.size,plan:A.planCompletion({actual,count,plan:A.sessionPlan(v)})};
  }
  function setsTable(v){
    return v.exercises.filter(e=>e.sets.length).map(e=>{
      const timed=e.spec?.[4]==='time';
      const cells=e.sets.map((s,i)=>{
        const unit=s.weightUnit??s.unit??e.weightUnit??e.unit??v.weightUnit??(['assist','load'].includes(e.spec?.[4])?'lb':'');
        const weight=s.weight!=null&&s.weight!==''?s.weight+(unit?' '+unit:'')+(e.spec?.[4]==='assist'?' assist × ':' × '):'';
        const rir=s.rir!=null&&s.rir!==''?' · '+s.rir+' RIR':'';
        return '<div><small>Set '+(i+1)+'</small>'+esc(weight+(s.reps||'—')+(timed?' sec':'')+rir)+'</div>';
      });
      return '<div class="h-lift"><strong>'+esc(display19(e.name))+'</strong><div class="h-sets">'+cells.join('')+'</div>'+
        (e.notes?'<small>'+esc(e.notes)+'</small>':'')+'</div>';
    }).join('');
  }
  function strengthDetail(v,plan){
    const missing=plan?.rows.filter(r=>r.actual<r.target).map(r=>esc(display19(r.name))+' · '+(r.target-r.actual)+' remaining');
    const extra=plan?.rows.filter(r=>r.actual>r.target).map(r=>[r.name,r.actual-r.target])||[];
    for(const e of plan?.extras||[])extra.push([e.name,e.sets]);
    const warm=(v.warm||[]).filter(w=>w.done||w.actual||w.notes||w.weight)
      .map(w=>[w.spec?.[0],w.actual,w.weight,w.notes].filter(Boolean).join(' · '));
    if(v.warmNote)warm.push(v.warmNote);
    const swaps=v.exercises.filter(e=>e.substituteFor).map(e=>esc(display19(e.substituteFor))+' → '+esc(display19(e.name)));
    return (swaps.length?'<p><b>Substitutions</b><br>'+swaps.join('<br>')+'</p>':'')+(missing?.length?'<p><b>Unrecorded planned sets</b><br>'+missing.join('<br>')+'</p>':'')+
      (extra.length?'<p><b>Extra sets</b><br>'+extra.map(([name,n])=>esc(display19(name))+' · '+n).join('<br>')+'</p>':'')+
      setsTable(v)+(warm.length||v.warmMinutes?'<details><summary>Warm-up '+esc(v.warmMinutes?v.warmMinutes+' min':'')+'</summary>'+warm.map(esc).join('<br>')+'</details>':'');
  }
  function cardioDetails(v){
    const values=(fields[v.type]||[]).filter(([k])=>v[k]!=null&&v[k]!=='').map(([k,l])=>
      k==='distance'?v.distance+' '+(v.distanceUnit??v.unit??'mi'):l+' · '+v[k]);
    const {pace}=derived(v);
    if(pace!=null)values.push('Pace · '+pace.toFixed(2)+' min/'+(v.distanceUnit??v.unit??'mi'));
    if(v.hr)values.push(v.hr+' bpm');
    if(v.rpe!=null&&v.rpe!=='')values.push('RPE '+v.rpe);
    return values.map(esc);
  }
  function card(row,index,open){
    const {value:v,strength,progress,status,key}=row;
    const [badge,message]=status;
    const plan=progress?.plan;
    const metrics=strength?(progress.count?[progress.exercises+(progress.exercises===1?' exercise':' exercises'),
      progress.count+(progress.count===1?' set':' sets')]:['No working sets']):cardioDetails(v);
    const title=strength?v.day+' · Strength':v.type;
    return `<details class="card h-record" data-key="${esc(key)}" ${open.has(key)?'open':''}>
      <summary><span class="h-title"><strong>${esc(title)}</strong><span class="h-state" data-state="${badge}">${badge}</span></span>
      <span class="h-meta">${[...(v.durationSeconds>0?[duration(v.durationSeconds)]:[]),...metrics.slice(0,2)].join(' · ')}</span>
      ${plan?'<span class="h-meta">'+plan.credit+'/'+plan.planned+' planned sets'+(plan.extraSets?' · +'+plan.extraSets+' extra':'')+'</span>':''}</summary>
      <div class="h-body"><p class="h-meta">${message}</p>
      ${strength?strengthDetail(v,plan):'<p>'+metrics.join(' · ')+'</p>'}
      ${v.notes?'<details><summary>Notes</summary><p>'+esc(v.notes)+'</p></details>':''}
      <div class="h-actions"><button data-edit="${index}">Edit</button><button class="danger" data-delete="${index}">Delete</button></div></div></details>`;
  }
  function renderList(){
    month||=today().slice(0,7);
    const from=$('hFrom').value,to=$('hTo').value,custom=!!(from||to);
    $('hMonth').value=month;
    $('hMonth').disabled=custom;
    $('hPrev').disabled=$('hNext').disabled=custom;
    $('hFilter').textContent=custom||$('hType').value||$('hStatus').value?'Filters •':'Filters';
    for(const b of $('hKinds').children)b.setAttribute('aria-pressed',String(kind===b.textContent));
    let local;
    try{local=new Map(journalRows(JSON.parse(localStorage.getItem(key))).map(r=>[r.key,r.value]))}catch{}
    const currentStorage=storageCurrent();
    const filter=$('hStatus').value,type=$('hType').value;
    rows=journalRows(db).filter(row=>{
      const {value:v,strength}=row;
      if(custom?((from&&v.date<from)||(to&&v.date>to)):!v.date.startsWith(month+'-'))return false;
      if(kind!=='All'&&strength!==(kind==='Strength'))return false;
      if(type&&type!==(strength?v.day:v.type))return false;
      row.status=state(row,local,currentStorage);
      if(strength)row.progress=completion(v);
      if(filter==='Incomplete')return row.progress?.plan?.ratio<1;
      return !filter||row.status[0]===filter;
    }).sort((a,b)=>b.value.date.localeCompare(a.value.date));
    const n=rows.filter(r=>r.strength).length;
    const seconds=rows.reduce((sum,r)=>sum+(+r.value.durationSeconds||0),0);
    $('hStats').textContent=n+' strength · '+(rows.length-n)+' cardio · '+(seconds?duration(seconds)+' recorded':'No time recorded');
    const open=new Map([...$('records').querySelectorAll('.h-record[open]')].map(d=>
      [d.dataset.key,[...d.querySelectorAll('details')].map(child=>child.open)]));
    let date='';
    $('records').innerHTML=rows.map((row,index)=>{
      const day=row.value.date;
      const heading=date===day?'':'<h3>'+(day===today()?'Today · ':'')+label(day,{weekday:'short',month:'short',day:'numeric',...(custom?{year:'numeric'}:{})})+'</h3>';
      date=day;
      return heading+card(row,index,open);
    }).join('')||'<p class="muted">'+(from&&to&&from>to?'Choose an end date on or after the start date.':'No matching records.')+'</p>';
    for(const d of $('records').querySelectorAll('.h-record[open]')){
      const children=open.get(d.dataset.key);
      d.querySelectorAll('details').forEach((child,i)=>{child.open=!!children?.[i]});
    }
  }
  function update(){
    if(frame||$('history').classList.contains('hidden'))return;
    frame=requestAnimationFrame(()=>{frame=0;if(!$('history').classList.contains('hidden'))renderList()});
  }
  function mount(){
    $('hType').innerHTML='<option value="">All activities</option>'+['Tuesday','Friday','Sunday',...types].map(t=>'<option>'+esc(t)+'</option>').join('');
    $('hKinds').onclick=e=>{
      if(e.target.tagName!=='BUTTON')return;
      kind=e.target.textContent;$('hType').value='';renderList();
    };
    $('hFilter').onclick=()=>{
      $('hOptions').hidden=!$('hOptions').hidden;
      $('hFilter').setAttribute('aria-expanded',String(!$('hOptions').hidden));
    };
    $('hReset').onclick=()=>{
      for(const id of ['hFrom','hTo','hType','hStatus'])$(id).value='';
      month=today().slice(0,7);kind='All';renderList();
    };
    for(const id of ['hFrom','hTo','hType','hStatus'])$(id).onchange=()=>{
      if(id==='hType'&&$('hType').value)kind=types.includes($('hType').value)?'Cardio':'Strength';
      renderList();
    };
    $('hMonth').onchange=()=>{month=A.validDate($('hMonth').value+'-01')?$('hMonth').value:today().slice(0,7);renderList()};
    for(const [id,delta] of [['hPrev',-1],['hNext',1]])$(id).onclick=()=>{
      month=A.shiftMonths(month+'-01',delta).slice(0,7);renderList();
    };
    $('records').onclick=e=>{
      const {edit,delete:remove}=e.target.dataset;
      if(edit===undefined&&remove===undefined)return;
      const {value:v,strength}=rows[+(edit??remove)];
      if(!(strength?db.sessions:db.cardio).includes(v)){renderList();return}
      if(edit!==undefined){
        if(strength){$('date').value=v.date;$('day').value=v.day;render();tab('workout')}
        else{
          if(cd.id!==v.id){
            if(db.cardioDraft){
              if(!confirm('Archive the current cardio draft and edit this session?'))return;
              archive19('cardio draft before editing history',cd);
            }
            cd=structuredClone(v);cPersist();cRender();
          }
          tab('cardio');
        }
        window.scrollTo(0,0);return;
      }
      if(!confirm(strength?'Delete this saved workout and its draft?':'Delete this cardio session?'))return;
      if(strength){db.sessions=db.sessions.filter(x=>x!==v);delete db.drafts[v.date+'|'+v.day]}
      else{
        db.cardio=db.cardio.filter(x=>x!==v);
        if(cd.id===v.id){cd=newCardio(v.type);delete db.cardioDraft;cRender()}
      }
      persist();renderList();if(strength)render();
    };
  }
  return {mount,render:renderList,update};
})();
