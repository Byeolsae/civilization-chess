import { LiveAnalysis } from '../src/liveAnalysis';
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

test('live analysis queues each turn once, keeps shared results and ignores cancelled workers', () => {
  const game = new Chess();
  const jobs: any[] = [];
  const workers: any[] = [];
  const live = new LiveAnalysis(game, () => {
    const worker = {postMessage: (job: unknown) => jobs.push(job), terminate() {}};
    workers.push(worker);
    return worker as unknown as Worker;
  });
  const sync = () => live.sync(game.history({verbose:true}));
  game.move('e4'); sync();
  game.move('e5'); sync();
  assert.equal(jobs.length,1);
  assert.equal(jobs[0].san,'e4');
  workers[0].onmessage({data:{grade:'good'}});
  assert.equal(jobs[1].san,'e5');
  game.undo();
  game.move('c5'); sync();
  workers[0].onmessage({data:{grade:'mistake'}});
  assert.equal(live.snapshot().results.length,1);
  assert.equal(jobs[2].san,'c5');
  assert.deepEqual(jobs[2].reset.prefix,['e4']);
  workers[1].onerror();
  assert.equal(live.snapshot().failed,true);
  live.retry();
  workers[2].onmessage({data:{grade:'best'}});
  sync();
  assert.deepEqual(live.snapshot().results.map(r=>r.grade),['good','best']);
  assert.equal(jobs.length,4);
  assert.deepEqual(game.history(),['e4','c5']);
  live.stop();
});

test('a live skill job carries the same pre-action state as postgame review', () => {
  const game = new AbilityGame({
    w:{passive:'democracy',active:'zeus',piece:'minotaur'},
    b:{passive:'sandstorm',active:'set',piece:'cleopatra'},
  });
  game.perform(game.actions().find(a=>a.skill==='zeus')!);
  const job = structuredClone(game.analysisStep(0));
  const copy = new AbilityGame(job.loadouts);
  copy.restore(job.before);
  assert.deepEqual(copy.snapshot(),game.reviewPosition(0).snapshot());
  copy.perform(job.action);
  assert.deepEqual(copy.snapshot(),game.snapshot());
});
