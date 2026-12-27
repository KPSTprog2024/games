// Board strings use dots for open cells, # for walls, and digits for checkpoints.
export function board(code) {
  const rows = code.split('/'), w = rows[0].length, h = rows.length, cells = rows.join('');
  const open = [], stops = [null], adj = [], num=[];
  if(rows.some(row=>row.length!==w)) throw Error(code);
  for(let i=0;i<cells.length;i++) {
    num[i]=Number(cells[i])||0;
    adj[i]=[];
    if(cells[i]==='#')continue;
    open.push(i);
    if(num[i]) {
      if(stops[num[i]]!==undefined)throw Error('duplicate '+code);
      stops[num[i]]=i;
    }
    for(const j of [i+1,i+w,i-1,i-w]) {
      if(j>=0 && j<cells.length && cells[j]!=='#' &&
        (Math.abs(j-i)===w || Math.floor(j/w)===Math.floor(i/w))) adj[i].push(j);
    }
  }
  if(stops.length<3||stops.includes(undefined))throw Error('numbers '+code);
  return {w,h,cells,open,adj,num,stops,n:open.length,first:stops[1],last:stops.at(-1),max:stops.length-1};
}

export function required(b,path){
  let next=1;
  for(const i of path)if(b.num[i])next++;
  return next;
}
export function legal(b,path,i){
  if(!path.length)return i===b.first;
  return b.adj[path.at(-1)].includes(i) && !path.includes(i) && (!b.num[i]||b.num[i]===required(b,path))
    && (i!==b.last||path.length===b.n-1);
}

// Search from the actual prefix, including solutions different from the example.
// The unvisited region must stay connected. A cell with only one unused edge
// must be the very next step (or the end), otherwise it cannot be traversed.
export function solve(b,prefix=[],limit=1){
  const {adj,num,n,first,last,cells}=b;
  const path=prefix.length?[...prefix]:[first], used=new Uint8Array(cells.length);
  const seen=new Uint32Array(cells.length), queue=new Uint8Array(cells.length);
  let visits=0,count=0,answer=null,stamp=0;
  for(let j=0;j<path.length;j++){
    if(!legal(b,path.slice(0,j),path[j]))return {count,answer,visits};
    used[path[j]]=1;
  }
  function visit(at,next){
    visits++;
    if(path.length===n){
      if(at===last){count++;if(!answer)answer=[...path]}
      return;
    }
    let head=0,tail=0,forced=-1;
    queue[tail++]=last;
    seen[last]=++stamp;
    while(head<tail){
      const v=queue[head++];
      let degree=0;
      for(const u of adj[v])if(!used[u]){
        degree++;
        if(seen[u]!==stamp){seen[u]=stamp;queue[tail++]=u}
      }
      if(degree<2 && v!==last){
        if(forced>=0 || !adj[at].includes(v))return;
        forced=v;
      }
    }
    if(tail!==n-path.length)return;
    for(const i of adj[at]){
      if(used[i] || (forced>=0 && i!==forced) || (num[i]&&num[i]!==next) || (i===last && path.length<n-1))continue;
      path.push(i); used[i]=1;
      visit(i,next+(num[i]?1:0));
      used[i]=0; path.pop();
      if(count>=limit)return;
    }
  }
  visit(path.at(-1),required(b,path));
  return {count,answer,visits};
}

export function diagnose(b,path){
  const head=path.at(-1), next=required(b,path);
  const empty=b.open.filter(i=>!path.includes(i));
  if(!empty.length)return null;
  const unfilled=new Set(empty), area=new Set([b.last]);
  for(const v of area)for(const i of b.adj[v])if(unfilled.has(i))area.add(i);
  if(area.size!==empty.length) {
    return {marks:empty.filter(i=>!area.has(i)),why:'空きマスが二つ以上に分かれ、全部をつなげなくなったよ。'};
  }
  for(const v of empty) {
    if(v===b.last)continue;
    const exits=b.adj[v].filter(i=>unfilled.has(i)||i===head);
    if(exits.length<2)return {marks:[v],why:'囲んだマスには、入る道と出る道の両方が必要だよ。'};
  }
  if(!b.adj[head].some(i=>legal(b,path,i))){
    return {marks:[head],why:next<b.max?'次の「'+next+'」に向かう道がなくなったよ。':'ゴールを最後に残すと、ここから先に進めないよ。'};
  }
  return null;
}

export function guide(b,path){
  const result=solve(b,path);
  if(result.answer)return {to:result.answer[path.length]};
  let lo=1,hi=path.length;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(solve(b,path.slice(0,mid)).answer)lo=mid;
    else hi=mid;
  }
  const problem=diagnose(b,path.slice(0,hi));
  return {back:lo,marks:problem?.marks??[path[lo-1],path[lo]],why:problem?.why||'ここでこの方向に進むと、数字の順と全マスを通る条件を両立できないよ。'};
}
