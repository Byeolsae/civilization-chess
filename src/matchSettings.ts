import type { Color } from 'chess.js';

// Keep the three original keys so saved games and drafts remain playable.
export const difficultyNames = {
  settler: '개척자', easy: '족장', warlord: '대장군', normal: '왕자',
  king: '왕', hard: '황제', immortal: '불멸자', deity: '신',
} as const;
export const difficultyEnglish = {
  settler: 'Settler', easy: 'Chieftain', warlord: 'Warlord', normal: 'Prince',
  king: 'King', hard: 'Emperor', immortal: 'Immortal', deity: 'Deity',
} satisfies Record<Difficulty, string>;
export const difficulties = Object.keys(difficultyNames) as Difficulty[];
export type Difficulty = keyof typeof difficultyNames;
export type MatchSettings = { mode: 'local' | 'ai' | 'online'; humanColor: Color; difficulty: Difficulty };
export const localSettings: MatchSettings = { mode: 'local', humanColor: 'w', difficulty: 'normal' };
export const defaultSettings: MatchSettings = { mode: 'ai', humanColor: 'w', difficulty: 'normal' };
export const SETUP_KEY = 'civilization-chess.setup.v1';

export function isMatchSettings(value: unknown): value is MatchSettings {
  if (!value || typeof value !== 'object') return false;
  const data = value as MatchSettings;
  return ['local', 'ai', 'online'].includes(data.mode) && ['w', 'b'].includes(data.humanColor)
    && Object.hasOwn(difficultyNames, data.difficulty);
}
