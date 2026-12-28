import { TROJAN_READY_MS, greekActionDuration, wavePushDelay, POSEIDON_WAVE_MS } from '../src/skillTiming';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSkillScenario } from '../src/skillScenarios';
import { passiveVisuals } from '../src/passiveVisuals';
import { skillEffects } from '../src/skillEffectEvents';
import type { AbilityAction } from '../src/AbilityGame';
import type { Square } from 'chess.js';

function step(id:string,index=1){
  const {game,steps}=createSkillScenario(id)!;
  for(const s of steps.slice(0,index-1))s.run(game);
  const old=structuredClone(game.state);
  const count=game.history().length;
  steps[index-1].run(game);
  const action:AbilityAction|undefined=game.history().length>count?JSON.parse(game.history().at(-1)!):undefined;
  const last=game.history({verbose:true}).at(-1) as {targetSquares?:Square[]}|undefined;
  return [...(action?skillEffects(action,old,game.state,last?.targetSquares):[]),...passiveVisuals(old,game.state,game.loadouts,action)];
}
test('Hades shows the three selected graves in the seal',()=>{
  assert.deepEqual(step('hades')[0].souls?.map(s=>s.type).sort(),['b','n','p']);
});
test('Philosophy only rewinds a running cooldown, including the final turn',()=>{
  for(const remaining of [0,1,3]){
    const {game,steps}=createSkillScenario('philosophy')!;
    steps[0].run(game);
    const knight=game.unit('f3')!;
    knight.cooldownUntil=game.state.turns.w+remaining;
    const before=structuredClone(game.state);
    steps[1].run(game);
    const action=JSON.parse(game.history().at(-1)!);
    const [answer]=passiveVisuals(before,game.state,game.loadouts,action);
    assert.equal(answer.cooldownReduced,remaining>0);
    assert.equal(greekActionDuration(game,1),1200);
  }
});
test('wave splashes only at displaced pieces',()=>{
  assert.deepEqual(step('poseidon')[0].waveHits?.sort(),['c5','e5']);
});
test('lightning follows the journal including a diagonal hop and a blocked opening',()=>{
  assert.deepEqual(step('zeus')[0].squares,['d5','e4','e5']);
  assert.equal(step('pyramid',3)[0].blocked,true);
  assert.deepEqual(step('legion').map(e=>e.skill),['zeus','legion']);
});
test('boarding and deployment preserve the original pawn sprite',()=>{
  for(const index of [1,3]){
    const [e]=step('trojan',index);
    assert.equal(e.victim?.type,'p');
    assert.equal(e.victim.owner,'w');
    assert.equal(e.from,'d4');
    assert.equal(e.to,index===1?'c3':'e5');
  }
});
test('passive placement and later activation use different footprints',()=>{
  assert.equal(step('roads')[0].squares.length,16);
  assert.equal(step('roads',2)[0].from,'c2');
  assert.equal(step('pyramid')[0].squares.length,9);
  assert.equal(step('twelve-tables').length,0);
  assert.equal(step('twelve-tables',2)[0].law,'military-code');
  assert.equal(step('twelve-tables',2)[0].skill,'twelve-tables');
});
test('passive feedback follows the affected pieces and excludes ordinary moves',()=>{
  assert.equal(step('nile')[0].skill,'nile');
  assert.deepEqual(step('nile',3),[]);
  assert.equal(step('olympics')[0].skill,'olympics');
  assert.deepEqual(step('democracy')[0].squares,['b2']);
  assert.equal(step('philosophy')[0].skill,'philosophy');
  const answer=step('philosophy',2)[0];
  assert.equal(answer.skill,'answer');
  assert.equal(answer.cooldownReduced,true);
});

test('wave pushes in order from each edge regardless of board orientation',()=>{
  const unit=POSEIDON_WAVE_MS/8;
  assert.equal(wavePushDelay('c5','d5'),2*unit);
  assert.equal(wavePushDelay('c5','b5'),5*unit);
  assert.equal(wavePushDelay('d6','d7'),5*unit);
  assert.equal(wavePushDelay('d6','d5'),2*unit);
});

test("Greek skill impacts complete before the next untimed move",()=>{
  for(const [id,duration] of [["philosophy",760],["hades",2800],["trojan",TROJAN_READY_MS],["olympics",1300],["minotaur",1520],["sparta",1450],["nile",0]] as const){
    const {game,steps}=createSkillScenario(id)!;
    steps[0].run(game);
    assert.equal(greekActionDuration(game,0),duration);
  }
});

test("deployment waits for the same ramp cycle as boarding",()=>{
  const {game,steps}=createSkillScenario("trojan")!;
  for(const step of steps)step.run(game);
  assert.equal(greekActionDuration(game,2),TROJAN_READY_MS);
});

test("Minotaur fists use the casting side even on a self-targeted slam",()=>{
  assert.equal(step("minotaur")[0].minotaurOwner,"w");
  assert.equal(step("twelve-tables",3).find(e=>e.skill==="minotaur")?.minotaurOwner,"b");
});

test('Legion marks only the blocking pawn and refreshes the line when it reforms',()=>{
  const {game,steps}=createSkillScenario('legion')!;
  const block=step('legion').find(e=>e.skill==='legion')!;
  assert.equal(block.blocked,true);
  assert.deepEqual(block.squares,['d4']);
  steps[0].run(game);
  assert.deepEqual(['c4','d4','e4'].map(s=>!!game.unit(s as Square)?.legionSpent),[false,true,false]);
  for (const [from,to] of [['d4','d5'],['h8','g8'],['c4','c5'],['g8','h8']] as const)
    game.move({from,to});
  assert.equal(game.unit('d5')?.legion,false);
  const old=structuredClone(game.state);
  const action={kind:'move',from:'e4',to:'e5'} as const;
  game.perform(action);
  const formation=passiveVisuals(old,game.state,game.loadouts,action).find(e=>e.skill==='legion')!;
  assert.equal(formation.blocked,undefined);
  assert.deepEqual(formation.squares.sort(),['c5','d5','e5']);
  assert.equal(game.unit('d5')?.legionSpent,false);
});
