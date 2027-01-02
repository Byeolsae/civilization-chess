import { type CSSProperties } from 'react';
import RankEmblem, { RankerEmblem } from './RankEmblem';
import { useLadder } from './rankClient';
import { rankPoints } from './ladder';
import SystemNotice from './SystemNotice';
import { tierIndex, tiers, tierStep } from './rank';
import { formatMessage, translateUi as t, useLocale } from './i18n';
import './rank.css';

export default function RankPanel() {
  useLocale();
  const {data,failed,reload}=useLadder();
  if(failed)return <SystemNotice kind="network" onRetry={reload}>{t('랭크를 불러오지 못했습니다.')}</SystemNotice>;
  if(!data)return <p role="status">{t('랭크 불러오는 중…')}</p>;
  const stats=data.me;
  const {points,position}=stats;
  const index=tierIndex(points);
  const tier = tiers[index], next = tiers[index+1];
  return <section className="rank-panel" aria-label={t('온라인 랭크')} style={{'--rank':tier.color} as CSSProperties}>
    <div className="rank-info">
      <RankEmblem index={index}/>
      <div className="rank-data">
        <div className="rank-caption"><span>{t('온라인 랭크')} <RankerEmblem position={position}/>{position && '#'+position}</span>
          <span>{formatMessage('{0}승 · {1}무 · {2}패',[stats.win,stats.draw,stats.loss])}</span>
        </div>
        <div className="rank-value"><strong>{t(tier.name)}</strong><span>{points} RP</span></div>
        <progress max={tierStep} value={next?points%tierStep:tierStep} aria-label={t('승급 진행도')}/>
        <div className="rank-caption">{next?formatMessage('{0}까지 {1} RP',[t(next.name),tierStep-points%tierStep]):t('최고 티어')}</div>
      </div>
    </div>
    <ol className="rank-ladder">{tiers.map((item,i)=>
      <li key={item.name} aria-current={index===i?'step':undefined} style={{'--metal':item.color} as CSSProperties}>
        <RankEmblem index={i}/><span>{t(item.name)}</span><small>{i*tierStep}</small>
      </li>)}</ol>
    <p>{formatMessage('서버 온라인 대전 · 승리 +{0} / 무승부 0 / 패배 −{1} RP',[rankPoints.win,-rankPoints.loss])}</p>
  </section>;
}
