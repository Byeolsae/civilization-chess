import { Check, Clock3, Dices, Hourglass, Landmark, ShieldBan } from 'lucide-react';
import { civilizationMedia } from './civilizationMedia';
import { useLocale } from './i18n';
import { banCounts, minutes, increments, type Rules } from './matchRules';
import './rules.css';

const modes = [
  { id:'standard', icon:Landmark, scene:'greece', theme:'settler', name:['자유 선택','Standard'], detail:['문명과 스킬을 차례로 선택합니다.','Take turns choosing civilizations and skills.'] },
  { id:'ban', icon:ShieldBan, scene:'rome', theme:'hard', name:['문명 밴','Ban'], detail:['상대가 고를 수 없는 문명을 지정합니다.','Ban civilizations for the opponent.'] },
  { id:'random', icon:Dices, scene:'egypt', theme:'normal', name:['전체 랜덤','Random'], detail:['문명과 스킬 3개를 무작위로 배정합니다.','Both sides receive a random civilization and three skills.'] },
] as const;

export function BanCount({value,onChange}:{value:Rules;onChange:(r:Rules)=>void}){
  const ko=useLocale()==='ko';
  return <fieldset className="ban-count">
    <legend>{ko?'진영별 밴 수':'Bans per side'}</legend>
    {banCounts.map(n=><button type="button" key={n} aria-pressed={(value.banCount??1)===n}
      onClick={()=>onChange({...value,banCount:n})}>{n}</button>)}
  </fieldset>;
}

export default function RuleOptions({value,onChange,arena=false}:{value:Rules;onChange:(r:Rules)=>void;arena?:boolean}){
  const ko=useLocale()==='ko';
  const lang=ko?0:1;
  return <div className="rule-options">
    <div className="rule-time">
      <fieldset><legend><Clock3 aria-hidden/>{ko?'제한 시간':'Time per side'}</legend>
        {minutes.map(m=><button key={m} aria-pressed={value.minutes===m} onClick={()=>onChange({...value,minutes:m,increment:m?value.increment:0})}>{m?m+(ko?'분':' min'):ko?'무제한':'Unlimited'}</button>)}
      </fieldset>
      <fieldset disabled={!value.minutes}><legend><Hourglass aria-hidden/>{ko?'턴당 추가 시간':'Increment per turn'}</legend>
        {increments.map(i=><button key={i} aria-pressed={value.increment===i} onClick={()=>onChange({...value,increment:i})}>+{i}{ko?'초':'s'}</button>)}
      </fieldset>
    </div>
    <fieldset className="rule-drafts"><legend>{ko?'문명과 스킬':'Civilizations & skills'}</legend>
      {modes.map(({id,icon:Icon,scene,theme,name,detail})=>
        <button key={id} className={arena?'ai-rank ai-'+theme:undefined} aria-pressed={value.draft===id} onClick={()=>onChange({...value,draft:id})}>
          {arena?<>
            <img className="ai-landscape" src={civilizationMedia[scene]?.background ?? undefined} alt=""/>
            <span className="ai-flag" aria-hidden/>
            <Icon className="rule-crest" strokeWidth={1.6} aria-hidden/>
            <span className="ai-mark" aria-hidden>{value.draft===id&&<Check/>}</span>
            <strong>{name[lang]}</strong><small>{detail[lang]}</small>
          </>:name[lang]}
        </button>)}
    </fieldset>
    {!arena&&value.draft==='ban'&&<BanCount value={value} onChange={onChange}/>}
    {!arena&&<p>{modes.find(mode=>mode.id===value.draft)?.detail[lang]}</p>}
  </div>;
}