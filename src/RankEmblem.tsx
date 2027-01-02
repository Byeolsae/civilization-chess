import { translateUi as t } from './i18n';

export function RankerEmblem({position}:{position:number|null}) {
  if (position === null || position < 1 || position > 100) return null;
  const label = t('상위 100명');
  return <img className="ranker-emblem" alt={label} title={label} draggable={false}
    src="/ranks/top100.svg" width="240" height="180"/>;
}

export default function RankEmblem({index}:{index:number}) {
  return <img className="rank-emblem" alt="" draggable={false}
    src={'/ranks/'+index+'.svg'} width="240" height="180"/>;
}
