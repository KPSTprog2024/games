import * as T from './vendor/three.module.min.js';
import {sceneSky,random,clamp,ease,glow} from './sky.js';
import {group,sheep,landscape,wall,shadow} from './models.js';
import {makeFlock} from './flock.js';
import {weather,soundTrack} from './effects.js';

const $=id=>document.getElementById(id),stage=$('stage'),play=$('play'),sound=$('sound');
const sky=$('sky').getContext('2d'),fx=$('lights').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const score=soundTrack(),r=random(2027),pi=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
let w,h,W,H,S,night,day,dawn,renderer,camera,scene,run,final,hero,gate,lamps,sh,ground,
  herd,splinters,tail,sun,seed=1,flat=false,playing=false,elapsed=-1,time=0;
function init(){
  renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'high-performance'});
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(48,1,.045,300);
  scene.add(new T.HemisphereLight(0xfff3fc,0xabbcdf,1.53));
  sun=new T.DirectionalLight(0xffdda1,2.05);sun.position.set(-4,7,4);scene.add(sun);
  const rim=new T.DirectionalLight(0xffce8a,2.5);rim.position.set(2,3,-4);scene.add(rim);
  run=group(scene);final=group(scene);
  ground=new T.Mesh(new T.PlaneGeometry(180,48),new T.ShaderMaterial({
    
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
        gl_FragColor=vec4(snow,1.);
      }`
  }));
  ground.rotation.x=-pi/2;ground.position.z=-12;run.add(ground);
  lamps=landscape(run);gate=wall(run);hero=sheep(scene);sh=shadow(run,0,1.64,2.83);
  herd=makeFlock(final);
  const shards=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.32,metalness:.23}),gate.bricks.length*8);
  shards.frustumCulled=false;scene.add(shards);
  const pieces=Array.from({length:shards.count},(_,i)=>{
    const b=gate.bricks[i>>3];
    shards.setColorAt(i,new T.Color([0xed2130,0xfff2cc,0xffaa19][b.userData.i]));
    return {b,dir:new T.Vector3(b.position.x*1.8+r()*6-3,b.position.y*4+r()*8-2,r()*11-5),a:r()*10};
  });
  const tmp=new T.Object3D();
  splinters=t=>{
    shards.visible=t>=1.54&&t<2.95;
    if(!shards.visible)return;
    pieces.forEach(({b,dir,a},i)=>{
      const u=t-1.54-b.userData.rad*.042,f=Math.max(0,u)*(.35+ease(0,.64,u)*.8);
      tmp.position.copy(gate.g.position).add(b.position).addScaledVector(dir,f);
      tmp.position.y-=4.4*f*f;
      tmp.rotation.set(a+f*6,a*2-f*11,f*15);
      const s=u<0?0:(1-ease(.32,1.14,u))*(.085+.019*a);
      tmp.scale.set(s,s*.8,s*.55);tmp.updateMatrix();shards.setMatrixAt(i,tmp.matrix);
    });
    shards.instanceMatrix.needsUpdate=true;
  };
  tail=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:0xffdb75}),125);
  tail.frustumCulled=false;scene.add(tail);
}

function resize(){
  w=stage.clientWidth;h=stage.clientHeight;
  const dpr=Math.min(devicePixelRatio,2,Math.sqrt(1700000/(w*h)));
  W=Math.round(w*dpr);H=Math.round(h*dpr);S=W/H*1000;
  for(const c of [sky,fx]){c.canvas.width=W;c.canvas.height=H}
  night=sceneSky(W,H,false);day=sceneSky(W,H,true);dawn=sceneSky(W,H,true,0);
  if(!flat){
    renderer.setSize(W,H,false);camera.aspect=W/H;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(.445*Math.max(1,.45/camera.aspect)));
    camera.updateProjectionMatrix();
    gate.g.scale.setScalar(Math.min(1.05,Math.max(.88,camera.aspect/.49)));
  }
}
const spot=new T.Vector3(),obj=new T.Object3D();
function project(pt){
  const p=spot.copy(pt).project(camera);
  return [p.x*S/2,(1-p.y)*500,p.z<1&&p.z>-1];
}
function flight(t){
  const f=clamp((t-.28)/1.26),g=Math.max(0,t-1.54);
  return [0, .919+3.80*f+Math.sin(pi*f)*.88+g*(3+g*4), 1.64-5.64*f*f-6.2*g];
}
function intro(t){
  const f=ease(.23,1.74,t), through=ease(1.59,2.96,t);
  const [x,y,z]=flight(t);
  const squat=ease(.01,.2,t)-ease(.2,.32,t);
  hero.root.position.set(x,y-.202*squat,z);
  hero.root.scale.set(1+.14*squat,1-.22*squat,1+.14*squat);
  hero.root.scale.multiplyScalar(1-.36*ease(.29,.91,t));
  hero.root.rotation.set(-2*pi*ease(.49,1.42,t)-2*pi*ease(1.62,2.65,t),
    -.28+Math.sin(time*.91)*.079+(pi+.28)*ease(.06,.68,t),-.12*Math.sin(pi*f));
  sh.material.opacity=1-ease(.3,.82,t);
  gate.g.position.y=4.72+.048*Math.sin(time*1.6)*(1-f);
  gate.bricks.forEach(b=>b.visible=t<1.54+.042*b.userData.rad);
  // Track the leap before pushing through the hole in the wall.
  camera.position.set(.82*Math.sin(f*pi),3.15+.55*f+through*2.4,10-8.56*f-through*9);
  camera.lookAt(0,mix(2.35,4.44,f)+through*8,camera.position.z-mix(10,4.6,f));
  camera.rotateZ(.062*Math.sin(pi*f));
  camera.updateMatrixWorld();
  tail.visible=t>.28&&t<2.78;
  if(tail.visible) {
    for(let i=0;i<tail.count;i++){
      const j=i/tail.count;
      const [x,y,z]=flight(t-j*.49);
      obj.position.set(x+Math.sin(i*11.27)*(.25+j*.41),y+Math.cos(i*11.27)*(.25+j*.41),z+.16);
      obj.scale.setScalar((1-j)*.046);
      obj.updateMatrix();tail.setMatrixAt(i,obj.matrix);
    }
    tail.instanceMatrix.needsUpdate=true;
    const [u,v,ok]=project(hero.root.position);
    if(ok)glow(fx,u,v,134,'#ffbd3680');
  }
  fx.globalCompositeOperation='lighter';
  for(const l of lamps){
    const [x,y,ok]=project(l);
    if(ok)glow(fx,x,y,600/Math.max(3,camera.position.z-l.z),'#ff863b86');
  }
  fx.globalCompositeOperation='source-over';
}
function finish(t){
  const {x,z}=herd.last;
  const pull=ease(4.65,6.55,t),fall=clamp((t-3.77)/.57);
  const bounce=Math.max(0,t-4.34);
  hero.root.rotation.set(0,.15*Math.sin(time*2),0);
  hero.root.scale.setScalar(.185);
  hero.root.position.set(x,.172+(1-fall*fall)*.9+Math.sin(Math.min(1,bounce/.31)*pi)*.07,z);
  herd.phase.value=time;
  herd.near.visible=pull<.54;
  const pitch=mix(.28,1.00,Math.sqrt(pull));
  const endDistance=46/(2*Math.tan(camera.fov*pi/360)*Math.min(.69,camera.aspect));
  const dist=1.41*Math.pow(endDistance/1.41,pull);
  const move=(dist-1.41)/(endDistance-1.41);
  const cx=mix(x,0,move),cz=mix(z,-4.92,move);
  const cy=mix(.212,0,move);
  camera.position.set(cx,cy+dist*Math.sin(pitch),cz+dist*Math.cos(pitch));
  camera.lookAt(cx,cy,cz);
  camera.updateMatrixWorld();
  const [,horizon]=project(new T.Vector3(0,0,-8.1));
  // Tie the far edge of the field to the moving camera.
  const top=Math.min(443,horizon-9);
  sky.save();sky.setTransform(H/1000,0,0,H/1000,W/2,0);
  const floor=sky.createLinearGradient(0,top-18,0,993);
  floor.addColorStop(0,'#78487000');floor.addColorStop(.027,'#6c5975');
  floor.addColorStop(.23,'#263758');floor.addColorStop(.78,'#162844');floor.addColorStop(1,'#08152f');
  sky.fillStyle=floor;sky.fillRect(-S/2,top-18,S,1050-top);sky.restore();
  const [u,v]=project(hero.root.position);
  fx.globalCompositeOperation='lighter';
  if(t>=4.34)glow(fx,u,v,65-46*pull,'#ffa51caa');
  const a=clamp(bounce*1.76);
  if(a>0&&a<1){
    fx.strokeStyle='rgba(255,219,112,'+(1-a)+')';fx.lineWidth=2;
    fx.beginPath();fx.ellipse(u,v+93,250*a,56*a,0,0,pi*2);fx.stroke();
  }
  fx.globalCompositeOperation='source-over';
}

function render(){
  const t=elapsed;
  sky.globalAlpha=1;
  if(t<3.77){
    const pan=ease(1.34,2.88,t)*.405;
    sky.drawImage(night,0,H*pan);
    if(pan>0){
      const g=sky.createLinearGradient(0,0,0,H*pan);
      g.addColorStop(0,'#01071b');g.addColorStop(1,'#050d26');
      sky.fillStyle=g;sky.fillRect(0,0,W,H*pan+1);
    }
  }else {
    const rise=ease(5.22,6.47,t);
    sky.drawImage(dawn,0,-H*.072);
    sky.globalAlpha=rise;sky.drawImage(day,0,-H*.072);sky.globalAlpha=1;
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
    hero.body.scale.y=1+.02*Math.sin(time*3);
    hero.head.rotation.z=.062*Math.sin(time*1.7);
    hero.eyes.forEach(e=>e.scale.y=1-.94*Math.max(0,Math.cos(time*1.83))**140);
    hero.ears.forEach((e,i)=>e.rotation.z=(i?1:-1)*(-.17+.17*Math.sin(time*4+i)));
    renderer.render(scene,camera);
  }
  if(!flat&&!reduced.matches)weather(fx,S,t,time,seed);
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
    elapsed=7;complete();render();play.hidden=true;return;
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
  if(playing&&elapsed>=6.55)complete();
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
