import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ChevronLeft,ChevronRight,Globe2,Landmark,List,Minus,Mouse,Move,Plus,Search,X} from 'lucide-react';
import {ages,bound,groupsFor,overview,project,scale,sitesFor,type Age,type Camera,type Site} from './campaignAtlas';
import {translateUi as t,localizedPair,useLocale} from './i18n';
import {civilizationMedia} from './civilizationMedia';
import {civilizationIntros} from './civilizationIntros';
import CivilizationIcon,{hasCivilizationIcon} from './CivilizationIcon';
import './campaignMap.css';

function Terrain({camera}:{camera:Camera}){
  const ref=useRef<HTMLCanvasElement>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const canvas=ref.current!;
    const controller=new AbortController();
    const photo=new Image();
    photo.src='/atlas/relief.jpg';
    void Promise.all([fetch('/atlas/land.path',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.text()}),
      fetch('/atlas/water.json',{signal:controller.signal}).then(r=>r.json()).catch(()=>null),
      photo.decode().catch(()=>null)]).then(([path,water])=>{
      if(controller.signal.aborted)return;
      const ctx=canvas.getContext('2d')!;
      const land=new Path2D(path);
      for(const [width,color] of [[29,'#80c9bd12'],[15,'#97d2c322'],[6,'#82c4b850']] as const){
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(land);
      }
      ctx.save();ctx.clip(land,'evenodd');
      const tint=ctx.createLinearGradient(0,0,0,2700);
      tint.addColorStop(0,'#a1a99c');tint.addColorStop(.28,'#929365');
      tint.addColorStop(.39,'#c7aa72');tint.addColorStop(.52,'#81885b');tint.addColorStop(.77,'#b09a68');
      ctx.fillStyle=tint;ctx.fillRect(0,0,5400,2700);
      if(photo.naturalWidth){
        ctx.globalCompositeOperation='multiply';
        ctx.filter='contrast(118%) brightness(102%)';
        ctx.drawImage(photo,0,0,5400,2700);
      }
      ctx.filter='none';
      ctx.globalCompositeOperation='source-over';
      if(water){
        ctx.fillStyle='#254b4d';ctx.fill(new Path2D(water.lakes),'evenodd');
        ctx.strokeStyle='#224855af';ctx.lineWidth=1.5;ctx.stroke(new Path2D(water.rivers));
      }
      ctx.restore();
      ctx.strokeStyle='#e7d199';ctx.lineWidth=1.6;ctx.stroke(land);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true)});
    return ()=>controller.abort();
  },[]);
  const origin=project({lon:-180,lat:90},camera);
  const width=scale(camera)*360;
  return <>
    <canvas ref={ref} width={5400} height={2700} style={{width,left:origin.x,top:origin.y}}/>
    <div className="atlas-grid" style={{backgroundSize:width/(camera.zoom>5?72:24),backgroundPosition:origin.x+'px '+origin.y+'px'}}/>
    {failed&&<p role="alert">{t('지도를 불러오지 못했습니다.')}</p>}
  </>;
}

function Seal({site}:{site:Site}){
  return site.civ&&hasCivilizationIcon(site.civ)?<CivilizationIcon civilization={site.civ} size={66}/>:<Landmark/>;
}
function Compass(){
  return <svg className="atlas-compass" viewBox="-100 -100 200 200" aria-hidden="true">
    <circle r="69"/><circle r="61"/><circle r="65" strokeDasharray="1 4"/>
    {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+i*45+') scale('+(i%2?.61:1)+')'}>
      <path d="M0 -88 L12 -12 0 0 -12 -12 Z" fill="#122629"/><path d="M0 -88 L12 -12 0 0 Z" fill="currentColor"/>
    </g>)}
    <circle r="8" fill="#173035"/><circle r="3" fill="currentColor"/>
  </svg>;
}
const formatCoord=(s:Site)=>Math.abs(s.lat).toFixed(1)+'° '+(s.lat<0?'S':'N')+'   ·   '+Math.abs(s.lon).toFixed(1)+'° '+(s.lon<0?'W':'E');
export default function CampaignMap({back}:{back:()=>void}){
  const locale=useLocale();
  const [age,setAge]=useState<Age>('고대');
  const [camera,setCamera]=useState(overview);
  const [selection,select]=useState<Site>();
  const [list,setList]=useState<Site[]>();
  const [query,search]=useState('');
  const drag=useRef<{x:number;y:number;cam:Camera}|undefined>(undefined);
  const frame=useRef(0);
  const area=useRef<HTMLDivElement>(null);
  const sites=useMemo(()=>sitesFor(age).sort((a,b)=>t(a.name).localeCompare(t(b.name),locale)),[age,locale]);
  const groups=groupsFor(sites,camera,selection);
  function close(){select(undefined);setList(undefined);search('')}
  function fly(target:Camera){
    cancelAnimationFrame(frame.current);
    const start=performance.now();
    const end=bound(target);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){setCamera(end);return}
    const step=(now:number)=>{
      const p=1-Math.pow(1-Math.min(1,Math.max(0,(now-start)/570)),3);
      const blend=(a:number,b:number)=>a+(b-a)*p;
      setCamera({lat:blend(camera.lat,end.lat),lon:blend(camera.lon,end.lon),zoom:blend(camera.zoom,end.zoom)});
      if(p<1)frame.current=requestAnimationFrame(step);
    };
    frame.current=requestAnimationFrame(step);
  }
  function focus(s:Site,group?:Site[]){
    search('');setList(group);select(group?undefined:s);
    const zoom=group?Math.min(16,camera.zoom*2.7):Math.max(4,camera.zoom);
    fly({lon:s.lon+320/(6.8*zoom),lat:s.lat,zoom});
  }
  function zoomBy(factor:number,x=1280,y=735){
    cancelAnimationFrame(frame.current);
    setCamera(c=>{
      const zoom=Math.max(1,Math.min(16,c.zoom*factor));
      const d=1/scale(c)-1/(6.8*zoom);
      return bound({zoom,lon:c.lon+(x-1280)*d,lat:c.lat-(y-735)*d});
    });
  }
  useEffect(()=>{
    const el=area.current!;
    const wheel=(e:WheelEvent)=>{e.preventDefault();zoomBy(Math.exp(-Math.max(-200,Math.min(e.deltaY,200))*.002),e.clientX,e.clientY)};
    el.addEventListener('wheel',wheel,{passive:false});
    return ()=>{el.removeEventListener('wheel',wheel);cancelAnimationFrame(frame.current)};
  },[]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();if(list||selection)close();else back();return}
      if(e.target instanceof HTMLInputElement)return;
      if(e.key==='+'||e.key==='=')zoomBy(1.4);
      if(e.key==='-')zoomBy(1/1.4);
      if(e.key==='Home'){close();fly(overview)}
      if(e.key.startsWith('Arrow')){
        e.preventDefault();cancelAnimationFrame(frame.current);
        const step=115/scale(camera);
        setCamera(bound({...camera,lon:camera.lon+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),
          lat:camera.lat+(e.key==='ArrowUp'?step:e.key==='ArrowDown'?-step:0)}));
      }
    };
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
  });
  const image=selection?.civ&&civilizationMedia[selection.civ]?.background;
  const index=selection?sites.indexOf(selection):0;
  return <section className="campaign-atlas" aria-label={t('세계지도')}>
    <div ref={area} className="atlas-world" onPointerDown={e=>{
      if(e.button!==0||(e.target as Element).closest('button'))return;
      cancelAnimationFrame(frame.current);drag.current={x:e.clientX,y:e.clientY,cam:camera};
      e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerMove={e=>{
      const a=drag.current;if(!a||!e.currentTarget.hasPointerCapture(e.pointerId))return;
      setCamera(bound({...a.cam,lon:a.cam.lon-(e.clientX-a.x)/scale(a.cam),lat:a.cam.lat+(e.clientY-a.y)/scale(a.cam)}));
    }} onPointerUp={e=>{
      if(drag.current&&Math.hypot(e.clientX-drag.current.x,e.clientY-drag.current.y)<5)close();
      drag.current=undefined;
    }} onLostPointerCapture={()=>drag.current=undefined}>
      <Terrain camera={camera}/>
      {camera.zoom<2&&[[-146,6,'태평양'],[-38,10,'대서양'],[77,-24,'인도양']].map(([lon,lat,label])=>{
        const {x,y}=project({lon:+lon,lat:+lat},camera);
        return <span className="atlas-sea" key={label} style={{left:x,top:y}}>{t(String(label))}</span>
      })}
      <div className="atlas-vignette"/>
      {groups.map(({sites:members,x,y})=>{
        const s=members[0],active=selection?.id===s.id,cluster=members.length>1&&!active;
        const blocked=(dy:number)=>groups.some(g=>g.sites!==members&&Math.abs(g.x-x)<143&&Math.abs(g.y-y-dy)<70);
        const label=blocked(64)?blocked(-64)?'hover':'above':'below';
        const names=members.map(m=>t(m.name)).join(' · ');
        return <button key={s.id} className="atlas-pin" data-label={label} style={{left:x,top:y}} title={names} aria-label={names}
          aria-pressed={active} onClick={()=>focus(s,cluster?members:undefined)}>
          <span><Seal site={s}/>{cluster&&<b>{members.length}</b>}</span>
          <strong>{t(s.name)}</strong>
        </button>
      })}
    </div>
    <header className="atlas-header">
      <button onClick={back}><ArrowLeft/>{t('캠페인')}</button>
      <nav aria-label={t('시대')}>{ages.map((a,i)=><button key={a} aria-pressed={age===a} onClick={()=>{
        close();setAge(a);fly(overview)
      }}><small>{['I','II','III','IV'][i]}</small>{t(a)}</button>)}</nav>
      <button onClick={()=>{close();setList(sites)}}><List/>{t('문명 목록')} <b>{sites.length}</b></button>
    </header>
    <Compass/>
    <div className="atlas-footer">
      <span><Move/>{t('지도 이동')}<Mouse/>{t('확대 및 축소')}</span>
      <div>
        <button aria-label={t('세계지도')} title={t('세계지도')} onClick={()=>{close();fly(overview)}}><Globe2/></button>
        <button aria-label={t('축소')} disabled={camera.zoom<=1} onClick={()=>zoomBy(1/1.5)}><Minus/></button>
        <output>{camera.zoom.toFixed(1)}×</output>
        <button aria-label={t('확대')} disabled={camera.zoom>=16} onClick={()=>zoomBy(1.5)}><Plus/></button>
      </div>
    </div>
    {(list||selection)&&<aside className="atlas-sheet" key={selection?.id??'list'}>
      <button className="atlas-close" aria-label={t('닫기')} onClick={close}><X/></button>
      {list?<><small>{t(age)}　/　{list.length}</small><h2>{t('문명 목록')}</h2>
        <label><Search/><input type="search" aria-label={t('문명 검색')} placeholder={t('문명 검색')} value={query} onChange={e=>search(e.target.value)}/></label>
        <div className="atlas-list" data-empty={t('일치하는 문명이 없습니다.')}>{list.filter(s=>t(s.name).toLowerCase().includes(query.trim().toLowerCase())).map(s=>
          <button key={s.id} onClick={()=>focus(s)}><Seal site={s}/>{t(s.name)}<ChevronRight/></button>)}</div>
      </>:selection&&<>
        {image&&<img className="atlas-art" src={image} alt=""/>}
        <div className="atlas-medal"><Seal site={selection}/></div>
        <small>{t(age)}</small><h2>{t(selection.name)}</h2>
        <output>{formatCoord(selection)}</output>
        {selection.civ&&<p>{localizedPair(civilizationIntros[selection.civ],locale)}</p>}
        <div className="atlas-pages">
          <button aria-label={t('이전 문명')} onClick={()=>focus(sites[(index+sites.length-1)%sites.length])}><ChevronLeft/></button>
          <button onClick={()=>{close();setList(sites)}}>{t('문명 목록')}</button>
          <button aria-label={t('다음 문명')} onClick={()=>focus(sites[(index+1)%sites.length])}><ChevronRight/></button>
        </div>
      </>}
    </aside>}
  </section>
}
