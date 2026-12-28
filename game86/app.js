import {competitionRanks,judgeRound} from './gameLogic.js';
import {defaults,valid,create,restore,available,symbols,move} from './engine.js';

const $=s=>document.querySelector(s),panel=$('#screen'),deck=$('#deck'),modal=$('#modal');
const settingsKey='low-one.settings.v1',gameKey='low-one.game.v1';
const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
let warned=false;
function store(key,value){
  try{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key)}
  catch{if(!warned){warned=true;notice('この端末では途中保存ができません')}}
}
let settings={...defaults,...read(settingsKey)};
for(const [k,min,max] of [['playerCount',3,10],['maxNumber',1,99],['rounds',3,99]]){
  if(!Number.isInteger(settings[k])||settings[k]<min||settings[k]>max)settings[k]=defaults[k];
}
let game=restore(read(gameKey)),selected=null,timer,count=3,noticeTimer,ctx;
if(game)settings={...defaults,...game.settings};
const color=['#ff8156','#75e5ff','#ffe36d','#c7a2ff','#5df3b2','#ffb75a','#ff8dbb','#66f3e6','#cbf66f','#f29bff'];
const ink=['#af2b08','#0c5378','#844606','#613ba0','#126144','#873911','#942845','#0e6167','#406b09','#71337d'];
const tint=i=>settings.theme==='light'?ink[i]:color[i];
const icon=id=>'<svg class="line" aria-hidden="true"><use href="#'+id+'"/></svg>';
const button=(a,label,cls='',attr='')=>'<button type="button" class="'+cls+'" data-a="'+a+'" '+attr+'>'+label+'</button>';
const pad=n=>String(n).padStart(2,'0');
const stars=s=>'<b class="pixel title">'+s+'</b>';
function notice(msg){
  clearTimeout(noticeTimer);$('#note').textContent=msg;
  noticeTimer=setTimeout(()=>$('#note').textContent='',2000);
}
// Short electronic switch and result sounds, synthesized locally on interaction.
function beep(hz=480,length=.065,end=hz){
  if(!settings.sound)return;
  try{
    ctx??=new AudioContext();
    if(ctx.state==='suspended')ctx.resume();
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
    osc.type='square';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+length);
    gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+length);
  }catch{}
}
const sprites={
  playerCount:['...111....11..','..11111..1111.','..11111..1111.','..11111..1111.','...111....11..','..............','.1111111.1111.','111111111.1111','111111111.1111','111111111.1111','11.111.11.1.11'],
  maxNumber:['....111111....','...1......1...','..1...11...1..','.1...111....1.','.1....11....1.','.1....11....1.','.1....11....1.','.1...1111...1.','..1........1..','...1......1...','....111111....'],
  rounds:['.11111111111..','.1..11..11..1.','.1..11..11..1.','.111..11..111.','.111..11..111.','.1..11..11..1.','.1..11..11..1.','.111111111111.','.1............','.1............','.1............'],
  memoryMode:['...1..1..1....','..1111111111..','..1........1..','111.111111.111','..1.111111.1..','111.111111.111','..1.111111.1..','111.111111.111','..1........1..','..1111111111..','...1..1..1....']
};
function sprite(key){
  let d='';
  sprites[key].forEach((row,y)=>[...row].forEach((p,x)=>{if(p==='1')d+='M'+x+' '+y+'h1v1h-1z'}));
  return '<svg class="sprite" viewBox="0 0 14 11" aria-hidden="true"><path d="'+d+'"/></svg>';
}
function header(text){
  const sound=settings.sound?'volume':'mute',theme=settings.theme==='light'?'moon':'sun';
  return '<header>'+button('sound',icon(sound),'utility','aria-label="効果音" aria-pressed="'+!!settings.sound+'"')+
    stars(text)+button('theme',icon(theme),'utility','aria-label="'+(theme==='sun'?'ライト':'ダーク')+'モードに変更"')+'</header>';
}
function controls(action,caption,disabled=false){
  const help=button('help','<span class="knob">?</span><span>遊び方</span>','side');
  const last=button(game?'quit':'reset','<span class="knob">'+icon(game?'quit':'reset')+'</span><span>'+(game?'終了':'リセット')+'</span>','side');
  deck.innerHTML=help+button(action,'<span class="pixel">'+caption+'</span>','go',disabled?'disabled':'')+last;
}
const limits=k=>k==='playerCount'?[3,10]:k==='maxNumber'?[1,99]:[3,Math.max(3,settings.maxNumber)];
const labels={playerCount:['PLAYERS','参加人数'],maxNumber:['MAX NUMBER','数字の上限'],rounds:['ROUNDS','ラウンド数'],memoryMode:['MEMORY MODE','使用済みの数字を隠す']};
function field(k){
  const [en,ja]=labels[k],v=settings[k],[min,max]=limits(k);
  const label='<div class="caption">'+sprite(k)+'<div><span class="pixel">'+en+'</span><small>'+ja+'</small></div></div>';
  const step=(a,sign,cond)=>button(a+'-'+k,sign,'change','aria-label="'+ja+(a==='dec'?'を減らす':'を増やす')+'" '+(cond?'disabled':''));
  const control=k==='memoryMode'?button('memory','<span>OFF</span><span>ON</span>','switch pixel','aria-label="記憶モード" aria-pressed="'+!!v+'"'):
    '<div class="step">'+step('dec','−',v<=min)+'<input id="'+k+'" class="pixel" aria-label="'+ja+'" type="number" inputmode="numeric" min="'+min+'" max="'+max+'" value="'+v+'">'+step('inc','+',v>=max)+'</div>';
  return '<div class="field">'+label+control+'</div>';
}
function setup(){
  const ok=valid(settings);
  panel.innerHTML=header('GAME SETUP')+'<div class="fields">'+Object.keys(labels).map(field).join('')+'</div>'+
    (ok?'':'<p class="error" role="alert">数字の上限をラウンド数以上にしてください。</p>');
  controls('start','GAME START',!ok);
}
function update(k,n){
  const [min,max]=limits(k);
  settings[k]=Math.min(max,Math.max(min,Math.round(Number(n))||min));
  if(k==='playerCount'){settings.maxNumber=settings[k]*2;settings.rounds=settings[k]}
  store(settingsKey,settings);render();
}
function mark(i){
  return '<span class="mark" aria-hidden="true" style="color:'+tint(i)+'">'+symbols[i]+'︎</span>';
}
function ident(i){
  return '<span class="id" style="color:'+tint(i)+'">'+mark(i)+'<span class="pixel">P'+(i+1)+'</span></span>';
}
function board(){
  const n=game.players.length, cols=n<=5?n:Math.ceil(n/2);
  return '<div class="scores" style="--cols:'+cols+'">'+game.players.map((p,i)=>{
    const highlight=(game.phase==='result'&&game.roundResult?.winnerIndex===i)||(['select','handoff','ote'].includes(game.phase)&&game.currentPlayer===i);
    return '<div class="score '+(highlight?'active':'')+'" style="--p:'+tint(i)+'">'+ident(i)+'<span class="pixel">'+p.score+'</span></div>';
  }).join('')+'</div>';
}
function center(large,name,text,who){
  return '<div class="center" aria-live="polite" '+(who==null?'':'style="--p:'+tint(who)+'"')+'><div class="large">'+large+'</div><h2 class="pixel">'+name+'</h2><p>'+text+'</p></div>';
}
function selection(){
  const i=game.currentPlayer;
  const choices=Array.from({length:game.settings.maxNumber},(_,j)=>{
    const n=j+1;
    return button('num-'+n,n,'num pixel','aria-pressed="'+(n===selected)+'" '+(available(game,n)?'':'disabled'));
  });
  const size=choices.length<=9?(choices.length===3||choices.length===6||choices.length===9?3:4):choices.length<=16?4:5;
  return '<div class="turn">'+ident(i)+'<b>数字を選んでください</b>'+(game.settings.memoryMode?'<small>記憶モード</small>':'')+'</div><div class="grid" style="--size:'+size+';--p:'+tint(i)+'">'+choices.join('')+'</div>';
}
function final(){
  const ranks=competitionRanks(game.players);
  const table=game.history.map((entries,i)=>{
    const {winnerIndex}=judgeRound(entries);
    return '<tr><th>'+(i+1)+'</th>'+entries.map((s,j)=>'<td class="'+(j===winnerIndex?'won':'')+'">'+(s.ote?'×':s.value)+'</td>').join('')+'</tr>';
  }).join('');
  return '<div class="ranking">'+ranks.map(p=>'<div class="rank '+(p.rank===1?'top':'')+'"><b>'+p.rank+'位</b>'+ident(p.index)+'<b class="pixel">'+p.score+' PT</b><span>'+p.wins+' 勝</span></div>').join('')+
    '</div><h3>みんなが選んだ数字</h3><div class="scroll"><table><thead><tr><th>R</th>'+game.players.map(p=>'<th>'+ident(p.index)+'</th>').join('')+'</tr></thead><tbody>'+table+'</tbody></table></div><p class="legend">色つきはその回の勝者'+(game.settings.memoryMode?'　× はおてつき':'')+'</p>';
}
function render(){
  const focus=document.activeElement?.dataset.a;
  const previous=$('.grid')?.scrollTop||0;
  $('#cabinet').className=settings.theme==='light'?'light':'';
  document.body.classList.toggle('playing',!!game);
  if(!game)setup();
  else{
    const i=game.currentPlayer;
    const title=game.phase==='final'?'FINAL RANKING':'ROUND '+pad(game.round)+'/'+pad(game.settings.rounds);
    let body='';
    switch(game.phase){
      case 'handoff':
        body=center(mark(i),'PLAYER '+(i+1),'この人に渡して、ほかの人は目をそらしてね。',i);
        controls('ready','READY');break;
      case 'select':
        body=selection();controls('confirm',selected==null?'SELECT':'OK',selected==null);break;
      case 'ote':
        body=center('×','MISS!','おてつき！ もう使った数字なので、この回は0点。',i);
        controls('advance','OK');break;
      case 'round-ready':
        body=center('<span class="pixel">?</span>','ALL SET','全員の数字がそろいました。みんなで画面を見よう！');
        controls('reveal','RESULT');break;
      case 'countdown':
        body='<div class="center"><div class="pixel countdown" role="status">'+count+'</div></div>';controls('idle','WAIT',true);break;
      case 'result':{
        const {winnerIndex:w,winningNumber:n}=game.roundResult;
        body=w==null?center('—','NO WINNER','このラウンドは勝者なし。'):
          center(mark(w)+'<span class="pixel">+'+n+'</span>','PLAYER '+(w+1)+' WINS!','一人だけが選んだ最小の数字は「'+n+'」。'+n+'点獲得！',w);
        controls('next',game.round===game.settings.rounds?'FINAL':'NEXT');break;
      }
      case 'final':body=final();controls('home','TITLE');break;
    }
    panel.innerHTML=header(title)+(game.phase==='final'?'':board())+body;
  }
  if(focus)document.querySelector('[data-a="'+focus+'"]')?.focus({preventScroll:true});
  if($('.grid'))$('.grid').scrollTop=previous;
}
function countdown(){
  clearTimeout(timer);
  if(game?.phase!=='countdown'||modal.open||document.hidden)return;
  beep(380,.12);
  timer=setTimeout(()=>{
    if(--count===0)progress('score');
    else{render();countdown()}
  },820);
}
function progress(action){
  if(!move(game,action,selected))return;
  selected=null;
  store(gameKey,game);
  if(game.phase==='ote')beep(240,.3,60);
  else if(game.phase==='result')beep(game.roundResult.winnerIndex===null?170:680,.32,game.roundResult.winnerIndex===null?80:1360);
  else if(game.phase!=='countdown')beep(600,.09,360);
  render();window.scrollTo(0,0);
  if(game.phase==='countdown'){count=3;render();countdown()}
}
function close(){modal.close();countdown()}
function quit(){
  clearTimeout(timer);game=null;selected=null;count=3;
  store(gameKey,null);if(modal.open)modal.close();render();window.scrollTo(0,0);
}
function show(action){
  clearTimeout(timer);
  const how=action==='help';
  modal.innerHTML='<h2 class="pixel" id="heading">'+(how?'HOW TO PLAY':'QUIT GAME?')+'</h2>'+
    (how?'<h3>かぶらない、いちばん小さな数字が勝ち。</h3>'+
      '<p>3〜10人で端末を回し、自分の番にだけ画面を見て数字を1つ選びます。決めたら「OK」で次の人へ。</p>'+
      '<div class="example pixel"><s>1</s><s>1</s><b>3</b><span>5</span></div>'+
      '<p>この例では、1は二人が選んだので無効。残った3と5のうち、小さい3を選んだ人が3点を獲得します。全員がかぶれば得点なし。</p>'+
      '<p>自分が使った数字は次の回から使えません。小さい数字で勝ちを取るか、大きい数字で高得点をねらうか。全ラウンドの合計点で競います。</p>'+
      '<h3>記憶モード</h3><p>自分の使用済みの数字も隠れます。同じ数字を使うとおてつきで、その回は判定から外れます。</p><p>みんなの数字は最後の結果画面で公開します。</p>'+button('close','わかった','positive'):
      '<p>途中の記録を消してタイトルに戻りますか？</p><div class="pair">'+button('close','続ける','positive')+button('end','終了する')+'</div>');
  modal.showModal();modal.scrollTop=0;
}
function act(a){
  if(a==='help'||a==='quit'){beep();show(a);return}
  if(a==='close'){close();return}
  if(a==='end'||a==='home'){quit();return}
  if(a==='theme'||a==='sound'){
    if(a==='theme')settings.theme=settings.theme==='light'?'dark':'light';
    else settings.sound=!settings.sound;
    if(game){game.settings={...settings};store(gameKey,game)}
    store(settingsKey,settings);beep();render();return;
  }
  if(!game){
    if(a==='start'){
      if(!valid(settings))return;
      game=create(settings);store(gameKey,game);beep(270,.24,900);
      render();window.scrollTo(0,0);return;
    }
    if(a==='memory')settings.memoryMode=!settings.memoryMode;
    else if(a==='reset'){settings={...defaults};notice('設定をリセットしました')}
    else{
      const [op,key]=a.split('-');if(!labels[key])return;
      beep(op==='inc'?620:400);update(key,settings[key]+(op==='inc'?1:-1));return;
    }
    store(settingsKey,settings);beep();render();
  }else if(a.startsWith('num-')&&game.phase==='select'){
    const n=+a.slice(4);
    if(!available(game,n))return;
    selected=n;beep(540,.055);
    document.querySelectorAll('.num').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a===a));
    controls('confirm','OK');
  }else progress(a);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b&&!b.disabled)act(b.dataset.a);
});
panel.addEventListener('focusin',e=>{if(e.target.tagName==='INPUT')e.target.select()});
panel.addEventListener('change',e=>{
  if(e.target.tagName!=='INPUT')return;
  // Defer DOM replacement until the same pointer click can reach its button.
  const el=e.target;
  const [lo,hi]=limits(el.id);
  const n=Math.max(lo,Math.min(hi,Math.round(+el.value)||lo));
  if(n!==settings[el.id]){
    settings[el.id]=n;
    if(el.id==='playerCount'){settings.maxNumber=n*2;settings.rounds=n}
    store(settingsKey,settings);
  }
  el.value=n;
  setTimeout(()=>{if(!game&&el.isConnected)render()},160);
});
document.addEventListener('keydown',e=>{
  if(modal.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.target.tagName==='INPUT'){if(e.key==='Enter')e.target.blur();return}
  if(e.key==='Escape'&&game)show('quit');
  if(e.key==='Enter'&&!e.target.closest('button'))$('.go')?.click();
});
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
document.addEventListener('visibilitychange',countdown);
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
