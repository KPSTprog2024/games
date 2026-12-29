import * as T from './vendor/three.module.min.js';
import {sceneSky,ease,glow} from './sky.js';
import {HIT,velocity} from './effects.js?v=4';

export const inSplit=t=>t>=-.51&&t<HIT+.1;

export function splitViews({renderer,scene,sky,fx,hero,horse,gate,shards,tail}){
  const cameras=Array.from({length:4},()=>new T.PerspectiveCamera(48,1,.035,200));
  const focus=new T.Vector3(),eye=new T.Vector3(),screen=new T.Vector3();
  let W,H,A,B,M,wide,side;
  function resize(w,h){
    W=w;H=h;A=Math.round(h*.322);B=h-A;M=Math.round(w/2);
    wide=sceneSky(w,A,false);
    side=sceneSky(M,B-A,false);
  }
  function draw(t){
    const p=hero.root.position,wall=gate.g.position;
    const rise=ease(-.08,1.49,t),hit=ease(HIT,HIT+.09,t);
    const [pov,watch,close,base]=cameras;
    const track=(cam,at,fov,roll=0)=>{
      cam.fov=fov;cam.lookAt(at);cam.rotateZ(roll);
    };
    // Sheep's eyes. Leave enough space ahead of the near plane to
    // see the centre tile split, even at the point of contact.
    hero.eyes[0].getWorldPosition(eye);
    hero.eyes[1].getWorldPosition(focus);
    pov.position.lerpVectors(eye,focus,.5);
    pov.position.z=Math.max(wall.z+1.06,pov.position.z);
    track(pov,wall,44+32*rise+16*hit,.075*Math.sin(t*5.4));

    // The horse watches from its actual eye position, panning up over the snow.
    horse.eye.getWorldPosition(watch.position);
    const distance=watch.position.distanceTo(p);
    const height=Math.max(3.05,2.45*(B-A)/M,3.9-.68*rise);
    track(watch,p,T.MathUtils.radToDeg(2*Math.atan(height/(2*distance))),-.035);
    // Keep an oblique view of the muzzle from the right, even when the
    // travelling lens crosses the wall. The wall is excluded for this lens.
    hero.head.localToWorld(focus.set(0,.025,.355));
    const k=hero.root.scale.x;
    close.position.set(focus.x+k*(2.09-.47*rise),focus.y+k*(.28-.26*rise),focus.z-k*(1.57+.22*rise));
    track(close,focus,Math.max(34,2*Math.atan(.298*(B-A)/(W-M))*180/Math.PI),.038-.112*rise);
    // Fixed opening camera. Keep the jumping arc and the wall in shot.
    base.position.set(0,3.15,10);
    track(base,focus.set(0,2.48,1.64),36);
    renderer.setScissorTest(true);
    function pane(cam,x,y,w,h,back,pan,action){
      cam.aspect=w/h;cam.updateProjectionMatrix();cam.updateMatrixWorld();
      if(pan>0){
        const dy=Math.round(pan*h);
        sky.drawImage(back,0,0,back.width,back.height*(1-dy/h),x,y+dy,w,h-dy);
        const g=sky.createLinearGradient(0,y,0,y+dy);
        g.addColorStop(0,'#02051b');g.addColorStop(1,'#050d26');
        sky.fillStyle=g;sky.fillRect(x,y,w,dy);
      }else sky.drawImage(back,x,y,w,h);
      renderer.setViewport(x,H-y-h,w,h);renderer.setScissor(x,H-y-h,w,h);
      renderer.render(scene,cam);
      fx.save();fx.setTransform(h/1000,0,0,h/1000,x+w/2,y);
      const width=w/h*1000;
      fx.beginPath();fx.rect(-width/2,0,width,1000);fx.clip();
      function project(point){
        screen.copy(point).project(cam);
        return [screen.x*width*.5,(1-screen.y)*500,Math.abs(screen.z)<1];
      }
      if(action){
        const centre=project(wall);
        velocity(fx,width,t,action===1?centre:project(p),centre);
      }
      if(hit)glow(fx,0,500,560,'#ffb55144');
      fx.restore();
    }
    const debris=shards.visible,trail=tail.visible;
    hero.root.visible=tail.visible=false;
    pane(pov,0,0,W,A,wide,.31*(1-rise)+.12,1);
    hero.root.visible=true;horse.root.visible=false;tail.visible=trail;
    pane(watch,0,A,M,B-A,side,.48*ease(.12,.93,t),0);
    gate.g.visible=shards.visible=false;
    pane(close,M,A,W-M,B-A,side,.28,0);
    gate.g.visible=horse.root.visible=true;shards.visible=debris;
    pane(base,0,B,W,H-B,wide,0,2);
    renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);
    fx.save();fx.resetTransform();
    // Dark seams with a thin gold edge, drawn in physical pixels.
    const d=Math.max(1,Math.round(Math.min(W,H)/375));
    for(const [color,size] of [['#0c1327',5*d],['#fadc9f',d]]){
      fx.fillStyle=color;
      for(const y of [A,B])fx.fillRect(0,y-Math.floor(size/2),W,size);
      fx.fillRect(M-Math.floor(size/2),A,size,B-A);
    }
    fx.restore();
  }
  return {resize,draw};
}
