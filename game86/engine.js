import {canStartGame,judgeRound,applyRoundScore} from './gameLogic.js';

export const defaults={playerCount:4,maxNumber:8,rounds:4,memoryMode:false,theme:'dark',sound:true};
export const symbols=['♠','♥','♣','♦','✦','⬟','+','×','◐','○'];
const blank=n=>Array.from({length:n},(_,playerIndex)=>({playerIndex,value:null,ote:false}));
export const valid=s=>s&&['playerCount','maxNumber','rounds'].every(k=>Number.isInteger(s[k]))&&s.maxNumber<=99&&canStartGame(s);
export function create(settings){
  if(!valid(settings))throw Error('設定を見直してください');
  return {schemaVersion:2,settings:{...settings},phase:'handoff',round:1,currentPlayer:0,
    players:symbols.slice(0,settings.playerCount).map((icon,index)=>({index,icon,score:0,wins:0,used:[]})),
    selections:blank(settings.playerCount),history:[],roundResult:null};
}
export function available(game,n){
  return Number.isInteger(n)&&n>=1&&n<=game.settings.maxNumber&&
    (game.settings.memoryMode||!game.players[game.currentPlayer].used.includes(n));
}
function advance(g){
  if(g.currentPlayer<g.players.length-1){g.currentPlayer++;g.phase='handoff'}
  else{g.roundResult=judgeRound(g.selections);g.phase='round-ready'}
}
export function move(g,action,value){
  if(!g)return false;
  switch(g.phase+'/'+action){
    case 'handoff/ready':g.phase='select';break;
    case 'select/confirm':{
      if(!available(g,value))return false;
      const p=g.players[g.currentPlayer],ote=p.used.includes(value);
      g.selections[p.index]={playerIndex:p.index,value,ote};
      if(ote)g.phase='ote';
      else{p.used.push(value);advance(g)}
      break;
    }
    case 'ote/advance':advance(g);break;
    case 'round-ready/reveal':g.phase='countdown';break;
    case 'countdown/score':
      g.players=applyRoundScore(g.players,g.roundResult);
      g.phase='result';break;
    case 'result/next':
      g.history.push(g.selections);
      if(g.round===g.settings.rounds)g.phase='final';
      else{
        g.round++;g.currentPlayer=0;g.roundResult=null;
        g.selections=blank(g.players.length);g.phase='handoff';
      }
      break;
    default:return false;
  }
  return true;
}
// Recover from the public moves; never trust saved scores or inject saved strings into the UI.
export function restore(saved){
  if(!saved||!valid(saved.settings))return null;
  try{
    const g=create(saved.settings);
    const play=s=>{
      if(!move(g,'ready')||!move(g,'confirm',s.value))throw Error();
      if(g.phase==='ote'&&s.ote!==false)move(g,'advance');
    };
    for(const round of saved.history){
      if(g.phase!=='handoff'||round.length!==g.players.length)return null;
      round.forEach(play);
      if(!move(g,'reveal')||!move(g,'score')||!move(g,'next'))return null;
    }
    if(g.phase==='final')return g;
    for(const s of saved.selections){
      if(s.value==null)break;
      if(saved.phase==='ote'&&s.playerIndex===saved.currentPlayer){
        move(g,'ready');move(g,'confirm',s.value);break;
      }
      play(s);
    }
    if(g.phase==='round-ready'&&saved.phase==='result'){move(g,'reveal');move(g,'score')}
    // Resume only on a safe handoff or a deliberate reveal, never on private numbers.
    return g;
  }catch{return null}
}
