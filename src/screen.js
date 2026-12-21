'use strict';
(function () {
  const {scan,lessons,pair,weldPositions,weldReading,checkWeld} = globalThis.NdtLab;
  const {plot,crossSection,joint} = globalThis.NdtPlots;
  const $ = id=>document.getElementById(id);
  const write = (id,text)=>{ $(id).textContent=text; };
  const time = t=>Number(t.toFixed(2))+' µs';
  const rounded = n=>String(Number(n.toFixed(2)));
  // A rounded tie with a gate edge can hide why the echo was missed.
  function gateValue(value, ...edges) {
    for(let decimals=2;decimals<=6;decimals++){
      const shown=Number(value.toFixed(decimals));
      if(!edges.some(edge=>shown===edge && value!==edge))return String(shown);
    }
    return String(value);
  }
  let active='scan', units='mm', lesson=0, weld=1, marked=false;
  const formatLength = n=>(units==='mm'?rounded(n):(n/25.4).toFixed(3))+' '+units;
  const selected = name=>document.querySelector('input[name="'+name+'"]:checked')?.value || '';
  function clear(section,id) {
    $(section).querySelectorAll('input[type="radio"]').forEach(r=>{r.checked=false;});
    hideFeedback(id);
  }
  function hideFeedback(id) {
    $(id).hidden=true;
    $(id).textContent='';
    if(id==='weldFeedback'){marked=false;$('marked').hidden=true;}
  }
  function feedback(id,message,success) {
    $(id).textContent=message;
    $(id).classList.toggle('success',success);
    $(id).hidden=false;
  }
  function updateButtons(parent,data,value) {
    for(const button of $(parent).querySelectorAll('button')){
      button.setAttribute('aria-pressed',String(button.dataset[data]===String(value)));
    }
  }
  function run(stage,fn) {
    try { fn(); $('fault').hidden=true; }
    catch (error) {
      const code=error instanceof RangeError?'invalid_settings':'display_failed';
      console.error('[open-ndt-lab] stage='+stage+' code='+code);
      $('fault').hidden=false;
    }
  }

  function controls(container,specs,onUpdate) {
    const refs = {};
    for(const [key,name,min,max,step,start,format] of specs){
      const label=document.createElement('label');
      const value=document.createElement('b');
      const input=document.createElement('input');
      input.id=container+'-'+key;
      input.type='range';
      input.min=min; input.max=max; input.step=step; input.value=start;
      input.setAttribute('aria-label',name);
      input.addEventListener('input',()=>run(container,()=>onUpdate(key)));
      label.append(name,value,input);
      $(container).append(label);
      refs[key]={input,value,format,start};
    }
    return {
      get(key){return refs[key].input.valueAsNumber;},
      set(key,n){refs[key].input.value=n;},
      limit(key,side,n){refs[key].input[side]=n;},
      reset(){
        for(const [key,,,max,,start] of specs){
          refs[key].input.max=max;
          refs[key].input.value=start;
        }
      },
      read(){
        const result={};
        for(const [key,{input,value,format}] of Object.entries(refs)){
          const n=input.valueAsNumber;
          result[key]=n;
          value.textContent=format(n);
          input.setAttribute('aria-valuetext',value.textContent);
        }
        return result;
      }
    };
  }
  const percent=n=>rounded(n)+'%', db=n=>n+' dB';
  const probe=controls('scanControls',[
    ['position','Probe position',0,100,1,50,percent],
    ['gain','Gain',0,40,1,20,db],
    ['threshold','Gate threshold',1,100,1,20,percent],
    ['gate','Gate start',0,29.9,.1,2,time],
    ['end','Gate end',.1,30,.1,6,time],
    ['speed','Sound speed',3500,6500,10,6000,n=>n.toLocaleString('en-US')+' m/s'],
    ['thickness','Plate thickness',5,50,.5,30,formatLength],
    ['depth','Reflector depth',.5,29.5,.5,12,formatLength]
  ],key=>{
    if(probe.get('gate')>=probe.get('end')){
      if(key==='gate')probe.set('end',probe.get('gate')+.1);
      else probe.set('gate',probe.get('end')-.1);
    }
    drawScan();
  });
  function drawScan(){
    probe.limit('depth','max',probe.get('thickness')-.5);
    const s=probe.read(), result=scan(s);
    const status=result.detected?'Detected':result.inWindow?'Below threshold':'Outside time window';
    write('status',status);
    $('status').classList.toggle('dim',!result.detected);
    const arrival=gateValue(result.time,s.gate,s.end)+' µs';
    const peak=gateValue(result.amplitude,s.threshold)+'%';
    write('arrival',arrival);
    write('wall',time(result.backwall));
    write('peak',peak);
    const max=Math.max(12,Math.ceil(Math.max(s.end,result.backwall)*1.12/4)*4);
    plot($('wave'),[
      {time:0,height:94},
      {time:result.time,height:result.amplitude,picked:result.detected},
      {time:result.backwall,height:82}
    ],s.gate,s.end,s.threshold,max,'Reflector at '+arrival+' with peak '+peak+' and backwall at '+time(result.backwall)+'. '+status);
    crossSection($('plate'),s,formatLength);
  }
  $('resetScan').onclick=()=>run('scan',()=>{probe.reset();drawScan();});

  const paired=controls('pairControls',[
    ['gate','Gate start',0,12,.5,0,time],
    ['gain','Gain',0,32,1,20,db]
  ],()=>{hideFeedback('pairFeedback');drawPair();});
  function drawPair(){
    const s=paired.read();
    const traces=pair(lesson,s.gate,s.gain);
    for(const [i,t] of traces.entries()){
      const name=i?'B':'A';
      const text=t.value===null?'No reading':formatLength(t.value);
      write('value'+name,text);
      const detail=t.speed.toLocaleString('en-US')+' m/s · '+
        (t.picked===null?'No gated echo':'Selected echo at '+time(t.picked));
      write('detail'+name,detail);
      plot($('trace'+name),t.peaks.map(p=>({...p,picked:p.time===t.picked})),s.gate,22,20,22,
        'Trace '+name+'. '+text+'. '+detail+'. Peaks at '+t.peaks.map(p=>time(p.time)+' and '+percent(p.height)).join(', '));
    }
  }
  function chooseLesson(id){
    lesson=id;
    paired.reset();
    updateButtons('pairPicker','lesson',id);
    const c=lessons[id];
    write('pairTitle',c.title);
    write('prompt',c.question);
    $('answers').replaceChildren();
    c.choices.forEach(([text],i)=>{
      const label=document.createElement('label');
      const input=document.createElement('input');
      input.type='radio';input.name='answer';input.value=String(i);
      input.onchange=()=>hideFeedback('pairFeedback');
      label.append(input,text);
      $('answers').append(label);
    });
    hideFeedback('pairFeedback');
    drawPair();
  }
  lessons.forEach((c,i)=>{
    const b=document.createElement('button');
    b.textContent=c.label;
    b.dataset.lesson=String(i);
    b.onclick=()=>run('pair',()=>chooseLesson(i));
    $('pairPicker').append(b);
  });
  $('resetPair').onclick=()=>run('pair',()=>chooseLesson(lesson));
  $('checkPair').onclick=()=>run('answer',()=>{
    const item=lessons[lesson], choice=item.choices[selected('answer')];
    const good=!!choice && choice.length===1;
    feedback('pairFeedback',!choice?'Select an answer first.':good?item.explanation:choice[1],good);
  });

  const distance=controls('weldControls',[
    ['x','Probe index to center',5,38,.01,weldPositions(1)[0],formatLength]
  ],()=>{hideFeedback('weldFeedback');drawWeld();});
  function drawWeld() {
    const d=distance.read().x;
    const r=weldReading(weld,d);
    const [a,b]=weldPositions(weld);
    $('posA').setAttribute('aria-pressed',String(d===a));
    $('posB').setAttribute('aria-pressed',String(d===b));
    write('leg',!r.height?'No return':'Leg '+r.leg);
    write('path',r.height?formatLength(r.path):'—');
    write('time',r.height?time(r.time):'—');
    write('height',percent(r.height));
    joint($('joint'),weld,d,r,marked,formatLength);
  }
  function chooseWeld(id){
    weld=id;
    clear('weld','weldFeedback');
    distance.set('x',weldPositions(weld)[0]);
    updateButtons('weldPicker','case',id);
    drawWeld();
  }
  for(const button of $('weldPicker').querySelectorAll('button')){
    button.onclick=()=>run('weld',()=>chooseWeld(Number(button.dataset.case)));
  }
  ['posA','posB'].forEach((id,i)=>{
    $(id).onclick=()=>run('position',()=>{
      distance.set('x',weldPositions(weld)[i]);
      hideFeedback('weldFeedback');
      drawWeld();
    });
  });
  $('resetWeld').onclick=()=>run('weld',()=>chooseWeld(weld));
  for(const input of $('weld').querySelectorAll('input[type="radio"]')){
    input.onchange=()=>run('choice',()=>{hideFeedback('weldFeedback');drawWeld();});
  }
  $('checkWeld').onclick=()=>run('explain',()=>{
    const result=checkWeld(weld,distance.get('x'),selected('origin'),selected('reason'));
    const messages={
      incomplete:'Choose both a source and an observation.',
      off:'Move to position A or B to find a return.',
      retry:'Compare the one-way paths at A and B. Which point can both paths reach?',
      reveal:[
        'At A the ray travels directly to mid-depth. At B it reaches the same point after one backwall reflection.',
        'At A the first backwall contact falls at the root. Moving to B gives a weaker, later return.',
        'At A the beam continues into the backing bar. The corner sits 6 mm beyond center and 3 mm below the plate.'
      ][weld-1]
    };
    marked=result==='reveal';
    feedback('weldFeedback',messages[result],marked);
    $('marked').hidden=!marked;
    drawWeld();
  });
  $('marked').onclick=()=>$('weldScope').scrollIntoView({block:'center'});
  const views={scan:drawScan,pairs:drawPair,weld:drawWeld};
  for(const b of $('modes').querySelectorAll('button')){
    b.onclick=()=>run('mode',()=>{
      active=b.dataset.mode;
      for(const key of Object.keys(views)) $(key).hidden=key!==active;
      updateButtons('modes','mode',active);
      views[active]();
    });
  }
  for(const b of $('units').querySelectorAll('button')){
    b.onclick=()=>run('units',()=>{units=b.dataset.unit;updateButtons('units','unit',units);views[active]();});
  }
  let frame;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>run('resize',views[active]));
  });
  run('start',()=>{chooseLesson(0);drawScan();});
})();
