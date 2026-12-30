import {grades} from './data/grades.js?v=4';
import {phrases} from './data/phrases.js?v=4';
import {parts} from './data/parts.js?v=4';
import g1 from './data/g1.js';
import g2 from './data/g2.js?v=5';
import g3 from './data/g3.js?v=5';
import g4 from './data/g4.js?v=5';
import contexts from './data/variants.js';
import g5 from './data/g5.js';
import g6 from './data/g6.js';
import p1 from './data/paths1.js';
import p2 from './data/paths2.js';
import p3 from './data/paths3.js';
import p4 from './data/paths4.js';
import p5 from './data/paths5.js';
import p6 from './data/paths6.js';

export const books=[g1,g2,g3,g4,g5,g6], drawings=[p1,p2,p3,p4,p5,p6];
export const levels=grades.map((_,i)=>i+1);
export const cards=grades.flatMap((letters,i)=>{
  const rows=new Map(books[i].trim().split('\n').map(row=>[row[0],row]));
  return [...letters].map(ch=>{
    const [,on,kun,line,word,yomi]=rows.get(ch).split('|');
    const [before,reading,after]=line.split(/[【】]/);
    const paths=drawings[i][ch];
    const p=phrases[ch];
    const phrase=p?{...p,start:(before+reading+after).indexOf(p.yomi)}:null;
    return {ch,variant:0,phrase,grade:i+1,on,kun,before,reading,after,word,yomi,paths,n:paths.length,...parts[ch]};
  });
});
export const byChar=Object.fromEntries(cards.map(c=>[c.ch,c]));
// Keep the original question at index 0 for existing logs and unfinished exams.
// All three contexts share one character record, including its stroke data.
export const variantIds=[0,1,2];
function inContext(c,id,template,phrase,offset,reading){
  const [prefix,suffix]=template.split('*');
  const yomi=phrase?.yomi||reading;
  return {...c,variant:id,phrase:phrase?{...phrase,start:prefix.length}:null,
    before:prefix+yomi.slice(0,offset),reading,after:yomi.slice(offset+reading.length)+suffix+'。'};
}
const questions=Object.fromEntries(contexts.trim().split('\n').map(row=>{
  const [ch,marked,second,third]=row.split('|');
  const c=byChar[ch], [prefix,reading]=marked.split(/[【】]/);
  return [ch,[c,
    inContext(c,1,second,{word:c.word,yomi:c.yomi},prefix.length,reading),
    inContext(c,2,third,c.phrase,c.phrase?c.before.length-c.phrase.start:0,c.reading)]];
}));
export function variant(ch,id=0){
  return questions[ch]?.[id]||byChar[ch];
}
export function upcoming(state,ch){
  const prev=state.log[ch];
  return variant(ch,prev?((prev.variant??0)+1)%variantIds.length:0);
}
export const intervals=[1,3,7,14,30,60];
export const blank=()=>({grades:[...levels],goal:30,log:{},days:{},awards:[],queue:[],session:'',pace:1});
export const stable=r=>r?.gap>=7;
export const weak=r=>!!r?.miss&&!stable(r);
export const count=r=>r?r.hit+r.miss:0;
export function day(d=new Date()){
  return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
}
export function streak(state,today=day()){
  let i=state.days[today]?today:today-1,n=0;
  while(state.days[i--])n++;
  return n;
}
export function shuffled(xs){
  let a=[...xs];
  for(let i=a.length-1;i>0;i--){
    let j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
// The queue is finite. Unfinished reviews take precedence over adding more new words.
export function batch(state,today=day(),limit=state.goal){
  const allowed=cards.filter(c=>state.grades.includes(c.grade)).map(c=>c.ch);
  const due=allowed.filter(ch=>state.log[ch]?.due<=today);
  const fresh=shuffled(allowed.filter(ch=>!state.log[ch]));
  due.sort((a,b)=>state.log[a].due-state.log[b].due||state.log[b].miss-state.log[a].miss);
  const queue=[];
  while(queue.length<limit&&(due.length||fresh.length)){
    if(due.length)queue.push(due.shift());
    if(fresh.length&&queue.length<limit&&due.length<limit-queue.length)queue.push(fresh.shift());
  }
  return queue;
}
export function start(state,today=day(),extra=false){
  state.session=today;
  state.queue=batch(state,today,extra?state.goal:Math.max(0,state.goal-count(state.days[today])));
}
// The previous release stored a date and an interval per character, but no
// answer order. Only today's set can be reconstructed in full this way.
export function recoverToday(state,today=day()){
  const stats=state.days[today];
  if(!stats||Array.isArray(stats.items))return false;
  stats.items=Object.entries(state.log)
    .filter(([ch,r])=>byChar[ch]&&r.last===today)
    .map(([ch,r])=>[ch,r.gap>0]);
  stats.recovered=stats.items.length;
  return true;
}
export function results(state,date,filter='all'){
  return (state.days[date]?.items||[]).filter(([,ok])=>filter==='all'||(filter==='hit')===ok);
}
export function mark(state,ch,ok,today=day()){
  const old=state.log[ch]||{hit:0,miss:0,gap:0};
  // Practising from the catalogue, or again on the same day, cannot advance the schedule.
  if(old.due>today)return false;
  recoverToday(state,today);
  const gap=ok?intervals[Math.min(intervals.indexOf(old.gap)+1,intervals.length-1)]:0;
  const id=upcoming(state,ch).variant;
  state.log[ch]={variant:id,hit:old.hit+Number(ok),miss:old.miss+Number(!ok),gap,last:today,due:today+(gap||1)};
  const stats=state.days[today]??={hit:0,miss:0,items:[]};
  stats.items.push(id?[ch,ok,id]:[ch,ok]);
  stats[ok?'hit':'miss']++;
  state.queue=state.queue.filter(x=>x!==ch);
  return true;
}
export function awards(state){
  const earned=cards.filter(c=>stable(state.log[c.ch]));
  const list=[];
  for(let i=50;i<=earned.length;i+=50)list.push(i+'字が みについた！');
  for(const g of levels)if(cards.filter(c=>c.grade===g).every(c=>stable(state.log[c.ch])))list.push(g+'年生の かん字を クリア！');
  return list.filter(x=>!state.awards.includes(x));
}
export const kana=s=>s.normalize('NFKC').replace(/[ァ-ヶ]/g,m=>String.fromCodePoint(m.codePointAt(0)-96)).replace(/[.\s]/g,'');
export function match(c,query){
  const q=kana(query);
  return [c.ch,c.on,c.kun,c.word,c.yomi,c.reading,c.name,c.glyph,phrases[c.ch]?.word||'',phrases[c.ch]?.yomi||''].some(s=>kana(s).includes(q));
}
export function counsel(state){
  const rows=cards.filter(c=>state.log[c.ch]);
  const tricky=rows.filter(c=>weak(state.log[c.ch])).sort((a,b)=>state.log[b.ch].miss-state.log[a.ch].miss);
  const describe=c=>{
    const r=state.log[c.ch];
    return c.ch+'（'+c.grade+'年、'+c.n+'画、'+c.name+'、思い出せた'+r.hit+'回、もう少し'+r.miss+'回、間隔'+r.gap+'日）';
  };
  return ['小学生の漢字学習を見守る漢字賢者として、子どもと保護者に短い助言をお願いします。',
    'これは答えを確かめた後の自己評価です。自動採点ではありません。本人の力を断定せず、少数の記録は仮説として扱い、他の子と比較しないでください。',
    '具体的な記録を挙げて、できるようになったこと、別の説明も考えた上で試したい工夫、本人への観察の問い、次の7日間の短い練習案を順に示してください。',
    ...levels.map(g=>g+'年で取り組んだ字は'+rows.filter(c=>c.grade===g).length+'字'),
    '復習したい字（最大15字）',...tricky.slice(0,15).map(describe),
    '復習間隔が7日以上の字（最大15字）',...rows.filter(c=>stable(state.log[c.ch])).slice(0,15).map(describe)
  ].join('\n');
}
