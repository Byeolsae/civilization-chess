import { ArrowLeft, KeyRound, Castle, Check, Copy, Crown, Link2, Users, Swords, Clock3, LogOut, X, Wifi, WifiOff } from 'lucide-react';
import { civilizationMedia } from './civilizationMedia';
import RuleOptions from './RuleOptions';
import {standard} from './matchRules';
import { SphinxRiddle } from './SphinxRiddle';
import { translateUi, useLocale } from './i18n';
import { useEffect,useState } from 'react';
import type { OnlineController } from './useOnlineRoom';
import './online.css';
import './waitingRoom.css';
export function OnlineLobby({online,onBack}:{online:OnlineController;onBack:()=>void}){
 const [code,setCode]=useState(()=>new URL(location.href).searchParams.get('room')??'');
 return <section className="online-lobby room-entry" aria-labelledby="room-heading">
   <button className="room-back" onClick={onBack}><ArrowLeft/>{translateUi("대전 방식으로 돌아가기")}</button>
   <div className="battle-heading">
     <span className="home-eyebrow">PLAY WITH A FRIEND</span>
     <h1 id="room-heading">{translateUi("온라인 대전")}</h1>
   </div>
   <div className="online-lobby-actions">
     <div className="room-panel">
       <img className="mode-art" src={civilizationMedia.greece?.background ?? undefined} alt=""/>
       <span className="mode-crest" aria-hidden="true"><Castle/></span>
       <p>{translateUi("방을 만들고 초대 링크나 8자리 코드를 친구에게 보내세요.")}</p>
       <button className="primary-button" disabled={online.busy||online.configured!==true}
         onClick={()=>void online.enter('create')}>{translateUi("새 방 만들기")}</button>
     </div>
     <form className="room-panel" onSubmit={e=>{e.preventDefault();void online.enter('join',code);}}>
       <img className="mode-art" src={civilizationMedia.rome?.background ?? undefined} alt=""/>
       <span className="mode-crest" aria-hidden="true"><KeyRound/></span>
       <label htmlFor="room-code">{translateUi("초대 코드")}</label>
       <input id="room-code" autoComplete="off" maxLength={8} placeholder={translateUi("8자리 코드")}
         value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g,''))}/>
       <button className="primary-button" disabled={code.length!==8||online.busy||online.configured!==true}>{translateUi("참가하기")}</button>
     </form>
   </div>
   {online.configured===false&&<p className="online-warning" role="status">{translateUi("온라인 서버 준비 중입니다. 방 저장소가 연결되면 이용할 수 있어요.")}</p>}
   {online.error&&<p role="alert">{translateUi(online.error)}</p>}
   <small>{translateUi("친구 초대 대전 · 방은 생성 후 24시간 유지 · 이 탭에서 새로고침하면 재접속")}</small>
 </section>;
}
function RoomInvite({id}:{id:string}){
  const ko=useLocale()==='ko';
  const t=(kr:string,en:string)=>ko?kr:en;
  const [copied,setCopied]=useState('');
  const [fallback,setFallback]=useState('');
  const link=new URL(location.href);
  link.search='';
  link.searchParams.set('room',id);
  async function copy(value:string){
    try{
      await navigator.clipboard.writeText(value);
      setCopied(value);setFallback('');
    }catch{setCopied('');setFallback(value);}
  }
  useEffect(()=>{
    if(!copied)return;
    const timer=setTimeout(()=>setCopied(''),2000);
    return ()=>clearTimeout(timer);
  },[copied]);
  return <div className="waiting-invite" aria-live="polite">
      <button onClick={()=>copy(id)}>
        {t('방 코드','Room code')} <b>{id}</b>{copied===id?<Check/>:<Copy/>}
      </button>
      <button onClick={()=>copy(link.href)}><Link2/>{translateUi(copied===link.href?'초대 링크 복사됨':'초대 링크 복사')}</button>
      {fallback && <input key={fallback} readOnly autoFocus aria-label={t('복사할 초대 정보','Invitation to copy')} value={fallback} onBlur={()=>setFallback('')} onFocus={e=>e.target.select()} onClick={e=>e.currentTarget.select()}/>}
    </div>;
}

export function OnlineBanner({online,onLeave,ended}:{ended:boolean;online:OnlineController;onLeave:()=>void}){
  const ko=useLocale()==='ko';
  const t=(kr:string,en:string)=>ko?kr:en;
  const [confirming,setConfirming]=useState(false);
  const {session,room,connected,busy,error}=online;
  const active=!!room?.variant && !ended;
  useEffect(()=>setConfirming(false),[active,room?.round,session?.id]);
  if(!session)return null;
  const rules=room?.rules??standard;
  const status=!connected?t('재연결 중','Reconnecting'):busy?t('전송 중','Sending'):t('연결됨','Connected');
  const draft=rules.draft==='ban'
    ? translateUi(rules.banScope==='global'?'글로벌 밴':'상대만 밴')+' × '+(rules.banCount??1)
    : translateUi(rules.draft==='random'?'전체 랜덤':'자유 선택');
  return <section className="online-banner" aria-label={t('온라인 방 정보','Online room')}>
    <span className="room-signal" role="status" data-connected={connected}>
      {connected?<Wifi/>:<WifiOff/>}{status}
    </span>
    <RoomInvite id={session.id}/>
    {active && confirming ? <div className="room-leave-check" onKeyDown={e=>{if(e.key==='Escape')setConfirming(false)}}>
      <strong>{t('기권하고 방을 나갈까요?','Resign and leave?')}</strong>
      <button autoFocus onClick={()=>setConfirming(false)}><X/>{t('취소','Cancel')}</button>
      <button className="room-exit" disabled={busy||!connected} onClick={onLeave}>{translateUi('기권하고 나가기')}</button>
    </div> : <>
      <span className="room-side"><i data-side={session.color}/>{session.color==='w'?t('나 · 백','You · White'):t('나 · 흑','You · Black')}</span>
      <span><Clock3/>{rules.minutes?rules.minutes+(ko?'분 + ':' min + ')+rules.increment+(ko?'초':'s'):translateUi('무제한')}</span>
      <span>{draft}</span>
      <button className="room-exit" disabled={busy} onClick={()=>active?setConfirming(true):onLeave()}>
        <LogOut/>{translateUi(active?'기권하고 나가기':'나가기')}
      </button>
    </>}
    {error&&<p role="alert">{translateUi(error)}</p>}
  </section>;
}
export function OnlineQuiz({online}:{online:OnlineController}){
 const q=online.room?.quiz;const [answer,setAnswer]=useState(''),[seconds,setSeconds]=useState(5);
 useEffect(()=>{setAnswer('');if(!q)return;const remaining=Math.max(0,q.expiresAt-(online.room?.serverTime??Date.now()));const end=performance.now()+remaining;const timer=setInterval(()=>setSeconds(Math.max(0,Math.ceil((end-performance.now())/1000))),100);return()=>clearInterval(timer);},[q?.expiresAt]);
 useEffect(()=>{if(q&&seconds===0&&q.color===online.session?.color&&!online.busy)void online.send({kind:'answer',answer:null});},[seconds,q,online.busy,online.send]);
 if(!q)return null;
 return <div className="online-quiz-backdrop"><section role="dialog" aria-modal="true" aria-label={translateUi("스핑크스의 질문")} className="online-quiz"><SphinxRiddle seconds={seconds}/>{translateUi(q.color===online.session?.color?<form onSubmit={e=>{e.preventDefault();void online.send({kind:'answer',answer:Number(answer)});}}><strong className="sphinx-question">{translateUi(q.question)} = ?</strong><input autoFocus inputMode="numeric" aria-label={translateUi("정답")} value={answer} onChange={e=>setAnswer(e.target.value.replace(/\D/g,''))}/><button className="primary-button" disabled={!answer||online.busy||seconds===0}>{translateUi("정답 제출")}</button></form>:<p>{translateUi("상대가 문제를 풀고 있어요.")}</p>)}</section></div>;
}

export function OnlineWaitingRoom({online,onLeave}:{online:OnlineController;onLeave:()=>void}){
  const ko=useLocale()==='ko';
  const t=(kr:string,en:string)=>ko?kr:en;
  const [rules,setRules]=useState(standard);
  const [choice,setChoice]=useState<'w'|'b'>('w');
  const {room,session,connected,busy,error}=online;
  const host=room?.hostColor===session?.color;
  const editing=!!room && host && !room.colorsChosen;
  const hostSide=room?.colorsChosen ? room.hostColor : editing ? choice : null;
  const assigned=room?.rules??standard;
  const sideName=(white:boolean)=>white?t('백 · 선공','White · First'):t('흑 · 후공','Black · Second');
  function seat(isHost:boolean){
    const mine=room && host===isHost;
    const present=room && (isHost||room.joined);
    const white=hostSide && (isHost===(hostSide==='w'));
    return <div className="waiting-seat" data-side={white===null?'pending':white?'white':'black'}>
      <div className="waiting-pennant">
        <small>{isHost?t('방장','Host'):t('참가자','Guest')}</small>
        <Crown aria-hidden/>
        <strong>{!room?'…':!present?t('입장 대기','Waiting'):mine?t('나','You'):t('상대','Opponent')}</strong>
        <span>{white===null?t('진영 미정','Unassigned'):sideName(white)}</span>
      </div>
    </div>;
  }
  return <section className="online-lobby room-wait" aria-labelledby="waiting-title">
    <div className="waiting-top">
      <button onClick={onLeave} disabled={busy}><ArrowLeft/>{translateUi('나가기')}</button>
      <h1 id="waiting-title">{t('온라인 대기실','Online lobby')}</h1>
      <span role="status"><Users/>{room?(room.joined?'2 / 2':'1 / 2'):'…'}</span>
    </div>
    {session && <RoomInvite id={session.id}/>}
    <div className="waiting-stage">
      {seat(true)}
      <div className="waiting-center">
        {editing ? <>
          <h2>{t('내 진영 선택','Choose your side')}</h2>
          <div className="waiting-colors">
            {(['w','b'] as const).map(color=><button key={color} disabled={busy||!connected} aria-pressed={choice===color}
              onClick={()=>setChoice(color)}><i data-color={color}/>{sideName(color==='w')}{choice===color&&<Check/>}</button>)}
          </div>
          <RuleOptions value={rules} onChange={setRules}/>
          <button className="waiting-confirm" disabled={busy||!connected}
            onClick={()=>void online.send({kind:'color',color:choice,rules})}>
            <Swords/>{t('진영과 규칙 확정','Confirm side and rules')}
          </button>
        </> : <div className="waiting-message">
          <Swords/>
          <h2>{!room?t('대기실 연결 중…','Connecting…'):room.colorsChosen?t('상대 입장 대기 중','Waiting for opponent'):t('방장 선택 중','Waiting for the host')}</h2>
          {room?.colorsChosen && <strong>
            {assigned.minutes?assigned.minutes+' + '+assigned.increment:translateUi('무제한')} · {translateUi(assigned.draft==='ban'?(assigned.banScope==='global'?'글로벌 밴':'상대만 밴'):assigned.draft==='random'?'전체 랜덤':'자유 선택')}
            {assigned.draft==='ban'&&' × '+(assigned.banCount??1)}
          </strong>}
          {room && <p>{room.colorsChosen?t('초대 링크나 방 코드를 공유하세요. 상대가 입장하면 자동으로 시작합니다.','Share the invite link or room code. Play starts when your opponent joins.'):t('방장이 진영과 규칙을 확정하면 자동으로 시작합니다.','Play starts once the host confirms the sides and rules.')}</p>}
        </div>}
        {error ? <p role="alert">{translateUi(error)}</p> : (busy||!connected) && <p role="status">{translateUi(busy?'전송 중…':'연결 복구 중…')}</p>}
      </div>
      {seat(false)}
    </div>
  </section>;
}
