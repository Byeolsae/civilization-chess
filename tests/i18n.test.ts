import english from "../src/locales/en.json";
import german from "../src/locales/de.json";
import japanese from "../src/locales/ja.json";
import test from 'node:test';
import assert from 'node:assert/strict';
import { civilizationIntros } from '../src/civilizationIntros';
import { localizedPair, moveCount, translate, translateUi, setLocale, getLocale } from '../src/i18n';
import { filterCivilizations } from '../src/civilizationFilters';
import { skills } from '../src/draft';
import { createSkillScenario } from '../src/skillScenarios';
import { civilizations } from '../src/civilizations';

test('Korean is preserved and dynamic English labels keep numbers and chess coordinates', () => {
  const label = '백 4턴 · 흑 3턴 · 7행동';
  assert.equal(translate(label, 'ko'), label);
  assert.equal(translate(label, 'en'), 'White turn 4 · Black turn 3 · 7 actions');
  assert.equal(translate('스킬 재사용까지 내 3턴', 'en'), 'Skill available in 3 of your turns');
  assert.equal(translate('g8 흑 나이트', 'en'), 'g8 Black Knight');
  assert.equal(translate('기물 스킬을 선택하세요', 'en'), 'Choose a piece skill');
  assert.equal(translate('위', 'en'), 'Wei');
  assert.equal(translate('위쪽', 'en'), 'Up');
  assert.doesNotMatch(translate('우세 평가: 백 우세 +0.1. 기물·위치·스킬 상태에 따른 간이 평가이며 승률이 아닙니다.', 'en'), /[가-힣]/);
});
for (const language of ['en', 'de', 'ja'] as const) test('all civilization and skill descriptions and tutorial captions are translated into ' + language, () => {
  for (const civilization of civilizations) {
    assert.doesNotMatch(translate(civilization.name, language), /[가-힣]/);
    for (const list of Object.values(skills[civilization.id])) for (const skill of list) {
      for (const field of ['name', 'subtitle', 'description', 'detail'] as const) assert.doesNotMatch(translate(skill[field], language), /[가-힣]/, `${skill.id}.${field}`);
      const scenario = createSkillScenario(skill.id);
      if (scenario) for (const text of [scenario.intro, ...scenario.steps.map(s => s.text)]) assert.doesNotMatch(translate(text, language), /[가-힣]/, text);
    }
  }
});
test('language switching preserves game state and multilingual search both work', () => {
  const game = createSkillScenario('zeus')!.game;
  const before = JSON.stringify(game.snapshot());
  setLocale('en');
  assert.equal(getLocale(), 'en');
  assert.equal(translateUi('제우스'), 'Zeus');
  assert.ok(filterCivilizations('Korea').some(c => c.id === 'korea'));
  assert.ok(filterCivilizations('한국').some(c => c.id === 'korea'));
  assert.ok(filterCivilizations('Egypt').some(c => c.id === 'egypt'));
  assert.ok(filterCivilizations('Joseon').some(c => c.id === 'korea'));
  for (const [language, name, check] of [['de', 'Ägypten', 'Schach'], ['ja', 'エジプト', 'チェック']] as const) {
    setLocale(language);
    assert.equal(translateUi('체크'), check);
    assert.ok(filterCivilizations(name).some(c => c.id === 'egypt'));
    assert.match(translateUi('g8 흑 나이트'), /^g8 /);
  }
  setLocale('ko');
  assert.equal(translateUi('제우스'), '제우스');
  assert.equal(JSON.stringify(game.snapshot()), before);
});

test('move counts use localized units and singular forms', () => {
  assert.equal(moveCount(1, false, 'en'), '1 ply');
  assert.equal(moveCount(5, false, 'en'), '5 plies');
  assert.equal(moveCount(2, true, 'de'), '2 Züge');
  assert.equal(moveCount(5, false, 'ja'), '5手');
});

test('localized catalogs preserve all message parameters', () => {
  const params = (s: string) => s.match(/\{\d+\}/g)?.sort() ?? [];
  for (const table of [german, japanese] as Record<string, string>[]) {
    for (const key of Object.values(english)) if (key) assert.ok(table[key]?.trim(), key);
    for (const [key, value] of Object.entries(table)) assert.deepEqual(params(value), params(key), key);
  }
});

test('chess terms keep their meaning in prompts, evaluation and skill actions', () => {
  assert.equal(translate('목마 탑승', 'en'), 'Board the Trojan Horse');
  assert.equal(translate('목마 하차', 'ja'), 'ポーンを降ろす');
  assert.equal(translate('Choose promotion', 'ja'), '昇格先を選択');
  assert.equal(translate('To move', 'de'), 'Am Zug');
  assert.equal(translate('Equal', 'ja'), '互角');
  assert.equal(translate('March Law', 'de'), 'Marschgesetz');
  assert.equal(translate('March Law', 'ja'), '進軍法');
});

test('every civilization introduction resolves in all four languages without fallback', () => {
  for (const { id } of civilizations) {
    const intro = civilizationIntros[id];
    assert.equal(localizedPair(intro, 'ko'), intro.ko);
    assert.equal(localizedPair(intro, 'en'), intro.en);
    const de = localizedPair(intro, 'de');
    const ja = localizedPair(intro, 'ja');
    assert.ok(de.trim() && de !== intro.en, id);
    assert.match(ja, /[ぁ-ん]/, id);
    assert.doesNotMatch(de + ja + intro.en, /[가-힣]/, id);
  }
});
