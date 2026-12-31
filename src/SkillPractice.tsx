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
