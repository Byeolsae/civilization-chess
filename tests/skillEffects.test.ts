import test from 'node:test';
import assert from 'node:assert/strict';
import { AbilityGame } from '../src/AbilityGame';
import { greekActionDuration } from '../src/skillTiming';
import { boardPoint, impactPoint, skillEffects } from '../src/skillEffectEvents';
const none = { passive: 'pending', active: 'pending', piece: 'pending' };
test('Praetorian stops a bolt at the raised shield on either board orientation', () => {
  const game=new AbilityGame({w:{...none,piece:'ballista'},b:{...none,piece:'praetorian'}},'7k/8/8/8/n7/8/8/R6K w - - 0 1');
  const before=structuredClone(game.state);
  const action=game.actions().find(a=>a.skill==='ballista' && a.from==='a1' && a.to==='a4')!;
  game.perform(action);
  const events=skillEffects(action,before,game.state);
  const bolt=events.find(e=>e.skill==='ballista')!;
  assert.equal(bolt.blocked,true);
  assert.equal(bolt.victim,undefined);
  assert.equal(events.find(e=>e.skill==='shield')?.ranged,true);
  for(const flipped of [false,true]){
    const target=boardPoint('a4',flipped);
    assert.equal(impactPoint(bolt,flipped).y,target.y+(flipped?-47:47));
  }
});

test('ballista keeps the captured sprite for impact, but never kills a shield survivor visually', () => {
  for (const protectedPawn of [false, true]) {
    const game = new AbilityGame({w:{...none,piece:'ballista'},b:{...none,piece:protectedPawn?'sparta':'pending'}},'7k/8/8/8/p7/8/8/R6K w - - 0 1');
    const before = structuredClone(game.state);
    const action = game.actions().find(a=>a.skill==='ballista' && a.from==='a1' && a.to==='a4')!;
    assert.ok(action);
    game.perform(action);
    const events = skillEffects(action,before,game.state);
    const shot = events.find(e=>e.skill==='ballista')!;
    assert.equal(shot.from,'a1');
    assert.equal(shot.to,'a4');
    assert.equal(shot.victim?.type,protectedPawn?undefined:'p');
    assert.equal(events.some(e=>e.skill==='shield'),protectedPawn);
    if(protectedPawn) assert.equal(events.find(e=>e.skill==='shield')?.from,action.from);
  }
});
test('effect coordinates follow board orientation', () => {
  assert.deepEqual(boardPoint('a8', false), {x:50,y:50});
  assert.deepEqual(boardPoint('a8', true), {x:750,y:750});
  assert.deepEqual(boardPoint('h1', true), {x:50,y:50});
});
test('committed wave effect covers exactly its target file and retains direction', () => {
  const game = new AbilityGame({w:{...none,active:'poseidon'},b:none});
  const before = structuredClone(game.state);
  const action = game.actions().find(a => a.skill === 'poseidon' && a.to === 'd1' && a.direction === 3)!;
  game.perform(action);
  const events = skillEffects(action,before,game.state);
  assert.equal(events.length,1);
  assert.equal(events[0].direction,3);
  assert.deepEqual(events[0].squares,['d1','d2','d3','d4','d5','d6','d7','d8']);
});
test('normal moves are quiet while a consumed Sparta life produces shield feedback', () => {
  const game = new AbilityGame({w:none,b:{...none,piece:'sparta'}},'4k3/8/8/8/3p4/2B5/8/4K3 w - - 0 1');
  const before = structuredClone(game.state);
  const action = {kind:'move' as const,from:'c3' as const,to:'d4' as const};
  game.perform(action);
  const block=skillEffects(action,before,game.state)[0];
  assert.equal(block.skill,'shield');
  assert.equal(block.from,'c3');
  assert.equal(block.to,'d4');
  assert.equal(block.victim?.type,'b');
  assert.equal(block.victim?.owner,'w');
  assert.deepEqual(skillEffects({kind:'move',from:'a2',to:'a3'},before,before),[]);
});

test('royal interception identifies attacker, king and guard separately from direct shield damage',()=>{
 const game=new AbilityGame({w:{...none,piece:'praetorian'},b:none},'4k3/8/8/8/8/4r3/3N4/4K3 b - - 0 1');
 const before=structuredClone(game.state);
 const action={kind:'move' as const,from:'e3' as const,to:'e1' as const};
 game.perform(action);
 const events=skillEffects(action,before,game.state);
 assert.equal(events.length,1);
 assert.equal(events[0].skill,'guard-block');assert.equal(events[0].from,'e3');assert.equal(events[0].to,'e1');
 assert.deepEqual(events[0].squares,['d2']);assert.equal(events[0].victim?.type,'r');assert.equal(events[0].shieldStyle,'praetorian');
 const direct=new AbilityGame({w:{...none,piece:'praetorian'},b:none},'7k/8/8/8/3r4/8/3N4/K7 b - - 0 1');
 const previous=structuredClone(direct.state),hit={kind:'move' as const,from:'d4' as const,to:'d2' as const};
 direct.perform(hit);
 const block=skillEffects(hit,previous,direct.state)[0];
 assert.equal(block.skill,'shield');assert.equal(block.from,'d4');assert.equal(block.to,'d2');
 assert.equal(block.victim?.type,'r');assert.equal(block.shieldStyle,'praetorian');
});

test('Caesar builds one perimeter, maintains it for two enemy turns and breaks it once', () => {
  const g = new AbilityGame({w:{...none,active:'alesia'},b:none},'7k/8/3p4/8/4P3/8/8/K7 w - - 0 1');
  const step = (from:string,to:string,skill?:string) => {
    const before = g.snapshot();
    const action = g.actions().find(a => a.from===from && a.to===to && a.skill===skill);
    assert.ok(action);
    g.perform(action);
    return skillEffects(action,before,g.state);
  };
  const walls = step('a1','d5','alesia');
  assert.equal(walls[0].siegeId,g.state.zones[0].id);
  assert.deepEqual(step('d6','d5'),[]);
  assert.deepEqual(step('e4','e5'),[]);
  assert.ok(!g.actions().some(a=>a.from==='d5' && a.to==='d4'));
  const collapse = step('h8','g8');
  assert.equal(collapse.length,1);
  assert.equal(collapse[0].skill,'siege-end');
  assert.deepEqual(new Set(collapse[0].squares),new Set(['d5','e5','d6','e6']));
  assert.equal(g.state.zones.length,0);
  g.undo();
  assert.equal(g.state.zones[0].id,walls[0].siegeId);
});

test('Mars strike disarms the rook and restores the sword on the landing square',()=>{
  const game=new AbilityGame({w:{...none,active:'pilum'},b:none},'7k/8/3r4/8/3P4/8/8/K7 w - - 0 1');
  const before=game.snapshot();
  const strike=game.actions().find(a=>a.skill==='pilum' && a.to==='d6')!;
  game.perform(strike);
  assert.deepEqual(skillEffects(strike,before,game.state).map(e=>e.skill),['pilum']);
  const armed=game.snapshot();
  assert.ok(!game.actions().some(a=>a.from==='d6' && a.to==='d4'));
  const step=game.actions().find(a=>a.from==='d6' && a.to==='d5')!;
  game.perform(step);
  assert.deepEqual(skillEffects(step,armed,game.state),[{skill:'pilum-end',from:'d6',to:'d5',squares:['d5']}]);
  game.undo();
  const king=game.actions().find(a=>a.from==='h8' && a.to==='g8')!;
  game.perform(king);
  assert.equal(skillEffects(king,armed,game.state)[0].to,'d6');
});

test('Sphinx deflects from the attack direction only after an incorrect answer', () => {
  for (const ranged of [false,true]) for (const quiz of [false,true]) {
    const game = new AbilityGame({w:{...none,piece:'ballista'},b:{...none,piece:'sphinx'}},'7k/8/8/8/n7/8/8/R6K w - - 0 1');
    const before = structuredClone(game.state);
    const attack = game.actions().find(a=>a.from==='a1' && a.to==='a4' && (ranged ? a.skill==='ballista' : a.kind==='move'));
    assert.ok(attack);
    const action = {...attack,quiz};
    const move = game.perform(action);
    assert.equal(move.san.includes('수수께끼 방어'), !quiz);
    if (!quiz) {
      assert.equal(move.captured, undefined);
      assert.doesNotMatch(move.san, /×/);
      assert.ok(greekActionDuration(game,0) >= (ranged ? 1810 : 1150));
    }
    const effects = skillEffects(action,before,game.state);
    const ward = effects.find(e=>e.skill==='sphinx');
    assert.equal(!!ward,!quiz);
    if (!quiz) {
      assert.equal(ward?.from,'a1');
      assert.equal(ward?.to,'a4');
      assert.equal(ward?.ranged,ranged);
      if (ranged) {
        const bolt = effects.find(e=>e.skill==="ballista")!;
        assert.deepEqual(impactPoint(bolt,false),{x:50,y:497});
        assert.deepEqual(impactPoint(bolt,true),{x:750,y:303});
      }
      assert.equal(effects.find(e=>e.skill==='ballista')?.victim,undefined);
      assert.equal(game.get('a4')?.type,'n');
    }
  }
});
