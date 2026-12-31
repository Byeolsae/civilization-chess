import type { ReactNode } from 'react';
import { Check, Crosshair, X } from 'lucide-react';
import { translateUi as t, useLocale } from './i18n';
import type { Skill } from './draft';
import type { AbilityGame } from './AbilityGame';
import { colorNames, pieceNames, type Players } from './game';
import SkillSymbol from './SkillSymbol';
import Piece from './Piece';
import './skillGuide.css';

export function SkillGuide({card,name,label,status,hint,onCancel,children}:{
  card?:Skill; name:string; label:string; status?:ReactNode; hint?:string;
  onCancel?:()=>void; children?:ReactNode;
}){
  return <section className="skill-guide" aria-label={label} data-armed={!!onCancel}>
    <div className="guide-heading">
      <div className="guide-icon" aria-hidden>{card?<SkillSymbol skill={card}/>:<Crosshair/>}</div>
      <div><small>{label}</small><h3>{t(name)}</h3></div>
      {onCancel && <button className="guide-cancel" onClick={onCancel}><X/>{t('취소')}</button>}
    </div>
    <div role="status">
      {status && <div className="guide-state">{status}</div>}
      {hint && <p className="guide-hint">{hint}</p>}
    </div>
    {children}
  </section>;
}

export function GuidePieces({game,players,ids,selected,onPick}:{
  game:AbilityGame;players:Players;ids:string[];selected:string[];onPick?:(id:string)=>void;
}){
  const ko=useLocale()==='ko';
  return <div className="guide-pieces">{ids.map(id=>{
    const p=game.state.pieces[id];
    const origin=id.slice(2);
    const label=[t(colorNames[p.owner]),t(pieceNames[p.type]),p.square??(ko?origin+' 출신':'from '+origin)].join(' ');
    return <button key={id} type="button" aria-label={label} title={label} aria-pressed={selected.includes(id)}
      onClick={()=>onPick?.(id)} disabled={!onPick}>
      <Piece type={p.type} color={p.owner} civilization={players[p.owner]} skill={game.loadouts[p.owner].piece} lives={p.lives} revived={p.revived}/>
      <span>{p.square??origin}</span>
      {selected.includes(id)&&<Check aria-hidden/>}
    </button>;
  })}</div>;
}
