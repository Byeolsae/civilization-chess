import {PublicPhoto} from './ProfilePhoto';
import RankEmblem, { RankerEmblem } from './RankEmblem';
import { RefreshCw } from 'lucide-react';
import { formatMessage, translateUi as t, useLocale, localize } from './i18n';
import { useLadder } from './rankClient';
import { tiers, tierIndex } from './rank';
import SystemNotice from './SystemNotice';
import './rank.css';

function RankingName({name,tag,photo}:{name?:string;tag:string;photo?:string}) {
  return <><PublicPhoto photo={photo}/>{name ? <><bdi className="ranking-name">{name}</bdi> <small className="ranking-tag">#{tag}</small></>
    : <bdi>#{tag}</bdi>}</>;
}

export default function Leaderboard(){
  const {data,failed,reload}=useLadder();
  const ko=useLocale()==='ko';
  const text=(kr:string,en:string)=>ko?kr:localize(en);
  if(failed)return <SystemNotice kind="network" onRetry={reload}>{t('랭크를 불러오지 못했습니다.')}</SystemNotice>;
  if(!data)return <p role="status">{t('랭크 불러오는 중…')}</p>;
  const {me,total,top}=data;
  return <section className="server-ladder">
    <header>
      <strong>{t('내 순위')}　<RankerEmblem position={me.position}/>{me.position?'#'+me.position:'—'}　·　{me.points} RP</strong>
      <span><RankingName {...me}/>　·　{formatMessage('전체 {0}명 · 상위 100명',[total])}</span>
      <button onClick={reload}><RefreshCw size={16}/> {t('순위 새로고침')}</button>
    </header>
    <div className="ladder-scroll">
      <table>
        <thead><tr>
          <th>{t('순위')}</th><th>{text('플레이어','Player')}</th><th>{t('티어')}</th>
          <th>{text('승','Wins')}</th><th>{text('무','Draws')}</th><th>{text('패','Losses')}</th><th>RP</th>
        </tr></thead>
        <tbody>{top.map(row=>{
          const index=tierIndex(row.points),tier=tiers[index];
          return <tr key={row.position} aria-current={row.position===me.position}>
            <td><RankerEmblem position={row.position}/>{row.position}</td><td><RankingName {...row}/> {row.position===me.position&&text('나','You')}</td>
            <td style={{color:tier.color}}><RankEmblem index={index}/>{t(tier.name)}</td>
            <td>{row.win}</td><td>{row.draw}</td><td>{row.loss}</td><td>{row.points}</td>
          </tr>;
        })}</tbody>
      </table>
      {!total&&<p>{t('아직 서버에 집계된 대전이 없습니다.')}</p>}
    </div>
    <p>{t('랭킹 ID는 이 브라우저에 저장됩니다. 사이트 데이터를 삭제하면 복구할 수 없습니다.')}</p>
  </section>;
}
