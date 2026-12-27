import {SIZE, CENTER, BALL_RADIUS, STAGE_INTERSECTIONS, STEP, linePoint, laneLength} from './physics.js';
const TAU = Math.PI * 2;
const mint = '#58ffb8', red = '#ff5269';
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const base = document.createElement('canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let stageId, ratio, pixels;
function resize(){
    const dpr=Math.min(devicePixelRatio||1,3);
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
    pixels=Math.min(canvas.width,canvas.height);
    ratio=pixels/SIZE;
    stageId=null;
}
new ResizeObserver(resize).observe(canvas);
resize();
function line(c,a,b,color,w=2){
    c.strokeStyle=color; c.lineWidth=w;
    c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.stroke();
}
function ring(c,p,r,color,w=2){
    c.strokeStyle=color; c.lineWidth=w;
    c.beginPath(); c.arc(p.x,p.y,r,0,TAU); c.stroke();
}
function dot(c,p,r,color){
    c.fillStyle=color;
    c.beginPath(); c.arc(p.x,p.y,r,0,TAU); c.fill();
}
function glow(c,p,r,color){
    const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
    g.addColorStop(0,color+'95'); g.addColorStop(.35,color+'35'); g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(p.x-r,p.y-r,2*r,2*r);
}
function polar(i,r){return {x:500+Math.cos(i)*r,y:500+Math.sin(i)*r}}
function staticField(stage){
    stageId=stage.id;
    base.width=base.height=pixels;
    const c=base.getContext('2d');
    c.scale(ratio,ratio);
    const halo=c.createRadialGradient(500,500,20,500,500,516);
    halo.addColorStop(0,'#0b332b37'); halo.addColorStop(.8,'#0c473c32'); halo.addColorStop(1,'#06121500');
    c.fillStyle=halo; c.fillRect(0,0,SIZE,SIZE);
    for(let v=50;v<1000;v+=50){
        if(v===500)continue;
        const stroke=v%100?'#54899017':'#54899029';
        line(c,{x:26,y:v},{x:974,y:v},stroke,1.25);
        line(c,{x:v,y:26},{x:v,y:974},stroke,1.25);
    }
    c.setLineDash([6,9]);
    line(c,{x:20,y:500},{x:980,y:500},'#518479a0',2);
    line(c,{x:500,y:20},{x:500,y:980},'#518479a0',2);
    c.setLineDash([]);
    for(let i=0;i<4;i++){
        c.save();c.translate(500,500);c.rotate(i*Math.PI/2);c.translate(-500,-500);
        line(c,{x:28,y:63},{x:28,y:28},'#57827c',2.5);
        line(c,{x:28,y:28},{x:63,y:28},'#57827c',2.5);
        if(stage.shape!=='circle')for(let j=0;j<=40;j++){
            const x=100+20*j;
            line(c,{x,y:48},{x,y:j%5===0?68:57},j%5===0?'#639d90':'#33575a',2);
        }
        c.restore();
    }
    if(stage.shape==='circle'){
        ring(c,CENTER,435,'#204d45',1.5);
        for(let i=0;i<120;i++){
            const a=i*TAU/120, major=i%10===0;
            line(c,polar(a,438),polar(a,i%30===0?447:major?462:i%5?446:453),major?'#8fe9c5':'#397067',major?3.2:2.2);
        }
        for(let i=0;i<4;i++){
            const angle=i*Math.PI/2, p=polar(angle,478);
            c.textAlign='center';c.textBaseline='middle';c.font='500 27px monospace';c.fillStyle='#85bcb0';
            const x=p.x+(i===2?13:i===0?-4:0);
            c.fillStyle='#061113';c.fillRect(x-32,p.y-13,64,26);
            c.fillStyle='#99ccc1';c.fillText(['0°','270°','180°','90°'][i],x,p.y);
        }
    }
    c.lineJoin='round';
    c.shadowColor='#33ffac'; c.shadowBlur=25*ratio;
    c.strokeStyle='#43ffab70'; c.lineWidth=7;
    drawShape(c,stage.shape);
    c.shadowBlur=0; c.lineWidth=2.4; c.strokeStyle='#6affbf';
    drawShape(c,stage.shape);
    const intersections=new Map();
    for(const lane of stage.lanes) {
        c.setLineDash(lane.red?[13,9]:[]);
        line(c,lane.start,lane.end,lane.red?'#ff627b99':'#39786f',2.6);
        c.setLineDash([]);
        for(const p of [lane.start,lane.end])dot(c,p,5,lane.red?red:'#7bd2b9');
        for(const {point} of STAGE_INTERSECTIONS.get(stage.id).get(lane.id))
            intersections.set(Math.round(point.x)+'/'+Math.round(point.y),point);
    }
    for(const p of intersections.values())ring(c,p,9,'#96d7c784',2);
}
function guide(lane,now) {
    const {start,end}=lane, angle=Math.atan2(end.y-start.y,end.x-start.x);
    const phase=reduced.matches ? .45 : now%1550/1550;
    ctx.shadowBlur=18*ratio;ctx.shadowColor=mint;
    line(ctx,start,end,mint,4.2);
    ctx.shadowBlur=0;
    ring(ctx,end,10,mint,3);
    ctx.save();ctx.translate(start.x,start.y);ctx.rotate(angle);
    for(let i=0;i<3;i++){
        const x=58+i*22;
        ctx.globalAlpha=reduced.matches ? .8 : .42+.55*(1+Math.sin(TAU*phase-i*1.1))*.5;
        line(ctx,{x:x-10,y:-10},{x,y:0},mint,4);
        line(ctx,{x,y:0},{x:x-10,y:10},mint,4);
    }
    ctx.restore();
    glow(ctx,start,75,mint);
    dot(ctx,start,23,'#041310'); ring(ctx,start,26,mint,3);
    ctx.globalAlpha=1-phase;
    ring(ctx,start,27+phase*23,mint,2.4);ctx.globalAlpha=1;
    dot(ctx,start,BALL_RADIUS,'#f3fffd');
}
export function draw(field,now,frame,review=false){
    if(!pixels)return;
    if(stageId!==field.stage.id)staticField(field.stage);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const dx=(canvas.width-pixels)/2,dy=(canvas.height-pixels)/2;
    ctx.drawImage(base,dx,dy);
    ctx.setTransform(ratio,0,0,ratio,dx,dy);
    const {balls,lanes,cursor,impact,status,tick}=field;
    const selected=lanes[cursor];
    ctx.lineCap='round';
    for(let i=0;i<cursor;i++){
        const lane=lanes[i];
        const ball=balls.find(b=>b.lane===lane);
        if(ball.birth<=frame)line(ctx,lane.start,lane.end,'#5ec9aaad',2.8);
    }
    if(status==='ready' && selected)guide(selected,now);
    if(status==='clear'){
        ctx.shadowColor=mint;ctx.shadowBlur=24*ratio;
        ctx.strokeStyle='#d7fff1';ctx.lineWidth=6;drawShape(ctx,field.stage.shape);ctx.shadowBlur=0;
    }
    for(const [i,b] of balls.entries()){
        const birth=b.birth??0;
        if(frame<birth)continue;
        const phase=b.phase+(frame-tick)*STEP;
        const p=linePoint(b.lane,phase),color=b.red?red:'#aaeaff';
        const involved=impact && (i===impact.i||i===impact.j);
        if(impact&&!involved)ctx.globalAlpha=.42;
        const span=Math.min(90, (frame-birth)*STEP, phase%laneLength(b.lane));
        if(span>0.5) {
            const tail=linePoint(b.lane,phase-span);
            const g=ctx.createLinearGradient(tail.x,tail.y,p.x,p.y);
            g.addColorStop(0,color+'00');g.addColorStop(1,color+'a0');
            line(ctx,tail,p,g,10);
        }
        glow(ctx,p,55,color);
        dot(ctx,p,BALL_RADIUS,b.red?red:'#f5fffe');
        if(b.red)ring(ctx,p,11,'#ff96a4',2);
        if(involved) ring(ctx,p,23,'#ffb5bc',2.5);
        ctx.globalAlpha=1;
    }
    if(impact&&!review){
        const p=impact.at;
        for(let i=0;i<4;i++){
            const a=i*Math.PI/2;ctx.beginPath();ctx.arc(p.x,p.y,59,a+.22,a+1.35);
            ctx.strokeStyle=red;ctx.lineWidth=4;ctx.stroke();
        }
    }
}
function drawShape(ctx, shape) {
    ctx.beginPath();
    if (shape === "circle") {
        ctx.arc(500, 500, 410, 0, Math.PI * 2);
    } else {
        const points = shape === "square" ? [
            {
                x: 100,
                y: 100
            },
            {
                x: 900,
                y: 100
            },
            {
                x: 900,
                y: 900
            },
            {
                x: 100,
                y: 900
            }
        ] : [
            {
                x: 500,
                y: 70
            },
            {
                x: 855,
                y: 275
            },
            {
                x: 855,
                y: 725
            },
            {
                x: 500,
                y: 930
            },
            {
                x: 145,
                y: 725
            },
            {
                x: 145,
                y: 275
            }
        ];
        ctx.moveTo(points[0].x, points[0].y);
        points.slice(1).forEach((point)=>ctx.lineTo(point.x, point.y));
        ctx.closePath();
    }
    ctx.stroke();
}
