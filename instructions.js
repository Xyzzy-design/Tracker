'use strict';
// RepDB flat illustrations, reviewed in movement order. Captions identify
// the actual position shown rather than assuming a uniform start/peak order.
const ExerciseGuide=(()=>{
 const guides={
 'Machine Abdominal Crunch':['machine-seated-crunch', 'Set|Curl', 'Abs · Obliques', 'Curl your ribs toward your pelvis. Keep hips steady and control the return.'],
 'Lying Leg Curl':['leg-curl', 'Extend|Curl', 'Hamstrings · Gastrocnemius', 'Align knees with the pivot and keep hips against the pad. Curl without arching your back.'],
 'Assisted Pull-Up':['assisted-pull-ups', 'Hang|Pull', 'Lats · Biceps · Upper back', 'Drive your elbows down and lower smoothly. Log the assistance setting. Less assistance is harder.'],
 'Cable Lateral Raise':['cable-lateral-raise', 'Lower|Raise', 'Side delts · Upper traps', 'Keep your torso still. Lead with the elbow to shoulder height. Log reps per side.'],
 'Reverse Pec Deck Fly':['machine-reverse-fly', 'Reach|Open', 'Rear delts · Rhomboids · Middle traps', 'Rest your chest on the pad. Open your arms with soft elbows and relaxed shoulders.'],
 'Seated Dumbbell Overhead Triceps Extension':['seated-dumbbell-tricep-extension', 'Extend|Lower', 'Triceps · Anconeus', 'Hold one dumbbell with both hands. Keep upper arms steady as you bend your elbows.'],
 'Incline Dumbbell Curl':['incline-db-curl', 'Lower|Curl', 'Biceps · Brachialis', 'Keep your shoulders against the bench. Curl without moving your upper arms forward.'],
 'Dumbbell Hammer Curl':['hammer-curl', 'Lower|Curl', 'Biceps · Brachialis · Brachioradialis', 'Keep your palms facing in and your elbows beside your ribs. Lower slowly.'],
 'Dumbbell Flat Bench Press':['db-bench-press','Lower|Press','Pecs · Front delts · Triceps','Plant both feet. Keep wrists over elbows and press evenly.'],
 'Incline Dumbbell Press':['incline-db-press','Lower|Press','Upper pecs · Front delts · Triceps','Set a low incline. Keep your shoulders against the bench.'],
 'Pec Deck Fly':['machine-chest-fly','Open|Squeeze','Pecs · Front delts','Set the handles at chest height. Bring your arms together with soft elbows.'],
 'Dumbbell Pullover':['db-pullover','Reach|Return','Pecs · Lats · Triceps','Keep your ribs down and elbows slightly bent. Return the weight over your chest.'],
 'Machine Chest Press':['chest-press-machine','Set|Press','Pecs · Triceps · Front delts','Align handles with mid-chest. Keep your back against the pad.'],
 'Seated Dumbbell Shoulder Press':['seated-db-press','Set|Press','Front delts · Side delts · Triceps','Keep your ribs down. Press straight up with wrists stacked over elbows.'],
 'Dumbbell Lateral Raise':['lateral-raise','Lower|Raise','Side delts · Upper traps','Lead with your elbows to shoulder height. Keep your torso still.'],
 'Dumbbell Rear Delt Fly':['dumbbell-reverse-fly','Hinge|Open','Rear delts · Rhomboids · Middle traps','Hold the hinge. Sweep your elbows wide without shrugging.'],
 'Cable Face Pull':['face-pull','Reach|Pull','Rear delts · Middle traps · Rotator cuff','Pull the rope toward eye level. Separate the ends beside your ears.'],
 'Machine Shoulder Press':['machine-shoulder-press','Set|Press','Front delts · Side delts · Triceps','Start at shoulder height. Keep your back supported throughout.'],
 'Chest-Supported Dumbbell Row':['chest-supported-db-row','Reach|Row','Lats · Rhomboids · Biceps','Keep your chest on the bench. Draw your elbows toward your ribs.'],
 'Single-Arm Dumbbell Row':['single-arm-db-row','Reach|Row','Lats · Rhomboids · Biceps','Brace on the bench. Pull toward your hip without twisting. Log reps per side.'],
 'Dumbbell Bent-Over Row':['bent-over-db-row','Hinge|Row','Lats · Rhomboids · Biceps','Brace and hold your hip hinge. Row both weights toward your lower ribs without swinging.'],
 'Lat Pulldown':['lat-pulldown','Reach|Pull','Lats · Biceps · Lower traps','Pull your elbows down toward your sides. Keep the bar in front of you.'],
 'Lat Row':['seated-cable-row','Reach|Row','Lats · Rhomboids · Biceps','Sit tall and pull toward your lower ribs. Control the return without rocking.'],
 'Machine Triceps Extension':['machine-triceps-extension','Bend|Extend','Triceps · Anconeus','Align your elbows with the pivot. Keep your upper arms on the pad.'],
 'Cable Triceps Pushdown':['tricep-pushdown','Bend|Extend','Triceps · Anconeus','Pin your elbows near your sides. Straighten your arms without leaning on the bar.'],
 'Machine Biceps Curl':['machine-bicep-curl','Lower|Curl','Biceps · Brachialis · Brachioradialis','Align elbows with the pivot. Keep upper arms supported as you lower.'],
 'Leg Press':['leg-press','Lower|Press','Quads · Glutes · Adductors','Keep hips against the pad. Track knees over toes and press through the whole foot.'],
 'Dumbbell Romanian Deadlift':['dumbbell-romanian-deadlift','Stand|Hinge','Hamstrings · Glutes · Spinal erectors','Push your hips back with soft knees. Keep the weights close and your spine steady.'],
 'Bulgarian Split Squat':['bulgarian-split-squat','Set|Lower','Quads · Glutes · Adductors','Keep your front heel down. Drive through the front leg. Log reps per side.'],
 'Seated Leg Curl':['seated-leg-curl','Extend|Curl','Hamstrings · Gastrocnemius','Align knees with the pivot. Keep hips down and control the return.'],
 'Dumbbell Goblet Squat':['db-goblet-squat','Stand|Squat','Quads · Glutes · Adductors','Hold the weight against your chest. Sit between your hips with heels grounded.'],
 'Machine Leg Extension':['leg-extension','Bend|Extend','Rectus femoris · Vastus lateralis · Vastus medialis','Align knees with the pivot. Extend smoothly and lower without dropping the stack.'],
 "Captain's Chair Knee Raise":['captains-chair-knee-raise','Support|Raise','Abs · Hip flexors · Obliques','Brace on the pads. Curl your pelvis up without swinging.'],
 'Machine Lat Row':['chest-supported-machine-row','Reach|Row','Lats · Rhomboids · Biceps','Keep your chest supported. Drive your elbows back toward your hips.'],
 'Cable Fly':['cable-fly','Open|Close','Pecs · Front delts','Stagger your feet. Keep a soft bend in your elbows as the handles meet.'],
 'Overhead Cable Triceps Extension':['cable-overhead-tricep-extension','Bend|Extend','Triceps · Anconeus','Brace your trunk. Keep your upper arms steady as you extend overhead.'],
 'Dumbbell Biceps Curl':['bicep-curl','Lower|Curl','Biceps · Brachialis · Brachioradialis','Turn palms up. Curl without swinging or lifting your elbows.'],
 'Hack Squat':['hack-squat','Stand|Lower','Quads · Glutes · Adductors','Keep your back on the pad and knees tracking over toes.'],
 'Hip Thrust Machine':['plate-loaded-glute-drive','Lower|Lift','Glutes · Hamstrings','Brace your ribs down. Squeeze your glutes to finish without arching.'],
 'Dumbbell Standing Calf Raise':['dumbbell-calf-raise','Lower|Rise','Gastrocnemius · Soleus','Hold weights at your sides. Rise evenly onto your toes and pause.'],
 'Standing Calf Raise':['standing-calf-raise','Lower|Rise','Gastrocnemius · Soleus','Keep knees nearly straight. Lower slowly without bouncing.'],
 'Seated Calf Raise':['seated-calf-raise','Lower|Rise','Soleus · Gastrocnemius','Keep knees bent. Push through the balls of your feet and pause at the top.'],
 'Seated Dumbbell Calf Raise':['seated-calf-raise','Lower|Rise','Soleus · Gastrocnemius','Machine example shown. Rest dumbbells on your thighs above the knees and lift your heels slowly.'],
 'Hanging Knee Raise':['hanging-knee-raise','Hang|Raise','Abs · Hip flexors · Obliques','Start from a still hang. Curl your knees up and lower slowly.'],
 'Cable Crunch':['cable-crunch','Set|Curl','Abs · Obliques','Keep your hips steady. Curl your ribs toward your pelvis.'],
 'Plank':['plank','Hold','Abs · Obliques · Glutes','Stack elbows under shoulders. Brace your trunk and squeeze your glutes.'],
 "Farmer's Carry":['dumbbell-farmers-walk','Carry','Forearms · Traps · Abs','Stand tall with both weights at your sides. Take short, steady steps.'],
 'Suitcase Carry':['suitcase-carry','Carry','Obliques · Forearms · Glute medius','Keep your shoulders level and walk without leaning. Repeat on both sides.'],
 'StairMaster — Easy Intensity':['stair-climber','Step','Quads · Glutes · Calves','Use an easy pace. Step with the whole foot and keep your hands light.'],
 'Treadmill Walking':['incline-treadmill-walk','Walk','Glutes · Calves · Quads','Choose an easy speed and comfortable grade. Stand tall and let your arms swing.'],
 'Bodyweight Squat':['bodyweight-squat','Stand|Squat','Quads · Glutes · Adductors','Keep feet planted. Bend hips and knees together.'],
 'Arm Circles':[null,'','Deltoids · Rotator cuff','Reach out to the sides. Make small circles, gradually widen them, then reverse.'],
 'Horizontal Arm Swings':[null,'','Pecs · Front delts · Rear delts','Open arms at shoulder height. Swing gently across your chest, alternating the top arm.']
 };
 function show(spec){
  const [name]=spec;
  const custom=db.custom?.['exercise_'+name];
  const [slug,poses,groups,tip]=Object.hasOwn(guides,name)?guides[name]:
   [null,'',[custom?.primary,custom?.secondary].filter(Boolean).join(' · '),spec[5]];
  const frames=poses?poses.split('|'):[];
  const illustrations=frames.map((caption,i)=>{
   const position=name==='Incline Dumbbell Press'?1-i:i;
   const pose=frames.length===1?'main':position?'peak':'start';
   return `<figure><img loading="lazy" width="512" height="512" alt="${esc(display19(name))} — ${caption}" src="guides/${slug}-${pose}.webp" onerror="this.closest('figure').hidden=true"><figcaption>${caption}</figcaption></figure>`;
  }).join('');
  return `<details class="instruction"><summary>Instruction</summary>
    <div class="movement">${illustrations}</div>
    ${groups?'<strong>'+esc(groups)+'</strong>':''}
    <p>${esc(tip||'No instructions saved for this exercise.')}</p></details>`;
 }
 const assets=[...new Set(Object.values(guides).flatMap(([slug,poses])=>
  !slug?[]:(poses.includes('|')?['start','peak']:['main']).map(p=>'guides/'+slug+'-'+p+'.webp')))];
 return {show,guides,assets};
})();

// Session-only substitutions. Each replacement has its own set data and
// exercise identity. The original prescription stays on planSnapshot.
const WorkoutSwap=(()=>{
 const patterns=[
  ['Machine Biceps Curl','Dumbbell Hammer Curl','Incline Dumbbell Curl','Dumbbell Biceps Curl'],
  ['Lat Pulldown','Assisted Pull-Up'],['Dumbbell Lateral Raise','Cable Lateral Raise'],
  ['Dumbbell Flat Bench Press','Incline Dumbbell Press','Machine Chest Press'],
  ['Pec Deck Fly','Cable Fly'],['Lat Row','Single-Arm Dumbbell Row','Chest-Supported Dumbbell Row','Machine Lat Row','Dumbbell Bent-Over Row'],
  ['Seated Dumbbell Shoulder Press','Machine Shoulder Press'],['Cable Face Pull','Dumbbell Rear Delt Fly','Reverse Pec Deck Fly'],
  ['Machine Triceps Extension','Cable Triceps Pushdown','Seated Dumbbell Overhead Triceps Extension','Overhead Cable Triceps Extension'],
  ['Leg Press','Bulgarian Split Squat','Dumbbell Goblet Squat','Hack Squat','Machine Leg Extension'],
  ['Seated Leg Curl','Lying Leg Curl'],["Captain's Chair Knee Raise",'Hanging Knee Raise','Machine Abdominal Crunch','Cable Crunch']
 ];
 function mount(){
  const dialog=$('swapDialog'),choices=$('swapChoice');
  let source,slot,index;
  function remaining(e){
   return e.sets.filter(s=>String(s.reps??'').trim()===''&&String(s.rir??'').trim()==='').length;
  }
  function preview(){
   const spec=recommendedSpec(choices.value,remaining(slot));
   $('swapPreview').textContent=spec[1]+' × '+spec[2]+'–'+spec[3]+(spec[4]==='time'?' sec':' reps');
  }
  choices.onchange=preview;
  $('exercises').addEventListener('click',event=>{
   const button=event.target.closest('[data-swap]');
   if(!button)return;
   source=draft;index=Number(button.dataset.swap);slot=source.exercises[index];
   const count=remaining(slot);
   const pool=pool19(),category=pool.find(e=>e.name===slot.name)?.category;
   const pattern=patterns.find(p=>p.includes(slot.name))||[];
   const used=new Set(source.exercises.map(e=>e.name));
   const options=pool.filter(e=>!e.archived&&e.category!=='Warm-up'&&!used.has(e.name));
   const groups=new Map([['Similar movements',[]],['Same group',[]]]);
   for(const item of options){
    const group=pattern.includes(item.name)?'Similar movements':item.category===category?'Same group':item.category;
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push(item.name);
   }
   choices.innerHTML=[...groups].filter(([,names])=>names.length).map(([label,names])=>
    '<optgroup label="'+esc(label)+'">'+names.map(n=>'<option value="'+esc(n)+'">'+esc(display19(n))+'</option>').join('')+'</optgroup>').join('');
   const unavailable=!count||!options.length;
   $('swapApply').hidden=choices.hidden=$('swapPreview').hidden=unavailable;
   $('swapFrom').textContent=display19(slot.name);
   $('swapInfo').textContent=!count?'All sets have entries. Use Add exercise for more work.':!options.length?'No other active exercises available.':
    'This workout only. '+(count<slot.sets.length?'Entered sets stay on the original exercise. ':'')+'Unused weights reset to the replacement’s previous weights.';
   if(!unavailable)preview();
   dialog.showModal();
  });
  $('swapCancel').onclick=()=>dialog.close();
  $('swapApply').onclick=()=>{
   dialog.close();
   if(source!==draft||source.exercises[index]!==slot||id()!==source.date+'|'+source.day||!source.date){
    msg('Workout changed. Please reopen Substitute.');return;
   }
   const count=remaining(slot);
   if(!count||!choices.value||draft.exercises.some(e=>e.name===choices.value))return;
   const next=makeExercise(recommendedSpec(choices.value,count));
   const origin=slot.substituteFor||slot.name;
   if(next.name!==origin)next.substituteFor=origin;
   // Keep even a partially filled entry with the movement it belongs to.
   const retained=slot.sets.filter(s=>String(s.reps??'').trim()!==''||String(s.rir??'').trim()!=='');
   const prior=draft;
   draft=structuredClone(prior);
   const replacement=[];
   if(retained.length)replacement.push({...slot,spec:[slot.name,retained.length,...slot.spec.slice(2)],sets:retained});
   replacement.push(next);
   draft.exercises.splice(index,1,...replacement);
   archive19('workout before substitution',prior);
   auto();render();
   const focus=$('exercises').querySelector('[data-swap="'+(index+replacement.length-1)+'"]');
   focus?.focus({preventScroll:true});
   focus?.closest('.exercise').scrollIntoView({block:'nearest'});
  };
 }
 return {mount};
})();
