// USI squares stay in the same position throughout the entire answer.
const glyph={K:'玉',R:'飛',B:'角',G:'金',S:'銀',N:'桂',L:'香',P:'歩',
 '+R':'龍','+B':'馬','+S':'全','+N':'圭','+L':'杏','+P':'と'};
const ranks='abcdefghi';
const coord=s=>[9-Number(s[0]),ranks.indexOf(s[1])];
const key=(x,y)=>(9-x)+ranks[y];
function position(p,step){
 const [rows,,stock]=p.sfen.split(' '), board={}, hand=[];
 rows.split('/').forEach((row,y)=>{
  let x=0;
  for(const v of row.match(/\+?[a-zA-Z]|\d/g)){
   if(Number(v))x+=Number(v);else board[key(x++,y)]=v;
  }
 });
 for(const [,n,t] of stock.matchAll(/(\d*)([A-Z])/g))for(let j=0;j<(Number(n)||1);j++)hand.push(t);
 const points=Object.keys(board).concat(p.line.map(m=>m.slice(2,4))).map(coord);
 p.line.slice(0,step).forEach((m,i)=>{
  const from=m.slice(0,2),to=m.slice(2,4),drop=m[1]==='*';
  const v=drop?m[0]:board[from];
  if(i%2===0){
   if(drop)hand.splice(hand.indexOf(v),1);
   if(board[to])hand.push(board[to].slice(-1).toUpperCase());
  }
  delete board[from];board[to]=(m[4]?'+' : '')+v;
 });
 return {board,hand,points};
}
function paint(p,step){
 const {board,hand,points}=position(p,step);
 const full=state.full, aids=step>0 && state.guide,final=step===p.line.length;
 const min=[0,1].map(i=>Math.min(...points.map(t=>t[i])));
 const max=[0,1].map(i=>Math.max(...points.map(t=>t[i])));
 const n=full?9:Math.min(9,Math.max(5,...max.map((v,i)=>v-min[i]+3)));
 const [left,top]=min.map((v,i)=>Math.min(9-n,Math.max(0,Math.floor((v+max[i]-n+1)/2))));
 const size=n*100, span=size+56, last=p.line[step-1], dest=last?.slice(2,4);
 const [kx,ky]=coord(Object.keys(board).find(k=>board[k]==='k'));
 const center=s=>coord(s).map((v,i)=>50+100*(v-(i?top:left)));
 const grid=[],labels=[],highlights=[],men=[],arrows=[],description=[];
 const red='#cd4926';
 for(let i=0;i<n;i++){
  labels.push(`<text x="${50+i*100}" y="-13">${9-left-i}</text><text x="${size+23}" y="${60+i*100}">${'一二三四五六七八九'[i+top]}</text>`);
  if(i)grid.push(`M${i*100} 0v${size}M0 ${i*100}h${size}`);
  for(let j=0;j<n;j++){
   const x=i*100,y=j*100,s=key(i+left,j+top),v=board[s];
   if(s===dest)highlights.push(`<rect x="${x}" y="${y}" width="100" height="100" fill="#ffdc42"/>`);
   else if(aids && final && Math.max(Math.abs(i+left-kx),Math.abs(j+top-ky))===1)
    highlights.push(`<rect x="${x}" y="${y}" width="100" height="100" fill="${red}" opacity=".22"/>`);
   if(v){
    const enemy=v===v.toLowerCase(),t=glyph[v.toUpperCase()];
    men.push(koma(t,x+50,y+50,.95,enemy?180:0,v.startsWith('+')));
    description.push((enemy?'玉方':'攻方')+s[0]+'一二三四五六七八九'[j+top]+t);
   }
  }
 }
 function arrow(a,b,color,offset=0){
  const [x,y]=center(a),[X,Y]=center(b),d=Math.hypot(X-x,Y-y);
  const start=board[a]?29:3;
  arrows.push(`<g transform="translate(${x} ${y}) rotate(${Math.atan2(Y-y,X-x)*180/Math.PI}) translate(0 ${offset})" fill="${color}" stroke="#fff9de" stroke-width="2" stroke-linejoin="round"><path d="M${start} -4H${d-47}V-13L${d-25} 0 ${d-47} 13V4H${start}Z"/></g>`);
 }
 const from=last?.slice(0,2);
 let overlap=false;
 if(aids && final && last[1]!=='*' && p.support.length){
  const [a,b]=center(from),[x,y]=center(dest),[u,v]=center(p.support[0]);
  overlap=(a-x)*(v-y)===(b-y)*(u-x) && (a-x)*(u-x)+(b-y)*(v-y)>0;
 }
 if(aids && last[1]!=='*')arrow(from,dest,'#187347',overlap?-10:0);
 if(aids && final)p.support.forEach(s=>arrow(s,dest,'#235b9e',overlap?10:0));
 $('board').innerHTML=`<svg viewBox="-10 -42 ${span} ${span}" role="img" aria-label="${description.join('、')}">
 <defs><linearGradient id="maple" x2="1" y2=".25"><stop stop-color="#ebbf7e"/><stop offset=".5" stop-color="#f7d698"/><stop offset="1" stop-color="#e7b573"/></linearGradient></defs>
 <rect width="${size}" height="${size}" fill="url(#maple)" stroke="#a26930" stroke-width="10"/>
 <rect width="${size}" height="${size}" fill="url(#grain)" opacity=".54"/>
 ${highlights.join('')}
 <path d="M0 0H${size}V${size}H0Z${grid.join('')}" stroke="#50391f" stroke-width="1.95" fill="none"/>
 <g fill="#4e5144" text-anchor="middle" font-size="29">${labels.join('')}</g>
 ${men.join('')}${arrows.join('')}</svg>`;
 $('hand').textContent=hand.map(t=>glyph[t]).join('　')||'なし';
 $('full').innerHTML=icon('expand')+(full?'自動拡大':'全体表示');
}
