import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AbilityGame } from '../src/AbilityGame';
import { boardMoments } from '../src/boardMomentEvents';
import { createSkillScenario } from '../src/skillScenarios';
import { greekActionDuration } from '../src/skillTiming';

function moments(id:string,n=1){
  const {game,steps}=createSkillScenario(id)!;
  for(const step of steps.slice(0,n-1))step.run(game);
  const old=structuredClone(game.state);
  steps[n-1].run(game);
  return boardMoments(game.history({verbose:true}).at(-1)!,old,game.state,'w');
}

test('A guarded pawn stays intact, a real capture shatters it, and skills keep their own animations',()=>{
  assert.equal(moments('sparta').length,0);
  assert.equal(moments('sparta',3)[0].kind,'capture');
  assert.equal(moments('trojan').length,0);
  assert.equal(moments('ballista').length,0);
  assert.equal(moments('gladiator').length,0);
});
test('Democracy breaks the king crown before transferring it to the surviving pawn',()=>{
  const [event]=moments('democracy');
  assert.ok(event.kind==='capture' && event.piece.type==='k' && event.at==='d4');
  const {game,steps}=createSkillScenario('democracy')!;
  steps[0].run(game);
  assert.equal(greekActionDuration(game,0),1540);
});
test('Stun and shock release only once, on expiry and outside sandstorm fog',()=>{
  const {game,steps}=createSkillScenario('olympics')!;
  const king=game.unit('h8')!;
  king.effects={shock:game.state.turns.b,stun:game.state.turns.b};
  const old=structuredClone(game.state);
  steps[0].run(game);
  steps[1].run(game);
  const move=game.history({verbose:true}).at(-1)!;
  const expired=()=>boardMoments(move,old,game.state,'w');
  assert.deepEqual(expired().map(e=>e.kind),['shock','stun']);
  assert.deepEqual(boardMoments(move,game.state,game.state,'w'),[]);
  game.state.stormUntil.w=game.state.turns.w+1;
  assert.deepEqual(expired(),[]);
});
test('En passant shatters the captured pawn on its actual square',()=>{
  const chess=new Chess();
  for(const m of ['e4','a6','e5','d5'])chess.move(m);
  const [event]=boardMoments(chess.move('exd6'),null,null,'w');
  assert.equal(event.at,'d5');
});
test('Promotion with capture preserves the original pawn and the captured piece',()=>{
  const {game}=createSkillScenario('nile')!;
  const g=new AbilityGame(game.loadouts,'1r5k/P7/8/8/8/8/8/7K w - - 0 1');
  const old=structuredClone(g.state);
  g.perform({kind:'move',from:'a7',to:'b8',promotion:'q'});
  const events=boardMoments(g.history({verbose:true}).at(-1)!,old,g.state,'w');
  assert.deepEqual(events.map(e=>e.kind),['capture','promotion']);
  assert.ok(events[1].kind==='promotion' && events[1].piece.type==='p');
  assert.equal(greekActionDuration(g,0),760);
});
