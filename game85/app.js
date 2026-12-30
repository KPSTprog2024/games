import {challengeUI} from './exam-ui.js?v=5';
import {cards,byChar,levels,day,mark,count,blank,stable,weak,start,match,streak,awards,counsel,recoverToday,results,variant,variantIds,upcoming} from './study.js?v=5';
import {directoryKey,playerKey,directory,icons,withName,storage} from './profiles.js';
import {pairs} from './data/pairs.js?v=4';
import {pad,animate} from './pen.js';

const $=s=>document.querySelector(s),main=$('#main'),modal=$('#modal');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const btn=(action,content,cls='')=>'<button class="'+cls+'" data-do="'+action+'">'+content+'</button>';
const exam=challengeUI({main,btn,icon,wrap,dialog,save,render});
const store=storage(()=>localStorage);
let people,playerId,saved,locked=false,blocked=false;
let tab='practice',revealed=false,study=null,trace=false,lines=[],shadow=[],pen=null,animation=null;
let filter=0,query='',page=0,prefs,toastTimer,sessionDay=day();
let writing=false,recordDay=day(),outcome='all',reviewRun=[];
function readPeople(){
  try{return directory(store.read(directoryKey))}
  catch{blocked=true;return people||directory(null)}
}
function loadPlayer(id){
  exam.home();playerId=id;locked=false;
  saved=blank();
  try{
    const raw=store.read(playerKey(id));
    if(raw!==null){
      const s=JSON.parse(raw);
      if(!s?.grades?.some(g=>levels.includes(g))||!s.days||!s.log||!Array.isArray(s.queue))throw Error();
      Object.assign(saved,s);
    }
  }catch{locked=true}
  sessionDay=recordDay=day();
  outcome='all';reviewRun=[];study=null;fresh();
  if(recoverToday(saved))save();
  rollover();
}
function save(){
  if(!locked&&!blocked)store.write(playerKey(playerId),saved);
}
const temporary=()=>locked||blocked||store.temporary;
function toast(msg){
  clearTimeout(toastTimer);
  $('#toast').textContent=msg;
  toastTimer=setTimeout(()=>$('#toast').textContent='',3200);
}
function rollover(){
  if(saved.session!==day()){
    start(saved);save();fresh();study=null;reviewRun=[];sessionDay=recordDay=day();outcome='all';
  }
}
people=readPeople();
loadPlayer(people.active);
const todayCount=()=>count(saved.days[day()]);
let studyVariant=0;
const current=()=>study?variant(study,studyVariant):upcoming(saved,saved.queue[0]);
function dashboard(){
  const user=people.players[playerId];
  $('#who .nickname').textContent=user.name;
  $('#who .face').textContent=icons[user.icon];
  $('#who').setAttribute('aria-label',user.name+' ・ユーザー切りかえ');
  const n=todayCount();
  $('#daily').innerHTML='<div class="row"><b>'+icon('star')+'きょうのクエスト</b><strong>'+n+' <small>/ '+saved.goal+'問</small></strong></div>'+
    '<div class="track"><i style="width:'+Math.min(n/saved.goal*100,100)+'%"></i></div>'+
    '<div class="row sub"><span>'+(temporary()?'この画面だけの記録':n>=saved.goal?'目ひょう クリア！':'あと '+(saved.goal-n)+' 問')+'</span><span>'+icon('flag')+streak(saved)+'日 れんぞく</span></div>';
  $('#grade').innerHTML=icon('book')+' れんしゅう　'+(saved.grades.length===levels.length?'1〜6':saved.grades.join('・'))+'年生 '+icon('gear');
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===tab));
}
function info(c){
  const r=saved.log[c.ch];
  return '<div class="row heading"><span class="ribbon">'+c.grade+'年生</span><span>'+(study?'自主れんしゅう':r?'ふくしゅう':'はじめて')+'</span>'+
   '<small aria-label="思い出せた回数ともう少しの回数">'+icon('star')+(r?.hit||0)+icon('moon')+(r?.miss||0)+'</small></div>';
}
function wrap(c,answer){
  return sentence(c,answer).split(' ').map(word=>'<span class="phrase">'+word+'</span>').join(' ');
}
function sentence(c,answer){
  if(!answer)return c.before+'<mark>'+c.reading+'</mark>'+c.after;
  const p=c.phrase;
  if(!p)return c.before+'<mark>'+c.ch+'</mark>'+c.after;
  const line=c.before+c.reading+c.after;
  return line.slice(0,p.start)+'<ruby>'+p.word.replace(c.ch,'<mark>'+c.ch+'</mark>')+'<rt>'+p.yomi+'</rt></ruby>'+line.slice(p.start+p.yomi.length);
}
function drawing(id,d=''){
  return '<svg class="sheet" id="'+id+'" viewBox="0 0 109 109" aria-label="手書きのマス">'+d+'</svg>';
}
function differences(c){
  return pairs.filter(([chars])=>chars.includes(c.ch)).map(([chars,question,tip,which=[]])=>{
    const panels=[...chars].map((ch,j)=>{
      const strokes=byChar[ch].paths;
      const n=which[j]===-1?strokes.length:which[j];
      return '<svg class="sheet" viewBox="0 0 109 109" aria-label="'+ch+'">'+strokes.map((d,i)=>'<path d="'+d+'"'+(n===i+1?' stroke="#dc502a"':'')+'/>').join('')+'</svg>';
    }).join('');
    return '<details><summary>見くらべよう　'+[...chars].join('・')+'</summary><p>'+question+'</p><div class="samples">'+panels+'</div><p>'+tip+'</p></details>';
  }).join('');
}
const mystery='<svg class="mystery" viewBox="0 0 150 106" aria-hidden="true">'+
  '<rect width="69" height="80" x="39" y="14" rx="13" transform="rotate(-12 73 54)" fill="#dbd3fa" stroke="#afa4e7" stroke-width="2"/>'+
  '<g transform="rotate(8 78 52)"><rect width="69" height="80" x="45" y="11" rx="13" fill="#6559b1"/><rect width="57" height="68" x="51" y="17" rx="9" fill="none" stroke="#b4a9eb" stroke-width="1.5"/>'+
  '<path d="M68 42c0-15 24-15 23-1 0 9-11 8-11 16M80 68v.5" stroke="#fffcf3" stroke-width="7" fill="none" stroke-linecap="round"/></g>'+
  '<path d="M22 16q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11M129 57q2 13 12 14-10 1-12 14-2-13-12-14 10-1 12-14" fill="#f6b648"/><circle cx="18" cy="69" r="4" fill="#69cbbd"/><circle cx="132" cy="35" r="3.5" fill="#ada3e2"/></svg>';
function prompt(c){
  const tools=writing?'<div class="padbox">'+drawing('pad')+'<div class="watermark">'+icon('edit')+'ここに 書こう</div></div>'+
    '<div class="smalltools">'+btn('undo',icon('undo')+'ひとつもどす')+btn('clear',icon('clear')+'けす')+'</div>':'';
  main.innerHTML='<section class="card prompt '+(writing?'writing':'recall')+'">'+info(c)+
    '<div class="question">'+(writing?'':mystery)+'<p class="ask">オレンジの よみは、どんな かん字？</p>'+
    '<h2 class="sentence">'+wrap(c,false)+'</h2></div>'+tools+
    '<div>'+btn('reveal','こたえを見る '+icon('next'),'big primary')+
    btn('write',icon('edit')+(writing?'マスをとじる':'指で書いてみる'),'write')+'</div></section>';
  if(writing)pen=pad($('#pad'),lines,n=>{
    $('.watermark').hidden=!!n;
    document.querySelectorAll('.smalltools button').forEach(b=>b.disabled=!n);
  });
}
function learn(c){
  const steps='<div class="player"><button data-do="toggle" aria-label="一時停止"></button><input type="range" aria-label="何画目を見るか" min="1" max="'+c.n+'" value="1" step="1"><span id="step"></span>'+
    '<button data-do="replay" aria-label="最初から再生">'+icon('again')+'</button>'+
    btn('speed',saved.pace===1?'ゆっくり':'ふつう')+'</div>';
  const mine=lines.length?'<div><small>自分の字</small>'+drawing('myInk',lines.map(d=>'<path d="'+d+'"/>').join(''))+'</div>':'';
  const hand='<div class="trace"><small>なぞってみよう</small><div class="padbox">'+drawing('ghost',c.paths.map(d=>'<path d="'+d+'"/>').join(''))+drawing('trace')+'</div></div>';
  const model='<div><small>お手本</small>'+drawing('model')+'</div>';
  const extra=trace?btn('cleanTrace',icon('clear')+'けす')+btn('trace','見くらべる'):btn('trace',icon('edit')+'なぞってみる');
  main.innerHTML='<section class="card answer">'+info(c)+
    '<h2 class="sentence">'+wrap(c,true)+'</h2>'+
    '<div class="compare">'+model+(trace?hand:mine)+'</div>'+steps+
    '<div class="data"><div><b>音</b>'+(c.on||'—')+'</div><div><b>訓</b>'+(c.kun.replaceAll('.','‧')||'—')+'</div>'+
    '<div><b>部首</b>'+c.glyph+'（'+c.name+'）</div><div>'+(c.variant===1?'<b>別の文</b>'+sentence(byChar[c.ch],true):'<b>ことば</b>'+c.word+'（'+c.yomi+'）')+'</div></div>'+differences(c)+
    '<div class="row follow"><span>'+(study?'きろくは 変わらないよ':'思い出せたかな？')+'</span><div>'+extra+'</div></div>'+
    '<div class="actions">'+(study?btn('repeat',icon('again')+'別の文で','big mutedBtn')+(reviewRun.length?btn('nextReview','つぎの問題 '+icon('next'),'big primary'):btn('leave','一らんへ','big primary')):
      btn('miss',icon('moon')+'もう少し','big mutedBtn')+btn('hit',icon('star')+'思い出せた！','big primary'))+'</div></section>';
  if(trace)pen=pad($('#trace'),shadow,()=>{});
  const range=$('.player input');
  animation=animate($('#model'),c.paths,saved.pace,(pos,run)=>{
    const el=$('[data-do=toggle]');
    el.setAttribute('aria-label',run?'一時停止':pos===c.n?'もう一度再生':'つづきから再生');
    el.innerHTML=icon(run?'pause':'play');
    range.value=Math.min(pos+1,c.n);
    $('#step').textContent=range.value+' / '+c.n+'画';
  });
  range.oninput=()=>animation.seek(+range.value-1);
}
function fresh(){
  lines=[];shadow=[];trace=false;revealed=false;writing=false;
}
function grade(ok){
  if(study||!revealed||!current())return;
  const ch=current().ch;
  if(mark(saved,ch,ok)){
    fresh();const won=awards(saved);
    saved.awards.push(...won);save();render();
    if(won.length)dialog('クエストクリア！','<img class="wise" src="owl.svg" alt=""><h3>'+won.join('<br>')+'</h3>'+btn('close','つづける','big primary'));
    else if(!ok)toast('「'+ch+'」は あした また練習しよう。');
  }
}
function render(){
  exam.stop();animation?.stop();animation=pen=null;
  dashboard();
  if(tab==='exam'&&!study)return exam.paint(saved);
  const c=current();
  if(study||tab==='practice'){
    if(!c){
      const allowed=cards.filter(x=>saved.grades.includes(x.grade));
      const remaining=allowed.some(x=>!saved.log[x.ch]||saved.log[x.ch].due<=day());
      main.innerHTML='<section class="card done"><img src="owl.svg" alt=""><h2>'+(todayCount()>=saved.goal?'クエストクリア！':'きょうの分は おしまい！')+'</h2><p>きょうは '+todayCount()+'問 れんしゅうしたよ。</p><p>'+(remaining?'つづきをやる？ 今日はここまででもいいよ。':'また あした！ ずかんで また あそべるよ。')+'</p>'+
        btn('stats','きろくを見る','big primary')+(remaining?btn('more','もう少し れんしゅうする'):btn('all','ずかんをひらく'))+'</section>';return;
    }
    if(revealed)learn(c);else prompt(c);
    if(study)main.insertAdjacentHTML('afterbegin',btn('leave',icon('back')+' 一らんにもどる','return'));
    gestures();
  }else if(tab==='stats')stats();
  else catalog();
}
function gestures(){
  const box=$('.card');let start=null;
  box.onpointerdown=e=>{
    if(e.target.closest('button,input,.sheet,.player,.padbox,details')||!e.isPrimary)return;
    start=[e.clientX,e.clientY];box.setPointerCapture(e.pointerId);
  };
  box.onpointercancel=()=>start=null;
  box.onpointerup=e=>{
    if(!start)return;
    const x=e.clientX-start[0],y=e.clientY-start[1];start=null;
    if(!revealed&&x< -65&&Math.abs(x)>Math.abs(y))action('reveal');

  };
}
function historyPanel(){
  const dates=Object.keys(saved.days).map(Number).filter(d=>d<day()&&saved.days[d].items?.length).sort((a,b)=>b-a);
  const dateLabel=d=>new Date(d*86400000).toLocaleDateString('ja-JP',{timeZone:'UTC'});
  const selector='<select id="when" aria-label="きろくの日付">'+[day(),...dates].map(d=>'<option value="'+d+'" '+(d===recordDay?'selected':'')+'>'+(d===day()?'きょう':dateLabel(d))+'</option>').join('')+'</select>';
  const all=results(saved,recordDay),shown=results(saved,recordDay,outcome);
  const heading='<div class="row"><h3>'+(recordDay===day()?'きょうの漢字':'この日の漢字')+'　'+all.length+'字</h3>'+(dates.length?selector:'')+'</div>';
  if(!all.length)return heading+'<p class="muted">クエストで「思い出せた！」か「もう少し」を<br>えらぶと、ここに かん字が ならぶよ。</p>'+btn('practice','クエストへ '+icon('next'),'big mutedBtn');
  const filters=[['all','ぜんぶ'],['hit','思い出せた'],['miss','もう少し']].map(([k,label])=>
    '<button data-do="outcome-'+k+'" aria-pressed="'+(outcome===k)+'">'+(k==='all'?'':icon(k==='hit'?'star':'moon'))+label+' '+results(saved,recordDay,k).length+'</button>').join('');
  const letters=shown.map(([ch,ok,id=0])=>'<button data-do="show'+id+ch+'" class="'+(ok?'hit':'miss')+'" aria-label="'+ch+'、'+(ok?'思い出せた':'もう少し')+'">'+ch+icon(ok?'star':'moon')+'</button>').join('');
  return heading+'<div class="chips outcomes">'+filters+'</div>'+
    (letters?'<div class="tiles history">'+letters+'</div><p class="muted">字をおすと、文と お手本が 見られるよ。</p>'+
    btn('recallDay',icon('again')+'この'+shown.length+'字を もう一度','big mutedBtn')+
    '<small>れんしゅうしても、きろくは 変わらないよ。</small>':'<p class="muted">あてはまる字は ないよ。</p>')+
    (saved.days[recordDay].recovered?'<p class="muted">更新前の分は、答えた順番がわかりません。</p>':'');
}
function stats(){
  const log=saved.log,all=Object.values(log),learned=all.filter(stable).length;
  const bars=levels.map(g=>{
    const rows=cards.filter(c=>c.grade===g),n=rows.filter(c=>stable(log[c.ch])).length;
    return '<div class="row"><b>'+g+'年生</b><span>'+n+' / '+rows.length+'字</span></div><div class="track"><i style="width:'+100*n/rows.length+'%"></i></div>';
  }).join('');
  main.innerHTML='<section class="card stats"><h2>'+icon('chart')+'ぼうけんの きろく</h2>'+exam.today(saved)+
    '<div class="historyBox">'+historyPanel()+'</div>'+
    '<div class="counts"><div>取り組んだ<b>'+all.length+'字</b></div><div>思い出せた（今日）<b>'+(saved.days[day()]?.hit||0)+'問</b></div><div>れんぞく<b>'+streak(saved)+'日</b></div></div>'+
    '<h3>みについた字　'+learned+' / '+cards.length+'</h3>'+bars+
    '<p class="muted">「思い出せた」が続き、次のふくしゅうまで7日以上になった字だよ。きろくは自分でつけたものだよ。</p>'+
    '<div class="row"><span>あしたの復習予定（全学年）</span><b>'+all.filter(r=>r.due===day()+1).length+'字</b></div>'+
    btn('sage','漢字賢者に そうだんする','big mutedBtn')+btn('sources','出典と教材について')+'</section>';
  if($('#when'))$('#when').onchange=e=>{recordDay=+e.target.value;outcome='all';stats()};
}
function catalog(){
  main.innerHTML='<section class="card list"><h2>'+(tab==='weak'?icon('moon')+'にがてな かん字':icon('book')+'かん字ずかん')+'</h2>'+
    '<p class="muted">'+(tab==='weak'?'「もう少し」の字も、復習が7日間隔になると卒業！':'字をえらぶと、お手本やことばを見られるよ。')+'</p>'+
    '<input id="find" type="search" placeholder="漢字・よみ・部首でさがす" aria-label="ずかんを検索">'+
    '<div class="chips gradeFilter">'+[0,...levels].map(x=>btn('filter'+x,x?x+'年':'ぜんぶ')).join('')+'</div><div id="tiles"></div></section>';
  $('#find').value=query;
  $('#find').oninput=e=>{query=e.target.value;page=0;tiles()};
  tiles();
}
function tiles(){
  const shown=cards.filter(c=>(!filter||c.grade===filter)&&(tab!=='weak'||weak(saved.log[c.ch]))&&match(c,query));
  if(tab==='weak')shown.sort((a,b)=>saved.log[b.ch].miss-saved.log[a.ch].miss);
  document.querySelectorAll('.gradeFilter button').forEach((el,i)=>el.setAttribute('aria-pressed',filter===i));
  const size=24;
  page=Math.max(0,Math.min(page,Math.ceil(shown.length/size)-1));
  $('#tiles').innerHTML='<div class="row pager"><span>'+shown.length+'字</span><div><button data-do="prev" '+(!page?'disabled':'')+' aria-label="前">'+icon('back')+'</button> '+(shown.length?page+1:0)+' / '+Math.ceil(shown.length/size)+' <button data-do="next" '+((page+1)*size>=shown.length?'disabled':'')+' aria-label="次">'+icon('next')+'</button></div></div>'+
    (shown.length?'<div class="tiles">'+shown.slice(page*size,(page+1)*size).map(c=>btn('show'+c.ch,c.ch,stable(saved.log[c.ch])?'earned':'')).join('')+'</div>':'<p>あてはまる字は ないよ。</p>');
}
function dialog(title,body){
  $('#dlgTitle').textContent=title;
  $('#inside').innerHTML=body;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function show(ch,id=0){
  const c=variant(ch,id),r=saved.log[ch];
  const tabs=variantIds.map(i=>'<button data-do="show'+i+ch+'" aria-pressed="'+(i===id)+'">例文 '+(i+1)+'</button>').join('');
  const related=cards.filter(x=>x.ch!==ch&&x.name===c.name&&x.glyph===c.glyph).slice(0,6);
  dialog(c.grade+'年生　'+c.n+'画','<div class="lookup">'+drawing('sample',c.paths.map(d=>'<path d="'+d+'"/>').join(''))+'<div><b>'+c.ch+'　'+(byChar[ch].phrase?.word||c.kun.split("・").find(k=>k.startsWith(byChar[ch].reading+"."))?.replace(".","")||byChar[ch].reading)+'</b><p>'+c.glyph+'（'+c.name+'）</p><p>'+c.word+'（'+c.yomi+'）</p></div></div>'+
    '<p>音　'+(c.on||'—')+'<br>訓　'+(c.kun.replaceAll('.','‧')||'—')+'</p><div class="chips">'+tabs+'</div><p>'+sentence(c,true)+'</p>'+
    differences(c)+(related.length?'<div class="related">同じ部首　'+related.map(x=>btn('show'+x.ch,x.ch)).join('')+'</div>':'')+
    '<p>思い出せた '+(r?.hit||0)+'回　もう少し '+(r?.miss||0)+'回</p>'+
    btn('view'+id+ch,'書きじゅんを見る','big primary')+btn('try'+id+ch,'この問題にチャレンジ','big mutedBtn')+'<small>ここでの自主練習は、学習記録に加えません。</small>');
}
function players(){
  people=readPeople();
  dialog('だれが あそぶ？','<div class="users">'+people.players.map(p=>
    btn('pick-'+p.id,'<span class="face">'+icons[p.icon]+'</span><b></b>'+(p.id===playerId?'<small>いまの人</small>':icon('next')),p.id===playerId?'active':'')).join('')+'</div>'+
    btn('addUser','＋ ユーザーを追加','big primary')+btn('rename','今の人の名前・アイコンを変更','big mutedBtn')+
    '<small>学年・目ひょう・きろくは ひとりずつ、このブラウザーに保存します。家族みんなで切りかえられます。</small>');
  document.querySelectorAll('.users b').forEach((el,i)=>el.textContent=people.players[i].name);
}
function switchTo(data,grades){
  const id=data.active;
  if(!blocked)store.write(directoryKey,data);
  if(grades&&!blocked){
    const first={...blank(),grades};
    start(first);store.write(playerKey(id),first);
  }
  people=data;modal.close();
  if(id!==playerId){
    loadPlayer(id);changeTab('practice');
    toast(temporary()?'この画面だけの記録です。':people.players[id].name+' に切りかえたよ');
  }else dashboard();
}
function editUser(id){
  const user=people.players[id];
  let face=user?.icon??(people.players.length%icons.length);
  dialog(user?'名前・アイコンを変更':'ユーザーを追加',
    '<form id="userForm"><label for="nickname">ニックネーム（12文字まで）</label>'+
    '<input id="nickname" placeholder="なまえを入れてね" autocomplete="off">'+
    '<div class="faces">'+icons.map((f,i)=>'<button type="button" aria-pressed="'+(i===face)+'">'+f+'</button>').join('')+'</div>'+
    (user?'':'<h3>れんしゅうする学年 <small>（いくつでも）</small></h3><div class="chips gradeGrid">'+levels.map(g=>'<button type="button" data-grade="'+g+'" aria-pressed="true">'+g+'年生</button>').join('')+'</div>')+
    '<small id="nameError" role="alert"></small><button class="big primary">'+(user?'変更する':'追加して はじめる')+'</button></form>'+
    btn('players',icon('back')+'もどる'));
  $('#nickname').value=user?.name||'';
  const faces=document.querySelectorAll('.faces button');
  faces.forEach((el,i)=>el.onclick=()=>{
    face=i;faces.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  });
  const gradeChoices=[...document.querySelectorAll('[data-grade]')];
  const selected=()=>gradeChoices.filter(b=>b.getAttribute('aria-pressed')==='true');
  gradeChoices.forEach(b=>b.onclick=()=>{
    b.setAttribute('aria-pressed',!selected().includes(b)||selected().length===1);
  });
  $('#userForm').onsubmit=e=>{
    e.preventDefault();
    let data;
    try{data=withName(readPeople(),id,$('#nickname').value,face)}
    catch(err){$('#nameError').textContent=err.message;return}
    switchTo(data,user?null:selected().map(b=>+b.dataset.grade));
  };
  $('#nickname').focus();
}
function config(){
  const choices=(name,arr,suffix)=>'<div class="chips'+(name==='level'?' gradeGrid':'')+'">'+arr.map(x=>btn(name+x,x+suffix)).join('')+'</div>';
  dialog('せってい',btn('players','ユーザーの追加・切りかえ','big mutedBtn')+'<h3>れんしゅうする学年 <small>（いくつでも）</small></h3>'+choices('level',levels,'年生')+
    '<h3>一日の目ひょう</h3>'+choices('goal',[5,10,20,30],'問')+
    '<p>学年・目標を変えると問題を選び直します。回答ずみの記録は残ります。</p>'+
    btn('apply','これで れんしゅう','big primary')+
    '<div class="links">'+btn('help','つかいかた')+btn('sage','漢字賢者に相談')+btn('sources','教材と出典')+btn('delete','記録を消す','danger')+'</div>');
  for(const g of levels)$('[data-do=level'+g+']').setAttribute('aria-pressed',prefs.grades.includes(g));
  $('[data-do=goal'+prefs.goal+']').setAttribute('aria-pressed',true);
}
function changeTab(name){
  if(name==='exam')exam.home();
  if(study){study=null;fresh()}
  reviewRun=[];
  if(name==='stats'){recordDay=day();outcome='all'}
  tab=name;page=filter=0;query='';render();window.scrollTo(0,0);
}
function action(a){
  if(day()!==sessionDay&&!modal.open){rollover();render();return}
  if(a.startsWith('ex-'))return exam.action(a.slice(3));
  if(a.startsWith('pick-'))return switchTo({...readPeople(),active:+a.slice(5)});
  if(a.startsWith('outcome-')){outcome=a.slice(8);stats();return}
  if(a.startsWith('show'))return show(a.at(-1),Number(a.slice(4,-1)));
  if(a.startsWith('filter')){filter=+a.slice(6);page=0;tiles();return}
  if(a.startsWith('view')||a.startsWith('try')){
    modal.close();reviewRun=[];study=a.at(-1);studyVariant=Number(a.at(-2))||0;fresh();revealed=a.startsWith('view');render();window.scrollTo(0,0);return;
  }
  if(a.startsWith('level')){
    const g=+a.slice(5),gs=prefs.grades;
    if(gs.includes(g)&&gs.length===1)return;
    prefs.grades=gs.includes(g)?gs.filter(x=>x!==g):[...gs,g].sort();
    config();return;
  }
  if(a.startsWith('goal')){prefs.goal=+a.slice(4);config();return}
  switch(a){
    case 'players':players();break;
    case 'rename':editUser(playerId);break;
    case 'addUser':editUser(null);break;
    case 'write':writing=!writing;render();break;
    case 'recallDay':
      reviewRun=results(saved,recordDay,outcome);
      // Continue into the first voluntary review.
    case 'nextReview':
      [study,,studyVariant=0]=reviewRun.shift();fresh();render();window.scrollTo(0,0);break;
    case 'reveal':if(!revealed&&current()){revealed=true;render()}break;
    case 'undo':pen?.undo();break;
    case 'clear':case 'cleanTrace':pen?.clear();break;
    case 'toggle':animation?.toggle();break;
    case 'replay':animation?.replay();break;
    case 'speed':
      saved.pace=saved.pace===1 ? 0.55 : 1;save();animation?.speed(saved.pace);
      $('[data-do=speed]').textContent=saved.pace===1?'ゆっくり':'ふつう';break;
    case 'trace':trace=!trace;render();break;
    case 'hit':case 'miss':grade(a==='hit');break;
    case 'more':start(saved,day(),true);save();render();break;
    case 'practice':case 'stats':case 'all':changeTab(a);break;
    case 'next':page++;tiles();break;
    case 'prev':page--;tiles();break;
    case 'repeat':studyVariant=(studyVariant+1)%variantIds.length;fresh();render();window.scrollTo(0,0);break;
    case 'leave':study=null;reviewRun=[];fresh();render();window.scrollTo(0,0);break;
    case 'config':prefs={grades:[...saved.grades],goal:saved.goal};config();break;
    case 'apply':
      modal.close();
      if(prefs.goal!==saved.goal||prefs.grades.join()!==saved.grades.join()){
        Object.assign(saved,prefs);start(saved);fresh();save();
      }
      changeTab('practice');break;
    case 'close':modal.close();break;
    case 'help':dialog('つかいかた',helpText);break;
    case 'sources':dialog('教材と出典',sources);break;
    case 'delete':
      dialog('きろくを消しますか？','<p><strong id="owner"></strong> の学習記録と設定だけが消えます。元には戻せません。</p>'+btn('close','やめる','big mutedBtn')+btn('confirm','この人の記録を消す','danger'));
      $('#owner').textContent=people.players[playerId].name;break;
    case 'confirm':saved=blank();start(saved);save();fresh();modal.close();changeTab('practice');break;
    case 'sage':
      dialog('漢字賢者に相談','<p>保護者の方と一緒に、内容を確認してからコピーしてください。学年別の集計と、字ごとの自己評価を含みます。自動で外部に送信しません。</p><textarea id="sage" readonly aria-label="相談文"></textarea>'+btn('copy','相談文をコピー','big primary'));$('#sage').value=counsel(saved);break;
    case 'copy':Promise.resolve().then(()=>navigator.clipboard.writeText($('#sage').value)).then(()=>{$('[data-do=copy]').textContent='コピーしました'}).catch(()=>{$('#sage').select();$('[data-do=copy]').textContent='選んだ文をコピーしてください'});break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tab){rollover();changeTab(b.dataset.tab)}
  else if(b.dataset.do)action(b.dataset.do);
});
document.addEventListener('keydown',e=>{
  if(modal.open||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,textarea')||(!study&&tab!=='practice')||!current())return;
  if(!revealed&&['ArrowLeft','ArrowUp','Enter',' '].includes(e.key)&&!(['Enter',' '].includes(e.key)&&e.target.closest('button'))){e.preventDefault();action('reveal')}
  else if(revealed&&!study&&['ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();action(e.key==='ArrowLeft'?'hit':'miss')}
});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&day()!==sessionDay){rollover();render()}
});
const helpText='<h3>級別チャレンジ</h3><p>メダルのボタンで10級〜5級の問題に挑戦できるよ。いつもの目ひょうや、ふくしゅうの予定は変わらないよ。</p>'+'<h3>1　頭の中で 思い出そう</h3><p>オレンジの よみは、どんな かん字かな？ 形がうかんだら「こたえを見る」をおそう。書きたいときは「指で書いてみる」をおしてね。</p><h3>2　お手本と くらべよう</h3><p>はじめの一画はどこ？ 長さや向きはどうかな？ バーをうごかすと、一画ずつ見られるよ。「なぞってみる」もためそう。</p><h3>3　自分で きろくしよう</h3><p>こたえを見る前に形を思い出せたら★「思い出せた！」、まよったら月の「もう少し」。答えは自分でたしかめよう。自動でまるつけはしないよ。</p><p>マスの外で左にスワイプしても答えが出るよ。答えを見たあとはボタンで記録しよう。キーボードなら ← で★、↑ で月。</p><h3>4　ふりかえろう</h3><p>「きろく」で、きょう答えた字をぜんぶ見られるよ。上の名前をおすと、あそぶ人をかえられるよ。</p><h3>保護者の方へ</h3><p>復習は自己評価に応じて翌日、3、7、14、30、60日後に設定します。「もう少し」は翌日に再出題。「きろく」「にがて」「ずかん」からの練習は間隔に影響しません。記録はこのブラウザー内だけに保存します。手書きの線は保存しません。</p>'+btn('sources','教材と出典');
const sources='<h3>級別チャレンジ</h3><p>日本漢字能力検定協会「各級の概要」の範囲と出題分野を参考にした独自の三択教材です。漢検は同協会の登録商標です。公認・監修を受けたものではありません。</p>'+'<h3>学年別の漢字</h3><p>文部科学省「<a href="https://www.mext.go.jp/content/20230120-mxt_kyoiku02-100002604_01.pdf#page=44">小学校学習指導要領（平成29年告示）</a>」国語・別表「学年別漢字配当表」42〜45頁より、第1〜6学年の全1,026字を抽出し、学年ごとに編集。<a href="https://www.mext.go.jp/b_menu/1351168.htm">利用規約</a></p><h3>例文・読み・用例</h3><p>本アプリ用に新たに作成した教材です。音訓は代表例で、読みの学年別指定や網羅的な辞書ではありません。訓読みの「‧」は送りがなの区切りです。学校での指導に合わせてお使いください。</p><h3>筆順・画数・部首</h3><p><a href="https://kanjivg.tagaini.net/">KanjiVG</a> © 2009/2010/2011 Ulrich Apel。<a href="https://github.com/KanjiVG/kanjivg/tree/9b39713b8901dbd8ac7fc69d27935168e3e44553/kanji">原データ</a>の筆画を抽出し、画数を集計。部首分類を編集し、呼び名を付けました。加工した筆画・部首データは <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja">CC BY-SA 3.0</a> で提供します。</p><p>筆順や部首は資料によって異なる場合があります。お手本は筆の動きの一例です。文部科学省が作成・監修したアプリではありません。</p>';
render();
if(temporary())toast('このブラウザーでは記録を保存できません。');
