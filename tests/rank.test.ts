import test from 'node:test';
import assert from 'node:assert/strict';
import { type RecordSummary } from '../src/matchArchive';
import { defaultSettings } from '../src/matchSettings';
import { rankHistory, tiers, tierIndex } from '../src/rank';
import { translate } from '../src/i18n';

function game(date:number,winner:RecordSummary['winner'],mode:RecordSummary['settings']['mode']='online'):RecordSummary {
  return {date,id:String(date),winner,settings:{...defaultSettings,mode,humanColor:'b'},
    players:{w:'rome',b:'egypt'},count:20,detail:'',loadouts:null};
}

test('Online ranks use the player’s side and skip local, AI and spectator games',()=>{
  const rank = rankHistory([game(2,'b'),game(3,null),game(4,'w'),game(5,'b','ai'),
    game(6,'b','spectate'),game(7,'b','local')]);
  assert.deepEqual(rank.stats,{win:1,loss:1,draw:1});
  assert.equal(rank.points,5);
  assert.deepEqual([...rank.changes.values()],[25,0,-20]);
});

test('Archive order, duplicates and the zero floor preserve actual RP changes',()=>{
  const records = [game(4,'w'),game(3,'w'),game(2,'b'),game(2,'b'),game(1,'w')];
  const rank = rankHistory(records);
  assert.deepEqual([...rank.changes.values()],[0,25,-20,-5]);
  assert.equal(rank.points,0);
  assert.equal(records[0].date,4);
  assert.equal(rankHistory([]).index,0);
});

test('All ten ranks have localized names and the top rank keeps both titles',()=>{
  assert.equal(tiers.length,10);
  tiers.forEach(({name},i)=>{
    assert.equal(tierIndex(100*i),i);
    if(i)assert.equal(tierIndex(100*i-1),i-1);
    for(const locale of ['en','ja','de'] as const)assert.doesNotMatch(translate(name,locale),/[가-힣]/);
  });
  assert.equal(tiers[tierIndex(1200)].name,'챌린저 / 챔피언');
  const wins = Array.from({length:4},(_,i)=>game(i,'b'));
  assert.equal(rankHistory(wins).index,1);
  assert.equal(rankHistory([...wins,game(4,'w')]).index,0);
});
