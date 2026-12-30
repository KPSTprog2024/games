// Run with Node 24, no dependencies.
import assert from 'node:assert/strict';
import {cards,levels,byChar,books,drawings,kana,match,blank,mark,stable,weak,batch,day,start,awards,streak,count} from '../study.js';
import {grades} from '../data/grades.js';
import {parts} from '../data/parts.js';
import {phrases} from '../data/phrases.js';
assert.deepEqual(grades.map(x=>x.length),[80,160,200,202,193,191]);
assert.equal(new Set(grades.join('')).size,1026);
assert.equal(Object.keys(parts).length,1026);
for(const [i,g] of grades.entries()){
  const rows=books[i].trim().split('\n');
  assert.deepEqual(rows.map(x=>x.split('|')[0]),[...g]);
  assert.ok(rows.every(x=>x.split('|').length===6));
  assert.equal(Object.keys(drawings[i]).length,g.length);
}
const questions=new Set();
for(const c of cards){
  const {ch,grade,paths,on,kun,glyph,name,word,yomi,before,reading,after}=c;
  assert.ok(grades[grade-1].includes(ch)&&glyph&&name&&word.includes(ch)&&yomi);
  assert.ok(paths.length>0&&paths.every(d=>/^[Mm][\d., MLHVCSQTAZlhvcsqtaz-]+$/.test(d)),ch);
  const line=before+reading+after;
  assert.match(line,/^[ぁ-んー 、。「」？！]+$/u);
  assert.match(reading,/^[ぁ-んー]+$/u);
  assert.ok([on,kun].join('・').split('・').some(r=>kana(r.split('.')[0])===reading),ch);
  assert.ok(!questions.has(line),line);questions.add(line);
  assert.ok(match(c,ch)&&match(c,name)&&match(c,reading));
  const p=phrases[ch];
  if(p){
    assert.ok(p.word.includes(ch)&&line.includes(p.yomi),ch);
    assert.ok(line.indexOf(p.yomi)<=before.length&&line.indexOf(p.yomi)+p.yomi.length>=before.length+reading.length,ch);
  }
}
assert.equal(cards.reduce((s,c)=>s+c.n,0),9662);
for(const g of levels){
  const s=blank();s.grades=[g];
  start(s,100);
  assert.equal(s.queue.length,30);
  assert.equal(new Set(s.queue).size,30);
  assert.ok(s.queue.every(ch=>byChar[ch].grade===g));
  const first=s.queue[0];
  assert.equal(mark(s,first,false,100),true);
  assert.ok(weak(s.log[first]));
  assert.equal(mark(s,first,true,100),false);
  assert.equal(count(s.days[100]),1);
  assert.ok(!batch(s,100).includes(first));
  assert.equal(batch(s,101)[0],first);
  let t=101;
  for(const d of [1,3,7,14,30,60,60]){
    assert.ok(mark(s,first,true,t));
    assert.equal(s.log[first].gap,d);
    assert.equal(stable(s.log[first]),d>=7);
    assert.equal(weak(s.log[first]),d<7);
    t+=d;
  }
  assert.ok(mark(s,first,false,t));
  assert.ok(weak(s.log[first]));
  assert.equal(streak(s,102),3);
}
const state=blank();
for(const c of cards){
  for(const t of [10,11,14])mark(state,c.ch,true,t);
}
assert.equal(awards(state).length,26);
assert.deepEqual(batch(state,20),[]);
assert.equal(batch(state,21).length,30);
assert.equal(day(new Date(2027,0,1))-day(new Date(2026,11,31)),1);
console.log(questions.size+' unique questions, 9662 strokes, '+Object.keys(phrases).length+' phrases, schedule tests passed');
import {pairs} from '../data/pairs.js';
for(const [chars,question,tip,selection] of pairs){
  assert.ok(question&&tip);
  [...chars].forEach((ch,i)=>{
    assert.ok(byChar[ch]);
    if(selection)assert.ok(selection[i]>=-1&&selection[i]<=byChar[ch].n);
  });
}
console.log(pairs.length+' comparison lessons passed');

import {recoverToday,results} from '../study.js';
import {directory,directoryKey,playerKey,originalKey,storage,withName} from '../profiles.js';
const original=blank();
start(original,500);
const [one,two,three]=original.queue;
mark(original,one,true,500);
mark(original,two,false,500);
delete original.days[500].items;
original.days[499]={hit:2,miss:0};
assert.equal(recoverToday(original,500),true);
assert.equal(recoverToday(original,500),false);
assert.equal(original.days[500].recovered,2);
assert.deepEqual(results(original,499),[]);
assert.deepEqual(results(original,500,'hit'),[[one,true]]);
assert.deepEqual(results(original,500,'miss'),[[two,false]]);
assert.equal(mark(original,two,true,500),false);
assert.equal(mark(original,three,true,500),true);
assert.deepEqual(results(original,500),[[one,true],[two,false],[three,true]]);
assert.equal(mark(original,two,true,501),true);
assert.deepEqual(results(original,500,'miss'),[[two,false]]);
assert.deepEqual(results(original,501),[[two,true,1]]);
assert.equal(results(state,10).length,1026);
const memory=new Map();
const local=storage(()=>({getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}));
assert.equal(playerKey(0),originalKey);
local.write(originalKey,original);
let people=directory(local.read(directoryKey));
people=withName(people,0,' あお ',2);
assert.throws(()=>withName(people,null,'あお',1));
assert.throws(()=>withName(people,null,' ',1));
people=withName(people,null,'そら',3);
local.write(directoryKey,people);
assert.equal(directory(local.read(directoryKey)).active,1);
const sibling={...blank(),goal:5,grades:[1]};
start(sibling,500);
mark(sibling,sibling.queue[0],false,500);
local.write(playerKey(1),sibling);
assert.deepEqual(JSON.parse(local.read(playerKey(1))),sibling);
local.write(playerKey(1),blank());
assert.deepEqual(JSON.parse(local.read(playerKey(0))),original);
const blocked=storage(()=>{throw Error('storage unavailable')});
blocked.write(playerKey(0),original);
blocked.write(playerKey(1),sibling);
assert.ok(blocked.temporary);
assert.deepEqual(JSON.parse(blocked.read(playerKey(0))),original);
assert.deepEqual(JSON.parse(blocked.read(playerKey(1))),sibling);
console.log('Legacy migration, daily results and independent learner storage passed');


assert.deepEqual(levels.map(g=>cards.filter(c=>c.grade===g).reduce((n,c)=>n+c.n,0)),
  [400,1318,1881,1995,2047,2021]);
for (const [ch,reading] of Object.entries({媛:'えひめ',茨:'いばらき',潟:'にいがた',阪:'おおさか',滋:'しが',副:'ふくいいんちょう',臣:'だいじん',模:'きぼ',郵:'ゆうびんきょく'})){
  assert.equal(phrases[ch].yomi,reading);
  assert.ok(match(byChar[ch],reading));
}
for (const [ch,p] of Object.entries(phrases)) {
  const c=byChar[ch];
  assert.ok(c&&p.word.includes(ch)&&p.yomi.includes(c.reading));
}
const legacy={...blank(),grades:[1,2,3],queue:['雨','雪','雲'],session:day()};
assert.ok(batch(legacy).every(ch=>byChar[ch].grade<=3));
assert.deepEqual(legacy.queue,['雨','雪','雲']);
console.log('Grade-specific stroke totals, phrase readings and old grade selections passed');
