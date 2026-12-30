import assert from 'node:assert/strict';
import {blank,byChar,start,variant} from '../study.js?v=5';
import {banks,range,round,correct,retry,score,record} from '../challenge.js';
for(const [level,count] of [[10,80],[9,240],[8,440],[7,642],[6,835],[5,1026]]) {
  const chars=new Set(range(level).map(c=>c.ch));
  assert.equal(chars.size,count);
  const check=s=>{for(const ch of String(s))if(/[一-龠]/.test(ch))assert.ok(chars.has(ch),level+'級 '+ch)};
  for(const row of banks.readings)if(chars.has(row.ch))check(row.word);
  if(level===5)check(JSON.stringify(banks));
  for(let k=0;k<200;k++){
    const s=blank();start(s);
    const snapshot=JSON.stringify(s);
    const r=round(level);
    s.exam={runs:{[level]:r},best:{},last:{}};
    assert.equal(r.qs.length,10);
    assert.equal(new Set(r.qs.map(q=>q.ch)).size,10);
    assert.ok(r.qs.filter(q=>byChar[q.ch].grade===11-level).length>=4);
    const types=r.qs.map(q=>q.type);
    assert.equal(new Set(types).size,level<=8?8:4);
    for(const q of r.qs){
      assert.ok(chars.has(q.ch));check(q.prompt);q.options.forEach(check);
      assert.equal(new Set(q.options).size,3);
      assert.ok(q.options.includes(q.answer));
      if(q.type==='write'){
        assert.equal(q.prompt,variant(q.ch,q.variant).reading);
        assert.equal(q.answer,q.ch);
      }
      if(q.type==='order'){
        assert.ok(q.options.every(o=>o>=1&&o<=byChar[q.ch].n));
        assert.equal(Math.min(...q.options),q.answer);
      }
      if(q.type==='count')assert.equal(q.answer,byChar[q.ch].n+(level===10?'かく':'画'));
      const i=r.index;
      assert.ok(record(s,r,i===2?null:i===7?q.options.find(o=>o!==q.answer):q.answer,100));
      assert.equal(correct(r,i),![2,7].includes(i));
      assert.equal(record(s,r,q.answer,100),false);
      r.index++;
    }
    assert.equal(score(r),8);
    assert.equal(s.exam.best[level],8);
    assert.equal(s.exam.today.items.length,10);
    const again=retry(r);
    assert.equal(again.qs.length,2);
    const copy=JSON.stringify(s.exam);
    for(const q of again.qs){
      assert.equal(q.variant,r.qs.find(x=>x.ch===q.ch).variant);
      assert.ok(record(s,again,q.answer,100));again.index++;
    }
    assert.equal(JSON.stringify(s.exam),copy);
    const next=round(level);
    record(s,next,null,101);
    assert.equal(s.exam.today.items.length,1);
    delete s.exam;
    assert.equal(JSON.stringify(s),snapshot);
  }
  console.log(level+'級 '+count+'字 200 sets passed');
}

