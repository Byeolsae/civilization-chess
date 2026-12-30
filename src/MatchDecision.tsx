import { useEffect, useRef, useState } from 'react';
import { Check, Flag, Layers, RotateCcw, SlidersHorizontal, Swords, X } from 'lucide-react';
import type { Color } from 'chess.js';
import { civilizations, type Players } from './game';
import { civilizationMedia } from './civilizationMedia';
import CivilizationIcon from './CivilizationIcon';
import { translateUi, useLocale } from './i18n';
import './matchDecision.css';

type Restart = 'skills' | 'repeat' | 'setup';
type Props = {
  kind: 'new' | 'resign'; players: Players; resigning: Color; over: boolean;
  hasSkills: boolean; online: boolean; blocked: boolean; pending: boolean; error?: string | null;
  onClose: ()=>void; onRestart: (mode:Restart)=>void; onResign: ()=>void;
};

export default function MatchDecision({kind,players,resigning,over,hasSkills,online,blocked,pending,error,onClose,onRestart,onResign}:Props) {
  const ko = useLocale()==='ko';
  const t = (kr:string,en:string)=>ko?kr:en;
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [choice,choose] = useState<Restart|null>(null);
  const resign = kind==='resign';
  useEffect(()=>{
    const el = dialog.current!;
    el.showModal();
    cancel.current?.focus({preventScroll:true});
    return ()=>el.close();
  },[]);
  const options = [
    {id:'skills',icon:Layers,title:t('스킬 다시 선택','Choose new skills'),
      detail:t('문명과 진영을 유지하고 스킬을 다시 고릅니다.','Keep both civilizations and colors, then pick skills again.')},
    {id:'repeat',icon:RotateCcw,title:t('같은 조합으로 재대전','Play the same matchup'),
      detail:t('문명과 스킬을 유지하고 시작 배치부터 진행합니다.','Keep civilizations and skills. Start from deployment.')},
    {id:'setup',icon:SlidersHorizontal,title:t('대전 다시 설정','New match setup'),
      detail:online?t('현재 방을 나가 대전을 다시 설정합니다.','Leave the room and return to setup.'):t('대전 방식과 규칙부터 새로 정합니다.','Choose the mode and rules again.')},
  ] as const;
  const disabled = (id:Restart)=>id!=='setup' && (blocked || pending || (id==='repeat' && !hasSkills));
  const note = resign ? t('기권하면 대전이 즉시 종료됩니다.','Resigning ends this match immediately.')
    : online && choice!=='setup' ? pending ? t('이미 재대전 요청이 있습니다.','A rematch request is pending.')
    : t('상대가 수락하면 같은 방에서 다시 시작합니다.','The rematch starts in this room once accepted.')
    : over ? t('새 대전을 시작할 방식을 선택하세요.','Choose how to start the next match.')
    : online ? t('진행 중인 대전에서 나가면 기권 처리됩니다.','Leaving an active match counts as resignation.')
    : t('새 대전을 시작하면 현재 판이 초기화됩니다.','Starting a new match resets this game.');
  const Icon = resign ? Flag : Swords;
  return <dialog ref={dialog} className="match-decision" data-kind={kind}
    aria-labelledby="decision-title" aria-describedby="decision-note"
    onCancel={e=>{e.preventDefault();onClose();}}>
    <header>
      {(['w','b'] as const).map(side=>{
        const id=players[side];
        const art=civilizationMedia[id]?.background;
        const civ=civilizations.find(item=>item.id===id)!;
        const lost = resign && side===resigning;
        return <div className="decision-side" key={side} data-lost={lost}>
          {art && <img className="decision-art" src={art} alt=""/>}
          <CivilizationIcon civilization={id} color={side} size={88}/>
          <strong>{ko?civ.name:civ.english}</strong>
          <span>{side==='w'?t('백','White'):t('흑','Black')}{resign && (lost?t(' · 패배',' · Defeat'):t(' · 승리',' · Victory'))}</span>
        </div>;
      })}
      <Icon className="decision-mark" aria-hidden/>
      <button className="decision-close" onClick={onClose} aria-label={t('닫기','Close')}><X/></button>
    </header>
    <h2 id="decision-title">{resign ? t((resigning==='w'?'백':'흑')+'이 기권할까요?',(resigning==='w'?'White':'Black')+' to resign?') : t('새 대전','New match')}</h2>
    <p id="decision-note">{note}</p>
    {!resign && <div className="decision-options">
      {options.map(({id,icon:Symbol,title,detail})=>
        <button key={id} aria-pressed={choice===id} disabled={disabled(id)} onClick={()=>choose(id)}>
          <Symbol/><span><strong>{title}</strong><small>{detail}</small></span>
          <i>{choice===id && <Check/>}</i>
        </button>)}
    </div>}
    {error && <p role="alert">{translateUi(error)}</p>}
    <div className="decision-actions">
      <button ref={cancel} onClick={onClose}>{over?t('돌아가기','Back'):t('계속 두기','Keep playing')}</button>
      {resign ? <button className="decision-resign" disabled={blocked || over} onClick={onResign}>{t('기권하기','Resign')}</button>
        : <button disabled={!choice || disabled(choice)} onClick={()=>choice && onRestart(choice)}>
          {choice==='setup' ? (online?t('방 나가기','Leave room'):t('다시 설정','Go to setup')) : online?t('재대전 요청','Request rematch'):t('새 대전 시작','Start new match')}
        </button>}
    </div>
  </dialog>;
}
