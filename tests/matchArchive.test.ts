import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { AbilityGame } from '../src/AbilityGame';
import { decodeMatch, encodeMatch } from '../src/game';
import { defaultSettings, localSettings } from '../src/matchSettings';
import { finishedMatch, personalResult } from '../src/matchArchive';

const players = {w:'greece',b:'egypt'} as const;

test('only completed games count and personal results respect side and mode',()=>{
  const game=new Chess();
  assert.equal(finishedMatch('1',game,players,null,null,defaultSettings),null);
  for(const san of ['f3','e5','g4','Qh4#'])game.move(san);
  const {summary,replay}=finishedMatch('1',game,players,null,null,defaultSettings)!;
  assert.equal(personalResult(summary),'loss');
  assert.equal(personalResult({...summary,settings:{...defaultSettings,mode:'online',humanColor:'b'}}),'win');
  assert.equal(personalResult({...summary,settings:localSettings}),null);
  assert.equal(personalResult({...summary,settings:{...defaultSettings,mode:'spectate',blackDifficulty:'king'}}),null);
  assert.deepEqual(decodeMatch(replay)?.game.history(),game.history());
});

test('drawn games preserve repetition history',()=>{
  const game=new Chess();
  for(let i=0;i<2;i++) for(const san of ['Nf3','Nf6','Ng1','Ng8'])game.move(san);
  const entry=finishedMatch('2',game,players,null,null,defaultSettings)!;
  assert.equal(personalResult(entry.summary),'draw');
  assert.ok(decodeMatch(entry.replay)?.game.isThreefoldRepetition());
});

test('resigned skill game retains actions, loadouts and the resume identity',()=>{
  const loadouts={w:{passive:'democracy',active:'zeus',piece:'minotaur'},b:{passive:'sandstorm',active:'set',piece:'cleopatra'}};
  const game=new AbilityGame(loadouts);
  game.perform(game.actions().find(a=>a.skill==='zeus')!);
  const entry=finishedMatch('3',game,players,'b',loadouts,defaultSettings)!;
  assert.equal(personalResult(entry.summary),'win');
  const match=decodeMatch(entry.replay)!;
  assert.deepEqual(match.loadouts,loadouts);
  assert.deepEqual(match.game.history(),game.history());
  assert.equal(decodeMatch(encodeMatch(game,players,'b',loadouts,defaultSettings,'3'))?.archiveId,'3');
});
