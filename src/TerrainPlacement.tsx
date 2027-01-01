import { useEffect } from 'react';
import { ArrowLeftRight, ArrowUpDown, Check, Crosshair } from 'lucide-react';
import type { Color, Square } from 'chess.js';
import type { Civilization } from './civilizations';
import { civilizationMedia } from './civilizationMedia';
import CivilizationIcon from './CivilizationIcon';
import { formatMessage, localize, translateUi, useLocale } from './i18n';
import './terrainPlacement.css';

type Axis = 'row' | 'column';
type Props = {
  owner: Color; civilization: Civilization; name: string; roads: boolean;
  locked: boolean; human: boolean; square: Square | null; area: Square[];
  axis: Axis; onAxis: (axis: Axis)=>void; onClear: ()=>void; onConfirm: ()=>void;
};

export default function TerrainPlacement({owner,civilization,name,roads,locked,human,square,area,axis,onAxis,onClear,onConfirm}: Props) {
  const ko = useLocale()==='ko';
  const t = (kr:string,en:string)=>ko?kr:localize(en);
  const art = civilizationMedia[civilization]?.background;
  const lines = [...new Set(area.map(s=>s[axis==='row'?1:0]))].sort().join('–');
  const range = !square ? '' : roads ? formatMessage(axis==='row' ? '{0}행' : '{0}열', [lines])
    : formatMessage('중심 {0}', [square]);
  useEffect(()=>{
    if (!human) return;
    function shortcut(event:KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
          document.querySelector('dialog[open]') || (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.closest('input,textarea,select')))) return;
      if (roads && event.code==='KeyR') {
        event.preventDefault();
        onAxis(axis==='row'?'column':'row');
      }
      if (event.key==='Escape') onClear();
      if (event.key==='Enter' && locked && event.target===document.body) onConfirm();
    }
    window.addEventListener('keydown',shortcut,true);
    return ()=>window.removeEventListener('keydown',shortcut,true);
  },[human,locked,roads,axis,onAxis,onClear,onConfirm]);
  const instruction = !human ? t('상대가 지형을 배치하고 있어요.','Waiting for your opponent.')
    : locked ? t('다른 칸을 누르면 위치를 바꿀 수 있어요.','Choose another square to change the position.')
    : t('체스판에서 원하는 칸을 눌러 선택하세요.','Select a square on the board.');
  return <section className="terrain-setup" aria-label={t('시작 지형 배치','Starting terrain')}>
    <header>
      {art && <img className="terrain-art" src={art} alt=""/>}
      <CivilizationIcon civilization={civilization} color={owner} size={76}/>
      <div><small>{owner==='w'?t('백','White'):t('흑','Black')} · {t('시작 배치','Deployment')}</small>
      <h2>{translateUi(name)}</h2></div>
    </header>
    {human && roads && <div className="terrain-axis">
      <button aria-pressed={axis==='row'} onClick={()=>onAxis('row')}><ArrowLeftRight/>{t('가로 2행','Two ranks')}</button>
      <button aria-pressed={axis==='column'} onClick={()=>onAxis('column')}><ArrowUpDown/>{t('세로 2열','Two files')}</button>
    </div>}
    <div role="status">
      {human && <strong><Crosshair/>{square ? range : t('위치 선택','Choose position')}
        {square && <span>{formatMessage('{0}칸', [area.length])}</span>}</strong>}
      <p>{instruction}</p>
    </div>
    {human && <footer>
      <button disabled={!locked} onClick={onClear}>{t('취소','Cancel')}</button>
      <button className="terrain-commit" disabled={!locked} onClick={onConfirm}>
        <Check/>{t('배치 확정','Confirm')}
      </button>
    </footer>}
    {human && <div className="terrain-keys">
      {roads && <span><kbd>R</kbd>{t('방향 전환','Rotate')}</span>}
      <span><kbd>Enter</kbd>{t('선택·확정','Select / confirm')}</span>
      <span><kbd>Esc</kbd>{t('취소','Clear')}</span>
    </div>}
  </section>;
}

// Use the engine's actual footprint, including clipped edges and a flipped board.
export function TerrainOutline({area,files,ranks}:{area:Square[];files:string[];ranks:number[]}) {
  const cols=area.map(s=>files.indexOf(s[0])), rows=area.map(s=>ranks.indexOf(Number(s[1])));
  const left=Math.min(...cols), top=Math.min(...rows);
  return <div aria-hidden className="terrain-outline" style={{
    left:left*12.5+'%',top:top*12.5+'%',
    width:(Math.max(...cols)-left+1)*12.5+'%',height:(Math.max(...rows)-top+1)*12.5+'%',
  }}/>;
}
