// Run with Node 24, no dependencies.
import assert from 'node:assert/strict';
import {cards,levels,byChar,books,drawings,kana,match,blank,mark,stable,weak,batch,day,start,awards,streak,count} from '../study.js';
import {grades} from '../data/grades.js';
import {parts} from '../data/parts.js';
import {phrases} from '../data/phrases.js';
assert.deepEqual(grades.map(x=>x.length),[80,160,200]);
assert.equal(new Set(grades.join('')).size,440);
assert.equal(Object.keys(parts).length,440);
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
  assert.ok(paths.length>0&&paths.every(d=>/^M[\d., MLHVCSQTAZlhvcsqtaz-]+$/.test(d)),ch);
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
assert.equal(cards.reduce((s,c)=>s+c.n,0),3599);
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
assert.equal(awards(state).length,11);
assert.deepEqual(batch(state,20),[]);
assert.equal(batch(state,21).length,30);
assert.equal(day(new Date(2027,0,1))-day(new Date(2026,11,31)),1);
console.log(questions.size+' unique questions, 3599 strokes, '+Object.keys(phrases).length+' phrases, schedule tests passed');
import {pairs} from '../data/pairs.js';
for(const [chars,question,tip,selection] of pairs){
  assert.ok(question&&tip);
  [...chars].forEach((ch,i)=>{
    assert.ok(byChar[ch]);
    if(selection)assert.ok(selection[i]>=-1&&selection[i]<=byChar[ch].n);
  });
}
console.log(pairs.length+' comparison lessons passed');
