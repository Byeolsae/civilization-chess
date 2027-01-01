import {useAccount} from './Account';
import { type CSSProperties } from 'react';
import { Crown } from 'lucide-react';
import { useLadder } from './rankClient';
import { rankPoints } from './ladder';
import SystemNotice from './SystemNotice';
import { tierIndex, tiers, tierStep } from './rank';
import { formatMessage, translateUi as t, useLocale } from './i18n';
import './rank.css';

function Crest({index}:{index:number}) {
  return <svg className="rank-crest" viewBox="0 0 100 100" aria-hidden="true">
    {[0,1].map(side=><g key={side} transform={side?'translate(100 0) scale(-1 1)':undefined}>
      <path d="M43 89Q10 76 12 41" fill="none" stroke="currentColor" strokeWidth="1.5"/>
      {[0,1,2,3,4].map(n=><path key={n} transform={'rotate('+(-n*14)+' 50 51)'}
        fill="currentColor" d="M12 52Q1 44 6 33Q14 39 12 52M13 53Q22 49 21 39Q14 42 13 53"/> )}
      {index>=4&&<path d="M26 39L4 13L28 23L38 17Z" fill="currentColor" opacity=".8"/>}
    </g>)}
    <path d="M50 14L80 29L75 63L50 84L25 63L20 29Z" fill="#101826" stroke="currentColor" strokeWidth="3"/>
    <path d="M50 20L74 32L70 60L50 77L30 60L26 32Z" fill="currentColor" opacity=".24"/>
    <path d="M50 20V77L30 60L26 32Z" fill="currentColor" opacity=".18"/>
    <path fill="currentColor" d="M37 34h6v6h4v-6h6v6h4v-6h6v12l-5 4 2 10H40l2-10-5-4zM36 63h28v4H36z"/>
    {index>=7&&<Crown x={34} y={0} width={32} height={26} fill="#111a28" stroke="currentColor"/>}
    {index===9&&<path d="M50 81l6 8-6 10-6-10z" fill="#98eaff"/>}
  </svg>;
}

export default function RankPanel() {
  useLocale();
  const {data,failed,reload}=useLadder();
  const {user}=useAccount();
  if(!user)return <p>{t('랭크전은 로그인이 필요합니다.')}</p>;
  if(failed)return <SystemNotice kind="network" onRetry={reload}>{t('랭크를 불러오지 못했습니다.')}</SystemNotice>;
  if(!data)return <p role="status">{t('랭크 불러오는 중…')}</p>;
  const stats=data.me;
  const {points,position}=stats;
  const index=tierIndex(points);
  const tier = tiers[index], next = tiers[index+1];
  return <section className="rank-panel" aria-label={t('온라인 랭크')} style={{'--rank':tier.color} as CSSProperties}>
    <div className="rank-info">
      <Crest index={index}/>
      <div className="rank-data">
        <div className="rank-caption"><span>{t('온라인 랭크')} {position && '#'+position}</span>
          <span>{formatMessage('{0}승 · {1}무 · {2}패',[stats.win,stats.draw,stats.loss])}</span>
        </div>
        <div className="rank-value"><strong>{t(tier.name)}</strong><span>{points} RP</span></div>
        <progress max={tierStep} value={next?points%tierStep:tierStep} aria-label={t('승급 진행도')}/>
        <div className="rank-caption">{next?formatMessage('{0}까지 {1} RP',[t(next.name),tierStep-points%tierStep]):t('최고 티어')}</div>
      </div>
    </div>
    <ol className="rank-ladder">{tiers.map((item,i)=>
      <li key={item.name} aria-current={index===i?'step':undefined} style={{'--metal':item.color} as CSSProperties}>
        <span>{t(item.name)}</span><small>{i*tierStep}</small>
      </li>)}</ol>
    <p>{formatMessage('서버 온라인 대전 · 승리 +{0} / 무승부 0 / 패배 −{1} RP',[rankPoints.win,-rankPoints.loss])}</p>
  </section>;
}
