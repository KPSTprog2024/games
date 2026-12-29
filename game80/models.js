import * as T from './vendor/three.module.min.js';
import {random,ease} from './sky.js';

const tau=Math.PI*2;
export function group(parent,x=0,y=0,z=0) {
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
const sphere=new T.SphereGeometry(1,24,16), box=new T.BoxGeometry();
const matte=new Map();
function paint(color){
  if(typeof color==='object')return color;
  if(!matte.has(color))matte.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
  return matte.get(color);
}
function mesh(p,geo,color,x,y,z,a=1,b=1,d=1){
  const m=new T.Mesh(geo,paint(color));m.position.set(x,y,z);m.scale.set(a,b,d);p.add(m);return m;
}
const oval=(p,...args)=>mesh(p,sphere,...args);
const cube=(p,...args)=>mesh(p,box,...args);
const metal=new T.MeshStandardMaterial({color:0xffb833,roughness:.24,metalness:.36,emissive:0x673300});
const lamp=new T.MeshBasicMaterial({color:0xffedb3});
// Batch differently tinted shapes of the same kind into one draw.
function batch(parent,geo,items,material=paint(0xffffff)){
  const m=new T.InstancedMesh(geo,material,items.length),o=new T.Object3D();
  items.forEach(([color,x,y,z,a,b,d,rotation=0],i)=>{
    o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.z=rotation;o.updateMatrix();
    m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(color));
  });
  parent.add(m);return m;
}
export function sheep(parent){
  const root=group(parent),body=group(root),head=group(body,0,.16,.31),eyes=[],ears=[],wool=[];
  const r=random(27);
  oval(body,0xfff5db,0,-.04,-.07,.702,.646,.752);
  // Tufts follow a Fibonacci spiral on the ellipsoid.
  for(let i=0;i<152;i++){
    const y=1-2*i/151,k=Math.sqrt(1-y*y),x=k*Math.sin(i*2.4),z=k*Math.cos(i*2.4);
    if(z>.28&&y>-.58)continue;
    const a=.13+r()*.077;
    wool.push([i%3?0xfff8e6:0xffedcf,.632*x,.58*y-.03,.664*z-.07,a,a,a]);
  }
  batch(body,new T.SphereGeometry(1,13,10),wool);
  oval(body,0xfffdf0,0,-.14,-.92,.206,.197,.2);
  const curls=[],locks=[],brows=[],smile=group(head);
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      oval(body,0x492638,s*.337,-.665,f*.376,.132,.245,.131);
      oval(body,0xfff3ce,s*.337,-.535,f*.376,.174,.155,.152);
    }
    const ear=group(head,s*.48,-.013,.042);
    ears.push(ear);
    oval(ear,0x63343a,s*.2,0,0,.292,.139,.093);
    oval(ear,0xf79c8d,s*.213,0,.03,.234,.093,.079);
    for(let i=0;i<=32;i++){
      const a=i*.18-.47,rad=.325-i*.0062,size=.139-i*.0021;
      curls.push([i%4===0?0xa45126:0xe49947,s*(.514+Math.sin(a)*rad),.211+Math.cos(a)*rad,.133+i*.009,size,size,size]);
    }
    const eye=group(head,s*.206,.004,.504);
    eyes.push(eye);
    // The inner ends dip towards the nose as the sheep braces.
    const brow=group(head,s*.206,.108,.525);
    const arc=new T.QuadraticBezierCurve3(new T.Vector3(-s*.094,-.05,.045),
      new T.Vector3(0,.005,.009),new T.Vector3(s*.094,.042,-.057));
    mesh(brow,new T.TubeGeometry(arc,12,.023,7,false),0x311521,0,0,0);
    brows.push(brow);
    oval(eye,0x170f20,0,0,0,.063,.092,.05);
    oval(eye,lamp,-.015,.032,.046,.022,.021,.012);
    oval(head,0xef887a,s*.307,-.101,.429,.081,.041,.031).rotation.y=s*.6;
    oval(head,0x432237,s*.037,-.141,.607,.054,.015,.014).rotation.z=s*.45;
  }
  batch(head,new T.SphereGeometry(1,14,10),curls);
  oval(head,0x754238,0,.047,.14,.509,.51,.432);
  oval(head,0xffcc99,0,-.202,.417,.277,.179,.197);
  for(const s of [-1,1]){
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,-.184,.616),new T.Vector3(s*.04,-.258,.617),new T.Vector3(s*.104,-.207,.601));
    mesh(smile,new T.TubeGeometry(curve,10,.009,6,false),0x55262b,0,0,0);
  }
  const lip=new T.QuadraticBezierCurve3(new T.Vector3(-.109,-.24,.593),
    new T.Vector3(0,-.19,.644),new T.Vector3(.109,-.24,.593));
  const setMouth=mesh(head,new T.TubeGeometry(lip,16,.015,7,false),0x502132,0,0,0);
  for(let i=0;i<34;i++){
    const a=i*2.4,k=Math.sqrt(i/34),size=.145+r()*.062;
    locks.push([i%2?0xfffceb:0xfff2ce,.456*k*Math.cos(a),.58-k*.19,.18+.34*k*Math.sin(a),size,size,size]);
  }
  locks.push([0xfff8e4,0,.347,.508,.181,.164,.138]);
  batch(head,new T.SphereGeometry(1,16,12),locks);
  mesh(body,new T.TorusGeometry(.553,.114,12,44),0xce1323,0,-.243,.194,1,.93,1).rotation.x=1.71;
  oval(body,0xd22022,0,-.318,.609,.477,.115,.223);
  oval(body,metal,0,-.44,.797,.137,.129,.13);
  oval(body,0x702e14,0,-.476,.92,.026,.027,.012);
  for(let i=0;i<2;i++)cube(body,0xc90d22,.6+i*.1,-.34+i*.106,.34,.5,.132,.082).rotation.z=-.44+i*.43;
  function expression(focus,brace,blink){
    head.rotation.x=.075*focus+.177*brace;
    eyes.forEach((eye,i)=>{
      const sign=i?1:-1;
      eye.rotation.z=sign*.35*focus;
      eye.scale.y=(1-.29*focus)*(1-.94*blink);
      const brow=brows[i];
      brow.visible=focus>.01;
      brow.scale.setScalar(focus);
      brow.position.y=.146-.042*focus-.024*brace;
      ears[i].rotation.y=sign*.48*focus;
    });
    smile.visible=focus<.48;
    setMouth.visible=!smile.visible;
  }
  return {root,body,head,eyes,ears,expression};
}

export function texture(draw,size=256) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const c=canvas.getContext('2d');c.scale(size/256,size/256);draw(c);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const shadowTex=texture(c=>{
  const g=c.createRadialGradient(128,128,0,128,128,127);
  g.addColorStop(0,'#0b1740ed');g.addColorStop(.5,'#1e355f88');g.addColorStop(1,'#254a7a00');
  c.fillStyle=g;c.fillRect(0,0,256,256);
},64);
export function shadow(parent,x,z,size){
  const m=mesh(parent,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),x,.014,z);
  m.rotation.x=-Math.PI/2;return m;
}

export function landscape(p){
  const r=random(812),pine=[],trunks=[],bulbs=[],lamps=[];
  for(const s of [-1,1]){
    for(let i=0;i<48;i++){
      // Leave room for the camera to swing past the right side of the launch.
      const clearance=s>0 ? 3.6*(1-ease(4,9,i)) : 0;
      const z=2-i*.8, x=s*((10-z)*(.216+r()*.17)+.15+clearance),
        h=(1.9+2*r())*(1-i*.009);
      trunks.push([0x382633,x,.55,z,.18,1.1,.18]);
      for(let j=0;j<4;j++) {
        const a=h*(.209-.038*j);
        pine.push([0x103558,x,h*(.31+.166*j),z,a,.451*h,a]);
        pine.push([0xcae6ff,x,h*(.387+.166*j),z,a*.91,.35*h,a*.91]);
        if(i<16)for(let b=0;b<6;b++){
          const t=b*2.4+j;
          bulbs.push([b%2?0xffcc66:0xfff7bd,x+a*.77*Math.sin(t),h*(.158+.166*j),z+a*.77*Math.cos(t),.038,.038,.038]);
        }
      }
    }
    for(let i=0;i<4;i++){
      if(s<0&&i>0)continue;
      const z=1.19-i*6.1,x=s*(1.56+i*.76);
      const lantern=group(p,x,0,z);
      lantern.scale.setScalar(i===0?.88:1.12);
      cube(lantern,0x422535,0,.42,0,.42,.84,.41);
      cube(lantern,lamp,0,.53,0,.441,.509,.434);
      for(const v of [-1,1])cube(lantern,0x852d23,v*.2,.53,.205,.045,.525,.048);
      cube(lantern,0xab311d,0,.81,0,.539,.077,.511);
      mesh(lantern,new T.ConeGeometry(.48,.262,4),0x382337,0,.961,0).rotation.y=.785;
      oval(lantern,0xf4f7ff,0,1,0,.359,.13,.367);
      oval(lantern,metal,0,1.145,0,.06,.07,.06);
      lamps.push(new T.Vector3(x,.5,z+.25));
      shadow(p,x,z,2);
    }
  }
  // Distant woods also fill landscape screens.
  for(let i=0;i<130;i++){
    const x=(i%2?1:-1)*(4.5+r()*20),z=-14+r()*13,h=2+r()*3;
    for(let j=0;j<3;j++){
      const a=h*(.23-j*.048);
      pine.push([0x123155,x,h*(.28+j*.21),z,a,h*.5,a],[0x92b1d5,x,h*(.38+j*.21),z,a*.94,h*.38,a*.94]);
    }
  }
  batch(p,new T.ConeGeometry(1,1,10),pine);
  batch(p,box,trunks);
  batch(p,new T.OctahedronGeometry(),bulbs,new T.MeshBasicMaterial());
  return lamps;
}
export function wall(parent){
  const g=group(parent,0,4.39,-4),bricks=[];
  const materials=['#bb1021','#ffefce','#ebb03f'].map((color,i)=>{
    const map=texture(c=>{
      const grad=c.createLinearGradient(0,0,120,256);
      [ ['#ff7352',color,'#870b25'],['#fff',color,'#ffbc86'],['#fff9ac',color,'#ba5519'] ][i].forEach((v,k)=>grad.addColorStop(k/2,v));
      c.fillStyle=grad;c.fillRect(0,0,256,256);
      c.strokeStyle=i===1?'#d58e53':'#ffe092';c.lineWidth=5;c.strokeRect(10,10,236,236);
      c.strokeStyle=i===1?'#ffc185':'#fff5cb';c.lineWidth=2;c.strokeRect(19,19,218,218);
      c.translate(128,128);c.fillStyle=['#ffd990','#d93929','#fffac0'][i];
      for(let k=0;k<(i===2?8:5);k++){
        c.rotate(tau/(i===2?8:5));c.beginPath();c.ellipse(0,-49,i===2?10:31,34,0,0,tau);c.fill();
      }
      c.fillStyle=i===1?'#ffc441':'#e67723';c.beginPath();c.arc(0,0,15,0,tau);c.fill();
    });
    return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.17,roughness:.25,metalness:.18});
  });
  for(let j=-1;j<=1;j++)for(let k=-4;k<=4;k++){
    const i=k===0&&j===0?2:Math.abs(k+j)%2;
    const b=mesh(g,box,materials[i],k*.566,j*.555,-k*k*.019,.543,.529,.356);
    b.rotation.y=k*.064;b.userData={i,rad:Math.hypot(k,j)};bricks.push(b);
  }
  return {g,bricks};
}
