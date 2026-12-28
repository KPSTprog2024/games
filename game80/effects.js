import {random,clamp,glow,ease} from './sky.js';
export const LEAD=1.12, HIT=1.54;
const SLOW_SECONDS=.30, RATE=.25;
const DELAY=SLOW_SECONDS*(1-RATE);

// Map real seconds to the common clock for the flight, debris and effects.
// AudioContext uses real time, so schedule each cue with the inverse map.
export function sceneTime(elapsed){
  const t=elapsed-LEAD;
  return t-Math.min(SLOW_SECONDS,Math.max(0,t-HIT))*(1-RATE);
}
function cue(t){
  return LEAD+t+Math.min(DELAY,Math.max(0,t-HIT)*(1/RATE-1));
}
const tau=Math.PI*2,r=random(505);
const flakes=Array.from({length:190},()=>[r(),r(),r()*1.8+.5,r()*6]);
const rays=Array.from({length:188},(_,i)=>{
  const a=tau*i/188, l=i%4===0?1:r()**.4;
  return [Math.cos(a)*l,Math.sin(a)*l,r(),r()];
});
export function firework(c,x,y,age,radius,color,seed) {
  if(age<0||age>2.2)return;
  const a=1-Math.exp(-2.6*age);
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
  c.globalAlpha=1-ease(.3,1.95,age);
  glow(c,0,0,radius*(.5+a),color+'44');
  glow(c,0,0,radius*.44*(1-a)+2,'#ffdd92');
  c.rotate(Math.sin(seed)*.12);
  for(let i=0;i<rays.length;i++){
    const [dx,dy,s,f]=rays[i],drop=age*age*radius*.19;
    const u=radius*dx,v=radius*dy;
    const life=clamp((1.03+f*1.17-age)*2);
    if(!life)continue;
    const tone=i%3===0?'#ffecad':color;
    c.strokeStyle=tone;c.lineWidth=.75+s*.82;
    c.globalAlpha=life*(.66+.33*Math.sin(f*59+age*20));
    c.beginPath();c.moveTo(u*a,v*a+drop);
    const b=a-(.035+.17*(1-a))*s;
    c.lineTo(u*b,v*b+.74*drop);c.stroke();
    c.fillStyle='#fff3bd';c.fillRect(u*a-1,v*a+drop-1,1.5,1.5);
    c.globalAlpha*=.45;c.fillStyle=tone;
    c.fillRect(u*(a-.08)-1,v*(a-.08)+drop*.52,1.35,1.35);
  }
  c.restore();
}
// Sparks converge on the crouching sheep. After release the vanishing point
// shifts to the centre tile and each streak accelerates out past the camera.
export function velocity(c,w,t,focus,goal){
  if(t<=-LEAD||t>HIT+.55)return;
  c.save();c.globalCompositeOperation='lighter';
  if(t<.18&&goal[2]){
    const charge=ease(-.91,-.05,t)*(1-ease(0,.18,t));
    c.globalAlpha=.86*charge;
    glow(c,goal[0],goal[1],61,'#ffb02e');
    c.globalAlpha=1;
  }
  if(t<.17){
    const a=ease(-LEAD,-.02,t);
    c.translate(focus[0],focus[1]);
    c.globalAlpha=a*(1-ease(0,.17,t));
    glow(c,0,90,170,'#ffb228a0');
    c.lineWidth=1.8;c.strokeStyle='#ffdf85';
    c.beginPath();c.ellipse(0,130,240-84*a,40-20*a,0,0,tau);c.stroke();
    c.fillStyle='#ffe169';
    for(const [x,y,s,k] of rays.slice(0,91)){
      const d=217+(1-a)*154+27*Math.cos(21*s+9*a);
      c.fillRect(x*d,y*d,2+k*2,2+k*2);
    }
    c.restore();return;
  }
  if(t<HIT){
    const f=t/HIT,force=f*f*f;
    // The wall goes behind the lens during the orbit.
    const track=goal[2]?ease(1.29,1.49,t):0;
    c.translate(focus[0]*(1-track)+goal[0]*track,focus[1]*(1-track)+goal[1]*track);
    for(const [x,y,s,k] of rays){
      const phase=(s+f*.58+force*1.48)%1;
      const depth=145+phase*phase*730;
      const length=(.05+force*.46)*depth;
      const scale=1/Math.hypot(x,y);
      const u=x*scale,v=y*scale;
      c.globalAlpha=(.14+force*.61)*Math.sin(phase*Math.PI)*k;
      c.strokeStyle=k<.77?'#c8f4ff':'#ffdc86';
      c.lineWidth=.47+k*1.72;
      c.beginPath();c.moveTo(u*depth,v*depth);c.lineTo(u*(depth+length),v*(depth+length));c.stroke();
    }
  }else{
    const a=(t-HIT)/.55;
    c.translate(goal[0],goal[1]);c.globalAlpha=1-a;
    const d=100+Math.pow(a,.74)*650;
    c.strokeStyle='#ffe5a0';
    for(const q of [1,.78]){
      c.lineWidth=q===1?6:1.6;
      c.beginPath();c.arc(0,0,d*q,0,tau);c.stroke();
    }
    for(const [x,y,s,k] of rays){
      const m=d*(1+s);
      c.strokeStyle=k<.3?'#ff6c3e':'#ffdb76';
      c.lineWidth=1+k*2;c.beginPath();
      c.moveTo(x*m,y*m);c.lineTo(x*(m+92*s),y*(m+92*s));c.stroke();
    }
    glow(c,0,0,Math.min(w,490),'#ffac3e8a');
  }
  c.restore();
}

export function weather(c,w,t,time,seed){
  c.save(); c.globalCompositeOperation='lighter';
  const speed=(.31*ease(0,.22,t)+.69*ease(.53,HIT,t))*(1-ease(HIT,HIT+.08,t));
  for(const [x,y,s,k] of flakes){
    const u=((x+1+.022*Math.sin(k+time*.52))%1-.5)*w,v=(y*1040+time*14*s+speed*70)%1040-20;
    c.globalAlpha=.25+.19*Math.cos(k+time*1.8);
    c.strokeStyle='#d6f5ff';c.lineWidth=s;c.lineCap='round';c.beginPath();
    c.moveTo(u,v);c.lineTo(u*(1+.16*speed),v+1+speed*(v-400)*.16);c.stroke();
    if(s>2&&k<3)glow(c,u,v,7,'#c3eaff');
  }
  if(t<.25||t>5){
    for(const [x,y,s,k] of flakes.slice(0,67)){
      const u=(x-.5)*w,v=527+y*427,b=Math.sin(time*2.4+k*9);
      if(b<.5)continue;
      c.globalAlpha=(b-.5)*1.6;c.fillStyle='#ffecb1';
      c.fillRect(u-s,v,2*s,.8);c.fillRect(u,v-s,.8,2*s);
    }
  }
  c.restore();
  const R=Math.min(670,w);
  firework(c,-R*.21,456,t-2.17,175,'#ffb647',seed);
  firework(c,R*.24,532,t-2.54,143,'#ff3555',seed+1);
  firework(c,0,401,t-3.04,224,'#ffab44',seed+5);
  firework(c,-R*.36,281,t-4.93,R*.226,'#ff6b47',seed+3);
  firework(c,R*.33,283,t-5.27,R*.24,'#ffb550',seed+4);
  if(t>=7) {
    const u=(t-7)%6;
    firework(c,-R*.36,302,u-.68,R*.193,'#fc9c53',seed);
    firework(c,R*.35,271,u-1.45,R*.22,'#ff6657',seed+2);
  }
  // Powder from the take-off and landing.
  for(const start of [0,4.34]){
    const a=(t-start)/.63;
    if(a<0||a>1)continue;
    c.save();c.fillStyle='#fffaf2';
    for(const [x,y,s,k] of rays.slice(0,86)){
      c.globalAlpha=(1-a)*.83;
      c.beginPath();
      c.arc(x*(105+a*209),(start<1?806:649)+a*(a*143-158*s)+y*29,(1-a)*(2+k*6),0,tau);
      c.fill();
    }
    c.restore();
  }
  const flash=Math.max(0,.38*Math.max(0,1-Math.abs(t-HIT-.009)*70),1-Math.abs(t-3.77)*3.6);
  if(flash>0){c.fillStyle='rgba(255,239,192,'+flash+')';c.fillRect(-w/2,0,w,1000)}
}

export function soundTrack(){
  let ctx,master;
  function tone(hz,at,length,volume,end=hz,shape='sine'){
    const t=ctx.currentTime+at,g=ctx.createGain(),o=ctx.createOscillator();
    o.type=shape;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+length);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.013);
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(g).connect(master);o.start(t);o.stop(t+length+.01);
  }
  // A rising envelope, cut just before contact, leaves space for the hit.
  function wind(){
    const at=ctx.currentTime+LEAD, end=at+HIT-.047;
    const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*HIT),ctx.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=2*r()-1;
    const air=ctx.createBufferSource(),band=ctx.createBiquadFilter(),gain=ctx.createGain();
    air.buffer=buffer;band.type='bandpass';band.Q.value=.71;
    band.frequency.setValueAtTime(180,at);band.frequency.exponentialRampToValueAtTime(2600,end);
    gain.gain.setValueAtTime(.003,at);gain.gain.exponentialRampToValueAtTime(.25,end-.05);
    gain.gain.linearRampToValueAtTime(0,end);
    air.connect(band).connect(gain).connect(master);air.start(at);air.stop(end);
  }
  return {
    enable(on){
      if(!ctx&&on){
        ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);
      }
      if(ctx){ctx.resume();master.gain.setTargetAtTime(on?.65:0,ctx.currentTime,.015)}
      if(on)tone(880,0,.4,.12);
    },
    play(){
      if(!ctx)return;
      ctx.resume();wind();tone(148,.06,LEAD-.04,.17,230,'triangle');
      tone(415,LEAD,.51,.155,1250);
      tone(295,LEAD+.59,.87,.135,1480,'triangle');
      for(const t of [HIT,2.17,2.54,3.04,4.93,5.27]){
        tone(141,cue(t),.72,.44,34);
        for(let i=0;i<20;i++)tone(2300+r()*1900,cue(t)+r()*.34,.1,.017,600,'triangle');
      }
      tone(228,cue(4.3),.33,.29,60);
      tone(1047,cue(4.34),.73,.16);tone(1319,cue(4.46),.6,.09);
      [523,587,784,880,1047,1568].forEach((n,i)=>tone(n,cue(5.2+i*.23),1.63,.146));
    }
  };
}
