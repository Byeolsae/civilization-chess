import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { AbilityGame, AbilityAction } from './AbilityGame';

export type DuelDeparture = {
  arena: AbilityGame;
  action: AbilityAction;
  survivor?: string;
  duration: number;
  collapse: boolean;
};

// Keep a read-only last frame. Undo, replay, and loading a finished match must
// never play an exit, nor should a new turn wait for the presentation.
export function useDuelDeparture(game: AbilityGame) {
  const count = game.history().length;
  const live = !!game.state.duel;
  const previous = useRef({game,count,live});
  const [exit,setExit] = useState<DuelDeparture>();
  useLayoutEffect(()=>{
    const old = previous.current;
    previous.current = {game,count,live};
    setExit(undefined);
    if(live || old.game!==game || !old.live || count!==old.count+1 ||
       matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const {action,before} = game.analysisStep(count-1);
    if(!before.duel) return;
    const {attacker,defender} = before.duel;
    const survivor = [attacker,defender].find(id=>game.state.pieces[id].square);
    // Capturing on action four resolves before the rim falls.
    const capture=action.kind==='duel' && Object.values(before.duel.positions).includes(action.to);
    const collapse=before.duel.actions===3 && action.kind!=='duel-timeout' && !capture;
    const duration = game.state.clocks ? 520 : 960;
    setExit({arena:game.reviewPosition(count-1),action,survivor,duration,collapse});
    const timer=setTimeout(()=>setExit(undefined),duration);
    return ()=>clearTimeout(timer);
  },[game,count,live]);
  return exit;
}

export function useDuelReturn(root: RefObject<HTMLDivElement|null>, exit?: DuelDeparture){
  useLayoutEffect(()=>{
    if(!exit || !root.current) return;
    const {arena,action,survivor,duration}=exit;
    const d=arena.state.duel!;
    const board=root.current;
    const motions:Animation[]=[];
    let flying:HTMLElement|undefined;
    const cell=(square:string)=>board.querySelector<HTMLElement>('[data-duel-square="'+square+'"]');
    for(const id of [d.attacker,d.defender]){
      const start=cell(d.positions[id]);
      const piece=start?.querySelector<HTMLElement>('.piece');
      if(!start||!piece) continue;
      const moved=action.kind==='duel' && d.positions[id]===action.from;
      const end=(moved && cell(action.to)) || start;
      const x=end.offsetLeft-start.offsetLeft, y=end.offsetTop-start.offsetTop;
      const strike='translate('+x+'px,'+y+'px)';
      const alive=id===survivor;
      start.style.zIndex=alive?'7':'5';
      start.style.overflow='visible';
      motions.push(piece.animate([
        {transform:'none',opacity:1,offset:0},
        {transform:strike,opacity:1,offset:.21},
        {transform:strike+' scale('+(alive?1.12:.9)+')',filter:alive?'drop-shadow(0 0 8px #ffc660)':'brightness(2)',offset:.28},
        {transform:strike+(!alive && exit.collapse?' translateY(55%) rotate(18deg)':'')+' scale('+(alive?1:.45)+')',opacity:alive?1:0,offset:.48},
        {transform:strike,opacity:0,offset:.68}
      ],{duration,fill:'forwards'}));
      if(!alive) continue;
      const target=document.querySelector<HTMLElement>('.board [data-square="'+d.origin[id]+'"] .piece');
      if(!target) continue;
      const a=end.getBoundingClientRect(), b=target.getBoundingClientRect();
      if(!b.width) continue;
      // A fixed copy crosses both boards without being clipped by a square or a scaled parent.
      flying=piece.cloneNode(true) as HTMLElement;
      flying.style.cssText='position:fixed;z-index:2050;pointer-events:none;left:'+b.left+'px;top:'+b.top+'px;width:'+b.width+'px;height:'+b.height+'px';
      document.body.append(flying);
      const dx=a.left+a.width/2-b.left-b.width/2, dy=a.top+a.height/2-b.top-b.height/2;
      const from='translate('+dx+'px,'+dy+'px) scale('+a.width*.86/b.width+')';
      motions.push(target.animate([{opacity:0},{opacity:0}],{duration}));
      motions.push(flying.animate([
        {opacity:0,transform:from,offset:0},
        {opacity:0,transform:from,offset:.44},
        {opacity:1,transform:from,offset:.53,easing:'cubic-bezier(.32,.08,.2,1)'},
        {opacity:1,transform:'scale(1.09)',filter:'drop-shadow(0 0 9px #ffcd72)',offset:.92},
        {opacity:1,transform:'none',filter:'none'}
      ],{duration}));
    }
    return ()=>{
      motions.forEach(animation=>animation.cancel());
      flying?.remove();
    };
  },[exit,root]);
}
