import {byChar,day,variant} from './study.js?v=5';
import {courses,range,round,retry,kinds,record,correct,score} from './challenge.js?v=5';
import {animate} from './pen.js';

const safe=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const instructions={
  read:'なんと よむかな？',write:'オレンジの よみは、どんな かん字？',
  count:'ぜんぶで なんかくかな？',order:'いろのついた せんの中で、いちばん 先に かくのは？',
  ending:'送りがなも 合わせて、どう書くかな？',opposite:'反対の いみの ことばは？',
  radical:'部首の 名前は？'
};
export function challengeUI({main,btn,icon,wrap,dialog,save,render}){
  let level=null,redo=null,visible=false,state,animation;
  const current=()=>redo||state.exam?.runs[level];
  const home=()=>{level=redo=null;visible=false};
  const stop=()=>{animation?.stop();animation=null};
  const refresh=()=>{render();window.scrollTo(0,0)};
  function menu(){
    const rows=courses.map(n=>{
      const r=state.exam?.runs[n],pending=r&&r.index<r.qs.length;
      const best=state.exam?.best[n],last=state.exam?.last[n];
      const past=best===undefined?'全10問':'前回 '+last+'問 ・ ベスト '+best+'問';
      return btn('ex-start'+n,'<b>'+n+'級</b><span>小'+(11-n)+'まで ・ '+range(n).length+'字<small>'+past+'</small></span><strong>'+(pending?'つづき '+(r.index+1)+'/10':'挑戦する')+icon('next')+'</strong>','course');
    }).join('');
    return '<div class="examIntro">'+icon('medal')+'<h2>級別チャレンジ</h2><p>漢検の級をめやすに、10問に挑戦！<br>8問できたら クリアだよ。</p></div>'+
      '<div class="courses">'+rows+'</div><p class="muted">よみ・書きとり・書きじゅん・画数<br>8〜5級は 部首・送りがな・反対のことば・同じよみも！</p>'+
      '<p class="muted">オリジナルの三たく練習です。<br>公式の検定や合否判定ではありません。</p>'+btn('ex-info','出題のしくみ・出典');
  }
  function progress(r){
    return '<div class="row heading"><span class="ribbon">'+r.level+'級'+(r.retry?' 解き直し':'')+'</span><b>'+(r.index+1)+' / '+r.qs.length+' 問</b>'+btn('ex-back',r.retry?'けっかへ':'級にもどる')+'</div>'+
      '<div class="dots">'+r.qs.map((_,i)=>'<i class="'+(i<r.picks.length?correct(r,i)?'ok':'oops':i===r.index?'now':'')+'"></i>').join('')+'</div>';
  }
  function visual(c,step){
    return '<svg class="sheet" viewBox="0 0 109 109" aria-hidden="true">'+c.paths.map((d,i)=>'<path d="'+d+'"'+(step===i+1?' stroke="#d44319" stroke-width="6"':'')+'/>').join('')+'</svg>';
  }
  function prompt(q,answer=false){
    const c=byChar[q.ch];
    if(q.type==='write')return '<div class="sentence">'+wrap(variant(q.ch,q.variant),answer)+'</div>';
    if(q.type==='count'||q.type==='order'||q.type==='radical')return visual(c);
    return '<div class="word">'+(q.type==='same'?safe(q.prompt).replace(q.ch,'<mark>'+q.ch+'</mark>'):safe(q.prompt))+'</div>';
  }
  const stepName=i=>['ア','イ','ウ'][i];
  function topic(q){
    return byChar[q.ch].grade===1?({order:'かきじゅん',write:'かきとり',count:'かくすう'}[q.type]||kinds[q.type]):kinds[q.type];
  }
  function ask(q){
    const c=byChar[q.ch],order=q.type==='order';
    const title=q.type==='same'?'「'+c.ch+'」の よみが 同じなのは？':instructions[q.type];
    const choices=q.options.map((o,i)=>btn('ex-pick'+i,
      order?visual(c,o)+stepName(i):safe(o),'choice')).join('');
    return '<div class="quizBody"><b class="topic">'+topic(q)+'</b><h3>'+title+'</h3>'+prompt(q)+'</div>'+
      ((visible||order)?'<div class="choices '+(order?'lines':q.type==='write'?'letters':'')+'">'+choices+'</div>'+btn('ex-skip','わからない'):
      '<div><p class="muted">まずは 頭の中で 思い出そう。</p>'+btn('ex-open','えらぶ '+icon('next'),'big primary')+'</div>');
  }
  function feedback(r,i,inspect=false){
    const q=r.qs[i],answer=r.picks[i],ok=correct(r,i);
    const label=value=>q.type==='order'?stepName(q.options.indexOf(value))+'（'+safe(value)+(r.level===10?'かくめ':'画目')+'）':safe(value);
    const line=q.type==='write'?prompt(q,true):'<div class="answerLine">'+safe(q.prompt)+'　→　<mark>'+label(q.answer)+'</mark></div>';
    return '<div class="feedback"><b class="topic">'+topic(q)+'</b><h2>'+(ok?'せいかい！':answer===null?'いっしょに おぼえよう':'ここを たしかめよう')+'</h2>'+
      line+(!ok&&answer!==null?'<small>えらんだ答え　'+label(answer)+'</small>':'')+
      (q.tip?'<p>'+safe(q.tip)+'</p>':'')+
      '<svg class="sheet" id="model" viewBox="0 0 109 109" aria-label="'+q.ch+'の書き順"></svg>'+
      btn('ex-replay',icon('again')+'書きじゅんを もう一度')+'</div>'+
      (inspect?'':btn('ex-next',(i===r.qs.length-1?'けっかを見る':'つぎの問題')+icon('next'),'big primary'));
  }
  function summary(r){
    const n=score(r),clear=n>=(r.retry?r.qs.length:8);
    const totals={};
    const tiles=r.qs.map((q,i)=>{
      const t=totals[q.type]??=[0,0];t[1]++;if(correct(r,i))t[0]++;
      return btn('ex-see'+i,'<small>'+topic(q)+'</small><span>'+q.ch+'</span>'+icon(correct(r,i)?'star':'moon'),correct(r,i)?'hit':'miss');
    }).join('');
    return '<div class="examIntro">'+icon('medal')+'<h2>'+r.level+'級 '+(r.retry?'解き直し':clear?'クリア！':'チャレンジ')+'</h2>'+
      '<div class="score">'+n+' <small>/ '+r.qs.length+'問</small></div></div>'+
      '<div class="areas">'+Object.entries(totals).map(([k,[a,b]])=>'<span>'+kinds[k]+' '+a+'/'+b+'</span>').join('')+'</div>'+
      '<div class="history examHistory">'+tiles+'</div><p class="muted">字をおすと、答えと 書きじゅんが 見られるよ。</p>'+
      (n<r.qs.length?btn('ex-redo','もう少しの '+(r.qs.length-n)+'問を 解き直す','big primary'):'')+
      (r.retry?btn('ex-back','はじめの けっかへ','big mutedBtn'):btn('ex-new','新しい10問に 挑戦','big '+(n===r.qs.length?'primary':'mutedBtn'))+btn('ex-back','ほかの級へ'));
  }
  function paint(saved){
    state=saved;
    const r=current();
    const html=!r?menu():r.index===r.qs.length?summary(r):progress(r)+
      (r.picks.length>r.index?feedback(r,r.index):ask(r.qs[r.index]));
    main.innerHTML='<section class="card exam">'+html+'</section>';
    const model=main.querySelector('#model');
    if(model)animation=animate(model,byChar[r.qs[r.index].ch].paths,state.pace,()=>{});
  }
  function action(a){
    const r=current();
    if(a==='info'){
      dialog('級別チャレンジについて','<p>日本漢字能力検定の学年別範囲・主な出題分野を参考にした、漢字クエスト独自の練習です。過去問は使用していません。</p><p>一回10問。先に思い出し、三つの中から答えを選びます。書きとりも選択式です。8問でクリアするのはこのゲームのルールです。実際の検定とは形式や採点・筆順・部首の扱いが異なる場合があります。</p><p>ふだんの目標や復習の間隔は変わりません。途中から再開でき、解き直しは成績に含みません。</p><p>参考　日本漢字能力検定協会「各級の概要」。漢検は同協会の登録商標です。協会の公認・監修は受けていません。</p>'+btn('sources','教材と筆順の出典'));
      return;
    }
    if(a==='replay'){animation?.replay();return}
    if(a.startsWith('log')){
      const {level:n,q,choice}=state.exam.today.items[+a.slice(3)];
      inspectAnswer({level:n,qs:[q],picks:[choice]},0,n+'級　きょうの問題');
      return;
    }
    if(a.startsWith('start')){
      level=+a.slice(5);visible=false;
      const ex=state.exam??={runs:{},best:{},last:{}};
      if(!ex.runs[level]||ex.runs[level].index===10)ex.runs[level]=round(level);
    }else if(!r)return;
    else if(a==='back'){if(redo)redo=null;else home()}
    else if(a==='new'){state.exam.runs[level]=round(level);visible=false}
    else if(a==='open')visible=true;
    else if(a.startsWith('pick')||a==='skip'){
      if(!record(state,r,a==='skip'?null:r.qs[r.index].options[+a.slice(4)]))return;
    }else if(a==='next'){if(r.picks.length<=r.index)return;r.index++;visible=false}
    else if(a==='redo'){redo=retry(r);visible=false}
    else if(a.startsWith('see')){
      const i=+a.slice(3);
      inspectAnswer(r,i,r.level+'級　第'+(i+1)+'問');
      return;
    }
    save();refresh();
  }
  function inspectAnswer(r,i,title){
    dialog(title,feedback(r,i,true));
    stop();animation=animate(document.querySelector('#model'),byChar[r.qs[i].ch].paths,state.pace,()=>{});
  }
  function today(saved){
    state=saved;
    const log=saved.exam?.today;
    if(log?.date!==day())return '';
    return '<details class="examLog"><summary>きょうの級別チャレンジ　'+log.items.length+'問</summary>'+
      '<p>いつものクエストとは別のきろくだよ。</p><div class="history examHistory">'+log.items.map(({level:n,q,choice},i)=>
      btn('ex-log'+i,'<small>'+n+'級</small>'+q.ch+icon(choice===q.answer?'star':'moon')+'<small>'+topic(q)+'</small>',choice===q.answer?'hit':'miss')).join('')+'</div></details>';
  }
  return {paint,action,today,home,stop};
}

