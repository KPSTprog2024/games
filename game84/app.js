import {board,legal,required,guide} from './logic.js';
import {course,classic,chapters} from './stages.js';

const $=s=>document.querySelector(s);
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const storeKey='hitofude84.v1';
const oldChapters=['小さな盤面','穴のある盤面','大きな盤面','曲がりくねった道','少ない手がかり','近くて遠いゴール','迷い道','最後の関門'];
const diagrams=['M4 5h16v14H4v-7h9','M4 19V5h16v7H11v7h9','M20 19h-9V5H4v14','M4 5v14h5v-7h6V5h5v14','M4 19V5h16v14h-8v-7','M4 5h8v7H4v7h8v-7h8V5','M4 5v7h8v7h8V5h-8','M12 12h8v7H4V5h16'];
const ideas=[
  '「1」から指でなぞってみよう。',
  'すみのマスには、入る道と出る道が何本あるかな？',
  'ゴールから一歩ずつ、最後に通る道を探してみよう。',
  '橋を渡ると戻れないよ。先にどこを通ればいいかな？',
  '残ったマスは、まだ全部つながっているかな？',
  '点線を渡れる場所は二つ。戻るとゴール側へ行けないので、最初の部屋を全部通ってから渡ろう。',
  'まだ順番の来ていない数字を、壁だと思ってみよう。',
  'これまでのコツを組み合わせよう。最初に決められるのはどの道かな？'
];
const modes=[course,classic],grid=$('#board'),drawer=$('#drawer'),rules=$('#rules'),media=matchMedia('(max-width:800px)');
let state={mode:0,at:[0,0],paths:{},won:{}};
try{
  const s=JSON.parse(localStorage.getItem(storeKey));
  if(s && modes[s.mode] && s.at?.length===2 && s.at.every((k,i)=>Number.isInteger(k)&&modes[i][k]) && s.won && s.paths)state=s;
}catch{}
let mode,k,stage,b,path,group,lesson,advice,drag;
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(state))}catch{}};
const key=(index=k)=>mode+'-'+index;
const complete=()=>path.length===b.n;
const titles=()=>mode?oldChapters:chapters;
function navigate(index,version=mode){
  if(!modes[version]?.[index])return;
  drag=null;
  state.mode=mode=version;
  state.at[mode]=k=index;
  group=Math.floor(index/6);
  stage=modes[mode][k];
  b=board(stage[1]);
  path=[];
  for(const i of state.paths[key()]||[]){
    if(!legal(b,path,i))break;
    path.push(i);
  }
  lesson=false;advice=null;
  $('#chapter').textContent=(mode?'旧版　':'第'+(group+1)+'章　')+titles()[group];
  $('#title').innerHTML='<span>'+pad(index+1)+'</span>'+stage[0];
  $('#prev').disabled=k===0;
  $('#next').disabled=k===47;
  $('#rule').textContent=stage[5]&&group===5?'白、青、白、青。色は一歩ごとに変わるよ。':'1から数字の順に、全マスを一度ずつ。';
  grid.style.setProperty('--w',b.w);
  grid.style.setProperty('--h',b.h);
  $('#ink').setAttribute('viewBox','0 0 '+b.w*100+' '+b.h*100);
  const boundary=stage[5]?(stage[5][0]==='L'?stage[5][1]:b.w-stage[5][1]):-1;
  $('#squares').innerHTML=Array.from(b.cells,(v,i)=>{
    const c=i%b.w,r=Math.floor(i/b.w);
    let cls=v==='#'?' wall':stage[5] && (r+c)%2?' blue':'';
    if(c+1===boundary)cls+=' divide';
    return '<div class="cell'+cls+'">'+(v==='.'?'<i class="dot"></i>':'')+'</div>';
  }).join('');
  $('#numbers').innerHTML=b.stops.slice(1).map((i,j)=>'<div class="badge" style="grid-area:'+(1+Math.floor(i/b.w))+'/'+(1+i%b.w)+'"><span>'+(j+1)+'</span></div>').join('');
  render();list();save();
}
function list(){
  const total=modes[mode].filter((_,i)=>state.won[key(i)]).length;
  $('#score').innerHTML=icon('tick')+total+' / 48';
  $('#score').setAttribute('aria-label',total+'面クリア、全48面');
  $('#modes').querySelectorAll('button').forEach((a,i)=>a.setAttribute('aria-pressed',mode===i));
  $('#groups').innerHTML=titles().map((name,j)=>{
    const first=j*6,sub=modes[mode].slice(first,first+6),hits=sub.filter((_,i)=>state.won[key(first+i)]).length;
    const levels=sub.map(([title],i)=>{
      const n=first+i,won=state.won[key(n)];
      return '<button data-index="'+n+'" aria-label="'+(n+1)+'面 '+title+(won?' クリア済み':'')+'" title="'+title+'" aria-current="'+(n===k)+'" class="'+(won?'won':'')+'">'+pad(n+1)+(won?icon('tick'):'')+'</button>';
    }).join('');
    return '<div class="group"><button data-group="'+j+'" aria-expanded="'+(group===j)+'" class="'+(Math.floor(k/6)===j?'active':'')+'"><svg viewBox="0 0 24 24"><path d="'+diagrams[j]+'"/><circle cx="'+(j===2?20:j===7?12:4)+'" cy="'+([1,2,4].includes(j)?19:j===7?12:5)+'" r="2" fill="currentColor"/></svg>'+name+'<small>'+hits+' / 6</small>'+icon('right')+'</button>'+(group===j?'<div class="levels">'+levels+'</div>':'')+'</div>';
  }).join('');
}
function locatePanel(){
  if(!media.matches)drawer.close();
  $(media.matches?'#drawer':'#rail').append($('#catalog'));
}
media.addEventListener('change',locatePanel);
$('#map').onclick=()=>{group=Math.floor(k/6);list();drawer.showModal();drawer.querySelector('[aria-current=true]').scrollIntoView({block:'nearest'})};
$('#help').onclick=()=>rules.showModal();
for(const modal of [rules,drawer]){
  modal.querySelector('.close')?.addEventListener('click',()=>modal.close());
  modal.onclick=e=>{
    if(e.target===modal){
      const r=modal.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
    }
  };
}
$('#catalog .close').onclick=()=>drawer.close();
$('#rules .primary').onclick=()=>rules.close();
$('#modes').querySelectorAll('button').forEach((el,i)=>el.onclick=()=>navigate(state.at[i],i));
$('#groups').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.hasAttribute('data-group')){
    const j=Number(btn.dataset.group);
    group=group===j?-1:j;
    list();
    $('#groups [data-group="'+j+'"]').focus({preventScroll:true});
    if(drawer.open)$('#groups .levels')?.scrollIntoView({block:'nearest'});
  }else{
    drawer.close();navigate(+btn.dataset.index);grid.focus({preventScroll:true});
  }
};
$('#prev').onclick=()=>navigate(k-1);
$('#next').onclick=()=>navigate(k+1);
function advance(){
  if(k<47)navigate(k+1);
  else{
    const remaining=modes[mode].findIndex((_,i)=>!state.won[key(i)]);
    if(remaining>=0)navigate(remaining);
    else navigate(0,1-mode);
  }
  grid.focus({preventScroll:true});
}
$('#advance').onclick=advance;
function reset(){lesson=false;change([])}
function back(){if(path.length&&!complete())change(path.slice(0,-1))}
$('#resetBtn').onclick=reset;
$('#again').onclick=reset;
$('#back').onclick=back;
$('#think').onclick=()=>{lesson=!lesson;advice=null;render()};
$('#guide').onclick=()=>{
  lesson=false;advice=guide(b,path);render();
};
function change(next){
  path=next;advice=null;
  state.paths[key()]=path;
  if(complete()){
    state.won[key()]=true;drag=null;list();
  }
  save();render();
}
const coords=i=>[50+i%b.w*100,50+Math.floor(i/b.w)*100];
function render(){
  const n=path.length,head=path.at(-1),next=required(b,path),end=complete();
  grid.classList.toggle('plain',Boolean(stage[5])&&group===7&&!lesson&&!end);
  const marks=advice?.marks??(lesson&&stage[2]?stage[2].split(' ').map(s=>Number(s[0])*b.w+Number(s[1])):[]);
  Array.from($('#squares').children).forEach((cell,i)=>{
    cell.classList.toggle('paint',path.includes(i));
    cell.classList.toggle('mark',!end&&(marks.includes(i)||i===advice?.to));
    cell.classList.toggle('suggest',i===advice?.to);
  });
  $('#numbers').querySelectorAll('span').forEach((node,j)=>{
    node.className=(j===0?'start':j+1===b.max?'goal':'')+(j+1<next?' passed':'')+(!end&&(head??b.first)===b.stops[j+1]?' here':'');
  });
  $('#stroke').setAttribute('points',path.map(i=>coords(i).join(',')).join(' '));
  $('#tip').style.display=!n||b.num[head]?'none':'';
  if(n){const [x,y]=coords(head);$('#tip').setAttribute('cx',x);$('#tip').setAttribute('cy',y)}
  $('#steps').innerHTML='<b>'+n+'</b> / '+b.n+' マス';
  $('#meter i').style.width=(100*n/b.n)+'%';
  $('#target').className=next===b.max?'end':'';
  $('#target').innerHTML=end?'<b>クリア！</b>':!n?'スタート <b>1</b>':next===b.max&&n<b.n-1?'ゴールまで <b>'+(b.n-n)+'</b> マス':'次は <b>'+next+'</b>';
  $('#back').disabled=$('#resetBtn').disabled=!n;
  $('#think').setAttribute('aria-pressed',lesson);
  $('#play').hidden=end;$('#done').hidden=!end;
  if(end){
    const all=modes[mode].every((_,i)=>state.won[key(i)]);
    $('#learned').textContent=(all?'全48面クリア！ ':k%6===5&&Array.from({length:6},(_,i)=>state.won[key(k-i)]).every(Boolean)?'この章をクリア！ ':'')+(stage[4]||'すべてのマスが一本の線でつながったよ。');
    $('#advance').innerHTML=(k<47?k%6===5?'次の章へ':'次のステージへ':all?mode?'本編へ':'旧版に挑戦':'未クリアの面へ')+icon('right');
    return;
  }
  let message=!n?'「1」から指でなぞってみよう。':n===b.n-1?'最後の数字に進もう。':'指を離しても、線の先から続けられるよ。';
  if(!mode&&(!n||group===5)&&n<b.n-1)message=ideas[group];
  if(lesson)message=stage[3]||'スタートとゴール以外で、となりが二つしかないマスを探そう。そこは両方の道を使うよ。';
  if(advice?.to!=null)message=n?'黄色い枠のマスへ、一歩進んでみよう。':'黄色い枠の「1」から始めよう。';
  if(advice?.why){
    message=advice.why;
    if(stage[5] && advice.back){
      const [side,width]=stage[5];
      const startRoom=i=>side==='L'?i%b.w<width:i%b.w>=b.w-width;
      const size=b.open.filter(startRoom).length;
      if(advice.back<size && !startRoom(path[advice.back]))message='まだ最初の部屋に空きがあるよ。全部通ってから点線を渡ろう。';
    }
  }
  const note=$('#note');
  note.className=lesson||advice?'lit':'';
  note.textContent=message;
  if(advice?.back){
    const button=document.createElement('button');
    const count=advice.back;
    button.className='primary';
    button.textContent=(n-count)+'手戻してヒントを見る';
    button.onclick=()=>{change(path.slice(0,count));$('#guide').click()};
    note.append(button);
  }
}
function warn(why){
  $('#note').className='lit';
  $('#note').textContent=why;
}
function step(i){
  if(complete()||i===path.at(-1))return;
  if(i===path.at(-2)){back();return}
  if(legal(b,path,i)){change([...path,i]);return}
  if(!path.length)return warn('緑の「1」から始めよう。');
  if(!b.adj[path.at(-1)].includes(i))return warn('線の先から、上下左右のとなりへ進もう。');
  if(path.includes(i))return warn('同じマスは二度通れないよ。来た道を一歩ずつ戻ってみよう。');
  if(b.num[i]!==required(b,path))return warn('次の数字は「'+required(b,path)+'」だよ。');
  warn('ゴールは最後。ほかにあと'+(b.n-path.length-1)+'マス残っているよ。');
}
function point(e,moving){
  const box=grid.getBoundingClientRect(),x=(e.clientX-box.left)*b.w/box.width,y=(e.clientY-box.top)*b.h/box.height;
  if(x<0||x>=b.w||y<0||y>=b.h)return;
  const c=Math.floor(x),r=Math.floor(y),i=r*b.w+c;
  if(moving&&(Math.abs(x-c-.5)>.41||Math.abs(y-r-.5)>.41))return;
  if(i===drag.last)return;
  drag.last=i;
  const head=path.at(-1);
  if(!moving||head===undefined||head===i){step(i);return}
  const sameRow=r===Math.floor(head/b.w);
  if(!sameRow&&c!==head%b.w)return;
  const by=Math.sign(i-head)*(sameRow?1:b.w);
  for(let j=head+by;j!==i+by;j+=by){
    step(j);
    if(path.at(-1)!==j||complete())break;
  }
}
grid.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||complete())return;
  e.preventDefault();
  grid.focus({preventScroll:true});
  drag={id:e.pointerId};
  grid.setPointerCapture(e.pointerId);
  point(e,false);
};
grid.onpointermove=e=>{if(drag?.id===e.pointerId)point(e,true)};
grid.onpointerup=grid.onpointercancel=grid.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
grid.oncontextmenu=e=>e.preventDefault();
document.addEventListener('keydown',e=>{
  if(drawer.open||rules.open||e.metaKey||e.altKey||e.ctrlKey)return;
  if((e.key==='Enter'||e.key===' ')&&e.target.closest('button'))return;
  const dir={ArrowRight:1,ArrowLeft:-1,ArrowUp:-b.w,ArrowDown:b.w}[e.key];
  if(dir!==undefined){
    e.preventDefault();if(complete())return;
    grid.focus({preventScroll:true});
    if(!path.length)step(b.first);
    const i=path.at(-1)+dir;
    if(b.adj[path.at(-1)].includes(i))step(i);
  }else if(e.key==='Escape'){reset()}
  else if(e.key==='Backspace'){e.preventDefault();back()}
  else if(e.key==='Enter'||e.key===' '){
    e.preventDefault();
    if(!e.repeat){if(complete())advance();else if(!path.length)step(b.first)}
  }
});
locatePanel();
navigate(state.at[state.mode],state.mode);
