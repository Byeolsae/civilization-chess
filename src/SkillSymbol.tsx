import type { Color } from 'chess.js';
import type { Civilization } from './civilizations';
import Piece from './Piece';
import { specialPieceTypes } from './specialPieces';
import GreekSkillIcon, { hasGreekSkillIcon } from './GreekSkillIcon';
import EgyptianSkillIcon, { hasEgyptianSkillIcon } from './EgyptianSkillIcon';
import type { Skill } from './draft';
import { BookOpen, Drum, Ship, Orbit, Crown, Crosshair, Fence, Flame, Heart, HelpCircle, Hourglass, Pyramid, Route, ScrollText, Shield, Scale, Skull, Sparkles, Sun, Swords, Trophy, Waves, Wind, Zap, Hammer, type LucideIcon } from 'lucide-react';

const icons: Record<string, LucideIcon> = { book: BookOpen, drum: Drum, ship: Ship, orbit: Orbit, crown: Crown, hourglass: Hourglass, trophy: Trophy, zap: Zap, waves: Waves, skull: Skull, scale: Scale, shield: Shield, hammer: Hammer, wind: Wind, pyramid: Pyramid, sun: Sun, heart: Heart, question: HelpCircle, route: Route, scroll: ScrollText, fence: Fence, flame: Flame, swords: Swords, crosshair: Crosshair };

export default function SkillSymbol({ skill, civilization, color }: { skill: Skill; civilization?: Civilization; color?: Color }) {
  if (hasGreekSkillIcon(skill.id)) return <GreekSkillIcon skill={skill.id}/>;
  if (hasEgyptianSkillIcon(skill.id)) return <EgyptianSkillIcon skill={skill.id}/>;
  const piece = specialPieceTypes[skill.id];
  if (piece && civilization && color) return <Piece type={piece} color={color} civilization={civilization} skill={skill.id}/>;
  const Icon = icons[skill.symbol] ?? Sparkles;
  return skill.symbol === 'horse' ? <span className="draft-horse" aria-hidden="true">♞</span> : <Icon size={54} strokeWidth={1.15} aria-hidden="true" />;
}
