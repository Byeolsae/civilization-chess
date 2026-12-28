import { ROAD_TILE_MS } from './skillTiming';
import { translateUi } from './i18n';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Square } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import { desertTerrainMask } from './desertTerrain';

export default function BoardTerrain({game,square,row,column,flipped}:{game:AbilityGame;square:Square;row:number;column:number;flipped:boolean}) {
  const center = game.state.zones.some(z=>z.kind==='pyramid'&&z.center===square);
  const blessing = game.state.zones.find(z=>z.kind==='pyramid' && z.squares.includes(square));
  const previousCenter = useRef(center);
  const glow = useRef<HTMLSpanElement>(null);
  const covered = useRef(!!blessing);
  useLayoutEffect(()=>{
    const entering = blessing && !covered.current;
    covered.current = !!blessing;
    if (!entering || !glow.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sign = flipped ? -1 : 1;
    const x = 50+100*sign*(blessing.center.charCodeAt(0)-square.charCodeAt(0));
    const y = 50+100*sign*(Number(square[1])-Number(blessing.center[1]));
    const sweep = glow.current.animate([
      {clipPath:`circle(0% at ${x}% ${y}%)`},
      {clipPath:`circle(215% at ${x}% ${y}%)`},
    ],{duration:540,delay:80,fill:'backwards',easing:'ease-out'});
    return ()=>sweep.cancel();
  },[blessing?.center,square,flipped]);
  const [building,setBuilding] = useState(false);
  useLayoutEffect(() => {
    const placed = center && !previousCenter.current && game.history().length === 0;
    previousCenter.current = center;
    if (!placed) { setBuilding(false); return; }
    setBuilding(true);
    const timer = setTimeout(()=>setBuilding(false),1400);
    return ()=>clearTimeout(timer);
  },[center,game]);
  const roads = game.state.zones.filter(z=>z.kind==='road').flatMap(z=>z.squares);
  const road = roads.includes(square);
  const curbs:number[] = [];
  if (road) {
    // Ignore seams inside the road, including intersections of two players' roads.
    const paved = (r:number,c:number) => roads.includes(
      (String.fromCharCode(97+(flipped?7-c:c))+(flipped?r+1:8-r)) as Square);
    if(!paved(row-1,column))curbs.push(0);
    if(!paved(row,column+1))curbs.push(90);
    if(!paved(row+1,column))curbs.push(180);
    if(!paved(row,column-1))curbs.push(270);
  }
  // The shoulder is visual only; roads retain their original movement area.
  const roadMask = desertTerrainMask(square,roads,flipped)?.replaceAll('30%', '5%').replaceAll('90%', '20%');
  const hasRoad = !!roadMask;
  const previousRoad = useRef(hasRoad);
  const [roadConstruction,setRoadConstruction] = useState<{delay:number;axis:"row"|"column"}|null>(null);
  useLayoutEffect(()=>{
    const justPlaced=hasRoad&&!previousRoad.current&&game.history().length===0;
    previousRoad.current=hasRoad;
    if(!justPlaced){setRoadConstruction(null);return;}
    // Follow the road's length rather than spreading out from the clicked tile.
    const zone=[...game.state.zones].reverse().find(z=>z.kind==='road'&&z.squares.some(s=>Math.abs(s.charCodeAt(0)-square.charCodeAt(0))<=1&&Math.abs(Number(s[1])-Number(square[1]))<=1));
    const axis=new Set(zone?.squares.map(s=>s[0])).size>2?'row':'column';
    const delay=(axis==='row'?column:row)*ROAD_TILE_MS;
    setRoadConstruction({delay,axis});
    const timer=setTimeout(()=>setRoadConstruction(null),delay+ROAD_TILE_MS+40);
    return ()=>clearTimeout(timer);
  },[hasRoad]);
  const unit = game.unit(square);
  const legion = !!unit?.legion && unit.type === 'p';
  const linked = (offset:number) => {
    const file = square.charCodeAt(0) + offset * (flipped ? -1 : 1);
    if(file<97||file>104)return false;
    const neighbor=game.unit(`${String.fromCharCode(file)}${square[1]}` as Square);
    return !!neighbor?.legion && neighbor.type==='p' && neighbor.owner===unit?.owner;
  };
  const deserts = game.state.zones.filter(z=>z.kind==='desert');
  const mask = desertTerrainMask(square,deserts.flatMap(z=>z.squares),flipped);
  // Each tile sees the same expanding circle, measured from the cast square.
  const source = mask && deserts.reverse().find(({center})=>
    Math.abs(center.charCodeAt(0)-square.charCodeAt(0))<=2 && Math.abs(Number(center[1])-Number(square[1]))<=2
  )?.center;
  const direction = flipped ? -1 : 1;
  const origin = source ? [
    50+100*direction*(source.charCodeAt(0)-square.charCodeAt(0)),
    50+100*direction*(Number(square[1])-Number(source[1]))
  ].join('% ')+'%' : '50% 50%';
  return <>
    {roadMask && <span className={`passive-road ${road?'':'road-shoulder'} ${roadConstruction?'is-paving paving-'+roadConstruction.axis:''}`}
      style={{backgroundPosition:`${column%2*100}% ${row%2*100}%`,maskImage:roadMask,WebkitMaskImage:roadMask,
        '--paving-delay':`${roadConstruction?.delay??0}ms`,'--tile-time':`${ROAD_TILE_MS}ms`} as CSSProperties} aria-hidden="true">
      {curbs.map(angle=><i key={angle} className="road-curb" style={{'--curb-angle':angle+'deg'} as CSSProperties}/>)}
    </span>}
    {translateUi(blessing && <span ref={glow} className="pyramid-blessing" style={{'--blessing-delay':`${-((row*3+column*5)%11)/3}s`} as CSSProperties} aria-hidden="true"><i/><i/><i/></span>)}
    {translateUi(center && <span className={`passive-pyramid ${building?'is-building':''}`} aria-hidden="true"><img src="/terrain/pyramid.svg" alt="" draggable={false}/></span>)}
    {translateUi(mask && <span className="desert-terrain" style={{backgroundPosition:`${column/7*100}% ${row/7*100}%`,maskImage:mask,WebkitMaskImage:mask,'--sand-origin':origin} as CSSProperties} aria-hidden="true"/>)}
    {legion && <span className={`legion-formation ${linked(-1)?'linked-left':''} ${linked(1)?'linked-right':''} ${unit?.legionSpent?'is-spent':''}`} aria-label={translateUi(unit?.legionSpent?'군단 · 보호 소모':'군단 · 보호 가능')}><i/><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M3 3Q12 0 21 3V15Q20 22 12 26Q4 22 3 15Z"/><path className="legion-insignia" d="M12 6V19M8 10L12 6 16 10M8 15L12 19 16 15"/></svg></span>}
    {translateUi((blessing||mask||roadMask) && <span className="terrain-square-state" aria-hidden="true"/>)}
  </>;
}
