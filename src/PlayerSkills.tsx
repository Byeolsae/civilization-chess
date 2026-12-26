import SkillDial from './SkillDial';
import { useRef } from 'react';
import { BookOpen, X } from 'lucide-react';
import type { Color } from 'chess.js';
import type { AbilityGame } from './AbilityGame';
import { categories, skills } from './draft';
import { colorNames, type Civilization } from './game';
import { romanLaws } from './romanLaws';
import { translateUi as t, useLocale } from './i18n';
import SkillSymbol from './SkillSymbol';

type Props = { passiveOnly?: boolean; game: AbilityGame; color: Color; civilization: Civilization; name: string };

export default function PlayerSkills({ passiveOnly, game, color, civilization, name }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ko = useLocale() === 'ko';
  const label = passiveOnly ? (ko?'패시브':'Passive') : ko ? '스킬 설명' : 'Skills';
  const law = romanLaws.find(l => l.id === game.state.laws?.[color]);
  const cards = categories.flatMap(category => {
    if (passiveOnly && category.id !== 'passive') return [];
    const card = skills[civilization][category.id].find(s => !s.pending && s.id === game.loadouts[color][category.id]);
    return card ? [{ category, card }] : [];
  });
  if (!cards.length) return null;
  const title = [t(colorNames[color]), t(name), label].join(' · ');
  return <>
    {passiveOnly ? <>
      <span className="skill-rail-label">{label}</span>
      <SkillDial passive orbit card={cards[0].card} name={cards[0].card.name} label={title}
        status={law ? law.name : ko?'자동 적용':'Automatic'} hint={label}
        disabled={false} onClick={()=>dialog.current?.showModal()}/>
    </> : <button className="player-skills" aria-haspopup="dialog" aria-label={title} onClick={() => dialog.current?.showModal()}>
      <BookOpen size={20} />{label}
    </button>}
    <dialog className="skill-reference" ref={dialog} aria-label={title}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div>
        <header><h2>{title}</h2><button aria-label={t('닫기')} onClick={() => dialog.current?.close()}><X /></button></header>
        {cards.map(({category, card}) => <section key={category.id}>
          <div className="reference-symbol"><SkillSymbol skill={card}/></div>
          <div>
            <small>{ko ? category.name : category.english}
              {category.id === 'active' && game.state.activeUsed[color] && (ko ? ' · 사용 완료' : ' · Used')}
            </small>
            <h3>{t(card.name)}</h3>
            <p>{t(card.description)}</p>
            {card.detail && <p>{t(card.detail)}</p>}
            {card.id === 'twelve-tables' && law && <p>{t(law.name)} · {t(law.effect)} · {t(law.privilege)}</p>}
          </div>
        </section>)}
      </div>
    </dialog>
  </>;
}
