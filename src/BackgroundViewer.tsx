import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { civilizations, type Civilization } from './civilizations';
import { civilizationMedia } from './civilizationMedia';
import CivilizationIcon from './CivilizationIcon';
import FullscreenButton from './FullscreenButton';
import { translateUi, localize, useLocale } from './i18n';
import './backgroundViewer.css';

const scenes=civilizations.flatMap(civ=>{
  const src=civilizationMedia[civ.id]?.background;
  return src?[{...civ,src}]:[];
});
const center={x:0,y:0};
type Props={initial:Civilization;live:boolean;onClose:()=>void};

export default function BackgroundViewer({initial,live,onClose}:Props){
  const locale=useLocale();
  const ko=locale==='ko';
  const t=(kr:string,en:string)=>ko?kr:localize(en);
  const dialog=useRef<HTMLDialogElement>(null);
  const timeout=useRef<number|undefined>(undefined);
  const [visible,setVisible]=useState(true);
  const [index,setIndex]=useState(()=>Math.max(0,scenes.findIndex(c=>c.id===initial)));
  const [failed,setFailed]=useState(false);
  const [zoom,setZoom]=useState(false);
  const [pan,setPan]=useState(center);
  const drag=useRef<typeof center|null>(null);
  const scene=scenes[index];
  const name=translateUi(scene.name);
  const Zoom=zoom?ZoomOut:ZoomIn;

  function reveal(){
    setVisible(true);
    window.clearTimeout(timeout.current);
    timeout.current=window.setTimeout(()=>setVisible(false),3000);
  }
  useEffect(()=>{
    const el=dialog.current!;
    const overflow=document.body.style.overflow;
    el.showModal();
    document.body.style.overflow='hidden';
    reveal();
    return ()=>{
      window.clearTimeout(timeout.current);
      el.close();
      document.body.style.overflow=overflow;
    };
  },[]);
  function toggleZoom(){
    setZoom(value=>!value);
    setPan(center);
    drag.current=null;
  }
  function change(step:number){
    setIndex(value=>(value+step+scenes.length)%scenes.length);
    setFailed(false);
    setZoom(false);
    setPan(center);
    drag.current=null;
    reveal();
  }
  return createPortal(<dialog className="background-viewer" ref={dialog} data-visible={visible}
    aria-label={t('문명 배경 감상','Civilization gallery')} onCancel={onClose}
    onPointerMove={reveal} onPointerDown={reveal} onFocus={reveal}
    onKeyDown={event=>{
      reveal();
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
        event.preventDefault();
        event.stopPropagation();
        change(event.key==='ArrowRight'?1:-1);
      }
    }}>
    <div className="gallery-scene" data-zoom={zoom}
      onDoubleClick={()=>!failed&&toggleZoom()}
      onPointerDown={e=>{
        if(!zoom)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current={x:e.clientX-pan.x,y:e.clientY-pan.y};
      }}
      onPointerMove={e=>{
        if(!drag.current||!e.currentTarget.hasPointerCapture(e.pointerId))return;
        const el=e.currentTarget;
        const image=el.querySelector('img');
        if(!image?.naturalWidth)return;
        const fit=Math.min(el.clientWidth/image.naturalWidth,el.clientHeight/image.naturalHeight);
        const limit=(v:number,max:number)=>Math.max(-max,Math.min(v,max));
        setPan({
          x:limit(e.clientX-drag.current.x,Math.max(0,image.naturalWidth*fit-el.clientWidth/2)),
          y:limit(e.clientY-drag.current.y,Math.max(0,image.naturalHeight*fit-el.clientHeight/2))
        });
      }}
      onLostPointerCapture={()=>{drag.current=null}}>
      {failed?<p role="alert">{t('배경을 불러오지 못했어요.','Unable to load this scene.')}</p>:
        <img key={scene.id} src={scene.src} alt={name} draggable={false} onError={()=>setFailed(true)}
          style={{transform:'translate('+pan.x+'px,'+pan.y+'px) scale('+(zoom?2:1)+')'}}/>}
    </div>
    <div className="gallery-hud">
      <div className="gallery-tools">
        <button type="button" onClick={onClose}><ArrowLeft/>{t('대전으로 돌아가기','Back to match')}</button>
        {live&&<span>{t('대전 진행 중','Match in progress')}</span>}
        <button type="button" disabled={failed} aria-pressed={zoom} onClick={toggleZoom}>
          <Zoom/>{zoom?t('원래 크기','Reset zoom'):t('확대','Zoom in')}
        </button>
        <FullscreenButton/>
      </div>
      <div className="gallery-caption">
        <CivilizationIcon civilization={scene.id} size={104}/>
        <div aria-live="polite">
          <small>{locale==='en'?scene.name:scene.english}</small>
          <h2>{name}</h2>
        </div>
        <div className="gallery-nav">
          <button type="button" aria-label={t('이전 문명','Previous civilization')} onClick={()=>change(-1)}><ChevronLeft/></button>
          <span>{String(index+1).padStart(2,'0')} <i>/</i> {scenes.length}</span>
          <button type="button" aria-label={t('다음 문명','Next civilization')} onClick={()=>change(1)}><ChevronRight/></button>
        </div>
      </div>
    </div>
  </dialog>,document.body);
}
