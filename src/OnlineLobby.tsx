import { ArrowLeft, KeyRound, Castle } from 'lucide-react';
import { civilizationMedia } from './civilizationMedia';
import RuleOptions from './RuleOptions';
import {standard} from './matchRules';
import { SphinxRiddle } from './SphinxRiddle';
import { translateUi } from './i18n';
import { useEffect,useState } from 'react';
import type { OnlineController } from './useOnlineRoom';
import './online.css';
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
export function OnlineBanner({online,onLeave,ended}:{ended:boolean;online:OnlineController;onLeave:()=>void}){
 const [copied,setCopied]=useState(false),[copyError,setCopyError]=useState(false);
 const session=online.session;if(!session)return null;
 const rules=online.room?.rules;
 const link=new URL(location.href);link.search='';link.searchParams.set('room',session.id);
 return <section className="online-banner"><div><strong>{translateUi("방 ")}{translateUi(session.id)} · {translateUi(online.room?.colorsChosen ? `나 ${session.color==='w'?'백':'흑'}` : '흑백 선택 전')}{rules&&<> · {rules.minutes?rules.minutes+' + '+rules.increment:translateUi('무제한')} · {translateUi(rules.draft==='ban'?(rules.banScope==='global'?'글로벌 밴':'상대만 밴'):rules.draft==='random'?'전체 랜덤':'자유 선택')}{rules.draft==='ban'&&' × '+(rules.banCount??1)}</>}</strong><span role="status">{translateUi(online.busy?'전송 중…':!online.connected?'연결 복구 중…':!online.room?.joined?'친구가 입장하기를 기다리는 중':'서버 연결됨 · 상대 참가 완료')}</span></div><button onClick={()=>{navigator.clipboard.writeText(link.href).then(()=>{setCopied(true);setCopyError(false);},()=>setCopyError(true));}}>{translateUi(copied?'초대 링크 복사됨':'초대 링크 복사')}</button><button onClick={onLeave}>{translateUi(online.room?.joined&&online.room.variant&&!ended?'기권하고 나가기':'나가기')}</button>{translateUi(copyError&&<input readOnly aria-label={translateUi("초대 링크")} value={link.href} onFocus={e=>e.target.select()}/ >)}{translateUi(online.error&&<p role="alert">{translateUi(online.error)}</p>)}</section>;
}
export function OnlineQuiz({online}:{online:OnlineController}){
 const q=online.room?.quiz;const [answer,setAnswer]=useState(''),[seconds,setSeconds]=useState(5);
 useEffect(()=>{setAnswer('');if(!q)return;const remaining=Math.max(0,q.expiresAt-(online.room?.serverTime??Date.now()));const end=performance.now()+remaining;const timer=setInterval(()=>setSeconds(Math.max(0,Math.ceil((end-performance.now())/1000))),100);return()=>clearInterval(timer);},[q?.expiresAt]);
 useEffect(()=>{if(q&&seconds===0&&q.color===online.session?.color&&!online.busy)void online.send({kind:'answer',answer:null});},[seconds,q,online.busy,online.send]);
 if(!q)return null;
 return <div className="online-quiz-backdrop"><section role="dialog" aria-modal="true" aria-label={translateUi("스핑크스의 질문")} className="online-quiz"><SphinxRiddle seconds={seconds}/>{translateUi(q.color===online.session?.color?<form onSubmit={e=>{e.preventDefault();void online.send({kind:'answer',answer:Number(answer)});}}><strong className="sphinx-question">{translateUi(q.question)} = ?</strong><input autoFocus inputMode="numeric" aria-label={translateUi("정답")} value={answer} onChange={e=>setAnswer(e.target.value.replace(/\D/g,''))}/><button className="primary-button" disabled={!answer||online.busy||seconds===0}>{translateUi("정답 제출")}</button></form>:<p>{translateUi("상대가 문제를 풀고 있어요.")}</p>)}</section></div>;
}

export function OnlineWaitingRoom({online}:{online:OnlineController}){
 const [rules,setRules]=useState(standard);
 const [choice,setChoice]=useState<'w'|'b'>('w');
 const room=online.room,session=online.session;
 const host=room?.hostColor===session?.color;
 return <section className="online-lobby"><span className="eyebrow">MATCH LOBBY</span><h1>{translateUi(!room?'대기실 연결 중…':!room.colorsChosen?'흑백을 선택하세요':'친구의 입장을 기다리고 있어요')}</h1>{translateUi(room&&!room.colorsChosen ? host ? <><p>{translateUi("내 색을 선택하면 상대는 반대 색으로 배정됩니다. 백이 먼저 둡니다.")}</p><div className="online-color-options">{translateUi((['w','b'] as const).map(color=><button key={color} aria-pressed={choice===color} disabled={online.busy||!online.connected} onClick={()=>setChoice(color)}><span aria-hidden="true">{translateUi(color==='w'?'♔':'♚')}</span><strong>{translateUi(color==='w'?'백 · 선공':'흑 · 후공')}</strong></button>))}</div><RuleOptions value={rules} onChange={setRules}/><button className="primary-button" disabled={online.busy||!online.connected} onClick={()=>void online.send({kind:'color',color:choice,rules})}>{translateUi("색 확정")}</button></>:<p>{translateUi("방장이 흑백을 선택하고 있어요. 선택이 끝나면 내 색이 표시됩니다.")}</p>:<p>{translateUi("위의 초대 링크나 방 코드를 공유하세요. 두 명이 입장하면 문명 선택이 시작됩니다.")}</p>)}</section>;
}
