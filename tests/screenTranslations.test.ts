import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import { civilizations } from '../src/civilizations';
import { formatMessage, translate } from '../src/i18n';
import english from '../src/locales/en.json';
import german from '../src/locales/de.json';
import japanese from '../src/locales/ja.json';

const en: Record<string,string> = english;
const catalogs: Record<string,Record<string,string>> = {de:german, ja:japanese};
const strictScreens = new Set(['DuelArena','EvaluationBar','TerrainPlacement','SphinxRiddle','BackgroundViewer','MatchTools']);

// Check the keys before runtime fallback can hide a missing entry. Identical
// translations (e.g. German "W") are valid when explicitly in the catalog.
function checkScreen(name:string, source:string) {
  const file = ts.createSourceFile(name+'.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const errors:string[] = [];
  function report(node:ts.Node, message:string) {
    errors.push(name+':'+(file.getLineAndCharacterOfPosition(node.getStart(file)).line+1)+' '+message);
  }
  function check(node:ts.Expression, korean:boolean, args?:ts.Expression) {
    if (ts.isParenthesizedExpression(node)) return check(node.expression,korean,args);
    if (ts.isConditionalExpression(node)) {
      // In ko ? '원문' : localize('English'), only the latter is a catalog key.
      if (!(ts.isIdentifier(node.condition) && node.condition.text==='ko'))
        check(node.whenTrue,korean,args);
      check(node.whenFalse,korean,args);
      return;
    }
    if (!ts.isStringLiteralLike(node)) {
      if (strictScreens.has(name) && (ts.isTemplateExpression(node) ||
          (ts.isBinaryExpression(node) && node.operatorToken.kind===ts.SyntaxKind.PlusToken))) {
        report(node,'Use formatMessage before inserting values: '+node.getText(file));
      }
      return;
    }
    const key = node.text.trim().replace(/\s+/g,' ');
    if (!/[a-z가-힣]/i.test(key)) return;
    const target = korean && /[가-힣]/.test(key) ? en[key] : key;
    if (!target?.trim()) return report(node,'en missing: '+key);
    for (const [locale,table] of Object.entries(catalogs)) {
      if (!Object.hasOwn(table,target) || !table[target].trim() || /[가-힣]/.test(table[target]))
        report(node,locale+' missing: '+target);
    }
    if (args && ts.isArrayLiteralExpression(args) && !args.elements.some(ts.isSpreadElement)) {
      const expected = Math.max(-1,...Array.from(key.matchAll(/\{(\d+)\}/g),m=>Number(m[1])))+1;
      if (expected!==args.elements.length) report(node,'Placeholder count: '+key);
    }
  }
  function visit(node:ts.Node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const fn = node.expression.text;
      const [first,second] = node.arguments;
      if ((fn==='t'||fn==='text') && first) check(second??first,!second);
      if (fn==='localize' && first) check(first,false);
      if (['translate','translateUi','formatMessage'].includes(fn) && first)
        check(first,true,fn==='formatMessage'?second:undefined);
    }
    if (strictScreens.has(name) && (ts.isJsxText(node) || (ts.isStringLiteral(node) &&
        (ts.isJsxAttribute(node.parent) || ts.isJsxExpression(node.parent)))) && /[가-힣]/.test(node.text))
      report(node,'Untranslated JSX: '+node.text);
    ts.forEachChild(node,visit);
  }
  visit(file);
  return errors;
}

for (const file of readdirSync('src').filter(f=>f.endsWith('.tsx'))) {
  test('Screen translations · '+file,()=>{
    assert.deepEqual(checkScreen(file.slice(0,-4),readFileSync('src/'+file,'utf8')),[]);
  });
}

test('Screen scan catches missing branches, premature interpolation and raw labels',()=>{
  const errors = checkScreen('TerrainPlacement', "const a = <p>미번역</p>; translateUi(ok?'그리스':'누락된문구'); t('열','Files '+n); formatMessage('중심 {0}', []);");
  assert.equal(errors.length,4);
});

test('Duel, evaluation and terrain values keep their localized context',()=>{
  for (const lang of ['ko','en','de','ja'] as const) {
    for (const [key,value] of [['차례마다 {0}초 · 시간 초과 시 해당 기물 즉사',5],['{0}행','1–2'],['{0}열','a–b'],['중심 {0}','e4'],['최근 분석 {0}수',12],['{0}칸',9]] as const) {
      const label = formatMessage(key,[value],lang);
      assert.ok(label.includes(String(value)));
      assert.doesNotMatch(label,lang==='ko'?/\{\d+\}/:/[가-힣]|\{\d+\}/);
    }
  }
  assert.equal(formatMessage('{0}열',['a–b'],'de'),'Linien a–b');
  assert.equal(formatMessage('중심 {0}',['e4'],'ja'),'中心 e4');
  assert.equal(translate('행동 대기','de'),'Passen');
  assert.equal(translate('생존자 승리','ja'),'生存者の勝利');
  assert.equal(translate('Equal','ja'),'互角');
});

test('Gallery and evaluation use the localized civilization names',()=>{
  for (const {name} of civilizations) {
    for (const lang of ['en','de','ja'] as const) {
      const expected = lang==='en' ? en[name] : catalogs[lang][en[name]];
      assert.ok(expected?.trim(),lang+' missing: '+name);
      assert.equal(translate(name,lang),expected);
    }
  }
});
