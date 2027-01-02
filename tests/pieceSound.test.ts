import test from 'node:test';
import assert from 'node:assert/strict';
import { skillTapOffset, matchSounds, type MatchAudioState } from '../src/pieceSound';

const base: MatchAudioState = {
  round: {}, fresh: true, ply: 0, player: 'w', check: false, over: false,
  mate: false, reviewing: false, illegal: 0, request: false,
};
const move = { color: 'w', flags: 'n' } as const;
const next = { ...base, ply: 1, move };
test('online preview sounds immediately, confirmation stays silent and rollback permits retry',()=>{
  assert.deepEqual(matchSounds(base,next),['move-self']);
  assert.deepEqual(matchSounds(next,{...next}),[]);
  assert.deepEqual(matchSounds(next,base),[]);
  assert.deepEqual(matchSounds(base,next),['move-self']);
  const check={...next,check:true};
  assert.deepEqual(matchSounds(base,check),['move-check']);
  assert.deepEqual(matchSounds(check,{...check,over:true,mate:true}),['game-end']);
  assert.deepEqual(matchSounds(next,{...next,over:true}),['game-end']);
});
test('sound follows a fresh game and newly committed moves only', () => {
  assert.deepEqual(matchSounds(undefined, base), ['game-start']);
  assert.deepEqual(matchSounds(undefined, {...base, fresh:false}), []);
  assert.deepEqual(matchSounds(base, next), ['move-self']);
  assert.deepEqual(matchSounds(base, {...next, player:'b'}), ['move-opponent']);
  assert.deepEqual(matchSounds(next, next), []);
  assert.deepEqual(matchSounds(next, base), []);
  assert.deepEqual(matchSounds(base, {...next, reviewing:true}), []);
  assert.deepEqual(matchSounds(base, {...next, move:undefined}), []);
});
test('special moves select a single clip; mate queues check followed by game end', () => {
  for (const flags of ['k','q']) assert.deepEqual(matchSounds(base, {...next,move:{...move,flags}}), ['castle']);
  for (const flags of ['e','c']) assert.deepEqual(matchSounds(base, {...next,move:{...move,flags}}), ['capture']);
  assert.deepEqual(matchSounds(base, {...next,move:{...move,promotion:'q'}}), ['promote']);
  assert.deepEqual(matchSounds(base, {...next,check:true}), ['move-check']);
  assert.deepEqual(matchSounds(base, {...next,over:true,mate:true}), ['move-check','game-end']);
  assert.deepEqual(matchSounds(next, {...next,over:true}), ['game-end']);
});
test('only new requests, rejected moves and the player clock crossing ten seconds sound', () => {
  assert.deepEqual(matchSounds(base, {...base,request:true}), ['notify']);
  assert.deepEqual(matchSounds(base, {...base,illegal:1}), ['illegal']);
  const before = {...base,clocks:{w:10100,b:10100}};
  const after = {...base,clocks:{w:9900,b:10100}};
  assert.deepEqual(matchSounds(before, after), ['tenseconds']);
  assert.deepEqual(matchSounds(after, {...after,clocks:{w:9650,b:10100}}), []);
  assert.deepEqual(matchSounds(before, {...after,player:'b'}), []);
});

test('skills use ordinary piece taps even when the skill captures or gives check',()=>{
  const skillAction={kind:'skill',skill:'ballista',from:'a1',to:'a4'} as const;
  const shot={...next,skillAction,move:{...move,captured:'p' as const}};
  assert.deepEqual(matchSounds(base,shot),['move-self']);
  assert.deepEqual(matchSounds(base,{...shot,player:'b',check:true}),['move-opponent']);
  assert.deepEqual(matchSounds(shot,shot),[]);
  assert.deepEqual(matchSounds(base,{...shot,reviewing:true}),[]);
  assert.deepEqual(matchSounds(base,{...shot,over:true}),['game-end']);
  assert.equal(skillTapOffset(skillAction),1060);
  assert.equal(skillTapOffset({...skillAction,skill:'geobukseon'}),296);
  assert.equal(skillTapOffset({...skillAction,skill:'vesta'}),0);
});
