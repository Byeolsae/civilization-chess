import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import { translate } from '../src/i18n';
import english from '../src/locales/en.json';
import german from '../src/locales/de.json';
import japanese from '../src/locales/ja.json';

const catalogs: Record<'en'|'de'|'ja', Record<string,string>> = {
  en: english, de: german, ja: japanese,
};

// Require a complete message, even if translating fragments would leave no Hangul.
function checkServer(fileName:string, source:string) {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const errors:string[] = [];
  const messages = new Set<string>();
  function inspect(node:ts.Expression) {
    if (ts.isParenthesizedExpression(node)) return inspect(node.expression);
    if (ts.isConditionalExpression(node)) {
      inspect(node.whenTrue);
      inspect(node.whenFalse);
      return;
    }
    const at = fileName+':'+(file.getLineAndCharacterOfPosition(node.getStart(file)).line+1);
    if (!ts.isStringLiteralLike(node)) {
      errors.push(at+' unchecked dynamic error: '+node.getText(file));
      return;
    }
    const key = node.text;
    messages.add(key);
    const en = catalogs.en[key];
    for (const locale of ['en','de','ja'] as const) {
      const expected = locale==='en' ? en : catalogs[locale][en];
      const actual = translate(key,locale);
      if (!expected?.trim() || actual!==expected || /[가-힣]|\{\d+\}/.test(actual) ||
          (locale!=='en' && actual===en)) {
        errors.push(at+' '+locale+' '+key+' → '+actual);
      }
    }
  }
  function visit(node:ts.Node) {
    if (ts.isNewExpression(node) && node.expression.getText(file)==='RoomError') {
      const message = node.arguments?.[1];
      if (message) inspect(message);
      else errors.push(fileName+' missing RoomError message');
    }
    if (ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
        && node.name.text==='error') {
      // The API forwards RoomError.message, which is checked at its source.
      if (node.initializer.getText(file)!=='error.message') inspect(node.initializer);
    }
    ts.forEachChild(node,visit);
  }
  visit(file);
  return {messages,errors};
}

for (const dir of ['server','api']) {
  test(dir+' errors have complete translations in all languages',()=>{
    const messages = new Set<string>();
    const errors:string[] = [];
    for (const path of readdirSync(dir,{recursive:true,encoding:'utf8'})) {
      if (!/\.tsx?$/.test(path)) continue;
      const name = dir+'/'+path;
      const result = checkServer(name,readFileSync(name,'utf8'));
      result.messages.forEach(key=>messages.add(key));
      errors.push(...result.errors);
    }
    assert.ok(messages.size>0,'No messages detected in '+dir);
    assert.deepEqual(errors,[]);
  });
}

test('Server scan rejects fallback fragments, missing branches and composed messages',()=>{
  const {errors} = checkServer('sample.ts',[
    "throw new RoomError(400, ok ? '금지된 문명입니다.' : '문명 무승부');",
    "send(400, {error:'새로운 오류 문장입니다.'});",
    "throw new RoomError(400, '문명 ' + name);",
  ].join('\n'));
  assert.equal(errors.filter(e=>e.includes('문명 무승부')).length,3);
  assert.equal(errors.filter(e=>e.includes('새로운 오류 문장입니다.')).length,3);
  assert.ok(errors.some(e=>e.includes('unchecked dynamic error')));
});
