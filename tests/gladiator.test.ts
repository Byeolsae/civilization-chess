import { undoTurn } from '../src/aiMatch';
import test from 'node:test';
import assert from 'node:assert/strict';
import { AbilityGame, DUEL_ENTRY_MS } from '../src/AbilityGame';
import { chooseAbilityAction } from '../src/abilityAi';
const none={passive:'pending',active:'pending',piece:'pending'};
function setup(){const g=new AbilityGame({w:{...none,piece:'gladiator'},b:none});g.perform(g.actions().find(a=>a.skill==='gladiator'&&a.from==='c1'&&a.to==='a8')!);return g;}
function move(g:AbilityGame,to:string){const a=g.actions().find(a=>a.to===to);assert.ok(a,`Missing arena action ${to}`);g.perform(a);}
test('8x8 arena gives gladiator queen moves, pauses main turns and saves independently',()=>{
 const g=setup(),d=g.state.duel!;assert.equal(d.positions[d.attacker],'b2');assert.equal(d.positions[d.defender],'g6');
 assert.ok(g.actions().some(a=>a.to==='b8'));assert.ok(g.actions().some(a=>a.to==='h2'));assert.ok(g.actions().some(a=>a.to==='f6'));
 assert.equal(g.actions().some(a=>a.to==='g6'),false);
 const turns={...g.state.turns};move(g,'c2');assert.deepEqual(g.state.turns,turns);
 assert.throws(()=>g.move({from:'e7',to:'e5'}));
 const r=AbilityGame.restoreSave(g.save());assert.deepEqual(r.state.duel,g.state.duel);assert.deepEqual(r.state.turns,turns);
 r.state.clocks={w:10000,b:10000};r.tick(1000);assert.deepEqual(r.state.clocks,{w:10000,b:10000});
});
test('after action 4 only central 6x6 is legal; after action 8 only gladiator dies',()=>{
 const g=setup(),d=g.state.duel!,attacker=d.attacker,defender=d.defender;
 for(const to of ['c2','g5','d2','g4'])move(g,to);
 assert.equal(g.state.duel!.actions,4);
 assert.ok(g.actions().length);assert.ok(g.actions().every(a=>!'ah'.includes(a.to[0])&&!'18'.includes(a.to[1])));
 for(const to of ['c2','g5','d2','g4'])move(g,to);
 assert.equal(g.state.duel,null);assert.equal(g.state.pieces[attacker].square,null);assert.equal(g.state.pieces[defender].square,'a8');assert.equal(g.turn(),'b');
 assert.deepEqual(g.state.turns,{w:1,b:1});
 g.undo();assert.equal(g.state.duel!.actions,7);
});
test('collapse kills both participants when both stay on the outside ring',()=>{
 const g=setup(),d=g.state.duel!;for(const to of ['a2','h6','a3','h5'])move(g,to);
 assert.equal(g.state.duel,null);assert.equal(g.state.pieces[d.attacker].square,null);assert.equal(g.state.pieces[d.defender].square,null);
});
test('gladiator can capture along a rank and returns to its original bishop square',()=>{
 const g=setup(),d=g.state.duel!;move(g,'b5');move(g,'g5');move(g,'g5');
 assert.equal(g.state.duel,null);assert.equal(g.state.pieces[d.attacker].square,'c1');assert.equal(g.state.pieces[d.attacker].type,'b');assert.equal(g.state.pieces[d.defender].square,null);
});
test('defender can kill the gladiator using its own movement',()=>{
 const g=setup(),d=g.state.duel!;move(g,'b6');move(g,'b6');assert.equal(g.state.duel,null);assert.equal(g.state.pieces[d.attacker].square,null);assert.equal(g.state.pieces[d.defender].square,'a8');
});
test('duel AI chooses a legal action without advancing the match',()=>{
 const g=setup(),before=g.snapshot();const action=chooseAbilityAction(g,'normal');assert.ok(action);assert.ok(g.actions().some(a=>JSON.stringify(a)===JSON.stringify(action)));assert.deepEqual(g.snapshot(),before);
});

test('queen movement cannot leap over the opposing piece',()=>{
 const g=setup();move(g,'b6');
 assert.ok(g.actions().some(a=>a.to==='b6'));
 assert.equal(g.actions().some(a=>a.to==='a6'),false);
});

test('local undo restores the arena before collapse and can undo the summon',()=>{
 const g=setup();for(const to of ['c2','g5','d2','g4'])move(g,to);
 assert.equal(g.state.duel!.actions,4);
 undoTurn(g,{mode:'local',humanColor:'w',difficulty:'normal'});
 assert.equal(g.state.duel!.actions,3);assert.ok(g.actions().some(a=>a.to==='h5'));
 while(g.state.duel)undoTurn(g,{mode:'local',humanColor:'w',difficulty:'normal'});
 assert.ok(g.unit('c1'));assert.ok(g.unit('a8'));assert.equal(g.unit('c1')!.duelUses??0,0);
});
test('AI undo removes the reply and human duel action together',()=>{
 const g=setup();move(g,'c2');move(g,'g5');
 undoTurn(g,{mode:'ai',humanColor:'w',difficulty:'normal'});
 assert.equal(g.state.duel!.actions,0);assert.equal(g.turn(),'w');
 assert.equal(g.state.duel!.positions[g.state.duel!.attacker],'b2');
});

test('each duel action resets five seconds; the late defender dies, including after reload',()=>{
 const g=setup(),d=g.state.duel!;
 g.tick(DUEL_ENTRY_MS-100);
 assert.equal(g.save().duelMs,5000);
 const resumed=AbilityGame.restoreSave(g.save());
 assert.equal(resumed.save().duelEntryMs,100);
 resumed.tick(101);
 assert.equal(resumed.save().duelMs,4999);
 assert.equal(g.tick(100+4999),false);
 assert.equal(g.state.duel?.remainingMs,1);
 move(g,'c2');
 assert.equal(g.state.duel?.remainingMs,5000);
 g.tick(3000);
 const r=AbilityGame.restoreSave(g.save());
 assert.equal(r.tick(1999),false);
 assert.equal(r.tick(1),true);
 assert.equal(r.state.duel,null);
 assert.equal(r.state.pieces[d.defender].square,null);
 assert.equal(r.state.pieces[d.attacker].square,'c1');
 assert.equal(r.turn(),'b');
 assert.equal(r.lastActionKind,'duel-timeout');
 assert.deepEqual(AbilityGame.restoreSave(r.save()).state,r.state);
 r.undo();
 assert.equal(r.save().duelMs,1);
});
test('gladiator timeout is not a legal player action and bypasses a fourth turn collapse',()=>{
 const g=setup(),d=g.state.duel!;
 assert.throws(()=>g.perform({kind:'duel-timeout',from:'c1',to:'c1'}));
 assert.equal(g.tick(DUEL_ENTRY_MS+5000),true);
 assert.equal(g.state.pieces[d.attacker].square,null);
 assert.equal(g.state.pieces[d.defender].square,'a8');
 assert.equal(g.turn(),'b');
 const h=setup(),arena=h.state.duel!;
 for(const to of ['c2','g5','a2'])move(h,to);
 h.tick(5000);
 assert.equal(h.state.pieces[arena.defender].square,null);
 assert.equal(h.state.pieces[arena.attacker].square,'c1');
});
