import { useSyncExternalStore } from 'react';
import english from './locales/en.json';

import german from './locales/de.json';
import japanese from './locales/ja.json';

export const languages = {ko:'한국어', en:'English', de:'Deutsch', ja:'日本語'} as const;
export type Locale = keyof typeof languages;
const isLocale = (id: unknown): id is Locale => typeof id === 'string' && Object.hasOwn(languages,id);
const messages: Record<'de'|'ja', Record<string,string>> = {de:german,ja:japanese};

// Inline bilingual labels and the Korean game catalog share English message keys.
export function localize(text: string, language: Locale = locale): string {
  if (language === 'ko' || language === 'en') return text;
  const key = normalize(text);
  const table = messages[language];
  if (!Object.hasOwn(table,key)) return text;
  return text.replace(text.trim(), () => table[key]);
}
// Resolve the sentence before inserting display values. Values are never translated or parsed again.
function interpolate(template: string, values: readonly (string | number)[]) {
  return template.replace(/\{(\d+)\}/g, (token, index) => String(values[Number(index)] ?? token));
}

export function formatMessage(key: keyof typeof english, values: readonly (string | number)[], language: Locale = locale) {
  return interpolate(language === 'ko' ? key : localize(english[key], language), values);
}

export function formatScore(centipawns: number, language: Locale = locale) {
  return (centipawns / 100).toLocaleString(language, {
    minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false,
  });
}

export function localizedPair(pair: {ko:string; en:string}, language: Locale) {
  return language === 'ko' ? pair.ko : localize(pair.en,language);
}
export function moveCount(count:number, full=false, language:Locale=locale) {
  if (language==='ko') return count+(full?'턴':'수');
  if (language==='ja') return count+(full?'ターン':'手');
  const unit = language==='de' ? (full?['Zug','Züge']:['Halbzug','Halbzüge'])
    : (full?['full move','full moves']:['ply','plies']);
  return count+' '+unit[count===1?0:1];
}
export const LOCALE_KEY = 'civilization-chess-locale';
const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
const catalog: Record<string, string> = english;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Match complete messages, including engine-generated labels, without changing game data.
const templates = Object.entries(catalog).filter(([key]) => /\{\d+\}/.test(key) && /[가-힣]/.test(key) && !/\}\{/.test(key)).sort(([a], [b]) => b.indexOf('{') - a.indexOf('{') || b.replace(/\{\d+\}/g, '').length - a.replace(/\{\d+\}/g, '').length).map(([key, value]) => {
  const ids: string[] = [];
  const parts = key.split(/(\{\d+\})/).map(part => {
    if (/^\{\d+\}$/.test(part)) { ids.push(part.slice(1, -1)); return '(.+)'; }
    return escape(part);
  });
  return { pattern: new RegExp('^' + parts.join('') + '$'), ids, value };
});
const phrases = Object.keys(catalog).filter(key => /[가-힣]/.test(key) && !key.includes('{')).sort((a, b) => b.length - a.length);
const fragments = new RegExp(phrases.map(escape).join('|'), 'g');

export function translate(text: string, language: Locale, depth = 0): string {
  if (language === 'ko') return text;
  if (!/[가-힣]/.test(text)) return localize(text,language);
  const key = normalize(text);
  let result = Object.hasOwn(catalog,key) ? localize(catalog[key], language) : undefined;
  if (result === undefined && depth < 4) {
    for (const template of templates) {
      const match = key.match(template.pattern);
      if (!match) continue;
      result = localize(template.value, language).replace(/\{(\d+)\}/g, (_, id: string) => translate(match[template.ids.indexOf(id) + 1], language, depth + 1));
      break;
    }
  }
  // Composed labels (piece names, move records, tooltips) retain punctuation and numbers.
  if (result === undefined) result = key.replace(fragments, part => localize(catalog[part],language));
  return (text.match(/^\s*/)?.[0] ?? '') + result + (text.match(/\s*$/)?.[0] ?? '');
}

function initialLocale(): Locale {
  try { const saved = localStorage.getItem(LOCALE_KEY); if (isLocale(saved)) return saved; } catch { /* Storage is optional. */ }
  const code = typeof navigator === 'undefined' ? 'ko' : navigator.language.toLowerCase().split('-')[0];
  return isLocale(code) ? code : 'en';
}
let locale = initialLocale();
const listeners = new Set<() => void>();
export const getLocale = () => locale;
export function setLocale(next: Locale) {
  if (!isLocale(next)) return;
  locale = next;
  try { localStorage.setItem(LOCALE_KEY, next); } catch { /* Switching still works. */ }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
    document.title = next === 'ko' ? '문명체스 · Civilization Chess' : 'Civilization Chess';
  }
  listeners.forEach(listener => listener());
}
function subscribe(callback: () => void) { listeners.add(callback); return () => { listeners.delete(callback); }; }
export function useLocale() {
  return useSyncExternalStore(subscribe, getLocale, () => 'ko' as Locale);
}
/** Translate only render values. IDs, input values, game state and network data stay unchanged. */
export function translateUi<T>(value: T): T {
  if (typeof value === 'string') return translate(value, locale) as T;
  if (Array.isArray(value)) return value.map(item => translateUi(item)) as T;
  return value;
}
if (typeof window !== 'undefined') {
  setLocale(locale);
  window.addEventListener('storage', event => {
    if (event.key === LOCALE_KEY && isLocale(event.newValue)) setLocale(event.newValue);
  });
}
