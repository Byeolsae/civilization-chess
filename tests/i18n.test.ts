import english from "../src/locales/en.json";
import german from "../src/locales/de.json";
import japanese from "../src/locales/ja.json";
import test from 'node:test';
import assert from 'node:assert/strict';
import { civilizationIntros } from '../src/civilizationIntros';
import { formatMessage, formatScore, localizedPair, moveCount, translate, translateUi, setLocale, getLocale } from '../src/i18n';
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

test('dynamic messages preserve values, localize decimal scores and handle literal placeholders', () => {
  const score = formatScore(125, 'de');
  assert.equal(score, '1,25');
  assert.equal(formatMessage('추천 수보다 약 {0}점 낮아요.', [score], 'de'), 'Etwa 1,25 Punkte schlechter als der empfohlene Zug.');
  assert.equal(formatMessage('다음 후보보다 약 {0}점 앞선 수예요.', [formatScore(5, 'ja')], 'ja'), '次の候補手より約0.05点高い評価です。');
  assert.equal(formatMessage('{0}분 + {1}초', [3, 0], 'ja'), '3分＋0秒');
  assert.equal(formatMessage('{0}분 + {1}초', [3, 0], 'ko'), '3분 + 0초');
  assert.equal(formatMessage('남은 대상 {0}개', [2], 'de'), 'Verbleibende Ziele: 2');
  assert.equal(formatMessage('{0} 시연', ['g8 $& {0}'], 'de'), 'Demo · g8 $& {0}');
});

test('draw responses and piece prompts use chess terminology', () => {
  assert.equal(translate('Accept', 'ja'), '承諾');
  assert.equal(translate('Decline', 'de'), 'Ablehnen');
  assert.equal(translate('재사용까지 1턴', 'en'), 'Cooldown: 1 turn');
  assert.equal(translate('재사용까지 3턴', 'ja'), '再使用まであと3ターン');
  assert.equal(translate('지금 사용 가능 · 1수 소모', 'de'), 'Bereit · Kostet einen Zug');
  assert.equal(translate('글로벌 밴', 'ja'), '両者共通BAN');
  assert.equal(translate('상대만 밴', 'ja'), '相手のみBAN');
  assert.equal(translate('글로벌 밴', 'de'), 'Globale Sperre');
  assert.equal(translate('상대만 밴', 'de'), 'Sperre nur für den Gegner');
  assert.match(translate('8방향 최대 5칸 · 아군 관통, 첫 적에서 정지 · 사용 후 내 3개 턴 동안 재장전', 'ja'), /最大5マス/);
  assert.match(translate('체크 중 사용 불가 · 적 킹 제외 · 비숍마다 2회', 'de'), /Zweimal pro Läufer/);
});

test('German player prompts consistently use formal address', () => {
  const informal = /\b(?:du|dir|dich|dein(?:e|en|em|er|es)?|euch|euer|eur(?:e|en|em|er|es)|wähle|klicke|drücke|ziehe|schlage|nutze|prüfe|öffne|warte|versuche|nimm|gib|lass|schütze|navigiere)\b/iu;
  for (const [key, value] of Object.entries(german)) {
    assert.doesNotMatch(value, informal, key);
  }
  assert.equal(translate('You', 'de'), 'Sie');
  assert.equal(translate('Your turn', 'de'), 'Sie sind am Zug');
  assert.equal(translate('수수께끼 정답', 'de'), 'Ihre Antwort');
  assert.match(translate('Choose a civilization to ban for both sides.', 'de'), /^Wählen Sie /);
  assert.match(translate('지금은 무승부를 제안할 수 없습니다.', 'de'), /^Sie können /);
});
