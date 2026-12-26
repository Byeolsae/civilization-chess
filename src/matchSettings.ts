import {validRules,type Rules} from './matchRules.js';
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
export type MatchSettings = { rules?:Rules; mode: 'local' | 'ai' | 'online' | 'spectate'; blackDifficulty?: Difficulty; spectatorDraft?: 'auto' | 'manual'; humanColor: Color; difficulty: Difficulty };
export const localSettings: MatchSettings = { mode: 'local', humanColor: 'w', difficulty: 'normal' };
export const defaultSettings: MatchSettings = { mode: 'ai', humanColor: 'w', difficulty: 'normal' };
export const SETUP_KEY = 'civilization-chess.setup.v1';

export function isMatchSettings(value: unknown): value is MatchSettings {
  if (!value || typeof value !== 'object') return false;
  const data = value as MatchSettings;
  return ['local', 'ai', 'online', 'spectate'].includes(data.mode) && ['w', 'b'].includes(data.humanColor)
    && (data.spectatorDraft === undefined || data.spectatorDraft === 'auto' || data.spectatorDraft === 'manual')
    && (data.rules===undefined || validRules(data.rules)) && Object.hasOwn(difficultyNames, data.difficulty)
    && (data.mode !== 'spectate' || (!!data.blackDifficulty && Object.hasOwn(difficultyNames, data.blackDifficulty)));
}

export function aiDifficulty(settings: MatchSettings, color: Color) {
  return settings.mode === 'spectate' && color === 'b' ? settings.blackDifficulty ?? settings.difficulty : settings.difficulty;
}

export function isAiSide(settings: MatchSettings, color: Color) {
  return settings.mode === 'spectate' || (settings.mode === 'ai' && color !== settings.humanColor);
}

export function isManualSpectatorDraft(settings: MatchSettings) {
  return settings.mode === 'spectate' && settings.spectatorDraft === 'manual';
}
