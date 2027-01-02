import {PublicPhoto} from './ProfilePhoto';
import RankEmblem from './RankEmblem';
import SystemNotice, { RecoveryNotice } from './SystemNotice';
import { ArrowLeft, KeyRound, Castle, Check, Copy, Crown, Link2, Users, Swords, Clock3, LogOut, X, Wifi, WifiOff } from 'lucide-react';
import { civilizationMedia } from './civilizationMedia';
import RuleOptions from './RuleOptions';
import type { OnlinePlayer } from './onlineProtocol';
import { tierIndex, tiers } from './rank';
import {rankPoints} from './ladder';
import {standard} from './matchRules';
import { SphinxRiddle } from './SphinxRiddle';
import { formatMessage, localize, translateUi, useLocale } from './i18n';
import { useEffect,useState } from 'react';
import type { OnlineController } from './useOnlineRoom';
import { useRankQueue } from './useRankQueue';
import { Globe2 } from 'lucide-react';
import { regions,searchStage,type Region,type RegionChoice } from './regions';
const regionNames:Record<Region,string>={east:'동아시아',sea:'동남아시아',na:'북아메리카',sa:'남아메리카',eu:'유럽',oc:'오세아니아',mea:'중동·아프리카'};
import './online.css';
import './waitingRoom.css';
export function OnlineIdentity({player}:{player:OnlinePlayer}){
  const index=tierIndex(player.points),tier=tiers[index];
  const label=translateUi(tier.name);
  const name=player.name||'#'+player.tag;
  return <div className="online-identity" title={[name,player.name&&'#'+player.tag,label,player.points+' RP'].filter(Boolean).join(' · ')}>
    <PublicPhoto photo={player.photo}/><bdi>{name}</bdi>
    <em style={{color:tier.color}}><RankEmblem index={index}/>{label}</em>
  </div>;
}

export function OnlineLobby({online,onBack}:{online:OnlineController;onBack:()=>void}){
 const queue=useRankQueue(online.enterMatch);
 const selected=queue.waiting?.region??(queue.prefs.region==='auto'?online.detectedRegion:queue.prefs.region);
 const stage=searchStage(queue.waiting?.elapsed??0,queue.waiting?.expand??queue.prefs.expand);
 const disabled=online.busy||online.configured!==true;
 const clock=[Math.floor(queue.seconds/60),queue.seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 const warning=queue.error==='duplicate'?translateUi('다른 탭에서 이미 상대를 찾고 있습니다.'):
   queue.error==='offline'?translateUi('연결이 끊겨 검색을 멈췄습니다. 서버 대기는 15초 후 만료됩니다.'):
   queue.error==='expired'?translateUi('대기 시간이 만료됐습니다. 다시 검색하세요.'):
   queue.error==='identity'?translateUi('자동 매칭에는 브라우저 저장소가 필요합니다.'):
   queue.error?translateUi('매칭 서버에 다시 연결하는 중입니다.'):'';
 const [code,setCode]=useState(()=>new URL(location.href).searchParams.get('room')??'');
 return <section className="online-lobby room-entry" aria-labelledby="room-heading">
   <button className="room-back" disabled={queue.searching||online.busy} onClick={onBack}><ArrowLeft/>{translateUi("대전 방식으로 돌아가기")}</button>
   <div className="battle-heading">
     <span className="home-eyebrow">{translateUi('일반 대전')}</span>
     <h1 id="room-heading">{translateUi("온라인 대전")}</h1>
   </div>
   <div className="match-region">
     <label><Globe2 aria-hidden="true"/>
       <select aria-label={translateUi('매칭 지역')} value={queue.prefs.region} disabled={queue.searching}
         onChange={e=>queue.configure({region:e.target.value as RegionChoice})}>
         <option value="auto">{translateUi('자동 선택')}{online.detectedRegion?' · '+translateUi(regionNames[online.detectedRegion]):''}</option>
         {regions.map(r=><option key={r} value={r}>{translateUi(regionNames[r])}</option>)}
       </select>
     </label>
     <label><input type="checkbox" checked={queue.prefs.expand} disabled={queue.searching}
       onChange={e=>queue.configure({expand:e.target.checked})}/>{translateUi('타 지역 매칭 허용')}</label>
   </div>
   <div className="online-lobby-actions online-actions">
     <div className="room-panel match-panel" data-searching={queue.searching}>
       <img className="mode-art" src={civilizationMedia.egypt?.background ?? undefined} alt=""/>
       <span className="mode-crest" aria-hidden="true"><Swords/></span>
       <strong>{queue.searching?<><Clock3/>{clock}</>:translateUi('자동 매칭')}</strong>
       <p aria-live="polite">
         {queue.searching?<>{translateUi('상대 찾는 중')}{queue.waiting&&<span>{queue.waiting.points} RP · {queue.waiting.radius===null?translateUi('모든 점수대'):'±'+queue.waiting.radius+' RP'}</span>}
           {selected&&<span>{translateUi([regionNames[selected],'인접 지역 포함','다른 대륙 포함','전 세계'][stage])}</span>}</>:
           <>{formatMessage('{0}분 + {1}초',[5,3])}<span>{translateUi('자유 선택')} · {translateUi('진영 무작위')}</span></>}
       </p>
       <button className="primary-button" disabled={queue.searching?queue.cancelling:disabled}
         onClick={queue.searching?queue.cancel:queue.start}>{queue.cancelling?translateUi('취소 중'):queue.searching?translateUi('검색 취소'):translateUi('상대 찾기')}</button>
     </div>
     <div className="room-panel">
       <img className="mode-art" src={civilizationMedia.greece?.background ?? undefined} alt=""/>
       <span className="mode-crest" aria-hidden="true"><Castle/></span>
       <p>{translateUi("방을 만들고 초대 링크나 8자리 코드를 친구에게 보내세요.")}</p>
       <button className="primary-button" disabled={disabled||queue.searching}
         onClick={()=>void online.enter('create')}>{translateUi("새 방 만들기")}</button>
     </div>
     <form className="room-panel" onSubmit={e=>{e.preventDefault();void online.enter('join',code);}}>
       <img className="mode-art" src={civilizationMedia.rome?.background ?? undefined} alt=""/>
       <span className="mode-crest" aria-hidden="true"><KeyRound/></span>
       <label htmlFor="room-code">{translateUi("초대 코드")}</label>
       <input id="room-code" disabled={queue.searching} autoComplete="off" maxLength={8} placeholder={translateUi("8자리 코드")}
         value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g,''))}/>
       <button className="primary-button" disabled={code.length!==8||disabled||queue.searching}>{translateUi("참가하기")}</button>
     </form>
   </div>
   {online.notice&&!warning&&!online.error&&<p className="online-warning" role="status">{translateUi(online.notice==='search'&&queue.searching?'상대가 나가 새 상대를 찾고 있습니다.':'상대가 방을 나갔습니다.')}</p>}
   {online.configured===false&&<p className="online-warning" role="status">{translateUi("온라인 서버 준비 중입니다. 방 저장소가 연결되면 이용할 수 있어요.")}</p>}
   {(warning||online.error)&&<SystemNotice kind="network">{warning||translateUi(online.error)}</SystemNotice>}
   <small>{formatMessage('자동 매칭과 친구 대전 모두 점수 반영 · 승리 +{0} / 무승부 0 / 패배 −{1} RP',[rankPoints.win,-rankPoints.loss])}</small>
 </section>;
}
function RoomInvite({id}:{id:string}){
  const ko=useLocale()==='ko';
  const t=(kr:string,en:string)=>ko?kr:localize(en);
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
      {fallback && <input key={fallback} readOnly autoFocus aria-label={t('복사할 초대 정보','Copy invitation details')} value={fallback} onBlur={()=>setFallback('')} onFocus={e=>e.target.select()} onClick={e=>e.currentTarget.select()}/>}
    </div>;
}

function NetworkStatus({online,ended=false}:{online:OnlineController;ended?:boolean}){
  const {room,session,ping,connected}=online;
  const opponent=session?.color==='w'?'b':'w';
  const until=room?.disconnected?.[opponent];
  const deadline=ended?undefined:until??room?.draftUntil;
  const [stamp,setStamp]=useState(()=>performance.now());
  const [now,setNow]=useState(stamp);
  useEffect(()=>{
    const at=performance.now();
    setStamp(at);setNow(at);
    if(!deadline)return;
    const timer=setInterval(()=>setNow(performance.now()),250);
    return ()=>clearInterval(timer);
  },[deadline,room?.serverTime]);
  const seconds=Math.max(0,Math.ceil(((deadline??0)-(room?.serverTime??0)-(now-stamp))/1000));
  return <span className="network-timing">
    {connected&&ping!==null&&<small data-slow={ping>=200}>{ping} ms</small>}
    {room?.closedBy===opponent?<b>{translateUi('상대가 방을 나갔습니다.')}</b>:
      connected&&deadline?<b data-urgent={!!until||seconds<=5}>{until?formatMessage('상대 연결 끊김 · {0}초',[seconds]):formatMessage('자동 선택까지 {0}초',[seconds])}</b>:null}
  </span>;
}
export function OnlineBanner({online,onLeave,ended}:{ended:boolean;online:OnlineController;onLeave:()=>void}){
  const ko=useLocale()==='ko';
  const t=(kr:string,en:string)=>ko?kr:localize(en);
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
    <NetworkStatus online={online} ended={ended}/>
    {!room?.variant&&room?.profiles?.w&&room.profiles.b?<div className="draft-players">
      {(['w','b'] as const).map(side=><div key={side} className="room-side">
        <i data-side={side}/><OnlineIdentity player={room.profiles![side]!}/>
      </div>)}
    </div>:room?.automatched?<span><Globe2/>{room.region?translateUi(regionNames[room.region]):translateUi('자동 매칭')}</span>:<RoomInvite id={session.id}/>}
    {active && confirming ? <div className="room-leave-check" onKeyDown={e=>{if(e.key==='Escape')setConfirming(false)}}>
      <strong>{t('기권하고 방을 나갈까요?','Resign and leave?')}</strong>
      <button autoFocus onClick={()=>setConfirming(false)}><X/>{t('취소','Cancel')}</button>
      <button className="room-exit" disabled={busy||!connected} onClick={onLeave}>{translateUi('기권하고 나가기')}</button>
    </div> : <>
      <span className="room-side"><i data-side={session.color}/>{session.color==='w'?t('나 · 백','You · White'):t('나 · 흑','You · Black')}</span>
      <span><Clock3/>{rules.minutes?formatMessage('{0}분 + {1}초', [rules.minutes, rules.increment]):translateUi('무제한')}</span>
      <span>{draft}{room?.joined && <> · {room.ranked?translateUi('점수 반영'):translateUi('점수 미반영')}</>}</span>
      <button className="room-exit" disabled={busy} onClick={()=>active?setConfirming(true):onLeave()}>
        <LogOut/>{translateUi(active?'기권하고 나가기':'나가기')}
      </button>
    </>}
    {error&&<SystemNotice kind={connected?"warning":"network"}>{translateUi(error)}</SystemNotice>}
    <RecoveryNotice failed={!connected && !!error}>{t("연결이 복구됐어요.","Connection restored.")}</RecoveryNotice>
  </section>;
}
export function OnlineQuiz({online}:{online:OnlineController}){
  const q=online.room?.quiz;
  if(!q)return null;
  return <SphinxRiddle key={q.expiresAt}
    remainingMs={q.expiresAt-(online.room?.serverTime??Date.now())}
    question={q.color===online.session?.color?q.question:null}
    busy={online.busy}
    onAnswer={answer=>void online.send({kind:'answer',answer})}
  />;
}
export function OnlineWaitingRoom({online,onLeave}:{online:OnlineController;onLeave:()=>void}){
  const ko=useLocale()==='ko';
  const t=(kr:string,en:string)=>ko?kr:localize(en);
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
    const side=isHost?room?.hostColor:room?.hostColor==='w'?'b':'w';
    const player=side&&room?.profiles?.[side];
    const white=hostSide && (isHost===(hostSide==='w'));
    return <div className="waiting-seat" data-side={white===null?'pending':white?'white':'black'}>
      <div className="waiting-pennant">
        <small>{isHost?t('방장','Host'):t('참가자','Guest')}</small>
        <Crown aria-hidden/>
        {present&&player?<OnlineIdentity player={player}/>:<strong>{!room?'…':!present?t('입장 대기','Waiting'):mine?t('나','You'):t('상대','Opponent')}</strong>}
        <span>{white===null?t('진영 미정','Unassigned'):sideName(white)}</span>
      </div>
    </div>;
  }
  return <section className="online-lobby room-wait" aria-labelledby="waiting-title">
    <div className="waiting-top">
      <button onClick={onLeave} disabled={busy}><ArrowLeft/>{translateUi('나가기')}</button>
      <h1 id="waiting-title">{t('온라인 대기실','Online lobby')}</h1>
      <span role="status"><NetworkStatus online={online}/><Users/>{room?(room.joined?'2 / 2':'1 / 2'):'…'}</span>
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
          <button className="waiting-confirm" disabled={busy||!connected||!!Object.keys(room?.disconnected??{}).length}
            onClick={()=>void online.send({kind:'color',color:choice,rules})}>
            <Swords/>{t('진영과 규칙 확정','Confirm side and rules')}
          </button>
        </> : <div className="waiting-message">
          <Swords/>
          <h2>{!room?t('대기실 연결 중…','Connecting…'):room.colorsChosen?t('상대 입장 대기 중','Waiting for opponent'):t('방장 선택 중','Waiting for the host')}</h2>
          {room?.colorsChosen && <strong>
            {assigned.minutes?formatMessage('{0}분 + {1}초', [assigned.minutes, assigned.increment]):translateUi('무제한')} · {translateUi(assigned.draft==='ban'?(assigned.banScope==='global'?'글로벌 밴':'상대만 밴'):assigned.draft==='random'?'전체 랜덤':'자유 선택')}
            {assigned.draft==='ban'&&' × '+(assigned.banCount??1)}
          </strong>}
          {room && <p>{room.colorsChosen?t('초대 링크나 방 코드를 공유하세요. 상대가 입장하면 자동으로 시작합니다.','Share the invite link or room code. Play starts when your opponent joins.'):t('방장이 진영과 규칙을 확정하면 자동으로 시작합니다.','Play starts once the host confirms the sides and rules.')}</p>}
        </div>}
        {error ? <SystemNotice kind="network">{translateUi(error)}</SystemNotice> : (busy||!connected) && <p role="status">{translateUi(busy?'전송 중…':'연결 복구 중…')}</p>}
      </div>
      {seat(false)}
    </div>
  </section>;
}
