"use strict";
const app = document.querySelector('#app');
const esc = value => String(value).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const color = p => PLAYER_COLORS.includes(p.color) ? p.color : PLAYER_COLORS[0];
const face = p => esc(playerEmoji(p.name));
const disabled = test => test ? 'disabled' : '';
const paths = {
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  settings:'<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
  users:'<circle cx="9" cy="8" r="4"/><path d="M2 20c0-8 14-8 14 0M16 5a4 4 0 0 1 0 7m2 3q4 1 4 5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9c.3-4 7-4 6 0-.5 2-3 2-3 4m0 3v.3"/>',
  edit:'<path d="M4 15L16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5"/>',
  swap:'<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
  check:'<path stroke-width="3" d="M4 12l5 5L20 6"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  play:'<path fill="currentColor" d="M6 4q0-2 2-1l13 8q1 1 0 2L8 21q-2 1-2-1Z"/>',
  target:'<circle cx="11" cy="13" r="9" fill="#fff" stroke="#203858" stroke-width="1.3"/><circle cx="11" cy="13" r="6.4" stroke="#ff715b" stroke-width="2.5"/><circle cx="11" cy="13" r="3" fill="#ff715b" stroke="none"/><path d="M11 13L21 3M17 7V4l3-3v3h3l-3 3Z" fill="#ffcf55" stroke="#203858" stroke-width="1.4"/>',
  blocks:'<g stroke="#203858" stroke-width="1.3"><rect x="1" y="12" width="10" height="9" rx="2" fill="#ff9360"/><rect x="13" y="12" width="10" height="9" rx="2" fill="#40cabe"/><rect x="7" y="2" width="10" height="9" rx="2" fill="#ffd34d"/></g>',
};
function icon(name) {
  return '<svg class="icon icon-'+name+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+paths[name]+'</svg>';
}
let data = makeDefaultData(), view = 'home', detail = null, audioCtx, tick = Date.now();
try {
  data = sanitizeData(JSON.parse(localStorage.getItem(STORAGE_KEY))) || data;
  if (data.activeGame) data.activeGame.timerRunning = false;
} catch {}
function setCopyNotice(msg) { document.querySelector('#notice').textContent = msg; }
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch { setCopyNotice('端末に保存できません。空き容量を確認してください。'); }
}
function setData(update) { data = typeof update === 'function' ? update(data) : update; persist(); }
function setScreen(name) { view = name; detail = null; window.scrollTo(0,0); }
function beep() {
  if (!data.settings.soundEnabled) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(), t = audioCtx.currentTime;
    osc.frequency.value = 520;
    gain.gain.setValueAtTime(.08,t);
    gain.gain.exponentialRampToValueAtTime(.001,t+.12);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(); osc.stop(t+.12);
  } catch {}
}
function home() {
  const s = data.settings, ids = data.selectedPlayerIds, n = ids.length, g = data.activeGame;
  const cricket = data.selectedMode === 'cricket';
  const mode = (id, graphic, name, desc) => `<button data-act="mode" data-i="${id}" class="mode" aria-pressed="${data.selectedMode === id}" ${disabled(g)}>
    ${icon(graphic)}<span>${name}<small>${desc}</small></span><i>${icon('check')}</i></button>`;
  return `<section class="home">
    <h1><img src="title.svg" alt="ゼロワンしりとり" width="640" height="214"></h1>
    <div class="sheet setup">
    ${g ? `<div class="resume"><b>${g.status==='finished'?'対戦終了':'対戦を中断中'}　${g.players.map(face).join(' ')}</b>
    <button class="primary" data-act="resume">${g.status==='finished'?'結果を見る':'つづきから遊ぶ'}</button>
    <button class="danger" data-act="abandon">保存せずに終了</button></div>` : ''}
    <div class="line"><h2>ゲームモード</h2><button class="link" data-act="guide">${icon('help')}あそび方</button></div>
    <div class="modes">${mode('zeroOne','target','ゼロワン',s.targetScore+'点ぴったり')}${mode('cricket','blocks','クリケット','2〜8文字を集める')}</div>
    <div class="summary"><span>${cricket?'全7ブロック':s.minimumCharacters ? s.minimumCharacters+'文字以上':'文字数制限なし'}</span>
    <span>${icon('clock')}${s.timerEnabled?s.turnLimitSeconds+'秒':'時間制限なし'}</span><button data-act="settings" class="link">${icon('settings')}設定</button></div>
    <div class="line players"><h2>あそぶ人 <small>2〜6人</small></h2><button class="link" data-act="players">${icon('edit')}編集</button></div>
    <div class="tiles">${data.players.map((p,i)=>{
      const order = ids.indexOf(p.id);
      return `<button data-act="select" data-i="${i}" aria-pressed="${order>=0}" class="tile" style="--p:${color(p)}">
        <span>${face(p)}</span>${order>=0?`<b>${order+1}番</b>`:''}${p.age===null?'':'<small>'+esc(p.age)+'歳</small>'}</button>`;
    }).join('')}${data.players.length<12?`<button class="tile empty" data-act="new">${icon('plus')}追加</button>`:''}</div>
    <div class="order">${n===2?`<button data-act="swap">${icon('swap')}順番を入れ替える</button>`:n>2?
      `<span>順番</span>${ids.map((id,i)=>`<button data-act="earlier" data-i="${i}" ${disabled(!i)} aria-label="${i+1}番をひとつ前へ">${face(data.players.find(p=>p.id===id))}</button>`).join('')}<small>タップでひとつ前へ</small>`:'2人以上選んでね'}</div>
    ${!g?`<button class="primary start" data-act="start" ${disabled(n<2||n>6)}>${icon('play')}${n>6?'6人まで選んでね':n<2?'スタート':n+'人でスタート'}</button>`:''}
    </div>
    <nav><button data-act="history">${icon('clock')}対戦履歴</button><button data-act="players">${icon('users')}プレイヤー</button><button data-act="settings">${icon('settings')}設定</button></nav>
  </section>`;
}
function header(title) {
  return `<header><h1>${title}</h1><button data-act="${detail===null?'home':'history'}">${detail===null?'もどる':'履歴一覧'}</button></header>`;
}
function players() {
  return header('プレイヤー')+`<p>好きな絵文字を1つ入力してね。年齢は自由です。</p>
  ${data.players.map((p,i)=>`<article class="sheet editor" data-index="${i}">
    <div class="portrait" style="--p:${color(p)}">${face(p)}</div>
    <label>絵文字<input data-key="name" maxlength="12" value="${face(p)}" autocomplete="off"></label>
    <label>年齢<input data-key="age" type="number" min="0" max="120" inputmode="numeric" value="${esc(p.age??'')}" placeholder="未設定"></label>
    <div class="palette">${PLAYER_COLORS.map((c,j)=>`<button data-act="color" data-i="${j}" aria-label="${['青','オレンジ','紫','緑','ピンク','黄'][j]}" style="--p:${c}" aria-pressed="${p.color===c}">${p.color===c?icon('check'):''}</button>`).join('')}</div>
    <button class="danger" data-act="delete">削除</button></article>`).join('')}
    <button class="primary" data-act="new" ${disabled(data.players.length>=12)}>＋ プレイヤーを追加</button>
    <button class="back" data-act="home">決定してもどる</button>`;
}
function settings() {
  const field = (key,title,info,unit,min,max) => `<label class="field"><span>${title}<small>${info}</small></span>
    ${unit?`<span><input data-key="${key}" type="text" inputmode="numeric" pattern="[0-9]*" data-min="${min}" data-max="${max}" value="${esc(data.settings[key])}"> ${unit}</span>`:
    `<input data-key="${key}" type="checkbox" ${data.settings[key]?'checked':''}>`}</label>`;
  const zero=data.selectedMode==='zeroOne';
  return header('ゲーム設定')+`<div class="sheet settings">
    ${zero ? field('targetScore','目標点','ぴったりで勝ち','点',1,9999)+field('minimumCharacters','最低文字数','0なら制限なし','文字',0,99):'<p>クリケットは2〜8文字の全7種類で勝ち！</p>'}
    ${field('timerEnabled','ターンタイマー','時間切れで自動パス')}
    ${data.settings.timerEnabled ? field('turnLimitSeconds','制限時間','5〜300秒','秒',5,300):''}
    ${zero ? field('finalZone','終盤カラー','残り何点から色を変えるか','点',1,999):''}
    ${field('soundEnabled','操作音','文字を数えるときに鳴らす')}
    <button class="primary" data-act="home">決定してもどる</button></div>
    <details class="sheet"><summary>データの保存・初期化</summary>
    <button data-act="json">全データを保存（JSON）</button><button data-act="reset">対戦履歴を残して初期化</button>
    <button class="danger" data-act="clear">このゲームの全データを削除</button></details>`;
}
function blocks(g,p,preview=false) {
  const owned = g.claimedBlocks[p.id] || [];
  return `<div class="blocks" style="--p:${color(p)}">${CRICKET_BLOCKS.map(v => `<b class="${owned.includes(v)?'got':preview&&v===g.pendingCharacters?'preview':''}" aria-label="${v}文字${owned.includes(v)?'獲得済み':''}">${v}</b>`).join('')}</div>`;
}
function historyPage() {
  const games = data.history, g = games[detail], head = header('対戦履歴');
  if (!games.length) return head+'<div class="sheet blank">'+icon('clock')+'<h2>まだ対戦記録がありません</h2><p>対戦後に結果を保存すると、ここで見返せます。</p></div>';
  const exports = `<div class="exports"><button data-act="copy">${g?'AI向け記録':'全履歴'}をコピー</button><button data-act="text">TXT保存</button></div>`;
  if (!g) return head + exports + games.map((item,i)=>`<button class="sheet record" data-act="detail" data-i="${i}"><span>${modeLabel(item)}<small>${formatDateTime(item.startedAt)}</small>${item.players.map(face).join(' ')}</span>
    <span>🏆 ${face(item.players.find(p=>p.id===item.winnerId))}<small>${item.turns.length}ターン</small></span></button>`).join('');
  return head + `<h2>${modeLabel(g)}</h2><p>🏆 ${face(g.players.find(p=>p.id===g.winnerId))}　${formatDateTime(g.startedAt)}</p>`+exports+
    g.players.map(p=>{
      const turns = g.turns.filter(t=>t.playerId===p.id), counts = turns.filter(t=>t.result==='scored').map(t=>t.characterCount);
      const avg = list=>list.reduce((sum,v)=>sum+v,0)/(list.length||1);
      return `<article class="sheet stats" style="--p:${color(p)}"><h2>${face(p)} ${p.age===null?'':esc(p.age)+'歳'}</h2>
        ${g.mode==='cricket'?blocks(g,p):''}<div><span>平均文字数<b>${avg(counts).toFixed(1)}</b></span><span>最大<b>${Math.max(0,...counts)}</b></span>
        <span>平均回答時間<b>${formatDuration(avg(turns.map(t=>t.responseTimeMs)))}</b></span></div>${counts.join('・')||'記録なし'}</article>`;
    }).join('')+`<div class="sheet log"><h2>ターン履歴</h2>${g.turns.map(t=>`<div><small>${t.turnNumber}</small><span>${face(g.players.find(p=>p.id===t.playerId))}</span>
      <span>${t.result==='timeout'?'時間切れ':t.characterCount+'文字'}</span><span>${g.mode==='cricket'?t.acquiredBlock?t.acquiredBlock+'獲得':'獲得なし':t.scoreBefore+'→'+t.scoreAfter+'点'}</span><small>${formatDuration(t.responseTimeMs)}</small></div>`).join('')}</div>
      <button class="back danger" data-act="remove">この履歴を削除</button>`;
}
function gauge(g,p) {
  const score = g.scores[p.id];
  return `<div class="gauge" style="--p:${color(p)}"><i style="width:${healthPercent(score,g.targetScore)}%"></i></div>`;
}
function scoreLine(g,p,active) {
  const score = g.scores[p.id], left = remainingScore(score,g.targetScore);
  return `<div class="score"><b>${face(p)} ${active?'の番':''}</b>${g.mode==='cricket'?`<span>あと ${7-g.claimedBlocks[p.id].length} 個</span>`:
    `<span>${score} / ${g.targetScore}点</span><strong class="${left<=g.finalZone?'near':''}">${score>g.targetScore?left+'点こえ':'あと '+left+'点'}</strong>`}</div>`;
}
function controls(g,p) {
  const n = g.pendingCharacters, cricket = g.mode==='cricket', can = n>0 && (cricket||n>=g.minimumCharacters);
  const score = g.scores[p.id], d = g.directions[p.id], next = calculateMove(score,d,n,g.targetScore);
  const hint = cricket ? (!n?'2〜8文字を集めよう':!CRICKET_BLOCKS.includes(n)?'対象外・交代':g.claimedBlocks[p.id].includes(n)?'獲得済み・交代':n+'文字を獲得！'):
    !can ? (n?'あと'+(g.minimumCharacters-n)+'文字以上':(g.minimumCharacters?g.minimumCharacters+'文字以上':'文字数を数えよう')+(d<0?'・引き算':'')):
    `${score} ${d===1?'＋':'−'} ${n} ＝ ${next.nextScore}点${next.won?' ぴったり！':next.crossedTarget?'・反転':''}`;
  return `<div class="controls">
    <div class="readout"><div id="timer"></div><div class="count" aria-live="polite"><b>${n}</b>文字</div></div>
    <div class="hint ${!cricket&&can&&next.won?'win':''}">${hint}</div>
    <div class="pad"><button class="minus" data-act="minus" ${disabled(!n)}>−1 文字</button>
    <button class="plus" data-act="plus" aria-label="1文字追加">＋1 <small>文字</small></button>
    <button class="confirm" data-act="confirm" ${disabled(!can)}>${icon('check')}確定</button></div>
    <button class="undo" data-act="undo" ${disabled(!g.turns.length)}>直前のターンを取り消す</button>
    </div>`;
}
function match(g) {
  if (g.status==='finished') return result(g);
  const current = g.players[g.currentPlayerIndex], cricket = g.mode==='cricket';
  const pause = `<button class="pause" data-act="pause" aria-label="ゲームを中断">${icon('pause')}</button>`;
  const pane = (p,top) => {
    const active = current.id===p.id;
    return `<section class="pane ${top?'top':''} ${active?'active':'wait'}" style="--p:${color(p)}"><div class="inside">
    ${scoreLine(g,p,active)}${cricket?blocks(g,p,active):''}
    ${active?controls(g,p):`<div class="waiting"><span>${face(p)}</span>つぎの番を待っています</div>`}
    </div></section>`;
  };
  if (g.players.length===2) {
    const [bottom,top]=g.players;
    const indicator=p=>cricket?`<span>${g.claimedBlocks[p.id].length} / 7</span>`:
      `<span>${remainingScore(g.scores[p.id],g.targetScore)}</span>${gauge(g,p)}<span class="other">${remainingScore(g.scores[p.id],g.targetScore)}</span>`;
    return `<div class="duel">${pane(top,true)}
      <div class="middle"><div>${indicator(bottom)}</div>${pause}<div>${indicator(top)}</div></div>
      ${pane(bottom,false)}</div>`;
  }
  return `<div class="multi"><div class="line">${pause}<b>${modeLabel(g)}</b><span>${g.turns.length+1}ターン</span></div>
  <div class="roster">${g.players.map(p=>`<div style="--p:${color(p)}" class="${current===p?'current':''}">
    <span>${face(p)}</span>${cricket?blocks(g,p,current===p):gauge(g,p)}<b>残り ${cricket?7-g.claimedBlocks[p.id].length:remainingScore(g.scores[p.id],g.targetScore)}</b></div>`).join('')}</div>
  ${pane(current,false)}</div>`;
}
function result(g) {
  const winner=g.players.find(p=>p.id===g.winnerId), start=formatResultStamp(g.startedAt), end=formatResultStamp(g.endedAt);
  return `<section class="sheet result"><div class="winner">🏆 ${face(winner)}</div><h1>${g.mode==='cricket'?'クリケット制覇！':g.targetScore+'点ぴったり！'}</h1>
    <h2>最終結果</h2>${[winner,...g.players.filter(p=>p!==winner)].map(p=>`<div class="row" style="--p:${color(p)}">
    <b>${face(p)}${p===winner?' 勝者':''}</b>
    ${g.mode==='cricket'?blocks(g,p)+'<b>'+g.claimedBlocks[p.id].length+'/7</b>':
      '<span>'+(p===winner?'ぴったり':g.scores[p.id]>g.targetScore?(g.scores[p.id]-g.targetScore)+'点こえ':'あと'+(g.targetScore-g.scores[p.id])+'点')+'</span><b>'+g.scores[p.id]+'点</b>'}
    </div>`).join('')}
    <p>${g.turns.length} ターン<small>開始　${start.date}　${start.time}</small><small>終了　${end.date}　${end.time}</small></p>
    <button class="primary" data-act="finish">結果を保存して終了</button>
    <button class="undo" data-act="undo">直前のターンを取り消す</button></section>`;
}
function drawClock() {
  const el = document.getElementById('timer'), g = data.activeGame;
  if (!el || !g) return;
  const sec = Math.ceil(g.timerRemainingMs/1000);
  el.className = !g.timerEnabled?'off':sec<=3?'danger':sec<=5?'warning':'';
  el.innerHTML = !g.timerEnabled?'時間制限なし':`${icon('clock')}<b>${sec}</b>秒<small>${g.timerRunning?'経過 '+formatDuration(g.turnLimitSeconds*1000-g.timerRemainingMs):'停止中'}</small>`;
}
function render() {
  app.className = view==='game' && data.activeGame?.status==='playing'?'playing':view==='home'?'lobby':'page';
  app.innerHTML = view==='game'?match(data.activeGame):view==='settings'?settings():view==='players'?players():view==='history'?historyPage():home();
  drawClock();
}
document.addEventListener('visibilitychange',()=>{ tick=Date.now(); persist(); });
window.addEventListener('pagehide',persist);
function updateTime() {
  const g=data.activeGame, now=Date.now(), dt=Math.max(0,now-tick);
  tick=now;
  if (view!=='game'||!g?.timerRunning||document.hidden) return;
  g.timerRemainingMs=Math.max(0,g.timerRemainingMs-dt);
  if (g.timerRemainingMs===0) { timeoutTurn(); render(); }
  else drawClock();
}
app.addEventListener('focusin',e=>{ if(e.target.tagName==='INPUT'&&e.target.type==='text') e.target.select(); });
app.addEventListener('change',e=>{
  const input=e.target, key=input.dataset.key;
  if (!key) return;
  if (view==='players') {
    const i=Number(input.closest('article').dataset.index), p=data.players[i];
    const value=key==='name'?extractPlayerEmoji(input.value)||p.name:input.value===''?null:Math.min(120,Math.max(0,Number(input.value)));
    savePlayer({...p,[key]:value,updatedAt:nowIso()});
    input.value=value??'';
    input.closest('article').querySelector('.portrait').textContent=data.players[i].name;
  } else if (view==='settings') {
    const digits=input.value.normalize('NFKC').replace(/\D/g,'');
    const value=input.type==='checkbox'?input.checked:digits?Math.min(+input.dataset.max,Math.max(+input.dataset.min,+digits)):data.settings[key];
    setData({...data,settings:{...data.settings,[key]:value}});
    if(input.type==='checkbox') render(); else input.value=value;
  }
});
app.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b||b.disabled)return;
  const i=Number(b.dataset.i), action=b.dataset.act, previous=data.activeGame, oldView=view;
  const restoreFocus=e.detail===0, oldIndex=Array.from(app.querySelectorAll('button')).indexOf(b);
  const actions={
    home:()=>setScreen('home'), players:()=>setScreen('players'), settings:()=>setScreen('settings'), history:()=>setScreen('history'),
    mode:()=>setData({...data,selectedMode:b.dataset.i}), select:()=>toggleSelected(data.players[i].id),
    earlier:()=>moveSelected(data.selectedPlayerIds[i],-1),swap:()=>moveSelected(data.selectedPlayerIds[1],-1),
    new:()=>{setScreen('players');addPlayer();},
    delete:()=>deletePlayer(data.players[b.closest('article').dataset.index].id),
    color:()=>savePlayer({...data.players[b.closest('article').dataset.index],color:PLAYER_COLORS[i],updatedAt:nowIso()}),
    start:startGame, resume:resumeGame, abandon:abandonGame, pause:pauseGame, plus:addCharacter, minus:deleteCharacter,
    confirm:confirmTurn, undo:undoTurn, finish:finishAndSave, json:exportAllJson,
    reset:()=>{if(confirm('保留中の対戦・プレイヤー・設定を初期化しますか？ 対戦履歴は残ります。'))setData({...makeDefaultData(),history:data.history});},
    clear:()=>{if(confirm('プレイヤー・設定・履歴をすべて削除しますか？'))setData(makeDefaultData());},
    detail:()=>{detail=i;window.scrollTo(0,0);},
    remove:()=>{if(confirm('この対戦履歴を削除しますか？')){setData({...data,history:data.history.filter((_,i)=>i!==detail)});setScreen('history');}},
    copy:()=>detail===null?copyAllGames():copyGame(data.history[detail]),
    text:()=>detail===null?downloadText('zero-one-shiritori-all-ai.txt',allGamesToAiText(data.history)):downloadText('zero-one-shiritori-ai.txt',gameToAiText(data.history[detail]))
  };
  if (view==='game' && ['confirm','plus','minus','pause'].includes(action)) {
    updateTime();
    if (previous!==data.activeGame) return;
  }
  if (action==='guide') { const guide=document.getElementById('guide'); guide.showModal(); guide.scrollTop=0; return; }
  actions[action]();
  if (['copy','text','json'].includes(action)) return;
  if (oldView!==view || previous?.currentPlayerIndex!==data.activeGame?.currentPlayerIndex) tick=Date.now();
  render();
  if (action==='new') app.querySelector('.editor:last-of-type')?.scrollIntoView({block:'center'});
  if (restoreFocus && oldView===view) {
    const next=app.querySelectorAll('button')[oldIndex];
    if(next?.dataset.act===action)next.focus({preventScroll:true});
  }
});
render();
window.setInterval(updateTime,100);
