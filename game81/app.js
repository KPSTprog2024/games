'use strict';
const $=id=>document.getElementById(id);
const storage='game81-v1';
const state={seen:{},grades:{},stars:{},sessions:{},last:null,guide:true,sound:true,full:false,auto:true,rate:5};
let data=[],mode=null,session,timer,toastTimer,ctx;
try{Object.assign(state,JSON.parse(localStorage.getItem(storage)))}catch{}
function save(){
 try{localStorage.setItem(storage,JSON.stringify(state))}
 catch{notify('このブラウザでは記録を保存できません')}
}
function notify(t){
 clearTimeout(toastTimer);$('toast').textContent=t;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,1600)
}
function unlock(){
 if(!state.sound)return;
 try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch{}
}
function clickWood(light=false){
 if(!state.sound||!ctx)return;
 const t=ctx.currentTime;
 for(const [f,v] of [[630,.13],[1380,.07],[3090,.045],[4200,.024]]){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=f*(light?1.38:1);g.gain.setValueAtTime(v*(light?.36:1),t);
  g.gain.exponentialRampToValueAtTime(.0001,t+(light?.042:.103));
  o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.11);
 }
}
const label={one:'一手詰',three:'三手詰',mix:'混合',review:'復習'};
const course=id=>id<100?'one':'three';
const marked=id=>!!state.stars[id] || state.grades[id]==='again';
const pool=m=>data.map((_,i)=>i).filter(i=>m==='mix'||m===course(i)||(m==='review'&&marked(i)));
function deck(ids){
 const a=[...ids];
 for(let j=a.length-1;j>0;j--){
  const k=Math.floor(Math.random()*(j+1));[a[k],a[j]]=[a[j],a[k]];
 }
 return a
}
function home(){
 stop();release();mode=null;$('play').hidden=true;$('top').hidden=false;
 if(!data.length)return;
 $('list').innerHTML=['one','three'].map(m=>{
  const a=pool(m),viewed=a.filter(i=>state.seen[i]).length;
  return `<button class="course ${m}" id="${m}">
   <span class="emblem"><svg viewBox="-67 -67 134 134">${koma(m==='one'?'金':'角',0,0,.95,m==='one'?-9:9)}</svg></span>
   <span class="details"><span class="row"><b>${label[m]}</b><span>100問</span></span>
   <span class="track"><span style="width:${viewed}%"></span></span>
   <span class="stats"><span>閲覧 ${viewed}</span><span>わかった ${a.filter(i=>state.grades[i]==='ok').length}</span><span>復習 ${a.filter(marked).length}</span></span></span>${icon('next')}</button>`
 }).join('');
 for(const m of ['one','three','mix','review'])$(m).onclick=()=>start(m);
 const num=pool('review').length;
 $('count').textContent=num+'問';
 const m=state.last,s=state.sessions[m];
 $('resume').hidden=!s||(m==='review'&&!num);
 if(s)$('resume').innerHTML=icon('play')+'続きから　<small>'+label[m]+'・'+(s.index+1)+' / '+s.ids.length+'</small>';
 window.scrollTo(0,0)
}
function start(m,fresh=false){
 if(!data.length)return;
 unlock();stop();release();
 const list=pool(m);
 if(!list.length){
  show('復習リスト','<p>問題の☆を押すか、解答で「もう一度」を選ぶと、ここに集まります。</p>');return;
 }
 mode=state.last=m;
 session=state.sessions[m];
 if(fresh||!session)session=state.sessions[m]={ids:deck(list),index:0,step:0};
 else if(m==='review'){
  const prev=session.ids[session.index],keep=session.ids.filter(marked);
  session.ids=keep.concat(deck(list.filter(i=>!keep.includes(i))));
  session.index=Math.max(0,session.ids.indexOf(prev));
  if(!marked(prev))session.step=0;
 }
 $('top').hidden=true;$('play').hidden=false;
 window.scrollTo(0,0);render()
}
const current=()=>session.ids[session.index];
function render(){
 const id=current(),p=data[id],s=session.step,len=p.line.length,end=s===len;
 state.seen[id]=true;save();
 $('title').innerHTML=label[course(id)]+'<small>第 '+String(id%100+1).padStart(3,'0')+' 問</small>';
 $('progress').textContent=(session.index+1)+' / '+session.ids.length;
 $('fill').style.width=(session.index+1)*100/session.ids.length+'%';
 $('star').classList.toggle('on',marked(id));$('star').setAttribute('aria-pressed',marked(id));
 $('star').setAttribute('aria-label',marked(id)?'復習から外す':'復習に追加');
 paint(p,s);
 const line=p.notation.slice(0,s).map((v,i)=>`<span class="${i===s-1?'latest':''}">${v}</span>`).join('');
 const grade=state.grades[id];
 $('info').innerHTML=!s?`<h2>${len===1?'一':'三'}手で詰ませよう</h2><div class="question">先手の番です。頭の中で指してみましょう。</div>`:
 `<div id="line">${line}${end?'<button id="replay" aria-label="もう一度再生">'+icon('repeat')+'</button>':''}</div>`+
 (end?`<div class="tags">詰み　${p.tags.map(t=>'#'+t).join(' ')}</div>
 <p>${p.why}</p>${p.mistake?'<p class="miss">× '+p.mistake+'</p>':''}
 <div class="rate"><button id="ok" class="${grade==='ok'?'on':''}">${icon('check')}わかった</button><button id="again" class="${grade==='again'?'on':''}">${icon('repeat')}もう一度</button></div>`:
 `<p>${s===1?'初手の王手。相手はどう応じる？':'相手の応手。あと一手で詰みです。'}</p>`);
 if(end){
  $('replay').onclick=()=>{stop();session.step=0;render();timer=setTimeout(()=>playMove(true),480)};
  for(const g of ['ok','again'])$(g).onclick=()=>{
   state.grades[id]=state.grades[id]===g?null:g;
   render();
   notify(state.grades[id]?(g==='again'?'復習に追加しました':'わかった！'):'評価を取り消しました')
  }
 }
 $('prev').innerHTML=icon('back')+(s?(state.auto?'問題に戻る':'一手戻る'):'前の問題');
 $('prev').disabled=!session.index&&!s;
 $('next').innerHTML=(!s?(state.auto||len===1?'答えを見る':'初手を見る'):end?(session.index===session.ids.length-1?'一巡を終える':'次の問題'):timer?'詰みまで進む':'次の一手')+icon('next')
}
function stop(){clearTimeout(timer);timer=null}
function playMove(auto){
 stop();session.step++;
 if(auto&&session.step<data[current()].line.length)timer=setTimeout(()=>playMove(true),760);
 clickWood();render()
}
function navigate(dir,fast=false){
 if(!mode||$('modal').open)return;
 unlock();const {index,step,ids}=session,len=data[current()].line.length;
 const running=!!timer;stop();
 if(!fast && dir===1 && step<len){
  if(running){session.step=len;clickWood();render()}else playMove(state.auto);
  return
 }
 if(dir<0 && step>0 && !fast)session.step=state.auto?0:step-1;
 else if(index+dir<0){session.step=0;if(fast)release()}
 else if(index+dir===ids.length){
  release();
  if(fast)return;
  show('一巡しました',`<p>${label[mode]}の${ids.length}問を見終えました。復習に入っているのは${ids.filter(marked).length}問です。</p><button class="primary" id="new">並べ替えてもう一巡</button><button class="secondary" id="exit">トップへ戻る</button>`);
  $('exit').onclick=()=>{$('modal').close();home()};
  $('new').onclick=()=>{$('modal').close();if(!pool(mode).length)home();else start(mode,true)};
  return
 }else{session.index+=dir;session.step=0}
 clickWood(true);render()
}
function show(title,body){
 release();if(timer){stop();if(mode)render()}
 $('modalTitle').textContent=title;$('content').innerHTML=body;
 $('modal').showModal()
}
$('close').onclick=()=>$('modal').close();
$('home').onclick=$('back').onclick=home;
$('resume').onclick=()=>start(state.last);
$('audio').onclick=()=>{state.sound=!state.sound;unlock();clickWood();audioUI();save()};
function audioUI(){
 $('audio').innerHTML=icon(state.sound?'sound':'mute');
 $('audio').setAttribute('aria-pressed',state.sound)
}
$('star').onclick=()=>{
 const id=current(),was=marked(id);
 state.stars[id]=!was;
 if(state.grades[id]==='again')state.grades[id]=null;
 render();notify(was?'復習から外しました':'復習に追加しました')
};
$('full').onclick=()=>{state.full=!state.full;save();paint(data[current()],session.step)};
$('shuffle').onclick=()=>{
 show('出題順を変える','<p>このコースを並べ替えて最初から始めます。これまでの閲覧・評価・復習の記録は残ります。</p><button class="primary" id="mixNow">シャッフルする</button>');
 $('mixNow').onclick=()=>{$('modal').close();start(mode,true)}
};
$('help').onclick=()=>show('遊び方',`<p>盤面の右半分をタップすると解答、もう一度で次の問題へ。左半分で問題図、さらに左で前の問題へ戻れます。長押しで問題を連続して送れます。</p>
<p>駒は動かさず、王手を続けて詰ませる手を考えます。上向きの駒があなたの駒です。三手詰は「王手 → 相手の応手 → 詰み」の順です。</p>
<p>黄色は着手したマス、薄赤は詰みで玉が逃げられないマス。緑の矢印は駒の移動、青は最後の駒を支える利きです。</p>
<p>「打」は持ち駒を打つ手、括弧内は移動元です。成駒の全・圭・杏・とはそれぞれ成銀・成桂・成香・と金を表します。</p>
<p>☆と「もう一度」は復習に入ります。「わかった」で再評価しても、手動の★は残ります。コースごとに順番と位置をこのブラウザに保存します。</p>
<p>PCでは ← → キー、スペース、Enter も使えます。</p>`);
$('settings').onclick=()=>{
 const rows=[
  ['auto','三手詰の解答',['自動再生','一手ずつ']],
  ['full','盤面',['全体表示','自動拡大']],
  ['guide','矢印と逃げ道',['表示','非表示']],
  ['rate','長押し速度',[1,3,5,8,12]]
 ];
 show('設定',rows.map(([k,t,opts])=>`<label class="row">${t}<select id="opt-${k}">${opts.map((v,i)=>`<option ${(k==='rate'?v:!i)===state[k]?'selected':''}>${v}${k==='rate'?' 問 / 秒':''}</option>`).join('')}</select></label>`).join('')+'<button id="done" class="primary">完了</button>');
 for(const [k,,opts] of rows)$('opt-'+k).onchange=e=>{
  const i=e.target.selectedIndex;
  state[k]=k==='rate'?opts[i]:!i;save();if(mode)render()
 };
 $('done').onclick=()=>$('modal').close()
};
let press=null,hold,repeat;
function release(){
 clearTimeout(hold);clearInterval(repeat);press=null
}
for(const area of [$('surface'),$('nav')]){
 area.addEventListener('contextmenu',e=>e.preventDefault());
 area.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||area===$('surface')&&e.target.closest('button'))return;
  const btn=e.target.closest('button');
  if(btn?.disabled)return;
  const dir=btn?(btn.id==='prev'?-1:1):(e.clientX<innerWidth/2?-1:1);
  release();unlock();area.setPointerCapture(e.pointerId);
  press={x:e.clientX,y:e.clientY,dir};
  hold=setTimeout(()=>{
   press.fast=true;
   repeat=setInterval(()=>navigate(dir,true),1000/state.rate);
   navigate(dir,true)
  },450)
 };
 area.onpointermove=e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>18)release()};
 area.onpointercancel=release;
 area.onpointerup=e=>{
  if(!press||!e.isPrimary)return;
  const {dir,fast}=press;release();if(!fast)navigate(dir)
 }
}
$('prev').onclick=e=>{if(e.detail===0)navigate(-1)};
$('next').onclick=e=>{if(e.detail===0)navigate(1)};
window.onblur=release;
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
document.addEventListener('keydown',e=>{
 if(!mode||$('modal').open||e.metaKey||e.altKey||e.ctrlKey)return;
 if(e.key==='Escape'){home();return}
 if(['Enter',' '].includes(e.key)&&document.activeElement.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return;
 if(['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key)){
  e.preventDefault();navigate(e.key==='ArrowLeft'?-1:1,e.repeat)
 }
});
audioUI();
fetch('problems.json').then(r=>r.json()).then(d=>{
 if(d.length!==200)throw Error('問題数');
 data=d;home()
}).catch(()=>{$('list').innerHTML='<button class="course" onclick="location.reload()">問題を再読み込み</button>'});
