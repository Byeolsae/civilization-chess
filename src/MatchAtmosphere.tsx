import { scheduleMoveTaps, skillTapOffset, matchSounds, playSounds, preloadSounds, type MatchAudioState } from './pieceSound';
import { localize, getLocale, translateUi } from './i18n';
import { createPortal } from 'react-dom';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AudioLines, CircleHelp, History, Image, Maximize2, Music2, Settings, Volume2 } from 'lucide-react';
import { civilizations, type Civilization } from './civilizations';
import { MEDIA_SETTINGS_KEY, mediaForCivilization, parseMediaPreferences } from './civilizationMedia';
import { useBackgroundMusic } from './useBackgroundMusic';
import BackgroundViewer from './BackgroundViewer';
import './atmosphere.css';

export default function MatchAtmosphere({ showHome, guide, panel, civilization, entering=false, audioState }: { showHome:boolean; guide:ReactNode; panel:HTMLElement|null; audioState: MatchAudioState; civilization: Civilization; entering?:boolean }) {
  const [fadeEntry] = useState(entering);
  const [open,setOpen]=useState<'guide'|'settings'|null>(null);
  const showingGuide=open==='guide';
  const helpTrigger=useRef<HTMLButtonElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const back=useRef<HTMLButtonElement>(null);
  function closeOptions(){
    setOpen(null);
    (showingGuide?helpTrigger:trigger).current?.focus({preventScroll:true});
  }
  const media = mediaForCivilization(civilization);
  const name = civilizations.find(civ => civ.id === civilization)!.name;
  const [preferences, setPreferences] = useState(() => {
    try { return parseMediaPreferences(localStorage.getItem(MEDIA_SETTINGS_KEY)); }
    catch { return parseMediaPreferences(null); }
  });
  const [failedBackground, setFailedBackground] = useState<string | null>(null);
  const [loadedBackground, setLoadedBackground] = useState<string | null>(null);
  const [backgroundRetry, setBackgroundRetry] = useState(0);
  const [viewing, setViewing] = useState<Civilization|null>(null);
  useEffect(()=>{
    if(!panel) return;
    if(!open){
      const list=panel.querySelector<HTMLElement>('.match-history-list');
      const current=list?.querySelector<HTMLElement>('[aria-current="step"]');
      if(list && current && current.getBoundingClientRect().bottom>list.getBoundingClientRect().bottom)
        list.scrollTop+=current.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom;
      return;
    }
    const options=back.current?.closest(".match-options");
    if(options) options.scrollTop=0;
    back.current?.focus({preventScroll:true});
    function escape(event:KeyboardEvent){
      if(event.key!=='Escape' || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      event.stopPropagation();
      closeOptions();
    }
    window.addEventListener('keydown',escape,true);
    return ()=>window.removeEventListener('keydown',escape,true);
  },[open,panel]);
  const previous = useRef<MatchAudioState | undefined>(undefined);
  const cancelTap=useRef<(() => void) | undefined>(undefined);
  useEffect(()=>()=>cancelTap.current?.(),[audioState.round,audioState.reviewing,preferences.moveSound]);
  useEffect(() => {
    if (preferences.moveSound) preloadSounds();
  }, [preferences.moveSound]);
  useEffect(() => {
    const sounds = matchSounds(previous.current, audioState);
    previous.current = audioState;
    if (!preferences.moveSound || !sounds.length) return;
    const sound=sounds[0];
    if(audioState.skillAction && (sound==='move-self'||sound==='move-opponent')){
      cancelTap.current=scheduleMoveTaps(sound,[skillTapOffset(audioState.skillAction)]);
    } else void playSounds(sounds);
  }, [audioState, preferences.moveSound]);
  const music = useBackgroundMusic(media.bgm, preferences.music, preferences.volume);
  useEffect(() => {
    try { localStorage.setItem(MEDIA_SETTINGS_KEY, JSON.stringify(preferences)); }
    catch { /* Audio controls remain usable when storage is unavailable. */ }
  }, [preferences]);
  const ko = getLocale()==='ko';
  const volume = Math.round(preferences.volume * 100);
  const toggle = (key:'music'|'moveSound'|'background', label:string, available=true) =>
    <button type="button" className="settings-toggle" role="switch" aria-label={label}
      aria-checked={available && preferences[key]} disabled={!available}
      onClick={()=>setPreferences(value=>({...value,[key]:!value[key]}))}>
      <span>{available ? preferences[key]?'ON':'OFF' : translateUi('준비 중')}</span>
    </button>;
  const musicLabel = ko?'배경음악':localize('Background music');
  const soundLabel = ko?'대전 효과음':localize('Match sounds');
  const sceneLabel = ko?'대전 배경화면':localize('Match background');
  const background = preferences.background && media.background !== failedBackground ? media.background : null;
  return <>
    <div className="match-shortcuts">
      <button type="button" className="match-tool" ref={helpTrigger} aria-expanded={showingGuide}
        aria-label={translateUi('플레이 안내')} title={translateUi('플레이 안내')}
        onClick={()=>setOpen(showingGuide?null:'guide')}>
        <CircleHelp/>
      </button>
      <button type="button" className="match-settings-button" ref={trigger} aria-expanded={open==='settings'}
        aria-label={translateUi('대전 설정')} title={translateUi('대전 설정')}
        onClick={()=>setOpen(open==='settings'?null:'settings')}>
        <Settings/>
      </button>
    </div>
    {viewing && <BackgroundViewer initial={viewing} live={!audioState.over} onClose={() => setViewing(null)} />}
    {translateUi(background && createPortal(<div className={`civilization-backdrop ${fadeEntry?'has-entry-fade':''}`} aria-hidden="true">
      <img key={`${background}-${backgroundRetry}`} src={background} className={loadedBackground===background?'is-loaded':''} alt="" draggable={false} onLoad={() => setLoadedBackground(background)} onError={() => setFailedBackground(background)} />
    </div>, document.body))}
    {open && panel && createPortal(
      <section className="match-options" aria-labelledby="match-settings-title">
        <header>
          <div>
            {!showingGuide && <small>{ko?'상대 문명':localize('Opponent')} · {translateUi(name)}</small>}
            <h2 id="match-settings-title">{translateUi(showingGuide?'플레이 안내':'대전 설정')}</h2>
          </div>
          <button type="button" ref={back} aria-label={translateUi('대전 기록')} onClick={closeOptions}><History/>{translateUi('대전 기록')}</button>
        </header>
        {showingGuide ? guide : <>
        <div className="match-option">
          <Music2 aria-hidden/>
          <div>
            <strong>{musicLabel}</strong>
            {media.bgm && media.credit && <small aria-label={translateUi('BGM 곡 정보')}>
              {translateUi(media.credit.title)} · {media.credit.sourceOnly && translateUi('음원 출처')+' '}{translateUi(media.credit.artist)}
            </small>}
          </div>
          {toggle('music',musicLabel,!!media.bgm)}
        </div>
        <label className="match-option match-volume">
          <Volume2 aria-hidden/>
          <strong>{translateUi('BGM 음량')}</strong>
          <input type="range" min="0" max="100" value={volume} aria-label={translateUi('BGM 음량')}
            aria-valuetext={volume+'%'} onChange={event=>{
              const level=event.currentTarget.valueAsNumber/100;
              setPreferences(value=>({...value,volume:level}));
            }}/>
          <span>{volume}%</span>
        </label>
        <div className="match-option">
          <AudioLines aria-hidden/>
          <strong>{soundLabel}</strong>
          {toggle('moveSound',soundLabel)}
        </div>
        <div className="match-option">
          <Image aria-hidden/>
          <strong>{sceneLabel}</strong>
          {toggle('background',sceneLabel,!!media.background)}
        </div>
        {translateUi(background && loadedBackground !== background && <p role="status">{translateUi(name)}{translateUi(" 배경 불러오는 중…")}</p>)}
        {translateUi(media.background && preferences.background && failedBackground === media.background && <p role="status">{translateUi("배경을 불러오지 못했어요. ")}<button onClick={() => { setFailedBackground(null); setBackgroundRetry(value => value + 1); }}>{translateUi("다시 불러오기")}</button></p>)}
        {translateUi(media.bgm && preferences.music && music.status === 'loading' && <p role="status">{translateUi('음악 불러오는 중…')}</p>)}
        {translateUi(media.bgm && preferences.music && music.status === 'blocked' && <button className="match-retry" onClick={music.retry}>{translateUi("눌러서 음악 재생")}</button>)}
        {translateUi(media.bgm && preferences.music && music.status === 'error' && <p role="status">{translateUi("음악을 불러오지 못했어요. ")}<button onClick={() => setPreferences(value => ({ ...value, music: false }))}>{translateUi("음악 끄기")}</button></p>)}
        {showHome && <a className="match-home" href="/">{ko?'메인 메뉴로':localize('Main menu')}</a>}
        {media.background && <button type="button" className="match-preview"
          onClick={()=>media.background && setViewing(civilization)}>
          {failedBackground!==media.background && <img src={media.background} alt=""/>}
          <span><Maximize2 aria-hidden/>{translateUi('배경만 보기')}</span>
        </button>}
        </>}
      </section>, panel)}
  </>;
}
