import {STAGES, STEP, STORAGE_KEY, FIXED_STEP, CENTER, clamp, shapeLabel, formatTime, laneLength,
    createField,fire,advance} from './physics.js';
import {draw} from './field.js';

const $=id=>document.getElementById(id);
const $$=selector=>[...document.querySelectorAll(selector)];
const main=document.querySelector('main'), menu=$('settings');
const two=n=>String(n).padStart(2,'0');
let audioCtx, previous=null, acc=0, replay=null, hold=0, slow=1, dirty=true;
const prefs = {soundEnabled:true, intersectionSound:'chip',tryMode:'limited'};
function newRun(index=0,original=false){
    return {field:createField(index,original),tries:5,active:0,total:0,hits:0,results:[],done:false};
}
let run=newRun(), practice=null;
const current=()=>practice||run;
const infinite=()=>!!practice||prefs.tryMode==='infinite';
function save(){
    const {field,...stats}=run;
    const snapshot={...stats,prefs,index:field.stage.id-1,tick:field.tick,
        shots:field.balls.filter(b=>!b.red).map(b=>b.birth),status:field.status,impact:field.impact};
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(snapshot))}catch{}
}
function restore(){
    try{
        const record=JSON.parse(localStorage.getItem(STORAGE_KEY));
        if(!record)return;
        const {index,tick,shots,status,impact,tries,active,total,hits,results,done}=record;
        if(!Number.isInteger(index)||!STAGES[index]||!Number.isSafeInteger(tick)||tick<0||
           !Number.isInteger(tries)||tries<0||tries>5||![active,total,hits].every(Number.isFinite)||
           !Array.isArray(results)||!results.every(r=>Number.isInteger(r.id)&&r.id>=1&&r.id<=27&&Number.isFinite(r.time)&&Number.isFinite(r.hits))||
           !Array.isArray(shots)||!shots.every(t=>Number.isInteger(t)&&t>=0&&t<=tick)||
           !['ready','failed','verify','clear'].includes(status))return;
        const field=createField(index);
        if(shots.length>field.lanes.length||status==='ready'&&shots.length===field.lanes.length||
          (status==='clear'||status==='verify')&&shots.length!==field.lanes.length)return;
        for(const birth of shots){field.tick=birth;fire(field)}
        field.tick=tick;
        for(const b of field.balls){
            const distance=(tick-(b.birth??0))*STEP;
            b.phase+=distance;
            if(!b.red)b.distance=distance;
        }
        if(status==='failed'){
            if(!impact||![impact.at.x,impact.at.y,impact.tick].every(Number.isFinite)||!field.balls[impact.i]||!field.balls[impact.j])return;
            field.impact=impact;
        }
        field.status=status;
        prefs.tryMode=record.prefs.tryMode==='infinite'?'infinite':'limited';
        prefs.soundEnabled=record.prefs.soundEnabled!==false;
        if(['click','chip','ping'].includes(record.prefs.intersectionSound))prefs.intersectionSound=record.prefs.intersectionSound;
        run={field,tries,active,total,hits,results,done:Boolean(done)};
    }catch{}
}
function syncSettings(){
    $('sound').setAttribute('aria-pressed',prefs.soundEnabled);
    for(const [key,value] of Object.entries({mode:prefs.tryMode,rate:slow,tone:prefs.intersectionSound,sound:prefs.soundEnabled?'on':'off'})){
        for(const el of $$('[data-'+key+']'))el.setAttribute('aria-pressed',el.dataset[key]===String(value));
    }
    $('back').hidden=!practice;
    $('reset').hidden=!!practice;
    $('resume').textContent=practice?'練習に戻る':'ゲームに戻る';
    for(const el of $$('[data-index]'))el.classList.toggle('current',+el.dataset.index===current().field.stage.id-1&&(el.id==='original')===current().field.original);
}
function tab(name){
    for(const b of $$('[data-tab]')){
        const on=b.dataset.tab===name;
        b.setAttribute('aria-pressed',on);
        $(b.dataset.tab).hidden=!on;
        if(on)$('title').textContent='NEON LANE / '+b.textContent;
    }
    document.querySelector('.scroll').scrollTop=0;
    syncSettings();
}
function openMenu(name='options'){tab(name);menu.showModal();previous=null;save()}
function closeMenu(){menu.close();previous=null;dirty=true;render()}
function resetClock(){previous=null;replay=null;acc=0;hold=0;dirty=true}
function begin(index,original=false){
    practice=newRun(index,original);
    resetClock();closeMenu();
}
function leave(){
    practice=null;
    resetClock();closeMenu();
}
function toggleSound(on){
    prefs.soundEnabled=on;
    if(on)ensureAudio();else if(audioCtx?.state==='running')audioCtx.suspend().catch(()=>{});
    syncSettings();save();
}
$('stages').innerHTML=['CIRCLE','SQUARE','HEXAGON'].map((name,i)=>
    `<h3>${name}</h3><div class="numbers">${Array.from({length:9},(_,j)=>`<button data-index="${9*i+j}">${two(9*i+j+1)}</button>`).join('')}</div>`).join('');
$('menu').onclick=()=>openMenu(practice?'practice':'options');
$('close').onclick=$('resume').onclick=closeMenu;
$('back').onclick=leave;
$('sound').onclick=()=>toggleSound(!prefs.soundEnabled);
$('reset').onclick=()=>{
    if(confirm('進行中の本番と今回の記録を消して、ステージ01から始めますか？')){
        run=newRun();resetClock();closeMenu();save();
    }
};
menu.addEventListener('cancel',e=>{e.preventDefault();closeMenu()});
menu.addEventListener('click',e=>{
    const el=e.target.closest('button');if(!el)return;
    const d=el.dataset;
    if(d.tab)tab(d.tab);
    if(d.mode){
        if(d.mode==='limited' && run.tries===0 && run.field.status!=='failed' && !run.done) {
            if(!confirm('本番の残り回数は0です。通常モードで最初から始めますか？'))return;
            run=newRun();resetClock();
        }
        prefs.tryMode=d.mode;
    }
    if(d.sound)toggleSound(d.sound==='on');
    if(d.rate)slow=Number(d.rate);
    if(d.tone){
        prefs.intersectionSound=d.tone;
        const ctx=ensureAudio();
        if(ctx?.state==='suspended')ctx.resume().then(()=>playIntersectionTone(CENTER)).catch(()=>{});
        else playIntersectionTone(CENTER);
    }
    if(d.index!==undefined){ensureAudio();begin(+d.index,el.id==='original')}
    syncSettings();save();
});
function resumeAudio(){
    if(prefs.soundEnabled)ensureAudio();
}
function action(){
    if(menu.open || document.hidden)return;
    resumeAudio();
    const r=current(),f=r.field;
    if(r.done){
        if(practice)begin(f.stage.id-1,f.original);
        else run=newRun();
        resetClock();
    }else if(f.status==='failed'){
        if(!infinite()&&!r.tries){
            r.done=true;
        }else{
            r.field=createField(f.stage.id-1,f.original);
        }
        resetClock();
    }else if(f.status==='ready'){
        fire(f);
    }else if(practice&&f.status==='clear'){
        begin(f.stage.id-1,f.original);
    }else return;
    dirty=true;save();render();
}
$('action').addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();action();
});
$('action').addEventListener('click',e=>{if(e.detail===0)action()});
document.addEventListener('keydown',e=>{
    if(menu.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'){e.preventDefault();openMenu();return}
    if(e.code==='Space'&&(e.target===document.body||e.target===$('action')||!e.target.matches(':focus-visible'))){
        e.preventDefault();if(!e.repeat)action();
    }
});
$('assist').onclick=()=>{
    const f=current().field;
    if(f.status==='failed'){
        replay=replay===null?Math.max(0,f.impact.tick-1.5/FIXED_STEP):null;
        previous=null;dirty=true;render();
    }else if(practice&&f.status==='clear'&&f.stage.id<27)begin(f.stage.id);
    else if(practice)openMenu('practice');
    else openMenu('help');
};
function hitOrClear(r){
    const f=r.field;
    if(f.status==='failed'){
        r.hits++;
        if(!infinite())r.tries=Math.max(0,r.tries-1);
    }else{
        r.results.push({id:f.stage.id,hits:r.hits,time:r.active});
    }
    hold=0;save();render();
}
function nextStage(){
    if(run.field.stage.id===STAGES.length)run.done=true;
    else{
        run.field=createField(run.field.stage.id);
        run.active=0;run.hits=0;
    }
    resetClock();save();render();
}
function report(r){
    const rows=r.results.slice();
    if(r.field.status==='failed')rows.push({id:r.field.stage.id,time:r.active,hits:r.hits,fail:true});
    $('report').innerHTML=`<h2>${r.results.length===27?'COMPLETE':'RUN END'}</h2>
      <dl><dt>クリア</dt><dd>${r.results.length} / 27</dd><dt>到達ステージ</dt><dd>${two(r.field.stage.id)}</dd>
      <dt>総時間</dt><dd>${formatTime(r.total)}</dd><dt>消費 TRY</dt><dd>${5-r.tries} / 5</dd></dl>
      <h3>STAGE ／ 結果 ／ 時間 ／ 衝突</h3>
      ${rows.map(v=>`<p><span>${two(v.id)}</span><span>${v.fail?'END':'CLEAR'}</span><span>${formatTime(v.time)}</span><span>×${v.hits}</span></p>`).join('')}`;
}
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function progress(){
    const r=current(), f=r.field;
    text('time',formatTime(r.active));
    if(f.status==='verify'){
        const ball=f.balls.at(-1),part=ball.distance/laneLength(ball.lane);
        const left=Math.ceil((4-part)*laneLength(ball.lane)/STEP*FIXED_STEP*10)/10;
        text('actionCode',left.toFixed(1)+' s');
        text('lane','判定　'+(Math.min(3,Math.floor(part))+1)+' / 4');
        for(const [i,el] of [...$('segments').children].entries())el.style.setProperty('--fill',clamp(part-i,0,1)*100+'%');
    }
}
function render(){
    const r=current(), f=r.field, s=f.stage;
    const mode=r.done?'end':f.status;
    main.dataset.state=mode;
    $('report').hidden=!r.done;
    if(r.done)report(r);
    text('context',practice?'練習 '+slow+'×':'STAGE');
    text('stage',two(s.id));text('fieldName',shapeLabel(s.shape));text('level','LEVEL '+two(s.difficulty));
    $('shape').innerHTML=s.shape==='circle'?'<circle cx="18" cy="18" r="15"/>':s.shape==='square'?'<rect x="4" y="4" width="28" height="28"/>':'<path d="M18 2L32 10V26L18 34L4 26V10Z"/>';
    text('left',infinite()?'∞':String(r.tries));
    $('tries').innerHTML=Array.from({length:5},(_,i)=>`<i class="${!infinite()&&i>=r.tries?'off':''}"></i>`).join('');
    let msg='',btn='',code='',assist='',locked=false, label='LANE', count=f.lanes.length;
    if(mode==='ready'){
        msg=s.id===1?'光るレーンに球を発射':s.id===2?'交点で赤い球とぶつからないように発射':f.cursor?'次の交点を通るタイミングを読む':'緑のレーンから順に発射';
        if(practice){msg=f.original?'27　元の配置':'練習　'+slow+'×';assist='面を選ぶ'}
        btn='発 射';code='LAUNCH';
    }else if(mode==='verify'){
        msg='最後の球が2往復すればクリア';count=4;
        btn='判定中';code='…';locked=true;
    }else if(mode==='clear'){
        msg='STAGE CLEAR';
        if(practice){
            btn='もう一度';code='RETRY';assist=s.id<27?'次の面':'面を選ぶ';
        }else{btn=s.id===27?'全ステージ完了':'次のステージへ';locked=true}
    }else if(mode==='failed'){
        const {i,j}=f.impact;
        const name=k=>f.balls[k].red?'赤球 '+(k+1):'白球 '+(f.lanes.indexOf(f.balls[k].lane)+1);
        msg=replay===null?name(i)+' × '+name(j)+'　衝突':'再生中　0.25×';
        assist=replay===null?'リプレイ':'停止';
        btn=!infinite()&&!r.tries?'結果を見る':'もう一度';
        code=!infinite()&&!r.tries?'RESULT':'RETRY';
    }else{
        msg=r.results.length===27?'全27面をクリア':'今回の挑戦は終了しました';
        btn='最初から';code='RESTART';
    }
    text('message',msg);text('actionName',btn);text('actionCode',code);$('actionCode').hidden=!code;
    $('action').disabled=locked;$('action').setAttribute('aria-label',btn.replaceAll(' ',''));
    $('assist').hidden=!assist;text('assist',assist);
    $('lane').innerHTML=label+' <b>'+two(Math.min(count,f.cursor+(mode==='ready'?1:0)))+'</b> / '+two(count);
    $('segments').innerHTML=Array.from({length:count},(_,i)=>`<i style="--fill:${i<f.cursor?100:0}%"></i>`).join('');
    document.querySelector('.telemetry').hidden=$('segments').hidden=r.done;
    progress();dirty=true;
}
function frame(now){
    const dt=previous===null?0:clamp((now-previous)/1000,0,.05);
    previous=now;
    const r=current(),f=r.field;
    if(!menu.open&&!document.hidden&&!r.done){
        if(f.status==='ready'||f.status==='verify'){
            acc+=dt*(practice?slow:1);
            while(acc>=FIXED_STEP){
                acc-=FIXED_STEP;
                advance(f,prefs.soundEnabled?playReflectionTone:null,prefs.soundEnabled?playIntersectionTone:null);
                r.active+=1000*FIXED_STEP;r.total+=1000*FIXED_STEP;
                if(f.status==='failed'||f.status==='clear'){hitOrClear(r);break}
            }
            progress();dirty=true;
        }else if(f.status==='clear'&&!practice){
            hold+=dt;if(hold>1.05)nextStage();
        }else if(replay!==null){
            replay+=dt*.25/FIXED_STEP;
            if(replay>=f.impact.tick){replay=null;render()}
            dirty=true;
        }
    }
    if(dirty){
        const scene=current().field;
        draw(scene,now,replay??scene.impact?.tick??scene.tick,replay!==null);
        dirty=false;
    }
    requestAnimationFrame(frame);
}
window.addEventListener('resize',()=>dirty=true);
document.addEventListener('visibilitychange',()=>{previous=null;dirty=true;save()});
window.addEventListener('pagehide',save);
window.addEventListener('pageshow',()=>{previous=null;dirty=true});
window.setInterval(()=>{if(!practice&&!document.hidden&&!menu.open&&['ready','verify'].includes(run.field.status))save()},3000);


const ensureAudio = ()=>{
    if (!prefs.soundEnabled || typeof window === "undefined") return null;
    const AudioContextConstructor = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextConstructor) return null;
    if (!audioCtx) { try {audioCtx = new AudioContextConstructor();} catch {return null} }
    const context = audioCtx;
    if (context.state === "suspended") context.resume().catch(()=>{});
    return context;
};
const playIntersectionTone = (point, sound = prefs.intersectionSound)=>{
    const context = audioCtx;
    if (!context || context.state !== "running") return;
    const now = context.currentTime;
    const sounds = {
        click: {
            frequency: 932.33,
            type: "square",
            peak: 0.01,
            duration: 0.032
        },
        ping: {
            frequency: 783.99,
            type: "sine",
            peak: 0.02,
            duration: 0.088
        },
        chip: {
            frequency: 523.25,
            type: "triangle",
            peak: 0.018,
            duration: 0.052
        }
    };
    const selected = sounds[sound];
    const gain = context.createGain();
    const panner = context.createStereoPanner?.() || context.createGain();
    const oscillator = context.createOscillator();
    panner.pan?.setValueAtTime(clamp((point.x - CENTER.x) / 500, -0.72, 0.72), now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(selected.peak, now + 0.0025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + selected.duration);
    oscillator.type = selected.type;
    oscillator.frequency.setValueAtTime(selected.frequency, now);
    oscillator.connect(gain);
    gain.connect(panner);
    panner.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + selected.duration + 0.005);
};
const playReflectionTone = (point)=>{
    const context = audioCtx;
    if (!context || context.state !== "running") return;
    const now = context.currentTime;
    const frequency = 196;
    const gain = context.createGain();
    const panner = context.createStereoPanner?.() || context.createGain();
    const oscillator = context.createOscillator();
    panner.pan?.setValueAtTime(clamp((point.x - CENTER.x) / 500, -0.72, 0.72), now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.052, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.connect(gain);
    gain.connect(panner);
    panner.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.09);
};
restore();syncSettings();render();requestAnimationFrame(frame);
