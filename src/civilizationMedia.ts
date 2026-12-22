import type { Color } from 'chess.js';
import type { Civilization } from './civilizations';
import type { Players } from './game';
import type { MatchSettings } from './matchSettings';

export type CivilizationMedia = { background: string | null; bgm: string | null; credit?: { title: string; artist: string; sourceOnly?: boolean } };
export const defaultMedia: CivilizationMedia = { background: null, bgm: null };

// Use exact civilization IDs; dynasties can have their own assets.
// Example after adding files under public/media/greece/:
// greece: { background: '/media/greece/background-clear-v1.webp', bgm: '/media/greece/bgm.mp3' },
export const civilizationMedia: Partial<Record<Civilization, CivilizationMedia>> = {
  sengoku: { background: '/media/sengoku/background-ichijodani-v1.webp', bgm: null },
  edo: { background: '/media/edo/background-nihonbashi-night-v1.webp', bgm: null },
  ming: { background: '/media/ming/background-huizhou-v1.webp', bgm: null },
  goryeo: { background: '/media/goryeo/background-original-layout-v2.webp', bgm: null },
  greece: { background: '/media/greece/background-clear-v1.webp', bgm: '/media/greece/bgm-loop-v1.mp3', credit: { title: 'Kallipolian Dance', artist: 'Farya Faraji & World Musicians · SEIKILO Ancient World Music' } },
  egypt: { background: '/media/egypt/background-clear-v1.webp', bgm: '/media/egypt/bgm-loop-v1.mp3', credit: { title: 'The Legend of Narmer', artist: 'WombatNoisesAudio' } },
  rome: { background: '/media/rome/background-clear-v1.webp', bgm: '/media/rome/bgm-loop-v1.mp3', credit: { title: 'National Anthem of the Roman Empire — S.P.Q.R.', artist: 'VidGames', sourceOnly: true } },
  aztec: { background: '/media/aztec/background-clear-v1.webp', bgm: '/media/aztec/bgm-loop-v1.mp3', credit: { title: 'Aztec Empire', artist: 'Jimena Contreras' } },
  korea: { background: '/media/korea/background-clear-v1.webp', bgm: '/media/korea/bgm-loop-v1.mp3', credit: { title: 'Once upon a time', artist: 'eldlofi' } },
  qing: { background: '/media/qing/background-sunset-v1.webp', bgm: '/media/qing/bgm-loop-v1.mp3', credit: { title: 'Cup of Solid Gold (Medley)', artist: 'Norwegian Baron', sourceOnly: true } },
};
export function mediaForCivilization(id: Civilization): CivilizationMedia {
  return { ...defaultMedia, ...civilizationMedia[id] };
}

export function opponentCivilization(players: Players, settings: MatchSettings, turn: Color): Civilization {
  const viewer = settings.mode !== 'local' ? settings.humanColor : turn;
  return players[viewer === 'w' ? 'b' : 'w'];
}

export const MEDIA_SETTINGS_KEY = 'civilization-chess.media.v1';
export type MediaPreferences = { music: boolean; moveSound: boolean; volume: number; background: boolean };
export const defaultMediaPreferences: MediaPreferences = { music: true, moveSound: true, volume: 0.35, background: true };
export function parseMediaPreferences(raw: string | null): MediaPreferences {
  try {
    const value = JSON.parse(raw ?? 'null');
    return {
      moveSound: value?.moveSound !== false,
      music: typeof value?.music === 'boolean' ? value.music : true,
      volume: typeof value?.volume === 'number' && Number.isFinite(value.volume) ? Math.max(0, Math.min(1, value.volume)) : 0.35,
      background: typeof value?.background === 'boolean' ? value.background : true,
    };
  } catch { return { ...defaultMediaPreferences }; }
}
