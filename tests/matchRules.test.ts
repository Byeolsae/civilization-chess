import test from 'node:test';
import assert from 'node:assert/strict';
import { AbilityGame } from '../src/AbilityGame';
import { completeDraft, skills } from '../src/draft';
import { decodeMatch, gameStatus } from '../src/game';
import { finishedMatch } from '../src/matchArchive';
import { playable, randomDraft, type Rules } from '../src/matchRules';
import { localSettings } from '../src/matchSettings';

const rules:Rules={minutes:1,increment:3,draft:'standard'};
const {loadouts,players}=completeDraft(['greece','egypt','olympics','sandstorm','zeus','set','trojan','cleopatra'])!;

test('a bonus action does not pay increment twice',()=>{
  const game=new AbilityGame(loadouts,undefined,rules);
  game.move({from:'e2',to:'e4'});
  game.move({from:'d7',to:'d5'});
  game.unit('e4')!.glory=2;
  game.tick(1000);
  game.move({from:'e4',to:'d5'});
  assert.equal(game.turn(),'w');
  assert.equal(game.state.clocks?.w,62000);
  game.move({from:'d5',to:'d6'});
  assert.equal(game.state.clocks?.w,65000);
});
test('agreed draw stays a draw in history and replay with exact clocks',()=>{
  const game=new AbilityGame(loadouts,undefined,rules);
  game.tick(200);
  game.move({from:'e2',to:'e4'});
  game.tick(1500);
  game.agreedDraw=true;
  const record=finishedMatch('example',game,players,null,loadouts,{...localSettings,rules})!;
  assert.equal(record.summary.winner,null);
  const restored=decodeMatch(record.replay)!.game as AbilityGame;
  assert.equal(gameStatus(restored).kind,'draw');
  restored.tick(60000);
  assert.deepEqual(restored.state.clocks,{w:62800,b:58500});
});
test('random draws exclude unfinished skills',()=>{
  assert.ok(playable.length>=2);
  for(const roll of [0,.45,.99999]){
    const draft=completeDraft(randomDraft(()=>roll))!;
    for(const color of ['w','b'] as const){
      for(const key of ['passive','active','piece'] as const){
        assert.ok(skills[draft.players[color]][key].some(card=>card.id===draft.loadouts[color][key]&&!card.pending));
      }
    }
  }
});
