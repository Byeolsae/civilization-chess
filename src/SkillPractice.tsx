import { createContext } from 'react';
import type { Skill } from './draft';
import { type Civilization, type Players } from './game';
import { createSkillScenario } from './skillScenarios';
import { localSettings } from './matchSettings';
import './skillPractice.css';

export type Practice = { skill: Skill; civilization: Civilization };
export const PracticeContext = createContext<{
  active: boolean;
  start: (practice: Practice) => void;
}>({ active: false, start: () => {} });

export function practiceMatch({ skill, civilization }: Practice) {
  const scenario = createSkillScenario(skill.id);
  if (!scenario) throw new Error('Missing practice scenario');
  const {game} = scenario;
  // Some examples use an opposing Greek ability to demonstrate a counter.
  const players: Players = { w: civilization, b: game.has('b','zeus') || game.has('b','minotaur') ? 'greece' : civilization };
  return { game, players, settings: localSettings, loadouts: game.loadouts, resigned: null };
}

// Suggested openings only. All legal alternatives remain available.
export const openings: Record<string, string> = {
  geobukseon: 'd4 → d8', haetae: 'd4 → e6', hwacha: 'd4 → g7',
  democracy: 'd6 → d4', philosophy: 'd6 → d4 · f3 → d4', olympics: 'd3 → d6 → e6',
  sparta: 'd6 → d4', mummy: 'd6 → d4', sphinx: 'd6 → d4', praetorian: 'd6 → d4',
  nile: 'd3 → e3', sandstorm: 'a1 → b1', pyramid: 'd4 · a1 → b1', roads: 'a4 · c2 → c4',
  legion: 'd4', vesta: 'd4', anubis: 'd6 · g6', zeus: 'd5', poseidon: 'a5 →',
};
