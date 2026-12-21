'use strict';
// SVG plots scale with the available stage. Text descriptions include readings.
(function () {
  const ns = 'http://www.w3.org/2000/svg';
  const blue = '#8eaebc', grid = '#294455', mint = '#66ecd0', gold = '#ffcb68';
  function svg(parent,tag,attrs,text) {
    const node = document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,String(value));
    if(text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }
  function stage(box, height, desc) {
    box.replaceChildren();
    const w = Math.max(252, Math.floor(box.clientWidth));
    const s = svg(box,'svg',{viewBox:[0,0,w,height].join(' '),role:'img','aria-label':desc});
    function line(x1,y1,x2,y2,stroke=grid,attrs={}) {
      return svg(s,'line',{x1,y1,x2,y2,stroke,...attrs});
    }
    function label(x,y,t,color=blue,anchor='middle') {
      return svg(s,'text',{x,y,fill:color,'text-anchor':anchor,'font-size':12},t);
    }
    return {w,s,line,label};
  }
  function plot(box, peaks, gate, end, threshold, max, caption) {
    const h = box.id==='wave' ? 294 : 230;
    const {w,s,line,label} = stage(box,h,caption);
    const left=36, right=w-15, bottom=h-42, top=24;
    const x=t=>left+(right-left)*t/max;
    const y=a=>bottom-(bottom-top)*a/100;
    const divisions=w<480 ? 4 : 8;
    for(let i=0;i<=divisions;i++){
      const t=max*i/divisions;
      line(x(t),top,x(t),bottom);
      label(x(t),bottom+18,String(Number(t.toFixed(2))));
    }
    for(let i=0;i<=4;i++){
      const a=i*25;
      line(left,y(a),right,y(a));
      label(left-7,y(a)+4,String(a),blue,'end');
    }
    label(left,13,'Peak %',blue,'start');
    label((left+right)/2,h-2,'Time (µs)');
    svg(s,'rect',{x:x(gate),y:top,width:x(end)-x(gate),height:bottom-top,fill:gold,opacity:.055});
    for(const t of [gate,end]) line(x(t),top,x(t),bottom,gold,{'stroke-dasharray':'4 5',opacity:.8});
    line(x(gate),y(threshold),x(end),y(threshold),gold,{'stroke-width':2});
    const pulseWidth=Math.max(2.2,(right-left)/190);
    const samples=[];
    for (let px=left;px<=right;px+=.5){
      let value=0;
      for(const p of peaks){
        const off=(px-x(p.time))/pulseWidth;
        if(Math.abs(off)<4) value=Math.max(value,p.height*Math.exp(-off*off));
      }
      samples.push(px+','+y(value).toFixed(2));
    }
    svg(s,'polyline',{points:samples.join(' '),stroke:mint,'stroke-width':2.2,fill:'none','stroke-linejoin':'round'});
    for(const p of peaks){
      if(p.time<0 || p.time>max) continue;
      if(p.picked)svg(s,'circle',{cx:x(p.time),cy:y(p.height),r:5,stroke:'#092736','stroke-width':1.5,fill:gold});
    }
  }
  function crossSection(box,settings,fmt) {
    const {w,s,label,line}=stage(box,116,'Straight-beam probe at '+settings.position+' percent. Reflector at '+fmt(settings.depth));
    const x=22+(w-44)*settings.position/100;
    svg(s,'rect',{x:6,y:36,width:w-12,height:70,rx:4,fill:'#1b3b4b',stroke:'#507786'});
    svg(s,'rect',{x:x-11,y:36,width:22,height:70,fill:mint,opacity:.13});
    line(x,36,x,106,mint,{'stroke-dasharray':'4 3'});
    svg(s,'rect',{x:x-15,y:16,width:30,height:19,rx:3,fill:mint});
    svg(s,'circle',{cx:w/2,cy:36+70*settings.depth/settings.thickness,r:5,fill:gold});
    label(w-10,13,fmt(settings.thickness)+' plate',blue,'end');
    label(10,13,settings.position+'%',mint,'start');
  }
  function joint(box,id,distance,hit,reveal,fmt) {
    const {w,s,line,label}=stage(box,weldHeight(box),'Probe '+fmt(distance)+' from center. '+(reveal?'Highlighted ray reaches '+fmt(hit.depth)+' depth.':'Nominal 60 degree beam shown.'));
    const scale=(w-24)/75, y0=60;
    const x=n=>12+(n+41)*scale, y=n=>y0+n*scale;
    const center=x(0), tip=x(-distance), bottom=y(12);
    svg(s,'rect',{x:12,y:y0,width:w-24,height:12*scale,fill:'#1d4051',stroke:'#7394a1'});
    svg(s,'polygon',{points:[x(-6)+','+y0,center+','+bottom,x(6)+','+y0].join(' '),fill:'#325769',stroke:'#799eac'});
    if(id===3)svg(s,'rect',{x:x(-6),y:bottom,width:12*scale,height:3*scale,fill:'#2b4d60',stroke:'#82a3b2'});
    line(center,y0-16,center,y(16),blue,{'stroke-dasharray':'3 4'});
    line(tip,23,center,23,blue);
    line(tip,18,tip,29,blue);line(center,18,center,29,blue);
    label(Math.max(48,(tip+center)/2),14,fmt(distance),mint);
    svg(s,'rect',{x:tip-10,y:y0-14,width:20,height:14,fill:mint,rx:2});
    const half=globalThis.NdtLab.weldHalfSkip;
    const bounce=-distance+half;
    const enterBar=id===3 && bounce>=-6 && bounce<=6;
    let bend=enterBar ? 15 : 12;
    if(enterBar && bounce+half/4>6) bend=12+(6-bounce)*12/half;
    const dx=Math.min(34,-distance+2*half);
    const dash={ 'stroke-width':2,'stroke-dasharray':'5 4'};
    line(tip,y0,x(-distance+half*bend/12),y(bend),gold,dash);
    if(!enterBar)line(x(bounce),bottom,x(dx),y(12-(dx-bounce)*12/half),gold,dash);
    if(reveal){
      const wallX=-distance+(distance+hit.x)*12/hit.z;
      const via=hit.leg===2 ? ' L'+x(wallX)+' '+bottom : '';
      svg(s,'path',{d:'M'+tip+' '+y0+via+' L'+x(hit.x)+' '+y(hit.depth),fill:'none',stroke:mint,'stroke-width':3});
      svg(s,'circle',{cx:x(hit.x),cy:y(hit.depth),r:6,fill:'#fff',stroke:'#0b2333','stroke-width':2});
    }
    label(center,y(16)+19,'Weld center',blue);
    label(w-14,y(6)+3,fmt(12),blue,'end');
  }
  function weldHeight(el){return Math.ceil(16*Math.max(228,el.clientWidth-24)/75)+96;}
  globalThis.NdtPlots = Object.freeze({plot,crossSection,joint});
})();
