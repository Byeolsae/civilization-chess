import { useEffect, useState } from 'react';
import type { Color } from 'chess.js';
import type { Civilization } from './civilizations';
import { civilizationMedia } from './civilizationMedia';
import { categories, type Category, type Skill } from './draft';
import { localize, translateUi as t, useLocale } from './i18n';
import SkillDemo from './LazySkillDemo';
import SkillSymbol from './SkillSymbol';
import './skillFlipCard.css';

type Props = {
  skill: Skill;
  category: Category;
  civilization: Civilization;
  color: Color;
  label: string;
  selected: boolean;
  disabled?: boolean;
  draft?: boolean;
  onChoose: () => void;
};

export default function SkillFlipCard({skill,category,civilization,color,label,selected,disabled,draft,onChoose}: Props) {
  const locale = useLocale();
  const [intent, setIntent] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const background = civilizationMedia[civilization]?.background;
  useEffect(() => {
    if (!intent || disabled) {
      setFlipped(false);
      return;
    }
    const timer = window.setTimeout(() => setFlipped(true), 300);
    // Dismiss the preview before Escape can close the draft screen.
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setIntent(false);
    };
    window.addEventListener('keydown', dismiss, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', dismiss, true);
    };
  }, [intent, disabled]);
  const close = () => setIntent(false);
  return <div className="skill-flip" lang={locale} data-category={category} data-flipped={flipped} data-selected={selected}>
    {/* Keep the hit area stationary and the demo's own controls out of the tab order. */}
    <button type="button" className="skill-flip-hit" disabled={disabled}
      aria-pressed={selected} aria-label={label} aria-description={t(skill.description)}
      onPointerEnter={e => { if (draft && e.pointerType === 'mouse') setIntent(true); }}
      onPointerLeave={close} onPointerCancel={close}
      onFocus={e => { if (draft && e.currentTarget.matches(':focus-visible')) setIntent(true); }}
      onBlur={close}
      onClick={e => {
        if (draft && e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'touch') setIntent(!flipped);
        else close();
        onChoose();
      }}/>
    <div className="skill-flip-inner" aria-hidden="true" inert>
      <div className="skill-face skill-front">
        <div className="skill-scenery" style={{backgroundImage:background ? 'url('+background+')' : undefined}}/>
        <div className="skill-seal"><SkillSymbol skill={skill} color={color} civilization={civilization}/></div>
        <strong>{t(skill.name)}</strong>
        <span className="skill-ornament"/>
        <span className="skill-subtitle">{skill.pending ? t('효과 준비 중') : t(skill.subtitle)}</span>
      </div>
      {draft && <div className="skill-face skill-reverse">
        <span className="skill-kind">{t(categories.find(item => item.id === category)?.name)}</span>
        <strong>{t(skill.name)}</strong>
        <div className="skill-sample">
          {skill.pending ? <SkillSymbol skill={skill} color={color} civilization={civilization}/> :
            flipped && <SkillDemo cardPreview skill={skill} civilization={civilization} color={color} onClose={close}/>}
        </div>
        <div className="skill-summary"><span className="skill-ornament"/><p>{t(skill.description)}</p></div>
      </div>}
    </div>
    {draft && selected && <span className="skill-selected">{locale==='ko'?'✓ 선택됨':localize('✓ Selected')}</span>}
  </div>;
}
