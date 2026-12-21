'use strict';
(function () {
const {lessons} = typeof module !== 'undefined' && module.exports ? require('./lessons.js') : globalThis.EchoLessons;

// Angles from the interface normal. Lengths in mm and wave speeds in m/s.
const rad=Math.PI/180;
function between(n,min,max){return Number.isFinite(n)&&n>=min&&n<=max;}

function angleBeam(input){
  if(!input || typeof input!=='object' || Array.isArray(input))return {error:'INPUT'};
  const {known,angle,mode,wedge,plate,thickness,path}=input;
  if(known!=='incident' && known!=='refracted')return {error:'DIRECTION'};
  if(mode!=='shear' && mode!=='longitudinal')return {error:'MODE'};
  if(!Number.isFinite(angle)||angle<0||angle>=90)return {error:'ANGLE'};
  if(angle===0&&mode==='shear')return {error:'NORMAL_SHEAR'};
  if(!between(wedge,200,12000))return {error:'WEDGE'};
  if(!between(plate,200,12000))return {error:'PLATE'};
  const forward=known==='incident';
  const from=forward?wedge:plate,to=forward?plate:wedge;
  const other=forward?'refracted':'incident';
  const critical=to>from ? Math.asin(from/to)/rad : null;
  const ray={critical,[known]:angle};
  if(critical!==null){
    // Compare angles before display rounding. sin(30°) is just below 0.5 in JS.
    const delta=angle-critical;
    if(Math.abs(delta)<=4*Number.EPSILON*critical)return {...ray,[other]:90,error:'CRITICAL'};
    if(delta>0)return {...ray,error:'NO_RAY'};
  }
  const sine=Math.sin(angle*rad)*to/from;
  if(to!==from&&sine>=1)return {...ray,[other]:90,error:'CRITICAL'};
  ray[other]=to===from?angle:Math.asin(sine)/rad;
  const beta=ray.refracted*rad;
  // Evaluate the small complement directly for a nearly horizontal ray.
  const cosBeta=ray.refracted>45?Math.sin((90-ray.refracted)*rad):Math.cos(beta);
  const k=Math.sin(beta)/cosBeta;
  if(!between(thickness,.1,5000))return {...ray,k,error:'THICKNESS'};
  const half=thickness*k,legLength=thickness/cosBeta;
  const skips={...ray,k,half,full:2*half,legLength};
  if(path===null)return skips;
  if(!Number.isFinite(path)||path<=0||path>100000)return {...skips,error:'PATH'};
  // Unfold the plate. A wall echo belongs to the leg that reaches the wall.
  const legs=path/legLength,wall=Math.round(legs);
  // Angular rounding is amplified by beta*tan(beta) in the secant.
  const tolerance=8*Number.EPSILON*legs*Math.max(1,beta*k);
  const hit=wall>0&&Math.abs(legs-wall)<=tolerance;
  const leg=hit?wall:Math.max(1,Math.ceil(legs));
  const progress=hit?1:legs-(leg-1);
  const depth=thickness*(leg%2?progress:1-progress);
  return {...skips,leg,depth,progress,surface:path*Math.sin(beta),wall:hit};
}


// Distances in mm, times in microseconds, velocity in meters per second.
const echoTime=(depth,speed)=>depth*2000/speed;
const gainFactor=db=>10**((db-20)/20);

function scan(input) {
  const {gain,position,gate,end,threshold,speed,thickness,depth} = input || {};
  if (!between(gain,0,40) || !between(position,0,100) ||
      !between(gate,0,30) || !between(end,0,30) || gate >= end ||
      !between(threshold,1,100) || !between(speed,2000,9000) ||
      !between(thickness,5,50) || !between(depth,0.5,thickness) || depth >= thickness)
    throw new RangeError('SCAN_SETTINGS');

  const time = echoTime(depth,speed);
  const amplitude = Math.min(100,45*gainFactor(gain)*Math.exp(-(((position-50)/12)**2)));
  const backwall = echoTime(thickness,speed);
  const inWindow = time >= gate && time <= end;
  return {time, backwall, amplitude, inWindow, detected:inWindow && amplitude>=threshold};
}

function beam(angle,thickness,path) {
  const ray = angleBeam({known:'refracted',mode:'shear',wedge:2730,plate:3240,angle,thickness,path});
  if (ray.error) throw new RangeError(ray.error);
  return ray;
}

const threshold=20,limit=22;
function pair(pair, gate, gain, unit = "mm") {
 const settings = {pair,gate,gain,unit};
 if(!Number.isInteger(settings.pair)||settings.pair<0||settings.pair>=lessons.length||
    !['mm','in'].includes(settings.unit)||!Number.isInteger(settings.gain)||settings.gain<0||settings.gain>32||
    !Number.isFinite(settings.gate)||settings.gate<0||settings.gate>12||!Number.isInteger(settings.gate*2)){
  throw new RangeError('PRACTICE_SETTINGS');
 }
 return lessons[pair].traces.map(([speed,echoes])=>{
  const peaks=echoes.map(([time,height])=>({time,height:Math.min(100,height*gainFactor(gain))}));
  const picked=peaks.find(p=>p.time>=gate&&p.time<=limit&&p.height>=threshold)?.time??null;
  return {speed,peaks,picked,value:picked===null?null:picked*speed/2000/(unit==='mm'?1:25.4)};
 });
}


// Each image depth is measured from the top surface of the unfolded plate.
// The last ray exits the weld into the attached backing before it meets the corner.
const weldCases=[
  {x:0,images:[6,18],origin:'flaw',reason:'pair'},
  {x:0,images:[12],origin:'root',reason:'wall'},
  {x:6,images:[15],origin:'bar',reason:'below'},
];
const angle=60,plate=3240;
const material={wedge:2730,plate,mode:'shear',known:'refracted',angle,thickness:12,path:null};
const {k}=angleBeam(material);
const weldHalfSkip=12*k;
function example(id){
  if(!Number.isInteger(id)||id<1||id>weldCases.length)throw new RangeError('CASE');
  return weldCases[id-1];
}

function weldPositions(id){
  const {images:[z,next],x}=example(id);
  const a=z*k-x;
  return [a,next?next*k-x:a+3].map(d=>Number(d.toFixed(2)));
}

function weldReading(id,distance){
  const {images,x}=example(id);
  if(!Number.isFinite(distance)||distance<5||distance>38)throw new RangeError('DISTANCE');
  const [a,b]=weldPositions(id);
  // Retain full precision at the two rounded index marks.
  const dx=distance===a?images[0]*k:distance===b?(images[1]?images[1]*k:images[0]*k+3):distance+x;
  let best;
  for(const z of images){
    const beta=Math.atan2(dx,z)*180/Math.PI;
    const deviation=Math.abs(beta-angle);
    if(best&&best.deviation<=deviation)continue;
    const path=Math.hypot(dx,z);
    const ray=angleBeam({...material,angle:beta,path,thickness:id===3?15:12});
    if(ray.error)throw new RangeError('RAY');
    // Synthetic response envelope. It is not a calibrated sensitivity or beam spread.
    const height=deviation>4?0:Math.round(80*Math.exp(-.5*(deviation/2)**2));
    best={x,z,deviation,path,height,depth:ray.depth,leg:ray.leg,half:ray.half,time:2000*path/plate};
  }
  return best;
}

function checkWeld(id,distance,origin,reason){
  const target=example(id);
  if(!weldCases.some(c=>c.origin===origin)||!weldCases.some(c=>c.reason===reason))return 'incomplete';
  if(!weldReading(id,distance).height)return 'off';
  return origin===target.origin&&reason===target.reason?'reveal':'retry';
}

const api = Object.freeze({scan, beam, lessons, pair, weldCases, weldPositions, weldReading, weldHalfSkip, checkWeld});
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else globalThis.NdtLab = api;
})();
