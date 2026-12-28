// Keep the existing player's original key. Other players never write to it.
export const originalKey='kanjiquest85.v1';
export const directoryKey='kanjiquest85.players.v1';
export const playerKey=id=>id===0?originalKey:originalKey+'.player.'+id;
export const icons=['🦉','🐱','🐶','🐰','🦊','🐼','🐧','🐸','🐬','🚀','🪐','🌈'];
export function directory(raw){
  if(!raw)return {active:0,players:[{id:0,name:'ユーザー1',icon:0}]};
  const data=JSON.parse(raw);
  if(!Array.isArray(data?.players)||!data.players.every((p,i)=>p?.id===i&&typeof p.name==='string'&&Number.isInteger(p.icon)&&icons[p.icon])||
    !Number.isInteger(data.active)||!data.players[data.active])throw Error('Invalid user list');
  return data;
}
export function withName(data,id,text,icon){
  const name=text.trim();
  if(!name||[...name].length>12)throw Error('名前を1〜12文字で入れてね。');
  if(data.players.some(p=>p.id!==id&&p.name.normalize('NFKC')===name.normalize('NFKC')))throw Error('その名前はもう使われているよ。');
  const players=data.players.slice();
  if(id===null)id=players.length;
  players[id]={id,name,icon};
  return {players,active:id};
}
// Each tab keeps its own current learner until a deliberate switch.
// A blocked/full store falls back to a per-tab copy without losing unsaved progress.
export function storage(getStore){
  const pending=new Map();
  return {
    get temporary(){return pending.size>0},
    read(key){
      if(pending.has(key))return pending.get(key);
      try{return getStore().getItem(key)}catch{return null}
    },
    write(key,data){
      const raw=JSON.stringify(data);
      try{getStore().setItem(key,raw);pending.delete(key)}
      catch{pending.set(key,raw)}
    }
  };
}
