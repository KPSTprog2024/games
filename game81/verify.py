"""Verify SFEN + USI using python-shogi. For every alternative check require
a concrete king move or capture that refutes it within the given depth.
No ambiguity over futile interpositions is needed in these puzzles."""
import shogi as s
from collections import Counter
def checks(b):
 for m in list(b.legal_moves):
  b.push(m);ok=b.is_check();b.pop()
  if ok:yield m
def answers(b,m):
 b.push(m)
 replies=list(b.legal_moves)
 attackers=set(b.attackers(0,b.king_squares[1]))
 direct=[z for z in replies if z.from_square==b.king_squares[1] or z.to_square in attackers]
 b.pop()
 return replies,direct
def refute(b,m,depth):
 _,direct=answers(b,m)
 if depth==1:return direct
 b.push(m);ok=[]
 for z in direct:
  b.push(z)
  if all(answers(b,x)[1] for x in checks(b)):ok.append(z)
  b.pop()
  if ok:break
 b.pop()
 return ok
def verify(pos,line):
 b=s.Board(pos);assert not b.was_suicide()
 totals=Counter(b.pieces_in_hand[0])+Counter(b.pieces_in_hand[1])
 for sq in range(81):
  p=b.piece_at(sq)
  if not p:continue
  t=p.piece_type
  totals[t if t<=8 else s.PIECE_PROMOTED.index(t)]+=1
  if t in (1,2,3):assert (sq//9 if p.color==0 else 8-sq//9)>=(2 if t==3 else 1)
 assert [totals[i] for i in range(1,9)]==[18,4,4,4,4,2,2,1]
 for side in [0,1]:
  files=[sq%9 for sq in range(81) if b.piece_at(sq)==s.Piece(s.PAWN,side)]
  assert len(set(files))==len(files)
 assert len(line) in (1,3)
 wrong={}
 for i,usi in enumerate(line):
  m=s.Move.from_usi(usi)
  if i%2:
   assert list(b.legal_moves)==[m]
  else:
   options=list(checks(b));assert m in options
   for x in options:
    if x==m:continue
    z=refute(b,x,len(line)-i)
    assert z
    wrong.setdefault(i,[]).append((str(x),str(z[0])))
  b.push(m)
 assert b.is_checkmate() and not any(b.pieces_in_hand[0].values())
 return wrong
if __name__=='__main__':
 import sys,json
 for path in sys.argv[1:] or ['problems.json']:
  problems=json.load(open(path,encoding='utf-8'))
  assert [len(x['line']) for x in problems]==[1]*100+[3]*100
  seen=set()
  for problem in problems:
   b=s.Board(problem['sfen'])
   board=tuple(str(b.piece_at(i)) for i in range(81))
   mirror=tuple(board[i//9*9+8-i%9] for i in range(81))
   key=(min(board,mirror),tuple(sorted(b.pieces_in_hand[0].items())))
   assert key not in seen
   seen.add(key)
   for m in problem['line']:b.push_usi(m)
   guard=list(b.attackers(0,b.peek().to_square))
   assert problem['support']==[s.SQUARE_NAMES[i] for i in guard[:1]]
   assert problem['why'] and problem['tags']
   assert len(problem['notation'])==len(problem['line'])
   w=verify(problem['sfen'],problem['line'])
   if problem.get('alt'):
    i,m,z=problem['alt']
    assert (m,z) in w[i]
 print('Verified all puzzles and counterexamples.')
