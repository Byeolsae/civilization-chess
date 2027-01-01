import { RefreshCw } from 'lucide-react';
import { formatMessage, translateUi as t, useLocale, localize } from './i18n';
import { useLadder } from './rankClient';
import { tiers, tierIndex } from './rank';
import SystemNotice from './SystemNotice';
import './rank.css';

export default function Leaderboard(){
  const {data,failed,reload}=useLadder();
  const ko=useLocale()==='ko';
  const text=(kr:string,en:string)=>ko?kr:localize(en);
  if(failed)return <SystemNotice kind="network" onRetry={reload}>{t('랭크를 불러오지 못했습니다.')}</SystemNotice>;
  if(!data)return <p role="status">{t('랭크 불러오는 중…')}</p>;
  const {me,total,top}=data;
  return <section className="server-ladder">
    <header>
      <strong>{me.tag==='GUEST'?t('글로벌 랭킹'):<>{t('내 순위')}　{me.position?'#'+me.position:'—'}　·　{me.points} RP</>}</strong>
      <span>{me.tag!=='GUEST'&&<>#{me.tag}　·　</>}{formatMessage('전체 {0}명 · 상위 100명',[total])}</span>
      <button onClick={reload}><RefreshCw size={16}/> {t('순위 새로고침')}</button>
    </header>
    <div className="ladder-scroll">
      <table>
        <thead><tr>
          <th>{t('순위')}</th><th>{text('플레이어','Player')}</th><th>{t('티어')}</th>
          <th>{text('승','Wins')}</th><th>{text('무','Draws')}</th><th>{text('패','Losses')}</th><th>RP</th>
        </tr></thead>
        <tbody>{top.map(row=>{
          const tier=tiers[tierIndex(row.points)];
          return <tr key={row.position} aria-current={row.position===me.position}>
            <td>{row.position}</td><td>#{row.tag} {row.position===me.position&&text('나','You')}</td>
            <td style={{color:tier.color}}>◆　{t(tier.name)}</td>
            <td>{row.win}</td><td>{row.draw}</td><td>{row.loss}</td><td>{row.points}</td>
          </tr>;
        })}</tbody>
      </table>
      {!total&&<p>{t('아직 서버에 집계된 대전이 없습니다.')}</p>}
    </div>
    <p>{t('로그인하면 다른 기기에서도 랭크와 RP를 이어갈 수 있습니다.')}</p>
  </section>;
}
