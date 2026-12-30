import assert from 'node:assert/strict';
import {cards,blank,variant,upcoming,mark,results} from '../study.js';
import data from '../data/variants.js';

const rows=data.trim().split('\n').map(line=>line.split('|'));
assert.deepEqual(rows.map(row=>row[0]),cards.map(c=>c.ch));
const seen=new Set();
let changed=0;
for(const [idx,c] of cards.entries()){
  const [ch,marked,...templates]=rows[idx];
  assert.equal(templates.length,2);
  for(const text of templates)assert.equal(text.split('*').length,2,ch);
  assert.equal(marked.replace(/[【】]/g,''),c.yomi,ch);
  const [left,reading,right]=marked.split(/[【】]/);
  const alt=variant(ch,1);
  assert.equal(alt.before,templates[0].split('*')[0]+left);
  assert.equal(alt.reading,reading);
  assert.equal(alt.after,right+templates[0].split('*')[1]+'。');
  if(variant(ch,1).reading!==c.reading)changed++;
  for(const i of [0,1,2]){
    const q=variant(ch,i),p=q.phrase;
    assert.equal(q.variant,i);
    assert.equal(q.paths,c.paths);
    const line=q.before+q.reading+q.after;
    assert.match(line,/^[ぁ-んー 、。「」？！]+$/u);
    assert.match(q.reading,/^[ぁ-んー]+$/u);
    const normalized=line.replaceAll(' ','');
    assert.ok(!seen.has(normalized),line);
    seen.add(normalized);
    if(p){
      assert.ok(p.word.includes(ch),ch);
      assert.equal(line.slice(p.start,p.start+p.yomi.length),p.yomi,ch);
      assert.ok(p.start<=q.before.length&&q.before.length+q.reading.length<=p.start+p.yomi.length,ch);
    }
  }
  let s=blank(),t=500;
  for(const id of [0,1,2,0]){
    const q=upcoming(s,ch);
    assert.equal(q.variant,id);
    s=JSON.parse(JSON.stringify(s));
    assert.equal(upcoming(s,ch),q);
    assert.ok(mark(s,ch,id!==1,t));
    assert.equal(mark(s,ch,true,t),false);
    const [[key,ok,stored=0]]=results(s,t);
    assert.equal(ok,id!==1);
    assert.equal(variant(key,stored),q);
    t=s.log[ch].due;
  }
  delete s.log[ch].variant;
  assert.equal(upcoming(s,ch).variant,1);
  assert.equal(upcoming(blank(),ch),c);
}
assert.equal(seen.size,3078);
console.log(seen.size,'unique prompts,',changed,'characters with different marked readings. Rotation and history OK.');
