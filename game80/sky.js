export function random(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}
export const clamp = t => Math.min(1, Math.max(0,t));
export function ease(a,b,t) {
  const q=clamp((t-a)/(b-a));
  return q*q*(3-2*q);
}
export function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,'transparent');
  c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
}
export function sceneSky(w,h,day,sunrise=1) {
  const r=random(342);
  const layer=document.createElement('canvas');
  layer.width=w;layer.height=h;
  const c=layer.getContext('2d'), W=w/h*1000;
  c.scale(h/1000,h/1000);
  c.translate(W/2,0);
  const g=c.createLinearGradient(0,0,0,530);
  const tones=day?['#101737','#402953','#bc5872','#ffb774','#ffe2a4','#617093']:
    ['#050d26','#0e214e','#20578a','#5897bd','#ffbb9e','#7793ba'];
  [0,.32,.6,.8,.925,1].forEach((k,i)=>g.addColorStop(k,tones[i]));
  c.fillStyle=g;c.fillRect(-W/2,0,W,1000);
  function poly(color,...points) {
    c.fillStyle=color;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fill();
  }
  // Long, thin streaks of cloud in the light above the ridges.
  for(let i=0;i<95;i++){
    const x=(r()-.5)*W*1.3,y=300+r()*190,d=20+130*r();
    poly(day?'#ffe28326':'#ebf7ff14',[x-d,y],[x,y-r()*3],[x+d*.77,y+.5],[x,y+1]);
  }
  for(let i=0;i<W*.78;i++){
    const x=(r()-.5)*W,y=r()*410,s=.3+r()**6*1.15;
    c.globalAlpha=(.3+.7*r())*(day?.45:1)*(y>45&&y<173&&Math.abs(x)<211?.24:1);
    c.fillStyle=i%5?'#d3eaff':'#ffdb9c';
    c.beginPath();c.arc(x,y,s,0,7);c.fill();
    if(s>1.1){
      glow(c,x,y,9,'#ffdfa478');
      poly('#fff6d7',[x-4,y],[x-.65,y-.55],[x,y-6],[x+.65,y-.55],[x+4,y],[x+.6,y+.6],[x,y+6],[x-.6,y+.6]);
    }
  }
  c.globalAlpha=1;
  if(day){
    c.save();c.translate(0,103*(1-sunrise));
    glow(c,0,323,242,'#ff9333');
    glow(c,0,324,107,'#ffe76a');
    c.fillStyle='#fffacb';c.beginPath();c.arc(0,331,46,0,7);c.fill();c.restore();
  }
  // Fuji: use the same seeded snow line for the lit and shaded faces.
  const peak=day?346:383, foot=496;
  function crest(x){return peak+(foot-peak)*(1-(1-clamp((Math.abs(x)-18)/279))**1.55)}
  const top=[],ice=[];
  for(let x=-300;x<=300;x+=2) {
    let y=crest(x)+r()*2;
    top.push([x,y]);ice.push([x,y+Math.max(0,(peak+38-y)*(.61+r()*.62)+r()*12)]);
  }
  poly(day?'#664268':'#355589',...top,[305,510],[-305,510]);
  for(let i=0;i<190;i++){
    const x=r()*300-150,y=crest(x);
    poly(day?(i%2?'#ffac7748':'#3e396388'):(i%2?'#9bd8ff3a':'#14275677'),
      [x,y],[x-3,y+13],[x*2.2+r()*80-40,505]);
  }
  poly(day?'#ffe2b8':'#f1f6ff',...top,...ice.slice().reverse());
  ice.forEach(([x,y],i)=>{
    if(y<peak+53)poly(day?'#cc768885':'#82a9cfad',[x,top[i][1]+3],[x-4,y-6],[x*1.26,y+5]);
  });
  for(let k=0;k<4;k++){
    const points=[[-W,555]];
    for(let x=-W;x<W+4;x+=3) {
      const y=472+k*12-Math.min(1,Math.abs(x)/250)*(37+17*Math.sin(x*.021+k*3)+Math.sin(x*.07)*4)-r()*(3+k);
      points.push([x,y]);
    }
    poly((day?['#99546b','#783f63','#493963','#292e53']:['#4972a0','#315585','#223f6a','#162e51'])[k],...points,[W,555]);
  }
  const snow=c.createLinearGradient(0,482,0,1000);
  snow.addColorStop(0,day?'#746992':'#94c6e2');
  snow.addColorStop(.32,day?'#24395d':'#82aed7');
  snow.addColorStop(1,'#0b1938');
  c.fillStyle=snow;c.fillRect(-W/2,500,W,500);
  return layer;
}
