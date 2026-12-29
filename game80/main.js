import {inSplit,splitViews} from './views.js?v=4';
import * as T from './vendor/three.module.min.js';
import {sceneSky,random,clamp,ease,glow} from './sky.js';
import {group,sheep,landscape,wall,shadow} from './models.js?v=5';
import {makeFlock} from './flock.js?v=4';
import {restingHorse} from './horse.js?v=5';
import {weather,soundTrack,HIT,LEAD,velocity,sceneTime,REVEAL} from './effects.js?v=4';

const $=id=>document.getElementById(id),stage=$('stage'),play=$('play'),sound=$('sound');
const sky=$('sky').getContext('2d'),fx=$('lights').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const score=soundTrack(),r=random(2027),pi=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
let w,h,W,H,S,night,day,dawn,renderer,camera,scene,run,final,hero,horse,gate,lamps,sh,ground,
  herd,views,splinters,tail,sun,seed=1,flat=false,playing=false,elapsed=-1,time=0;
function init(){
  renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'high-performance'});
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(48,1,.045,300);
  scene.add(new T.HemisphereLight(0xfff3fc,0xabbcdf,1.53));
  sun=new T.DirectionalLight(0xffdda1,2.05);sun.position.set(-4,7,4);scene.add(sun);
  const rim=new T.DirectionalLight(0xffce8a,2.5);rim.position.set(2,3,-4);scene.add(rim);
  run=group(scene);final=group(scene);
  ground=new T.Mesh(new T.PlaneGeometry(180,128),new T.ShaderMaterial({
    
    vertexShader:`varying vec3 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;
      void main(){
        float depth=clamp((p.z+16.)/23.,0.,1.);
        float path=exp(-abs(p.x+.48*sin(p.z*.58))*1.18);
        float light=exp(-length(vec2(abs(p.x)-1.57,p.z-2.))*2.3);
        float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.54);
        vec3 snow=mix(vec3(.48,.63,.80),vec3(.20,.365,.604),depth);
        snow+=path*vec3(.25,.241,.191)+.012*sin(p.x*1.9+p.z*.91);
        snow+=vec3(.69,.37,.068)*light+(grain-.5)*.047;
        gl_FragColor=vec4(mix(vec3(.58,.776,.886),snow,smoothstep(-60.,-26.,-length(p.xz))),1.);
      }`
  }));
  ground.rotation.x=-pi/2;run.add(ground);
  lamps=landscape(run);gate=wall(run);hero=sheep(scene);horse=restingHorse(run);sh=shadow(run,0,1.64,2.83);
  herd=makeFlock(final);
  const shards=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.32,metalness:.23}),gate.bricks.length*8);
  shards.frustumCulled=false;scene.add(shards);
  const pieces=Array.from({length:shards.count},(_,i)=>{
    const b=gate.bricks[i>>3];
    shards.setColorAt(i,new T.Color([0xed2130,0xfff2cc,0xffaa19][b.userData.i]));
    const offset=new T.Vector3(i&1?.135:-.135,i&2?.131:-.131,i&4?.088:-.088);
    const dir=new T.Vector3(b.position.x*1.36+offset.x*23+r()*2-1,
      b.position.y*3.1+offset.y*23+r()*2,offset.z*42+r()*3-2);
    return {b,offset,dir,a:r()*10};
  });
  const tmp=new T.Object3D();
  splinters=t=>{
    shards.visible=t>=HIT&&t<2.95;
    if(!shards.visible)return;
    pieces.forEach(({b,offset,dir,a},i)=>{
      const u=t-HIT-b.userData.rad*.042,f=Math.max(0,u)*(1.21+ease(.08,.58,u)*.79);
      tmp.position.copy(gate.g.position).addScaledVector(b.position,gate.g.scale.x).addScaledVector(offset,gate.g.scale.x).addScaledVector(dir,f);
      tmp.position.y-=4.4*f*f;
      tmp.rotation.set(f*(a+2),b.rotation.y-f*(5+a),f*1.6*a);
      const s=u<0?0:(1-ease(.32,1.14,u))*gate.g.scale.x*(.26+(.01*a-.08)*ease(0,.18,u));
      tmp.scale.set(s,s*.98,s*.66);tmp.updateMatrix();shards.setMatrixAt(i,tmp.matrix);
    });
    shards.instanceMatrix.needsUpdate=true;
  };
  tail=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:0xffdb75}),125);
  tail.frustumCulled=false;scene.add(tail);
  views=splitViews({renderer,scene,sky,fx,hero,horse,gate,shards,tail});
}

function resize(){
  w=stage.clientWidth;h=stage.clientHeight;
  const dpr=Math.min(devicePixelRatio,2,Math.sqrt(1700000/(w*h)));
  W=Math.round(w*dpr);H=Math.round(h*dpr);S=W/H*1000;
  for(const c of [sky,fx]){c.canvas.width=W;c.canvas.height=H}
  night=sceneSky(W,H,false);
  const span=W+Math.ceil(.25*H);
  day=sceneSky(span,H,true);dawn=sceneSky(span,H,true,0);
  if(!flat){
    renderer.setSize(W,H,false);camera.aspect=W/H;
    views.resize(W,H);
    horse.root.scale.setScalar(.91);horse.root.position.x=-Math.min(2.52,4.36*Math.max(.45,camera.aspect));
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(.445*Math.max(1,.45/camera.aspect)));
    camera.updateProjectionMatrix();
    gate.g.position.z=-14;
    gate.g.scale.setScalar(24/14*Math.min(1.05,Math.max(.88,camera.aspect/.49)));
  }
}
const spot=new T.Vector3(),obj=new T.Object3D();
function project(pt){
  const p=spot.copy(pt).project(camera);
  return [p.x*S/2,(1-p.y)*500,p.z<1&&p.z>-1];
}
// t = 0 is take-off. The final few metres take only a fraction of a second.
function flight(t){
  const f=clamp(t/HIT), g=Math.max(0,t-HIT);
  const q=.23*f+.77*f**3;
  return [.39*Math.sin(2*pi*f)*Math.sin(pi*f),
    .919+4.91*(.55*f+.45*q)+.59*Math.sin(pi*f)+g*(1.75+5.35*g),
    1.64-14.7*q-g*(2.75+7.8*g)];
}
function intro(t){
  const wind=ease(-LEAD,-.09,t), squat=ease(-.78,-.17,t)-ease(-.07,.076,t);
  const f=clamp(t/HIT), up=ease(0,.57,t),rush=ease(.37,HIT,t);
  const u=Math.max(0,t-HIT),slow=ease(0,.16,u),through=ease(.14,1.46,u);
  const crush=ease(-.012,.035,t-HIT)-ease(.035,.19,u);
  const [x,y,z]=flight(t);
  hero.root.position.set(x,y-.267*squat,z);
  horse.animate(time,ease(-1.2,-.55,t)-ease(HIT+.45,HIT+1.35,t),hero.root.position);
  const size=1-.407*up+.117*rush;
  hero.root.scale.set(size*(1+.15*squat+.23*crush),size*(1-.29*squat+.17*crush),size*(1-.27*crush));
  const turn=ease(-LEAD,-.54,t);
  hero.root.rotation.set(.18*squat+.27*up-.37*rush-2*pi*ease(.13,1.13,u),
    (-.28+Math.sin(time*.91)*.079)*(1-turn)+pi*turn+.14*Math.sin(pi*2*f),
    -.17*Math.sin(pi*2*f));
  sh.material.opacity=1-ease(0,.32,t);
  gate.g.position.y=5.83+.08*Math.sin(time*1.6)*(1-wind);
  gate.bricks.forEach(b=>b.visible=t<HIT+.042*b.userData.rad);

  // The wide shot goes from the wind-up to the second half of impact.
  // Four dedicated cameras take over between those two shots.
  const after=t>=HIT;
  const yaw=after?5.84+.443*ease(.07,.52,u):.16*wind;
  const lens=1-.018*wind+.22*up+.21*rush-.38*slow-.032*through;
  camera.zoom=1/lens;
  camera.updateProjectionMatrix();
  const dist=after?5+.43*slow:8.36-2.2*wind;
  const pitch=after?-.19*(1-through):0;
  const radius=dist*Math.cos(pitch);
  const recoil=Math.sin(61*u)*Math.exp(-13*u);
  const baseY=mix(3.15,1.32,wind)+(y-.919)*(.87*up)*(1-through)+through*7.83;
  camera.position.set(x+radius*Math.sin(yaw)+.062*recoil,
    baseY+dist*Math.sin(pitch)+.04*recoil,
    z+radius*Math.cos(yaw)+6.48*u*u);
  const aimY=mix(2.48,y+.56+.18*squat-.32*up-.04*rush,wind);
  camera.lookAt(x+.235*wind*(after?0:1)+.31*rush*(1-slow),aimY,z);
  camera.rotateX(-Math.atan((.34*ease(.13,1.24,u)+.49*ease(1.47,2.14,u))*
    2*Math.tan(camera.fov*pi/360)*lens));
  camera.rotateZ(after ? .013*recoil : -.083*wind);
  camera.updateMatrixWorld();
  tail.visible=t>0&&t<2.64;
  if(tail.visible) {
    for(let i=0;i<tail.count;i++){
      const j=i/tail.count;
      const [tx,ty,tz]=flight(t-j*(.24+.12*rush));
      const a=i*2.4+t*5;
      const d=.14+j*.49;
      obj.position.set(tx+Math.sin(a)*d,ty+Math.cos(a)*d,tz+.32);
      const gap=camera.position.distanceTo(obj.position);
      obj.scale.setScalar((1-j)*.025*ease(.98,3.7,gap)*(1-ease(2.31,2.64,t)));
      obj.updateMatrix();tail.setMatrixAt(i,obj.matrix);
    }
    tail.instanceMatrix.needsUpdate=true;
    const [a,b,ok]=project(hero.root.position);
    if(ok&&!inSplit(t))glow(fx,a,b,134,'#ffbd3648');
  }
  if(inSplit(t))return;
  if(!reduced.matches)velocity(fx,S,t,project(hero.root.position),project(gate.g.position));
  fx.globalCompositeOperation='lighter';
  for(const l of lamps){
    const [x,y,ok]=project(l);
    if(ok)glow(fx,x,y,600/Math.max(3,camera.position.z-l.z),'#ff863b86');
  }
  fx.globalCompositeOperation='source-over';
}
// Accelerate for the first and last tenth, cruising between digit centres.
function flyAcross(q){
  q=clamp(q);
  if(q<.1)return q*q/.18;
  if(q>.9)return 1-(1-q)**2/.18;
  return (q-.05)/.9;
}
function finish(t){
  if(camera.zoom!==1){camera.zoom=1;camera.updateProjectionMatrix()}
  const {x,z}=herd.last;
  const lift=ease(4.57,5.36,t),fall=clamp((t-3.77)/.57);
  const bounce=Math.max(0,t-4.34);
  hero.root.rotation.set(0,.15*Math.sin(time*2),0);
  hero.root.scale.setScalar(.185);
  hero.root.position.set(x,.172+(1-fall*fall)*.9+Math.sin(Math.min(1,bounce/.31)*pi)*.07,z);
  herd.phase.value=time;
  herd.near.visible=lift<.77;
  const slide=flyAcross((t-5.35)/1.86);
  const flip=ease(7.18,REVEAL,t);
  const recenter=ease(.18,.71,flip);
  const pitch=mix(.28,1.34,lift)-.34*flip-2*pi*flip;
  const roll=.065*Math.sin(lift*pi)-.098*Math.sin(slide*pi)+.15*Math.sin(flip*2*pi);
  const tan=2*Math.tan(camera.fov*pi/360);
  const scanDistance=Math.max(17.6,10.55/camera.aspect)/tan;
  const endDistance=46/(tan*Math.min(.69,camera.aspect));
  const zoom=1.41*(scanDistance/1.41)**lift;
  const dist=mix(zoom,endDistance,recenter);
  const cx=mix(mix(x,15-30*slide,lift),0,recenter);
  const cz=mix(mix(z,0,lift),-4.92,recenter);
  // The drone follows the flock low, then pitches through a full backward
  // somersault. Finish the climb while looking at the sky, out of sight.
  const pathPitch=mix(mix(.28,1.34,lift),1,recenter);
  camera.position.set(cx,.212*(1-lift)+dist*Math.sin(pathPitch)+8*Math.sin(flip*pi),
    cz+dist*Math.cos(pathPitch)-7*Math.sin(flip*2*pi));
  camera.rotation.set(-pitch,0,roll);
  camera.updateMatrixWorld();
  // Keep the far edge of the snow and the sky together during the loop.
  // Both panoramas have extra width so banking never exposes a corner.
  const [,horizon]=project(new T.Vector3(0,0,-8.1));
  const span=day.width*1000/H;
  sky.save();sky.setTransform(H/1000,0,0,H/1000,W/2,H/2);
  sky.rotate(-roll);
  if(flip>0 && flip<.72){
    const inverted=pitch<-pi/2;
    if(inverted)sky.rotate(pi);
    const edge=inverted?((pi+pitch)/tan)*1000:-354+flip*4800;
    sky.fillStyle='#101737';sky.fillRect(-span,-900,2*span,1800);
    const layer=inverted?dawn:day;
    sky.drawImage(layer,-span/2,edge-500,span,1000);
    const floor=sky.createLinearGradient(0,edge,0,edge+840);
    floor.addColorStop(0,'#26375800');floor.addColorStop(.083,'#263758');
    floor.addColorStop(1,'#08152f');
    sky.fillStyle=floor;sky.fillRect(-span,edge,2*span,2900);
    for(let i=0;i<320;i++){
      const px=Math.sin(i*781.31)*span,py=edge-502-(i*77.13)%2000;
      sky.fillStyle=i%4?'#fff5dcaa':'#ffd470';
      sky.fillRect(px,py,i%3+1,1.7);
    }
  }else{
    const top=flip>0?-65-(1-flip)*8800:Math.min(443,horizon-9)-500;
    if(flip>0||lift>.8){
      sky.globalAlpha=ease(.8,1,lift);
      sky.drawImage(day,-span/2,top-507,span,1000);
      sky.globalAlpha=1;
    }
    const floor=sky.createLinearGradient(0,top-18,0,top+Math.max(560,500-top));
    floor.addColorStop(0,'#78487000');floor.addColorStop(.027,'#6c5975');
    floor.addColorStop(.23,'#263758');floor.addColorStop(.78,'#162844');floor.addColorStop(1,'#08152f');
    sky.fillStyle=floor;sky.fillRect(-span,top-18,2*span,1100-top);
  }
  sky.restore();
  const [u,v,visible]=project(hero.root.position);
  if(!visible||Math.abs(u)>S/2+100||Math.abs(v-500)>600)return;
  fx.globalCompositeOperation='lighter';
  if(t>=4.34)glow(fx,u,v,65-46*lift,'#ffa51caa');
  const a=clamp(bounce*1.76);
  if(a>0&&a<1){
    fx.strokeStyle='rgba(255,219,112,'+(1-a)+')';fx.lineWidth=2;
    fx.beginPath();fx.ellipse(u,v+93,250*a,56*a,0,0,pi*2);fx.stroke();
  }
  fx.globalCompositeOperation='source-over';
}

function render(){
  const t=sceneTime(elapsed);
  const clock=time+t-(elapsed-LEAD);
  sky.globalAlpha=1;
  if(t<3.77&&!inSplit(t)){
    const pan=.084*ease(-LEAD,-.08,t)-.03*ease(0,.42,t)+.115*ease(.69,1.57,t)+.27*ease(1.83,2.86,t);
    sky.drawImage(night,0,H*pan);
    if(pan>0){
      const g=sky.createLinearGradient(0,0,0,H*pan);
      g.addColorStop(0,'#01071b');g.addColorStop(1,'#050d26');
      sky.fillStyle=g;sky.fillRect(0,0,W,H*pan+1);
    }
  }else if(t>=3.77&&(flat||t<5.36)){
    const layer=flat?day:dawn;
    sky.drawImage(layer,(W-layer.width)/2,-H*.072);
    sky.fillStyle='#162844';sky.fillRect(0,H*.927,W,H*.074);
  }
  fx.setTransform(H/1000,0,0,H/1000,W/2,0);
  fx.clearRect(-S/2,0,S,1000);
  if(!flat){
    final.visible=t>=3.77;
    run.visible=!final.visible;
    splinters(t);
    if(final.visible){tail.visible=false;finish(t)}
    else intro(t);
    hero.body.scale.y=1+.02*Math.sin(clock*3);
    const focus=ease(-.98,-.53,t)-ease(HIT+.16,HIT+.54,t);
    const brace=ease(HIT-.26,HIT,t)-ease(HIT+.07,HIT+.16,t);
    const blink=Math.max(0,Math.cos(clock*1.83))**140*(1-focus);
    hero.head.rotation.z=.062*Math.sin(clock*1.7)*(1-focus);
    hero.expression(focus,brace,Math.max(blink,ease(HIT-.046,HIT,t)-ease(HIT+.04,HIT+.128,t)));
    hero.ears.forEach((e,i)=>e.rotation.z=(i?1:-1)*(-.17+.17*Math.sin(clock*4+i)));
    if(inSplit(t))views.draw(t);
    else renderer.render(scene,camera);
  }
  if(!flat&&!reduced.matches)weather(fx,S,t,clock,seed);
}
function complete(){
  playing=false;stage.className=(flat?'flat ':'')+'done';
  $('end').setAttribute('aria-hidden','false');
  $('notice').textContent='2027年、あけましておめでとうございます。';
  play.disabled=false;play.firstElementChild.textContent='もう一度';
}
function start(){
  if(playing)return;
  if(flat||reduced.matches){
    elapsed=REVEAL+LEAD+1;complete();render();play.hidden=true;return;
  }
  elapsed=0;playing=true;last=0;seed++;
  stage.className='playing';play.disabled=true;
  $('end').setAttribute('aria-hidden','true');$('notice').textContent='';
  score.play();
}
play.onclick=start;
sound.onclick=()=>{
  const on=sound.getAttribute('aria-pressed')!=='true';
  try{score.enable(on)}catch{sound.hidden=true;return}
  sound.setAttribute('aria-pressed',on);
  sound.setAttribute('aria-label',on?'音をオフにする':'音をオンにする');
};
let last=0;
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||now-last<(playing?0:32))return;
  const delta=last?(now-last)*.001:0;last=now;
  if(reduced.matches||flat)return;
  time+=delta;
  if(elapsed>=0)elapsed+=delta;
  if(playing&&sceneTime(elapsed)>=REVEAL)complete();
  render();
}
function fallback(){
  playing=false;flat=true;$('world').hidden=true;resize();start();
}
try{
  init();resize();
  stage.className='ready';play.disabled=false;play.firstElementChild.textContent='羊をタップ';
  render();
  $('world').addEventListener('webglcontextlost',fallback);
}catch(error){
  console.warn('静止画で表示します',error);fallback();
}
addEventListener('resize',()=>{resize();render()});
reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;start()}else if(!flat)play.hidden=false});
document.addEventListener('visibilitychange',()=>{last=0});
requestAnimationFrame(frame);
