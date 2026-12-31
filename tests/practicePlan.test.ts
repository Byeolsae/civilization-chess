import test from 'node:test';
import assert from 'node:assert/strict';
import { skills } from '../src/draft';
import { createSkillScenario } from '../src/skillScenarios';
import { practicePlan, practiceProgress } from '../src/practicePlan';

test('practice guide follows every playable scenario without changing the learner board',()=>{
  for (const civ of Object.values(skills)) for (const skill of Object.values(civ).flat()) {
    if (skill.pending) continue;
    const {game,steps}=createSkillScenario(skill.id)!;
    const before=game.save();
    const plan=practicePlan(skill.id);
    assert.equal(practiceProgress(skill.id,plan,game)?.index,0,skill.id);
    assert.deepEqual(game.save(),before);
    for(const step of steps) step.run(game);
    const progress=practiceProgress(skill.id,plan,game);
    assert.ok(progress && progress.index===progress.total,skill.id);
  }
});

test('a different move enables free play and undo restores the guide',()=>{
  const {game}=createSkillScenario('nile')!;
  const plan=practicePlan('nile');
  game.move({from:'a1',to:'b1'});
  assert.equal(practiceProgress('nile',plan,game),null);
  game.undo();
  assert.equal(practiceProgress('nile',plan,game)?.action?.to,'e3');
});
