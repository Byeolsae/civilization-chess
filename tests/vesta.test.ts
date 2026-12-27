import test from 'node:test';
import assert from 'node:assert/strict';
import { AbilityGame } from '../src/AbilityGame';
import { createSkillScenario } from '../src/skillScenarios';
import { skillEffects } from '../src/skillEffectEvents';

const none={active:'pending',passive:'pending',piece:'pending'};
const loadouts={w:{...none,active:'vesta'},b:none};
function cast(g:AbilityGame,to:string,skill='vesta'){
  const action=g.actions().find(a=>a.skill===skill && a.to===to);
  assert.ok(action,skill+' '+to);
  g.perform(action);
}

test('Vesta targets one non-king ally; owner chooses an adjacent heir then moves twice',()=>{
  const {game:g,steps}=createSkillScenario('vesta')!;
  assert.deepEqual(new Set(g.actions().filter(a=>a.skill==='vesta').map(a=>a.to)),new Set(['c3','d4','e3']));
  steps[0].run(g);
  assert.equal(g.state.zones.length,0);
  assert.equal(g.state.vesta?.w?.carrier,g.unit('d4')?.id);
  steps[1].run(g);
  assert.deepEqual(g.actions().map(a=>a.to).sort(),['c3','e3']);
  const before=g.snapshot();
  steps[2].run(g);
  assert.deepEqual(g.state.turns,before.turns);
  assert.ok(g.actions().some(a=>a.from==='e3'));
  assert.equal(g.state.vestaBonus,undefined);
  steps[3].run(g);
  assert.equal(g.turn(),'w');
  assert.deepEqual(g.state.turns,before.turns);
  assert.equal(g.unit('b5')?.id,g.state.vesta?.w?.carrier);
  assert.ok(g.actions().every(a=>a.from==='b5'));
  assert.throws(()=>g.move({from:'e3',to:'d4'}));
  steps[4].run(g);
  assert.equal(g.turn(),'b');
  g.undo();g.undo();g.undo();
  assert.deepEqual(g.snapshot(),before);
});

test('three successions only; no fourth transfer even with an adjacent knight',()=>{
  const g=new AbilityGame(loadouts,'7k/8/8/N7/3P3r/PPP5/8/5K2 w - - 0 1');
  cast(g,'d4');
  let rook='h4';
  for(const [i,file] of ['c','b','a'].entries()){
    const target=['d4','c4','b4'][i];
    g.move({from:rook,to:target});
    rook=target;
    if(g.flameChoices.length) cast(g,file+'3','vesta-heir');
    assert.equal(g.state.vesta?.w?.count,i+1);
    g.move({from:file+'3',to:file+'4'});
    if(g.state.vestaBonus) g.perform(g.actions().find(a=>a.kind==='pass')!);
  }
  g.move({from:rook,to:'a4'});
  assert.equal(g.state.vesta?.w,undefined);
  assert.equal(g.state.vestaBonus,undefined);
});

test('king alone cannot inherit and a blocked heir gets the regular turn',()=>{
  for(const blocked of [true,false]){
    const g=new AbilityGame(loadouts,blocked?'7k/8/8/8/3P3r/3P4/8/K7 w - - 0 1':'7k/8/8/8/3P3r/2K5/8/8 w - - 0 1');
    cast(g,'d4');
    const before=g.snapshot();
    g.move({from:'h4',to:'d4'});
    assert.equal(g.state.vestaBonus,undefined);
    assert.equal(g.state.vesta?.w?.carrier,blocked?'w-d3':undefined);
    assert.ok(g.actions().some(a=>g.unit(a.from)?.type==='k'));
    const fx=skillEffects(g.save().actions[1],before,g.state);
    assert.equal(fx[0].skill,blocked?'vesta-heir':'vesta-out');
  }
});

test('real opening saves restore the inherited flame and same-piece second move',()=>{
  const g=new AbilityGame(loadouts);
  g.move({from:'e2',to:'e4'});g.move({from:'d7',to:'d5'});
  g.move({from:'d2',to:'d3'});g.move({from:'a7',to:'a6'});
  cast(g,'e4');g.move({from:'d5',to:'e4'});
  assert.equal(g.state.vestaBonus,undefined);
  assert.equal(g.state.vesta?.w?.carrier,'w-d2');
  assert.deepEqual(AbilityGame.restoreSave(g.save()).snapshot(),g.snapshot());
  g.move({from:'d3',to:'e4'});
  assert.equal(g.turn(),'w');
  assert.equal(g.state.vestaBonus,'w-d2');
  assert.deepEqual(AbilityGame.restoreSave(g.save()).snapshot(),g.snapshot());
  assert.throws(()=>g.move({from:'g1',to:'f3'}));
  g.move({from:'e4',to:'e5'});
  assert.equal(g.turn(),'b');
  assert.deepEqual(AbilityGame.restoreSave(g.save()).snapshot(),g.snapshot());
});

test('old empty-square Vesta saves still replay their original shield',()=>{
  const old=AbilityGame.restoreSave({version:1,loadouts:{...loadouts,b:{...none,active:'zeus'}},clocks:null,clocksBefore:[],
    actions:[{kind:'skill',skill:'vesta',from:'e1',to:'a3'},{kind:'skill',skill:'zeus',from:'e8',to:'a2'}]});
  assert.equal(old.unit('a2')?.effects.shock,undefined);
  assert.deepEqual(old.state.zones[0].protectedPieces,['w-a2']);
});

test('original bearer gets two moves every turn, can stop after one, other pieces end the turn',()=>{
  const g=new AbilityGame(loadouts);
  cast(g,'g1');
  g.move({from:'a7',to:'a6'});
  g.move({from:'g1',to:'f3'});
  assert.equal(g.state.vestaBonus,'w-g1');
  assert.equal(g.turn(),'w');
  assert.ok(g.actions().every(a=>a.from==='f3'));
  assert.throws(()=>g.move({from:'e2',to:'e4'}));
  g.move({from:'f3',to:'e5'});
  assert.equal(g.turn(),'b');
  g.move({from:'a6',to:'a5'});
  g.move({from:'e5',to:'f3'});
  assert.equal(g.state.vestaBonus,'w-g1');
  const before=g.snapshot();
  g.perform(g.actions().find(a=>a.kind==='pass')!);
  assert.equal(g.turn(),'b');
  assert.deepEqual(AbilityGame.restoreSave(g.save()).snapshot(),g.snapshot());
  g.undo();
  assert.deepEqual(g.snapshot(),before);
  g.perform(g.actions().find(a=>a.kind==='pass')!);
  g.move({from:'b7',to:'b6'});
  g.move({from:'e2',to:'e4'});
  assert.equal(g.turn(),'b');
  assert.equal(g.state.vestaBonus,undefined);
});

test('blocked second move ends the turn automatically',()=>{
  const g=new AbilityGame(loadouts,'7k/8/8/3p4/8/3P4/8/K7 w - - 0 1');
  cast(g,'d3');
  g.move({from:'h8',to:'g8'});
  g.move({from:'d3',to:'d4'});
  assert.equal(g.turn(),'b');
  assert.equal(g.state.vestaBonus,undefined);
});

test('old succession matches preserve the former two-piece sequence',()=>{
  const g=new AbilityGame(loadouts);
  g.move({from:'e2',to:'e4'});g.move({from:'d7',to:'d5'});
  g.move({from:'d2',to:'d3'});g.move({from:'a7',to:'a6'});
  cast(g,'e4');g.move({from:'d5',to:'e4'});
  const data=g.save();
  delete data.vestaRule;
  data.actions.push({kind:'move',from:'d3',to:'e4'},{kind:'move',from:'g1',to:'f3'});
  const restored=AbilityGame.restoreSave(data);
  assert.equal(restored.turn(),'b');
  assert.equal(restored.unit('f3')?.type,'n');
  assert.deepEqual(AbilityGame.restoreSave(restored.save()).snapshot(),restored.snapshot());
});
