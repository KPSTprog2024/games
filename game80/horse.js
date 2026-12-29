import * as T from './vendor/three.module.min.js';
import {group,shadow} from './models.js?v=5';

// The blue ink and pale cuts of game55, sculpted as tapered, elliptical strokes.
// Each knot is [x, y, z, radius in profile, optional depth radius].
function stroke(parent,material,knots){
  const samples=knots.length*4, sides=12, xyz=[],faces=[];
  const line=new T.CatmullRomCurve3(knots.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const radii=new T.CatmullRomCurve3(knots.map(([,,,a,b=a],i)=>new T.Vector3(a,b,i)));
  for(let i=0;i<=samples;i++){
    const t=i/samples,p=line.getPoint(t),dir=line.getTangent(t),r=radii.getPoint(t);
    const normal=new T.Vector3(-dir.y,dir.x,0).normalize();
    const binormal=dir.cross(normal).normalize();
    for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides;
      const v=p.clone().addScaledVector(normal,Math.cos(a)*r.x).addScaledVector(binormal,Math.sin(a)*r.y);
      xyz.push(...v.toArray());
      if(i===0)continue;
      const m=(i-1)*sides+j,n=(i-1)*sides+(j+1)%sides;
      faces.push(m,n,m+sides,n,n+sides,m+sides);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  const part=new T.Mesh(geo,material);parent.add(part);
}

export function restingHorse(parent){
  const root=group(parent,-1.8,0,-8.6),chest=group(root);
  // Pivot above the folded front legs, keeping the mane attached to the neck.
  const shoulder=group(chest,.1,.66,0),neck=group(shoulder,-.1,-.66,0);
  const head=group(neck,.49,1.44,0);
  const ink=new T.MeshStandardMaterial({color:0x162f4c,roughness:.74});
  const deep=new T.MeshStandardMaterial({color:0x091a33});
  const cool=new T.MeshStandardMaterial({color:0x334d68});
  const blue=new T.MeshBasicMaterial({color:0x94bbcf});
  const glint=new T.MeshBasicMaterial({color:0xd8eef7});
  const shade=shadow(root,0,0,3.7);shade.scale.y=.51;
  const line=(...p)=>stroke(chest,ink,p);
  // Folded legs and hooves in front of the flank.
  for(const s of [-1,1]){
    const foot=group(root,.48+s*.096,0,s*.21);
    stroke(foot,ink,[[-.35,.58,0,0],[-.13,.34,0,.19],[.34,.16,0,.12],[.63,.13,0,.062],[.74,.11,0,0]]);
    stroke(foot,deep,[[.54,.13,0,0],[.66,.115,0,.09],[.8,.09,0,.088],[.82,.09,0,0]]);
  }
  line([-1.22,.46,0,0],[-1,.48,0,.37],[-.65,.49,0,.48],[-.19,.465,0,.43],[.24,.52,0,.46],[.51,.5,0,0]);
  stroke(neck,ink,[[-.12,.25,0,0],[.097,.62,0,.44],[.105,1,0,.35],[.235,1.345,0,.27],[.48,1.51,0,.186],[.68,1.48,0,0]]);
  line([-1.12,.62,.22,0],[-.849,.47,.28,.302,.18],[-.48,.23,.34,.21,.144],[-.24,.15,.325,.122],[-.13,.12,.32,0]);
  stroke(chest,deep,[[-.32,.144,.325,0],[-.19,.12,.38,.104],[-.055,.105,.389,.1],[-.04,.1,.39,0]]);
  for(let i=0;i<3;i++){
    const a=.072*i;
    stroke(chest,deep,[[-.88,.77,0,0],[-1.17,.63-a,0,.124],[-1.3,.21,a,.085],[-1.55,.097,.13+a,.065],[-1.69,.13-a*.4,.19+a,0]]);
  }
  // Swept mane, with fine pale edges picking up the moonlight.
  for(let i=0;i<7;i++){
    const x=.42-.116*i,y=1.59-.055*i-.009*i*i;
    stroke(neck,i%2?deep:ink,[[x+.14,y-.075,.09,0],[x-.09,y,.125,.112],[x-.35,y-.048,.117,.07],[x-.564,y-.161,.14,.044],[x-.729,y-.124,.144,0]]);
    if(i%2===0)stroke(neck,blue,[[x+.04,y+.04,.227,0],[x-.135,y+.041,.233,.012],[x-.4,y-.043,.203,0]]);
  }
  stroke(neck,blue,[[-.31,.8,.25,0],[-.115,1.18,.289,.022],[.173,1.514,.252,.02],[.385,1.585,.206,0]]);
  stroke(neck,blue,[[.30,1.26,.236,0],[.236,.98,.336,.015],[.326,.756,.374,0]]);
  stroke(chest,blue,[[-1.06,.611,.42,0],[-.892,.67,.414,.014],[-.705,.61,.467,0]]);
  stroke(chest,cool,[[-.67,.415,.446,0],[-.495,.313,.483,.045],[-.28,.254,.392,0]]);
  stroke(chest,blue,[[.282,.337,.349,0],[.488,.278,.34,.014],[.71,.227,.276,0]]);
  // A long, slightly dished profile, an ivory blaze and a closed eyelid.
  stroke(head,ink,[[-.27,.051,0,0],[-.04,-.035,0,.24,.219],[.17,-.118,0,.2,.179],[.39,-.287,0,.132,.138],[.56,-.415,0,.123,.134],[.65,-.48,0,0]]);
  stroke(head,cool,[[.387,-.32,0,0],[.551,-.429,0,.132,.143],[.664,-.49,0,.098],[.696,-.52,0,0]]);
  stroke(head,blue,[[.146,.082,.076,0],[.248,-.04,.123,.035],[.43,-.218,.115,.024],[.593,-.365,.128,0]]);
  const lid=group(head);
  stroke(lid,glint,[[.016,-.057,.228,0],[.081,-.097,.22,.015],[.17,-.082,.191,0]]);
  stroke(lid,deep,[[.008,-.047,.226,0],[.078,-.077,.229,.021],[.17,-.058,.196,0]]);
  stroke(head,deep,[[.52,-.402,.14,0],[.563,-.421,.142,.03],[.591,-.466,.138,0]]);
  stroke(head,blue,[[.34,-.418,.091,0],[.467,-.483,.13,.012],[.552,-.522,.112,0]]);
  const ears=[];
  for(const s of [-1,1]){
    const ear=group(head,-.075,.13,s*.112);ears.push(ear);
    stroke(ear,ink,[[0,-.055,0,0],[.024,.117,0,.075,.047],[.12,.305,0,0]]);
    stroke(ear,blue,[[.029,.05,.048,0],[.044,.121,.048,.014],[.1,.242,.018,0]]);
  }
  stroke(head,deep,[[-.141,.147,.082,0],[.014,.18,.118,.083],[.18,.105,.122,.051],[.261,.008,.135,0]]);
  const eye=group(head,.08,-.09,.23);
  const gaze=group(eye),pupil=group(gaze);
  const bead=new T.SphereGeometry(1,12,8);
  function detail(parent,material,x,y,z,w,h,d){
    const m=new T.Mesh(bead,material);
    m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);
  }
  detail(gaze,glint,0,0,0,.084,.052,.027);
  detail(pupil,deep,0,0,.019,.045,.05,.02);
  detail(pupil,glint,.014,.018,.038,.016,.016,.008);
  const origin=new T.Vector3();
  return {root,eye,animate(time,attention,target){
    chest.scale.y=1+Math.sin(time*1.9)*.012;
    // Aim from the resting poll, so rotating the rig never feeds back
    // into the direction on the next frame.
    root.localToWorld(origin.set(.49,1.44,0));
    const dx=target.x-origin.x,dy=target.y-origin.y,dz=target.z-origin.z;
    const yaw=Math.atan2(-dz,dx),lift=Math.atan2(dy,Math.hypot(dx,dz));
    shoulder.rotation.set(0,.33*yaw*attention,attention*(.07+.2*lift),'YXZ');
    head.rotation.set(0,.43*yaw*attention,
      -.265+.032*Math.cos(time*1.9)+attention*(.48+.69*lift),'YXZ');
    ears[0].rotation.z=-.28+.29*attention;
    ears[1].rotation.z=.07+.22*attention+.13*lift*attention;
    lid.visible=attention<.12;
    gaze.visible=!lid.visible;
    gaze.scale.y=Math.min(1,attention*2.5);
    pupil.position.set(.015+.009*yaw,.013*Math.sin(lift),0);
  }};
}
