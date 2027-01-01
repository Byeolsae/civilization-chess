export default function RankEmblem({index}:{index:number}) {
  return <img className="rank-emblem" alt="" draggable={false}
    src={'/ranks/'+index+'.svg'} width="240" height="180"/>;
}
