import { strategicScore } from '../src/strategicScore';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { specialPieceSkill, specialPieceTypes, specialPieceVariant } from '../src/specialPieces';
import { AbilityGame } from '../src/AbilityGame';
import { createSkillScenario } from '../src/skillScenarios';
import { pieceSkillInfo } from '../src/pieceSkills';
import { confirmPick, optionsAt, restoreDraft, validLoadouts } from '../src/draft';

test('Joseon offers three transformations and resumes legacy drafts without changing saved games', () => {
  const start = confirmPick(['korea'], 'tang');
  assert.deepEqual(restoreDraft(JSON.stringify([...start,...Array(6).fill('pending')])), start);
  assert.deepEqual(optionsAt(start), ['hunminjeongeum','joseon-annals','pansori']);
  const active = confirmPick(start,'hunminjeongeum');
  assert.deepEqual(optionsAt(active), ['sejong','yi-sun-sin','jang-yeong-sil']);
  const draft = confirmPick(active,'sejong');
  assert.deepEqual(optionsAt(draft), ['geobukseon', 'haetae', 'hwacha']);
  assert.deepEqual(restoreDraft(JSON.stringify([...draft, 'pending', 'pending'])), draft);
  const none = { passive:'pending', active:'pending', piece:'pending' };
  assert.ok(validLoadouts({ w:'korea', b:'tang' }, { w:none, b:none }));
  assert.ok(validLoadouts({ w:'korea', b:'tang' }, { w:{...none,piece:'haetae'}, b:none }));
  assert.ok(!validLoadouts({ w:'korea', b:'tang' }, { w:{...none,piece:'ballista'}, b:none }));
});

test('Joseon preview cards never grant a move or trigger a placement', () => {
  const none = { passive:'pending', active:'pending', piece:'pending' };
  for (const passive of optionsAt(['korea','tang'])) for (const active of ['sejong','yi-sun-sin','jang-yeong-sil']) {
    const w = { passive, active, piece:'haetae' };
    const game = new AbilityGame({ w, b:none }).beginPlacement();
    assert.deepEqual(game.actions(), new AbilityGame({ w:none, b:none }).actions());
    const baseline = new AbilityGame({ w:{ ...none, piece:w.piece }, b:none }).beginPlacement();
    assert.equal(strategicScore(game,'w'), strategicScore(baseline,'w'));
    assert.equal(createSkillScenario(passive), null);
    assert.equal(createSkillScenario(active), null);
  }
});

test('Joseon special pieces capture with their base moves and retain appearance after undo', () => {
  for (const [id,type,to] of [['geobukseon','r','d5'],['haetae','n','e6'],['hwacha','b','g7']] as const) {
    const { game, steps } = createSkillScenario(id)!;
    assert.equal(specialPieceVariant(type,id), id);
    assert.equal(specialPieceVariant('p',id), null);
    assert.equal(pieceSkillInfo(game,'d4')?.automatic, id !== 'geobukseon');
    assert.equal(game.unit(to)?.owner,'b');
    if (id === 'geobukseon') game.move({from:'d4',to});
    else steps[0].run(game);
    assert.equal(game.unit(to)?.type,type);
    assert.equal(game.unit(to)?.owner,'w');
    game.undo();
    assert.equal(pieceSkillInfo(game,'d4')?.skill,id);
  }
});

test('revived mummy uses loose bandages and undo restores its dormant appearance', () => {
  const none={passive:'pending',active:'pending',piece:'pending'};
  const game=new AbilityGame({w:{...none,piece:'mummy'},b:none},'4k3/8/8/8/1b6/P7/8/4K3 b - - 0 1');
  const variant=()=>specialPieceVariant('p','mummy',1,game.state.pieces['w-a3'].revived);
  assert.equal(variant(),'mummy');
  game.move({from:'b4',to:'a3'});game.move({from:'e1',to:'f1'});game.move({from:'a3',to:'b4'});
  assert.equal(variant(),'mummy-unwrapped');
  game.undo();assert.equal(variant(),'mummy');
  assert.equal(specialPieceVariant('q','mummy',1,true),null);
  for(const color of ['w','b']) assert.ok(existsSync(new URL(`../public/pieces/special/${color}-mummy-unwrapped.svg`,import.meta.url)));
});
test('Spartan shield follows life loss and undo, while previews retain the shield', () => {
  const none={passive:'pending',active:'pending',piece:'pending'};
  const game=new AbilityGame({w:none,b:{...none,piece:'sparta'}},'4k3/8/8/8/3p4/2B5/8/4K3 w - - 0 1');
  const variant=()=>specialPieceVariant('p','sparta',game.unit('d4')!.lives);
  assert.equal(variant(),'sparta');
  game.move({from:'c3',to:'d4'});
  assert.equal(variant(),'sparta-unshielded');
  game.undo();
  assert.equal(variant(),'sparta');
  assert.equal(specialPieceVariant('p','sparta'),'sparta');
  assert.equal(specialPieceVariant('q','sparta',1),null);
  for(const color of ['w','b']) {
    const svg=readFileSync(new URL(`../public/pieces/special/${color}-sparta-unshielded.svg`,import.meta.url),'utf8');
    assert.doesNotMatch(svg,/<ellipse cx="36"|M26 73 L36 53 L46 73/);
  }
});
test('skill skins only replace the matching piece type, including promotions', () => {
  assert.equal(specialPieceSkill('n','sphinx'),'sphinx');
  assert.equal(specialPieceSkill('b','sphinx'),null);
  assert.equal(specialPieceSkill('q','mummy'),null);
  assert.equal(specialPieceSkill('q','cleopatra'),'cleopatra');
  assert.equal(specialPieceSkill('p','pending'),null);
});
test('every transformed piece has distinct white and black SVG assets', () => {
  for (const skill of Object.keys(specialPieceTypes)) {
    const paths=['w','b'].map(color => new URL(`../public/pieces/special/${color}-${skill}.svg`,import.meta.url));
    assert.ok(paths.every(path=>existsSync(path)),skill);
    const assets=paths.map(path=>readFileSync(path,'utf8'));
    assert.notEqual(assets[0],assets[1]);
    for (const svg of assets) { assert.match(svg,/viewBox="[-\d.]+ [-\d.]+ 100 100"/); assert.doesNotMatch(svg,/ACCENT|TRIM|OUTLINE/); }
  }
});
