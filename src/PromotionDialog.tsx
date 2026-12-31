import { useLayoutEffect, useRef, type RefObject } from 'react';
import { X } from 'lucide-react';
import type { Color, Square } from 'chess.js';
import { pieceNames, type Civilization, type Promotion } from './game';
import { specialPieceSkill } from './specialPieces';
import { skills } from './draft';
import { localize, translateUi, useLocale } from './i18n';
import Piece from './Piece';
import './promotionDialog.css';

const pieces: Promotion[] = ['q','r','b','n'];
type Props = {
  color: Color; civilization: Civilization; skill?: string;
  flipped: boolean; board: RefObject<HTMLDivElement | null>; to: Square; choices: Promotion[];
  onChoose: (choice:Promotion)=>void; onClose: ()=>void;
};

export default function PromotionDialog({board,flipped,color,civilization,skill,to,choices,onChoose,onClose}:Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const ko = useLocale()==='ko';
  useLayoutEffect(()=>{
    const dialog = ref.current!;
    const grid = board.current!;
    function align() {
      const {left,top,width,height} = grid.getBoundingClientRect();
      Object.assign(dialog.style, {left:left+'px', top:top+'px', width:width+'px', height:height+'px'});
    }
    align();
    dialog.showModal();
    const observer = new ResizeObserver(align);
    observer.observe(grid);
    window.addEventListener('resize',align);
    window.addEventListener('scroll',align,true);
    return ()=>{
      observer.disconnect();
      window.removeEventListener('resize',align);
      window.removeEventListener('scroll',align,true);
      dialog.close();
    };
  },[board,to]);
  // Scale the fan in board squares. A corner has only a quarter circle of room.
  const file = to.charCodeAt(0)-97;
  const col = flipped ? 7-file : file;
  const up = (to[1]==='1') !== flipped;
  const originX = col+.5, originY = up ? 7.5 : .5;
  const edge = Math.min(col,7-col);
  const spread = [82,108,132][Math.min(edge,2)];
  const tilt = (col<4 ? -1 : 1) * (edge===0 ? 45 : edge===1 ? 32 : 0);
  const radius = Math.max(1.55, .59/Math.sin(spread*Math.PI/360/(choices.length-1)));
  const start = 90 + tilt - spread/2;
  const offset = (degrees:number, distance:number)=>{
    const angle = degrees*Math.PI/180;
    return [distance*Math.cos(angle), (up?-1:1)*distance*Math.sin(angle)];
  };
  const anchor = {left:originX*12.5+'%',top:originY*12.5+'%'};
  const restricted = !choices.includes('q');
  return <dialog data-up={up} ref={ref} className="promotion-dialog" aria-label={ko?'폰 승격':localize('Pawn promotion')}
    aria-description={restricted ? (ko?'징집법으로 퀸 승격 불가':localize('Conscription Law prevents queen promotion')) : undefined}
    onCancel={event=>{event.preventDefault();onClose();}}
    onClick={event=>{if(event.target===event.currentTarget) onClose();}}
    onKeyDown={event=>{
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.nativeEvent.isComposing) return;
      const choice = choices.find(type=>event.code==='Key'+type.toUpperCase());
      if (choice) {event.preventDefault();onChoose(choice);}
    }}>
    <div className="promotion-lineup" style={{transformOrigin:anchor.left+' '+anchor.top}}>
      {pieces.filter(type=>choices.includes(type)).map((type,index)=>{
        const [dx,dy] = offset(start+index*spread/(choices.length-1),radius);
        const special = specialPieceSkill(type,skill);
        const card = special && skills[civilization].piece.find(s=>s.id===special);
        const name = translateUi(pieceNames[type]) + (card ? ' · '+translateUi(card.name) : '');
        return <button key={type} style={{left:(originX+dx)*12.5+'%',top:(originY+dy)*12.5+'%'}} onClick={()=>onChoose(type)} aria-keyshortcuts={type.toUpperCase()}
          aria-label={name} title={name+' ('+type.toUpperCase()+')'}>
          <Piece type={type} color={color} civilization={civilization} skill={skill}/>
        </button>;
      })}
    </div>
    <button style={anchor} className="promotion-close" aria-label={translateUi('취소')} onClick={onClose}><X/></button>
  </dialog>;
}
