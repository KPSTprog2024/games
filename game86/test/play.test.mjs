import assert from 'node:assert/strict';
import test from 'node:test';
import {create,defaults,valid,move,available,restore} from '../engine.js';

const choose=(game,n)=>{
  assert.ok(move(game,'ready'));
  assert.ok(move(game,'confirm',n));
};
const reveal=game=>{
  assert.equal(game.phase,'round-ready');
  assert.ok(move(game,'reveal'));
  assert.equal(restore(game).phase,'round-ready');
  assert.deepEqual(restore(game).players,game.players);
  assert.ok(move(game,'score'));
  assert.equal(move(game,'score'),false);
  assert.deepEqual(restore(game),game);
  assert.ok(move(game,'next'));
};
test('normal play protects choices and prevents reuse',()=>{
  const g=create(defaults);
  assert.equal(move(g,'confirm',1),false);
  move(g,'ready');assert.equal(restore(g).phase,'handoff');
  for(const value of [0,9,1.5,NaN,null])assert.equal(move(g,'confirm',value),false);
  move(g,'confirm',1);
  assert.deepEqual(restore(g),g);
  [1,3,5].forEach(n=>choose(g,n));
  assert.equal(g.players[2].score,0);
  reveal(g);
  assert.equal(g.players[2].score,3);
  assert.equal(available(g,1),false);
  move(g,'ready');
  assert.equal(move(g,'confirm',1),false);
});
test('memory mode, repeats do not cancel a valid entry and survive reload',()=>{
  const g=create({...defaults,playerCount:3,rounds:3,memoryMode:true});
  [1,2,3].forEach(n=>choose(g,n));
  reveal(g);
  choose(g,1);assert.deepEqual(restore(g),g);
  move(g,'advance');choose(g,1);choose(g,3);assert.deepEqual(restore(g),g);move(g,'advance');
  assert.equal(g.roundResult.winnerIndex,1);
  reveal(g);
  for(const n of [1,1,3]){choose(g,n);move(g,'advance')}
  assert.equal(g.roundResult.winnerIndex,null);
  reveal(g);
  assert.deepEqual(g.players.map(p=>p.score),[1,1,0]);
  assert.equal(g.phase,'final');assert.deepEqual(restore(g),g);
});
test('10 players, 99 rounds, history and bounds',()=>{
  assert.ok(!valid({...defaults,playerCount:11}));
  assert.ok(!valid({...defaults,maxNumber:100}));
  const g=create({...defaults,playerCount:10,maxNumber:99,rounds:99});
  for(let i=0;i<99;i++){
    choose(g,(i+1)%99+1);
    for(let j=1;j<10;j++)choose(g,i+1);
    reveal(g);
  }
  assert.equal(g.history.length,99);
  assert.equal(g.players[0].score,4950);
  assert.equal(g.players[0].wins,99);
  assert.deepEqual(restore(g),g);
});
