import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Hourglass } from 'lucide-react';
import { formatMessage, localize, translateUi, useLocale } from './i18n';
import './sphinxRiddle.css';

export const sphinxHall='/media/egypt/sphinx-hall.webp';

const scenery=<div className="riddle-art" aria-hidden="true">
  <img src={sphinxHall} alt=""/>
  {['west','east'].map(side=><div key={side} className={'riddle-'+side}>
    <i className="riddle-statue-eye"/>
    <div className="sphinx-fire">
      {Array.from({length:22},(_,i)=><i key={i} style={{
        left:(i*37%100)+'%',animationDelay:-(i*.173)+'s',animationDuration:(1.2+i%8*.26)+'s'
      }}/>)}
    </div>
  </div>)}
</div>;

type Props = {
  question: string | null;
  remainingMs: number;
  busy?: boolean;
  onAnswer: (answer:number|null)=>void;
};

export function SphinxRiddle({question,remainingMs,busy=false,onAnswer}:Props) {
  const ko=useLocale()==='ko';
  const dialog=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const [answer,setAnswer]=useState('');
  // A polling update must not restart the same challenge.
  const [deadline]=useState(()=>performance.now()+Math.max(0,Math.min(5000,remainingMs)));
  const [left,setLeft]=useState(()=>Math.max(0,deadline-performance.now()));
  const seconds=Math.ceil(left/1000);
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    input.current?.focus({preventScroll:true});
    const timer=setInterval(()=>{
      const ms=Math.max(0,deadline-performance.now());
      setLeft(ms);
      if(!ms)clearInterval(timer);
    },50);
    return ()=>{clearInterval(timer);el.close();};
  },[deadline]);
  useEffect(()=>{
    if(question && !left && !busy)onAnswer(null);
  },[question,left,busy,onAnswer]);
  return <dialog ref={dialog} className="sphinx-riddle" aria-labelledby="sphinx-title"
    data-urgent={seconds<=2} onCancel={event=>event.preventDefault()}>
    <div className="riddle-layout">
      {scenery}
      <div className="riddle-body">
        <header>
          <h2 id="sphinx-title">{translateUi('스핑크스의 수수께끼')}</h2>
          <div className="riddle-time" role="timer">
            <i aria-hidden="true" style={{transform:'scaleX('+left/5000+')'}}/>
            <span><Hourglass/>{formatMessage('{0}초', [seconds])}</span>
            <i aria-hidden="true" style={{transform:'scaleX('+left/5000+')'}}/>
          </div>
        </header>
        {question ? <form onSubmit={event=>{
          event.preventDefault();
          if(!busy && answer && performance.now()<deadline)onAnswer(Number(answer));
        }}>
          <label className="riddle-equation">
            <span>{question} =</span>
            <input ref={input} inputMode="numeric" autoComplete="off" placeholder="?"
              aria-label={translateUi('수수께끼 정답')} value={answer} readOnly={busy||!left}
              onChange={event=>setAnswer(event.target.value.replace(/\D/g,'').slice(0,2))}/>
          </label>
          <p>{ko?'오답이거나 시간이 지나면 공격에 실패하고 차례가 끝납니다.':localize('If you answer incorrectly or run out of time, your attack fails and your turn ends.')}</p>
          <button type="submit" disabled={!answer||busy||!left}>
            {translateUi(busy?'전송 중…':'정답 제출')}<CornerDownLeft aria-hidden/>
          </button>
        </form> : <div className="riddle-wait" role="status">
          <strong>{translateUi('상대가 문제를 풀고 있어요.')}</strong>
          <p>{ko?'상대가 틀리거나 시간이 지나면 스핑크스가 공격을 막습니다.':localize('The Sphinx blocks the attack if your opponent answers incorrectly or runs out of time.')}</p>
        </div>}
      </div>
    </div>
  </dialog>;
}
