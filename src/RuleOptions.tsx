import { Check, Clock3, Hourglass } from 'lucide-react';
import { localize, useLocale } from './i18n';
import { banCounts, minutes, increments, type Rules } from './matchRules';
import './rules.css';

const modes = [
  { id:'standard', theme:'settler', name:['자유 선택','Standard'], detail:['문명과 스킬을 차례로 선택합니다.','Take turns choosing civilizations and skills.'] },
  { id:'ban', theme:'hard', name:['문명 밴','Ban'], detail:['상대가 고를 수 없는 문명을 지정합니다.','Ban civilizations for the opponent.'] },
  { id:'random', theme:'normal', name:['전체 랜덤','Random'], detail:['문명과 스킬 3개를 무작위로 배정합니다.','Both sides receive a random civilization and three skills.'] },
] as const;

export function BanOptions({value,onChange}:{value:Rules;onChange:(r:Rules)=>void}){
  const ko=useLocale()==='ko';
  return <>
    <fieldset className="ban-scope" aria-label={ko?'밴 적용 범위':localize('Ban scope')}>
      {(['opponent','global'] as const).map(scope=><button type="button" key={scope}
        aria-pressed={(value.banScope??'opponent')===scope} onClick={()=>onChange({...value,banScope:scope})}>
        {scope==='global'?(ko?'글로벌 밴':localize('Global')):(ko?'상대만 밴':localize('Opponent only'))}
      </button>)}
    </fieldset>
    <fieldset className="ban-count">
    <legend>{ko?'진영별 밴 수':localize('Bans per side')}</legend>
    {banCounts.map(n=><button type="button" key={n} aria-pressed={(value.banCount??1)===n}
      onClick={()=>onChange({...value,banCount:n})}>{n}</button>)}
    </fieldset>
  </>;
}

export default function RuleOptions({value,onChange,arena=false}:{value:Rules;onChange:(r:Rules)=>void;arena?:boolean}){
  const ko=useLocale()==='ko';
  const lang=ko?0:1;
  const globalDetail=ko?'양쪽 모두 사용할 수 없으며 중복 밴은 불가합니다.':localize('Bans apply to both sides. No duplicate bans.');
  const globalBan=value.draft==='ban'&&value.banScope==='global';
  return <div className="rule-options">
    <div className="rule-time">
      <fieldset><legend><Clock3 aria-hidden/>{ko?'제한 시간':localize('Time per side')}</legend>
        {minutes.map(m=><button key={m} aria-pressed={value.minutes===m} onClick={()=>onChange({...value,minutes:m,increment:m?value.increment:0})}>{m?m+(ko?'분':localize(' min')):ko?'무제한':localize('Unlimited')}</button>)}
      </fieldset>
      <fieldset disabled={!value.minutes}><legend><Hourglass aria-hidden/>{ko?'차례당 추가 시간':localize('Increment per side’s turn')}</legend>
        {increments.map(i=><button key={i} aria-pressed={value.increment===i} onClick={()=>onChange({...value,increment:i})}>+{i}{ko?'초':localize('s')}</button>)}
      </fieldset>
    </div>
    <fieldset className="rule-drafts"><legend>{ko?'문명과 스킬':localize('Civilizations & skills')}</legend>
      {modes.map(({id,theme,name,detail})=>
        <button key={id} className={arena?'ai-rank ai-'+theme:undefined} aria-pressed={value.draft===id} onClick={()=>onChange({...value,draft:id})}>
          {arena?<>
            <img className="ai-landscape" src={`/media/match-rules/${id}.webp`} alt=""/>
            <span className="ai-mark" aria-hidden>{value.draft===id&&<Check/>}</span>
            <strong>{localize(name[lang])}</strong><small>{id==='ban'&&globalBan?globalDetail:localize(detail[lang])}</small>
          </>:localize(name[lang])}
        </button>)}
    </fieldset>
    {!arena&&value.draft==='ban'&&<BanOptions value={value} onChange={onChange}/>}
    {!arena&&<p>{globalBan?globalDetail:modes.find(mode=>mode.id===value.draft)?.detail[lang]}</p>}
  </div>;
}