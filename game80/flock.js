import * as T from './vendor/three.module.min.js';
import {random} from './sky.js';

// Sample the four strokes on a hexagonal lattice. Rank by distance to the
// centreline instead of using a font, so the flock count is device independent.
function field() {
  const two=[[-3,-3.5],[-2.5,-4.8],[-1.4,-5.55],[.6,-5.8],[2.2,-5.2],[3,-4],[3,-2.4],[2.4,-1],[-3,5.5],[3,5.5]];
  const zero=Array.from({length:49},(_,i)=>{
    const p=i*Math.PI/24;
    return [3.13*Math.cos(p),5.77*Math.sin(p)];
  });
  const seven=[[-3.2,-5.6],[3.15,-5.6],[-1.6,5.65]];
  const candidates=[],r=random(247);
  [two,zero,two,seven].forEach((digit,k)=>{
    for(let j=-24;j<=24;j++)for(let i=-13;i<=13;i++){
      const x=(i+.5*(j&1))*.355,z=j*.307;
      let dist=100;
      for(let n=1;n<digit.length;n++){
        const [a,b]=digit[n-1],dx=digit[n][0]-a,dz=digit[n][1]-b;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
        dist=Math.min(dist,(x-a-t*dx)**2+(z-b-t*dz)**2);
      }
      candidates.push({x:x+(k-1.5)*10+(r()-.5)*.044,z:z+(r()-.5)*.044,dist:dist+r()*.018});
    }
  });
  const points=candidates.sort((a,b)=>a.dist-b.dist).slice(0,2027);
  const last=points.filter(p=>Math.abs(p.x-13.4)<.25).sort((a,b)=>b.z-a.z)[0];
  return {last,others:points.filter(p=>p!==last)};
}

export function makeFlock(group){
  const {last,others}=field(),r=random(27),o=new T.Object3D();
  const phase={value:0};
  // The same per-instance motion is applied to the face, ears and fleece.
  const material=new T.MeshLambertMaterial({emissive:0x392637});
  material.onBeforeCompile=s=>{
    s.uniforms.clock=phase;
    s.vertexShader='uniform float clock; attribute float seed;\n'+s.vertexShader.replace('#include <project_vertex>',
      'transformed.y += .096 * step(.001,seed) * sin(seed+clock*2.6);\n#include <project_vertex>');
  };
  const seeds=new T.InstancedBufferAttribute(Float32Array.from(others,()=>r()*6.28),1);
  const parts=[
    [new T.SphereGeometry(1,7,5),0,.156,0,.166,.153,.171],
    [new T.SphereGeometry(1,8,5),0,.173,.15,.092,.093,.082],
    [new T.OctahedronGeometry(),0,.206,.112,.153,.044,.04],
    [new T.CircleGeometry(1,8).rotateX(-Math.PI/2),0,0,.03,.205,1,.219]
  ];
  const angle=others.map(()=>r()*1.34-.67);
  const near = new T.Group();
  group.add(near);
  const details = [];
  for (const s of [-1,1]) {
    details.push([s*.038,.182,.222,.014,.019,.009,0x170f21],
      [s*.094,.22,.16,.049,.026,.033,0x914130],
      [s*.055,.265,.146,.051,.051,.059,0xfff9df],
      [s*.071,.052,.055,.029,.05,.032,0x502234]);
  }
  details.push([0,.252,.175,.056,.052,.051,0xfff5da],
    [0,.135,.217,.047,.03,.021,0xffca98],[0,.142,.239,.014,.008,.005,0x402030]);
  // Only the sheep near the landing need small facial details.
  const close = others.map((p,i)=>i).filter(i=>Math.abs(others[i].x-last.x)<4.5 && others[i].z>0);
  const detailMesh = new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshLambertMaterial(),close.length*details.length);
  close.forEach((i,j)=>{
    const p=others[i],sn=Math.sin(angle[i]),cs=Math.cos(angle[i]);
    seeds.array[i]=0;
    details.forEach(([x,y,z,a,b,d,color],k)=>{
      const n=j*details.length+k;
      o.rotation.y=angle[i];
      o.position.set(p.x+cs*x+sn*z,y,p.z+cs*z-sn*x);
      o.scale.set(a,b,d);o.updateMatrix();detailMesh.setMatrixAt(n,o.matrix);
      detailMesh.setColorAt(n,new T.Color(color));
    });
  });
  near.add(detailMesh);
  parts.forEach(([geo,x,y,z,a,b,d],k)=>{
    geo.setAttribute('seed',seeds);
    const m=new T.InstancedMesh(geo,k===3?new T.MeshBasicMaterial({transparent:true,opacity:.54,depthWrite:false}):material,others.length);
    others.forEach((p,i)=>{
      o.rotation.y=angle[i];
      o.position.set(p.x+Math.sin(angle[i])*z+x,y,p.z+Math.cos(angle[i])*z);
      o.scale.set(a,b,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);
      const color=k===0?[0xfff7d6,0xffe4a7,0xfff6dd,0xfffded][i%4]:k===3?0x142042:0x854639;
      m.setColorAt(i,new T.Color(color));
    });
    group.add(m);
  });
  return {last,phase,near};
}
