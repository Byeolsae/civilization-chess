import test from 'node:test';
import assert from 'node:assert/strict';
import { civilizationProgress, defaultProgressFilter, progressFields, matchesProgress, type Progress } from '../src/civilizationProgress';
import { filterCivilizations } from '../src/civilizationFilters';

test('quick scopes distinguish playable skills from artwork and untouched entries', () => {
  const filter={...defaultProgressFilter,scope:'playable' as const};
  assert.ok(matchesProgress(civilizationProgress('greece'),filter));
  assert.ok(matchesProgress(civilizationProgress('rome'),filter));
  const joseon=civilizationProgress('korea');
  assert.equal(joseon.skills,'progress');
  assert.equal(joseon.icons,'pending');
  assert.ok(matchesProgress(joseon,filter));
  assert.equal(matchesProgress(civilizationProgress('ming'),filter),false);
  assert.ok(matchesProgress(joseon,{...filter,scope:'working'}));
  const khmer=civilizationProgress('khmer');
  assert.ok(matchesProgress(khmer,{...filter,scope:'working'}));
  assert.equal(matchesProgress(khmer,{...filter,scope:'untouched'}),false);
  const untouched=Object.fromEntries(progressFields.map(([key])=>[key,'pending'])) as Progress;
  assert.ok(matchesProgress(untouched,{...filter,scope:'untouched'}));
  assert.equal(matchesProgress(untouched,{...filter,scope:'working'}),false);
});

test('stage and individual work filters intersect without losing independently completed work', () => {
  const withoutBackground:Progress={...civilizationProgress('greece'),background:'pending'};
  const filter={...defaultProgressFilter,stage:'4',field:'bgm' as const,state:'done' as const};
  assert.ok(matchesProgress(withoutBackground,filter));
  assert.equal(matchesProgress(civilizationProgress('greece'),filter),false);
  assert.ok(matchesProgress(civilizationProgress('greece'),{...filter,stage:'1'}));
  assert.equal(matchesProgress(withoutBackground,{...defaultProgressFilter,stage:'4',field:'background',state:'done'}),false);
  assert.ok(matchesProgress(withoutBackground,{...defaultProgressFilter,field:'background',state:'pending'}));
  assert.equal(matchesProgress(withoutBackground,{...defaultProgressFilter,scope:'complete'}),false);
  const complete=Object.fromEntries(Object.keys(withoutBackground).map(key=>[key,'done'])) as Progress;
  assert.ok(matchesProgress(complete,{...defaultProgressFilter,scope:'complete'}));
  assert.equal(matchesProgress(complete,{...defaultProgressFilter,scope:'working'}),false);
});

test('progress combines with search and continent, reset restores candidate results', () => {
  const candidates=filterCivilizations('', '아프리카');
  assert.deepEqual(candidates.filter(c=>matchesProgress(civilizationProgress(c.id),{...defaultProgressFilter,scope:'playable'})).map(c=>c.id),['egypt']);
  assert.equal(candidates.filter(c=>matchesProgress(civilizationProgress(c.id),defaultProgressFilter)).length,candidates.length);
  assert.equal(filterCivilizations('크메르').filter(c=>matchesProgress(civilizationProgress(c.id),{...defaultProgressFilter,field:'skills',state:'done'})).length,0);
});
