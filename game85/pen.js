// Both writing surfaces and the stroke model use the same 109-unit square.
const ns='http://www.w3.org/2000/svg';
function ink(points){
  const p=document.createElementNS(ns,'path');
  p.setAttribute('d',points);
  return p;
}
export function pad(svg,lines,onChange){
  let id=null,stroke=null,last=null;
  function point(e){
    const box=svg.getBoundingClientRect();
    return [e.clientX-box.left,e.clientY-box.top].map(n=>Math.min(109,Math.max(0,n*109/box.width)).toFixed(2));
  }
  const refresh=()=>{svg.replaceChildren(...lines.map(ink));onChange(lines.length)};
  refresh();
  svg.onpointerdown=e=>{
    if(id!==null||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    id=e.pointerId;
    svg.setPointerCapture(id);
    last=point(e);
    lines.push('M'+last+'l0.01,0');
    stroke=ink(lines.at(-1));
    svg.append(stroke);onChange(lines.length);
  };
  svg.onpointermove=e=>{
    if(e.pointerId!==id)return;
    const now=point(e);
    if(Math.hypot(now[0]-last[0],now[1]-last[1])<.45)return;
    lines[lines.length-1]+='L'+now;
    stroke.setAttribute('d',lines.at(-1));
    last=now;
  };
  svg.onpointerup=svg.onlostpointercapture=svg.onpointercancel=e=>{
    if(e.pointerId===id){id=null;stroke=null}
  };
  svg.oncontextmenu=e=>e.preventDefault();
  return {undo(){lines.pop();id=null;refresh()},clear(){lines.length=0;id=null;refresh()}};
}
export function animate(svg,paths,pace,report){
  const layers=paths.map(d=>ink(d));
  const tip=document.createElementNS(ns,'circle');
  tip.setAttribute('r','2.9');tip.setAttribute('fill','#ff804f');
  svg.replaceChildren(...paths.map(ink),...layers,tip);
  const lengths=layers.map(p=>p.getTotalLength());
  const durations=lengths.map(n=>Math.min(850,225+n*5.8));
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let pos=reduced?paths.length:0,time=0,started=0,run=!reduced,frame;
  function show(){
    tip.style.display='none';
    layers.forEach((p,i)=>{
      const active=i===pos;
      p.style.stroke=active?'#ec6340':'#25265b';
      p.style.visibility=i>pos?'hidden':'visible';
      p.style.strokeDasharray=lengths[i]+' '+(lengths[i]+2);
      const len=active?Math.min(1,time/durations[pos])*lengths[i]:lengths[i];
      p.style.strokeDashoffset=lengths[i]-len;
      if(active){
        const pt=p.getPointAtLength(len);
        tip.setAttribute('cx',pt.x);tip.setAttribute('cy',pt.y);tip.style.display='';
      }
    });
  }
  function draw(now){
    if(!run)return;
    if(started)time+=Math.min(70,now-started)*pace;
    started=now;
    if(time>=durations[pos]+135){
      pos++;time=0;
      if(pos===paths.length)run=false;
      report(pos,run);
    }
    show();
    if(run)frame=requestAnimationFrame(draw);
  }
  function sync(){
    cancelAnimationFrame(frame);
    started=0;show();report(pos,run);
    if(run)frame=requestAnimationFrame(draw);
  }
  sync();
  return {
    stop(){cancelAnimationFrame(frame);run=false},
    replay(){pos=0;time=0;run=true;sync()},
    toggle(){if(pos===paths.length){pos=0;time=0}run=!run;sync()},
    seek(n){pos=n;time=n<paths.length?durations[n]:0;run=false;sync()},
    speed(value){pace=value}
  };
}
