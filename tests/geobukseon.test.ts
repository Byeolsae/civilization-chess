import { chargeMotion, chargeTiming, CHARGE_WINDUP } from '../src/skillTiming';
import test from 'node:test';
import assert from 'node:assert/strict';
import { AbilityGame, highlightsSquare } from '../src/AbilityGame';
import { createSkillScenario } from '../src/skillScenarios';
import { pieceMeters, pieceSkillInfo } from '../src/pieceSkills';
import { skillEffects } from '../src/skillEffectEvents';

const none = {piece:'pending',passive:'pending',active:'pending'};
const ship = {...none,piece:'geobukseon'};
const game = (fen?:string) => new AbilityGame({w:ship,b:none},fen);
function charge(g:AbilityGame,from:string,to:string) {
  const action = g.actions().find(a => a.skill==='geobukseon' && a.from===from && a.to===to);
  assert.ok(action, from+' → '+to);
  return g.perform(action);
}

test('charge kills only the first piece, pushes both sides including the endpoint and replays after undo',()=>{
  const {game:g,steps}=createSkillScenario('geobukseon')!;
  const before=g.snapshot();
  steps[0].run(g);
  assert.equal(g.unit('d8')?.type,'r');
  assert.equal(g.state.pieces['b-d5'].square,null);
  assert.match(g.state.pieces['w-d6'].square!,/^[ce]6$/);
  assert.match(g.state.pieces['b-d8'].square!,/^[ce]8$/);
  const event=skillEffects(g.save().actions[0],before,g.state)[0];
  assert.equal(event.chargeVictim,'d5');
  assert.equal(event.victim?.type,'p');
  assert.equal(event.displacements?.length,4);
  const after=g.snapshot();
  g.undo();
  assert.deepEqual(g.snapshot(),before);
  const move=charge(g,'d4','d8');
  assert.equal(move.captured,'p');
  assert.ok(highlightsSquare(move,'d5'));
  assert.match(move.san,/×Pd5.*Nd6→[ce]6.*Bd8→[ce]8/);
  assert.deepEqual(g.snapshot(),after);
});

test('friendly fire, blocked pawn on the edge, independent ship meters and turn-five recharge',()=>{
  const g=game();
  charge(g,'a1','a6');
  assert.equal(g.unit('a2'),undefined);
  assert.equal(g.unit('a7')?.owner,'b');
  assert.deepEqual(pieceMeters(g,'w').map(m=>m.remaining).sort(),[0,5]);
  assert.deepEqual(AbilityGame.restoreSave(g.save()).snapshot(),g.snapshot());
  for(let turn=1;turn<=5;turn++){
    g.move(turn%2 ? {from:'g8',to:'f6'} : {from:'f6',to:'g8'});
    const info=pieceSkillInfo(g,'a6')!;
    assert.equal(info.cooldown,5-turn);
    assert.equal(!!info.actions.length,turn===5);
    if(turn<5) g.move(turn%2 ? {from:'g1',to:'f3'} : {from:'f3',to:'g1'});
  }
});

test('first king is pushed into the sole open square and consumes the first collision',()=>{
  const g=game('8/8/8/8/R1k1n3/2p5/8/7K w - - 0 1');
  const before=g.snapshot();
  charge(g,'a4','h4');
  const event=skillEffects(g.save().actions[0],before,g.state)[0];
  assert.equal(event.chargeVictim,undefined);
  assert.equal(event.victim,undefined);
  assert.equal(event.displacements?.find(m=>m.from==='c4')?.to,'c5');
  assert.equal(g.unit('c5')?.type,'k');
  assert.match(g.state.pieces['b-e4'].square!,/^e[35]$/);
  assert.equal(g.unit('h4')?.type,'r');
});

test('an immovable king stops a charge before impact, even on the first adjacent square',()=>{
  const g=game('8/8/8/2p5/R1k5/2p5/8/7K w - - 0 1');
  charge(g,'a4','b4');
  assert.equal(g.unit('c4')?.type,'k');
  const adjacent=game('8/8/8/2p5/1Rk5/2p5/8/7K w - - 0 1');
  assert.ok(!adjacent.actions().some(a=>a.skill==='geobukseon' && a.to[1]==='4' && a.to!=='a4'));
});

test('a black charge pushes its own king, respects king safety and never kills the second piece',()=>{
  const g=new AbilityGame({w:none,b:ship},'3r4/8/2pk4/3P4/8/8/8/7K b - - 0 1');
  charge(g,'d8','d1');
  assert.equal(g.unit('e6')?.type,'k');
  assert.match(g.state.pieces['w-d5'].square!,/^[ce]5$/);
  const unsafe=game('7k/8/8/r7/R1K5/2P5/8/8 w - - 0 1');
  assert.ok(!unsafe.actions().some(a=>a.skill==='geobukseon' && a.to==='h4'));
});

test('two open sides vary with the match seed and a multi-life first target dies instantly',()=>{
  const results=new Set();
  for(const seed of [0,0x80000000]){
    const g=game('7k/8/3n4/3p4/3R4/8/8/K7 w - - 0 1');
    g.state.chargeSeed=seed;
    g.unit('d5')!.lives=2;
    charge(g,'d4','d8');
    assert.equal(g.state.pieces['b-d5'].square,null);
    results.add(g.state.pieces['b-d6'].square);
  }
  assert.deepEqual(results,new Set(['c6','e6']));
});

test('saved games and review positions reproduce random horizontal pushes',()=>{
  const g=game();
  for(const [from,to] of [['a2','a4'],['a7','a6'],['a1','a3'],['a6','a5'],['b2','b3'],['h7','h6'],['e2','e3'],['h6','h5']])
    g.move({from,to});
  charge(g,'a3','h3');
  assert.match(g.state.pieces['w-e2'].square!,/^e[24]$/);
  const copy=AbilityGame.restoreSave(JSON.parse(JSON.stringify(g.save())));
  assert.deepEqual(copy.snapshot(),g.snapshot());
  const review=copy.reviewPosition(8);
  charge(review,'a3','h3');
  assert.deepEqual(review.snapshot(),g.snapshot());
});

test('The bow pauses on the first kill without moving the wall sound or delaying a king push',()=>{
  for(const length of [100,400,700]){
    const direct=chargeMotion(length);
    assert.equal(direct.path.length,3);
    for(let victim=100;victim<=length;victim+=100){
      const motion=chargeMotion(length,victim);
      const [hit,release]=motion.path.slice(2,4);
      assert.equal(hit.ms,motion.contact(victim));
      assert.equal(hit.x,release.x);
      assert.ok(hit.ms>CHARGE_WINDUP && release.ms>hit.ms);
      assert.equal(motion.impact,chargeTiming(length).impact);
      let previous=release.ms;
      for(let d=victim+100;d<=length;d+=100){
        assert.ok(motion.contact(d)>previous);
        previous=motion.contact(d);
      }
      assert.ok(previous<motion.impact);
    }
  }
});
