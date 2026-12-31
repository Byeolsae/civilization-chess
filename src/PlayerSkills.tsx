import { pieceMeters, spectatorSkills } from './pieceSkills';
import SkillDial, { PieceMeters } from './SkillDial';
import { useRef } from 'react';
import { BookOpen, X } from 'lucide-react';
import type { Color } from 'chess.js';
import type { AbilityGame } from './AbilityGame';
import { categories, skills, type Category } from './draft';
import { colorNames, type Civilization } from './game';
import { romanLaws } from './romanLaws';
import { localize, translateUi as t, useLocale } from './i18n';
import CivilizationIcon from './CivilizationIcon';
import { civilizationMedia } from './civilizationMedia';
import './skillReference.css';
import SkillSymbol from './SkillSymbol';

type Props = { rail?: Category; flipped?: boolean; inactive?:string|null; onInspect?: (open:boolean)=>void;
  dial?: Pick<Parameters<typeof SkillDial>[0], 'status'|'chargingSquare'|'orbit'|'spent'|'capacity'|'cooldown'|'uses'>; game: AbilityGame; color: Color; civilization: Civilization; name: string };

export default function PlayerSkills({ rail, flipped, dial, inactive, onInspect, game, color, civilization, name }: Props) {
  const meters = rail==='piece' ? pieceMeters(game,color,flipped) : [];
  const dialog = useRef<HTMLDialogElement>(null);
  const ko = useLocale() === 'ko';
  const category = categories.find(c=>c.id===rail);
  const label = category ? (ko ? category.name : localize(category.english)) : ko ? '스킬 설명' : localize('Skills');
  const law = romanLaws.find(l => l.id === game.state.laws?.[color]);
  const cards = categories.flatMap(category => {
    if (rail && category.id !== rail) return [];
    const card = skills[civilization][category.id].find(s => s.id === game.loadouts[color][category.id]);
    return card ? [{ category, card }] : [];
  });
  if (!cards.length) return null;
  const background = civilizationMedia[civilization]?.background;
  const title = [t(colorNames[color]), t(name), label].join(' · ');
  return <>
    {rail ? <>
      <span className="skill-rail-label">{label}</span>
      {meters.length>1 ? <PieceMeters meters={meters} card={cards[0].card}
        inactive={inactive}
        onInspect={()=>{dialog.current?.showModal();onInspect?.(true);}}/> : <SkillDial reference passive={rail==='passive'} piece={rail==='piece'} orbit={rail==='passive'} card={cards[0].card} name={cards[0].card.name} label={title}
        {...dial} status={cards[0].card.pending ? t('준비 중') : dial?.status ?? law?.name ?? (ko?'자동 적용':localize('Automatic'))} chargingSquare={meters[0]?.square} hint={ko?'스킬 설명':localize('Skills')}
        disabled={false} onClick={()=>{dialog.current?.showModal();onInspect?.(true);}}/>}
    </> : <button className="player-skills" aria-haspopup="dialog" aria-label={title} onClick={() => dialog.current?.showModal()}>
      <BookOpen size={20} />{label}
    </button>}
    <dialog className="skill-reference" ref={dialog} aria-label={title} onClose={()=>onInspect?.(false)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="reference-content">
        <header>
          {background && <img className="reference-art" src={background} alt=""/>}
          <CivilizationIcon civilization={civilization} color={color} size={96}/>
          <div>
            <small>{t(colorNames[color])} · {ko?'스킬 설명':localize('Skills')}</small>
            <h2>{t(name)}</h2>
          </div>
          <button aria-label={t('닫기')} onClick={() => dialog.current?.close()}><X /></button>
        </header>
        {cards.map(({category, card}) => <section key={category.id}>
          <div className="reference-emblem">
            <div className="reference-symbol"><SkillSymbol skill={card}/></div>
            <small>{ko ? category.name : localize(category.english)}</small>
          </div>
          <div className="reference-copy">
            <div className="reference-heading">
              <h3>{t(card.name)}</h3>
              {card.pending ? <small>{t('준비 중')}</small> : category.id==='active' &&
                <small data-used={game.state.activeUsed[color]}>
                  {game.state.activeUsed[color] ? (ko?'사용 완료':localize('Used')) : (ko?'미사용':localize('Unused'))}
                </small>}
            </div>
            <p>{t(card.description)}</p>
            {card.detail && <p>{t(card.detail)}</p>}
            {card.id === 'twelve-tables' && law && <p className="reference-law">
              <strong>{t(law.name)}</strong> {t(law.effect)} · {t(law.privilege)}
            </p>}
          </div>
        </section>)}
      </div>
    </dialog>
  </>;
}

export function SpectatorSkills({over,...props}: Props & {over:boolean}) {
  const {game,color}=props;
  const ko=useLocale()==='ko';
  const text=(kr:string,en:string)=>ko?kr:localize(en);
  const info=spectatorSkills(game);

  const inactive = over ? text('대전 종료','Game over') : game.state.duel ? text('결투 중','Duel')
    : game.state.extraAction ? text('추가 이동 중','Extra move') : null;
  const ready=text('사용 가능','Ready'), used=text('사용 완료','Used'), waiting=text('조건 미충족','Not ready');
  const activeStatus=info.used ? used : inactive ?? (info.activeReady ? ready : waiting);
  const pieceStatus=inactive ?? (info.spent ? used : info.reviving && !info.hasPiece ? text('부활 대기','Reviving')
    : !info.hasPiece ? text('기물 없음','No pieces') : info.automatic ? text('자동 적용','Automatic')
    : info.cooldown ? text('대기 중','Cooldown') : info.pieceReady ? ready : waiting);
  return <>
    <PlayerSkills {...props} rail="active" dial={{status:activeStatus,spent:info.used}}/>
    <div className="piece-skill-rail">
      <PlayerSkills {...props} rail="piece" inactive={inactive} dial={{status:pieceStatus,spent:info.spent || !info.hasPiece,
        orbit:!over && !info.turns,capacity:game.loadouts[color].piece==='gladiator'?2:info.turns,
        uses:info.uses,cooldown:info.cooldown}}/>
    </div>
  </>;
}
