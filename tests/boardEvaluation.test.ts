import { positionScore } from '../src/positionScore';
import { assessMove } from '../src/moveAnalysis';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AbilityGame } from '../src/AbilityGame';
import { boardEvaluation } from '../src/boardEvaluation';
const pending = { passive: 'pending', active: 'pending', piece: 'pending' };
test('white advantage keeps its sign across turns', () => {
  for (const turn of ['w', 'b']) {
    const g = new Chess(`4k3/8/8/8/8/8/4Q3/4K3 ${turn} - - 0 1`);
    const result = boardEvaluation(g)!;
    assert.ok(result.whiteShare > 50);
    assert.ok(result.label.startsWith('+'));
  }
});
test('initial balance, resignation, checkmate and draw', () => {
  assert.equal(boardEvaluation(new Chess())?.whiteShare, 50);
  assert.equal(boardEvaluation(new Chess(), 'w')?.whiteShare, 0);
  const mate = new Chess();
  for (const move of ['f3', 'e5', 'g4', 'Qh4#']) mate.move(move);
  assert.equal(boardEvaluation(mate)?.label, '흑 승');
  assert.equal(boardEvaluation(new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1'))?.label, '무승부');
});
test('variant evaluation reflects extra lives without mutating the game', () => {
  const g = new AbilityGame({ w: { ...pending }, b: { ...pending } });
  const before = boardEvaluation(g)!;
  g.unit('b1')!.lives += 1;
  const fen = g.fen();
  assert.ok(boardEvaluation(g)!.whiteShare > before.whiteShare);
  assert.equal(g.fen(), fen);
});
test('sandstorm hides evaluation only for its affected viewer', () => {
  const g = new AbilityGame({ w: { ...pending }, b: { ...pending } });
  g.state.stormUntil.w = g.state.turns.w + 2;
  assert.equal(boardEvaluation(g, null, 'w'), null);
  assert.ok(boardEvaluation(g, null, 'b'));
});

test('live analysis is white-relative and cannot override terminal or hidden states', () => {
  const g = new Chess();
  g.move('e4');
  const black = boardEvaluation(g,null,'w',-240)!;
  assert.equal(black.label,'-2.4');
  assert.equal(black.leader,'b');
  assert.ok(black.whiteShare<50);
  assert.equal(boardEvaluation(g,null,'b',145)?.label,'+1.5');
  assert.equal(boardEvaluation(g,null,'w',-99997)?.label,'-M');
  assert.equal(boardEvaluation(g,'b','b',-240)?.whiteShare,100);
  const hidden = new AbilityGame({w:pending,b:pending});
  hidden.state.stormUntil.w=hidden.state.turns.w+2;
  assert.equal(boardEvaluation(hidden,null,'w',500),null);
  assert.equal(boardEvaluation(hidden,null,'b',500)?.label,'+5.0');
});

test('king cover matters in the opening, active kings and passed pawns in endings',()=>{
  const score = (fen:string) => positionScore(new Chess(fen+' w - - 0 1'),'w');
  const sheltered = score('r2q1rk1/ppp2ppp/8/8/8/8/PPP2PPP/R2Q1RK1');
  const exposed = score('r2q1rk1/ppp2ppp/8/8/8/8/PPP2PPP/R2QKR2');
  assert.equal(sheltered,0);
  assert.ok(sheltered>exposed);
  assert.ok(score('6k1/7p/8/8/3K4/8/P7/8') > score('6k1/7p/8/8/8/8/P7/6K1'));
  assert.ok(score('6k1/7p/3P4/8/8/8/8/6K1') > score('6k1/3p4/3P4/8/8/8/8/6K1'));
});

test('democracy values the last pawn, not an imaginary royal loss',()=>{
  const game = new AbilityGame({w:{...pending,passive:'democracy'},b:pending},
    '4k3/3p4/8/8/8/8/3P4/4K3 w - - 0 1');
  const before = positionScore(game,'w');
  assert.ok(before < -100);
  game.unit('e1')!.square = null;
  const after = positionScore(game,'w');
  assert.ok(before-after>200 && before-after<400);
  assert.equal(game.winner(),null);
  assert.equal(positionScore(game,'b'),-after);
  game.unit('d2')!.square=null;
  assert.equal(positionScore(game,'w'),-100000);
});

test('a short disable on a home queen does not yield a free pawn in the opening',()=>{
  const game = new AbilityGame({
    w:{passive:'democracy',active:'zeus',piece:'minotaur'},
    b:{passive:'sandstorm',active:'set',piece:'cleopatra'},
  });
  for (const move of ['e2e4','e7e5','g1f3']) {
    game.perform(game.actions().find(a=>a.kind==='move' && a.from+a.to===move)!);
  }
  const action=game.actions().find(a=>a.from==='b8' && a.to==='c6')!;
  const before=game.snapshot();
  assert.ok(Math.abs(assessMove(game,action).white)<50);
  assert.deepEqual(game.snapshot(),before);
});
