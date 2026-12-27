// Run with Node 24: node game84/test/course.mjs
import assert from 'node:assert/strict';
import {board,legal,solve,guide,diagnose} from '../logic.js';
import {course,classic,chapters} from '../stages.js';

assert.equal(chapters.length,8);
assert.equal(course.length,48);
assert.equal(classic.length,48);
assert.equal(new Set(course.map(s=>s[1])).size,48);
let branches=0,hints=0;
for (const [i,[title,code,marks,prompt,reflection,region]] of [...course,...classic].entries()){
  const b=board(code);
  const {answer,count}=solve(b,[],i<48?1e5:1);
  assert.ok(count,title);
  assert.equal(answer.length,b.n);
  assert.equal(new Set(answer).size,b.n);
  assert.deepEqual(answer.filter(x=>b.num[x]),b.stops.slice(1));
  assert.equal(answer.at(-1),b.last);
  if(i<48){
    assert.ok(prompt&&reflection);
    const focus=marks.split(' ').map(s=>{
      const [r,c]=s.split('').map(Number);
      assert.ok(r<b.h&&c<b.w,title);
      return r*b.w+c;
    });
    if(i>=36)assert.equal(count,1,title);
    if((i>=30&&i<36)||i===42){
      const [side,cols]=region;
      const startRoom=x=>side==='L'?x%b.w<cols:x%b.w>=b.w-cols;
      const inRoom=b.open.filter(startRoom);
      assert.ok(startRoom(b.first)&&!startRoom(b.last));
      assert.deepEqual(inRoom.filter(i=>b.adj[i].some(j=>!startRoom(j))),focus);
      assert.ok(answer.slice(0,inRoom.length).every(startRoom));
      const color=i=>(i%b.w+Math.floor(i/b.w))%2;
      const exits=focus.filter(i=>color(i)===(color(b.first)+inRoom.length-1)%2);
      assert.deepEqual(exits,[answer[inRoom.length-1]]);
    }
  }
  let bad=false;
  for(let j=0;j<b.n;j++){
    const path=answer.slice(0,j);
    assert.ok(legal(b,path,answer[j]));
    if(!j||i<48||j%6===0){
      assert.equal(guide(b,path).to,answer[j],title);
      hints++;
    }
    if(!j)continue;
    assert.equal(diagnose(b,path),null,title);
    assert.ok(!legal(b,path,path.at(-1)));
    if(j!==b.n-1)assert.ok(!legal(b,path,b.last));
    if(!bad){
      const alt=b.adj[path.at(-1)].find(x=>x!==answer[j]&&legal(b,path,x)&&!solve(b,[...path,x]).count);
      if(alt!=null){
        assert.equal(guide(b,[...path,alt]).back,j,title);
        branches++; bad=true;
      }
    }
  }
}
assert.equal(solve(board(classic[23][1]),[],2).count,1);
assert.equal(solve(board(classic[24][1]),[],100000).count,64324);
assert.deepEqual(guide(board(course[0][1]),[0,3]),{to:6});
console.log('96 boards passed, '+hints+' forward hints, '+branches+' dead ends.');
