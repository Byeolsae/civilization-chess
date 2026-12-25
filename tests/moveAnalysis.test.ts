import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AbilityGame } from '../src/AbilityGame';
import { assessMove, gradeMove } from '../src/moveAnalysis';

test('a forced response is not a brilliant move, and a tie is best', () => {
  assert.equal(gradeMove(0, 900, 1), 'forced');
  assert.equal(gradeMove(0, 0, 3), 'best');
  assert.equal(gradeMove(0, 150, 2), 'brilliant');
  assert.deepEqual([15, 50, 100, 250].map(loss=>gradeMove(loss,0,3)), ['good','inaccuracy','mistake','blunder']);
});

test('spots a missed mate threat and the unique winning response without mutating history', () => {
  const game = new Chess();
  for (const move of ['e4','e5','Bc4','Nc6','Qh5']) game.move(move);
  const before = game.fen();
  const result = assessMove(game, game.moves({verbose:true}).find(m=>m.san==='Nf6')!);
  assert.equal(result.grade,'blunder');
  assert.equal(result.reply,'Qxf7#');
  assert.notEqual(result.best,'Nf6');
  assert.equal(result.mate,false);
  assert.equal(game.fen(),before);
  assert.equal(game.history().length,5);
  game.move('Nf6');
  const mate = assessMove(game,game.moves({verbose:true}).find(m=>m.san==='Qxf7#')!);
  assert.equal(mate.grade,'brilliant');
  assert.equal(mate.mate,true);
});

test('analyzes abilities without consuming a skill or changing the saved position', () => {
  const game = new AbilityGame({
    w:{passive:'democracy',active:'zeus',piece:'minotaur'},
    b:{passive:'sandstorm',active:'set',piece:'cleopatra'},
  });
  const action = game.actions().find(a=>a.skill==='zeus')!;
  const state = game.snapshot();
  const result = assessMove(game,action);
  assert.ok(result.best && typeof result.candidate !== 'string');
  assert.deepEqual(game.snapshot(),state);
  assert.equal(game.history().length,0);
  assert.doesNotThrow(()=>game.reviewPosition(0).perform(result.candidate as typeof action));
});

function analyzeLine(line: string) {
  const game = new Chess();
  const moves = line.split(' ');
  const san = moves.pop();
  for (const move of moves) game.move(move);
  const played = game.moves({verbose:true}).find(m=>m.san===san)!;
  const before = game.history();
  const result = assessMove(game,played);
  assert.deepEqual(game.history(),before);
  game.move(played);
  for (const reply of result.continuation) game.move(reply);
  return result;
}

test('routine exchanges are not brilliant and the analysis follows recaptures', () => {
  const result = analyzeLine('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6');
  assert.notEqual(result.grade,'brilliant');
  assert.match(result.continuation[0],/xc6/);
  assert.ok(result.continuation.length>=2);
  assert.equal(analyzeLine('e4 e5 Nf3 Nc6 Nxe5').grade,'blunder');
});

test('quiet alternatives and continued exchanges prevent a false material loss', () => {
  const result = analyzeLine('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4');
  assert.ok(result.loss < 100);
});

test('a threefold repetition is evaluated as a draw', () => {
  const result = analyzeLine('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8');
  assert.equal(Math.abs(result.white),0);
  assert.deepEqual(result.continuation,[]);
});

test('exchange generation preserves the full legal list and rolls back nested branches', () => {
  const none = {passive:'pending',active:'pending',piece:'pending'};
  const game = new AbilityGame({w:none,b:none});
  game.move({from:'e2',to:'e4'});
  game.move({from:'d7',to:'d5'});
  const before = game.snapshot();
  const actions = game.actions();
  const captures = game.actions(true);
  assert.equal(captures.length,1);
  assert.throws(()=>game.explore(captures[0],()=>{
    assert.ok(game.actions(true).some(a=>a.to==='d5'));
    throw Error('cancel');
  },true),/cancel/);
  assert.deepEqual(game.snapshot(),before);
  assert.deepEqual(game.actions(),actions);
  assert.equal(game.history().length,2);
});
