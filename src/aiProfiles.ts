import type { Difficulty } from './matchSettings';

type Profile = {
  maxDepth: number; maxTimeMs: number; maxNodes: number; quiet: number;
  abilityDepth: number; replies: number; mistake: number; margin: number;
};

export const profiles = {
  settler:  { maxDepth: 1, maxTimeMs: 180,  maxNodes: 750,    quiet: 0, abilityDepth: 1, replies: 0,  mistake: .90, margin: 850 },
  easy:     { maxDepth: 1, maxTimeMs: 300,  maxNodes: 1500,   quiet: 0, abilityDepth: 1, replies: 0,  mistake: .65, margin: 300 },
  warlord:  { maxDepth: 2, maxTimeMs: 550,  maxNodes: 5500,   quiet: 1, abilityDepth: 2, replies: 2,  mistake: .36, margin: 150 },
  normal:   { maxDepth: 3, maxTimeMs: 900,  maxNodes: 14000,  quiet: 2, abilityDepth: 2, replies: 5,  mistake: .16, margin: 65 },
  king:     { maxDepth: 4, maxTimeMs: 1400, maxNodes: 26000,  quiet: 3, abilityDepth: 2, replies: 9,  mistake: .06, margin: 30 },
  hard:     { maxDepth: 5, maxTimeMs: 2500, maxNodes: 50000,  quiet: 3, abilityDepth: 3, replies: 12, mistake: 0,   margin: 0 },
  immortal: { maxDepth: 7, maxTimeMs: 4000, maxNodes: 80000,  quiet: 4, abilityDepth: 4, replies: 18, mistake: 0,   margin: 0 },
  deity:    { maxDepth: 9, maxTimeMs: 6500, maxNodes: 240000, quiet: 6, abilityDepth: 6, replies: 26, mistake: 0,   margin: 0 },
} satisfies Record<Difficulty, Profile>;

// Candidates are sorted best first. Never deliberately miss an immediate win.
export function pickCandidate<T extends {score: number}>(ranked: T[], level: Difficulty, random: () => number) {
  const best = ranked[0];
  const { mistake, margin } = profiles[level];
  if (!mistake || best.score >= 90000 || random() >= mistake) return best;
  const alternatives = ranked.slice(1).filter(item => item.score >= best.score - margin);
  return alternatives[Math.floor(random() * alternatives.length)] ?? best;
}

export function expertLevel(level: Difficulty) {
  return level === 'hard' || level === 'immortal' || level === 'deity';
}
