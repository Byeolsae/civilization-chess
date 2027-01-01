import Leaderboard from './Leaderboard';
import RankPanel from './RankPanel';
import SystemNotice from './SystemNotice';
import MatchArchive from './MatchArchivePanel';
import { useState } from 'react';
import { Trophy, UserRound, Users, UserPlus, Swords, ArrowRight, Clock3 } from 'lucide-react';
import { localize, useLocale } from './i18n';
import './communityPages.css';

import {browserName,publishName} from './rankClient';
import {profileName} from './profileName';
export function ProfilePage({canResume,onResume,onPlay}:{canResume:boolean;onResume:()=>void;onPlay:()=>void}) {
  const locale=useLocale(),text=(ko:string,en:string)=>locale==='ko'?ko:localize(en);
  const [name,setName]=useState(browserName);
  const [saving,setSaving]=useState(false);
  const [draft,setDraft]=useState(name),[editing,setEditing]=useState(false),[error,setError]=useState(false);
  async function save(){
    const next=profileName(draft);
    if(next===null){setError(true);return;}
    if(saving)return;
    setSaving(true);
    try{
      await publishName(next);
      setName(next);setDraft(next);setEditing(false);setError(false);
    }catch{setError(true);}
    finally{setSaving(false);}
  }
  return <div className="community-page">
    <header className="battle-heading"><span className="home-eyebrow">{localize("PLAYER PROFILE")}</span><h1>{text('프로필','Profile')}</h1></header>
    <div className="profile-layout">
      <aside className="profile-identity"><div className="profile-avatar"><UserRound size={64}/></div><span className="community-kicker">{text('로컬 프로필','LOCAL PROFILE')}</span><h2 dir="auto">{name||text('플레이어','Player')}</h2><p>{text('이 브라우저에 저장되는 프로필입니다.','This profile is saved in this browser.')}</p>
        {editing?<form onSubmit={e=>{e.preventDefault();save();}}><label htmlFor="profile-name">{text('표시 이름','Display name')}</label><input disabled={saving} dir="auto" id="profile-name" maxLength={24} value={draft} onChange={e=>{setDraft(e.target.value);setError(false);}} autoFocus/>
          <small>{text('저장한 이름은 글로벌 랭킹에 공개됩니다. 비워서 저장하면 태그만 표시됩니다.','Saved names are public on the global leaderboard. Save a blank name to show only your tag.')}</small>
          <div className="community-actions"><button disabled={saving} type="submit">{text('저장','Save')}</button><button disabled={saving} type="button" onClick={()=>{setDraft(name);setEditing(false);setError(false);}}>{text('취소','Cancel')}</button></div>{error&&<SystemNotice kind="storage">{text('이름을 저장하지 못했어요.','Unable to save your name.')}</SystemNotice>}</form>:<button onClick={()=>setEditing(true)}>{text('이름 변경','Edit name')}</button>}
      </aside>
      <section className="profile-overview" aria-label={text('플레이 현황','Play overview')}><h2>{text('플레이 현황','Play overview')}</h2>
        <RankPanel/>
        <div className="community-feature"><Clock3 size={28}/><div><h3>{text('이어 할 대전','Continue playing')}</h3><p>{canResume?text('저장된 대전 또는 문명 선택을 이어갈 수 있습니다.','Continue your saved match or civilization selection.'):text('현재 이어 할 대전이 없습니다.','There is no match to resume.')}</p></div><button disabled={!canResume} onClick={onResume}>{text('이어하기','Resume')}<ArrowRight size={16}/></button></div>
        <div className="community-feature"><Swords size={28}/><div><h3>{text('새로운 대전','A new match')}</h3><p>{text('문명을 선택하고 당신의 전략을 펼치세요.','Choose a civilization and put your strategy to the test.')}</p></div><button onClick={onPlay}>{text('플레이하기','Play')}<ArrowRight size={16}/></button></div>
      </section>
    </div>
  </div>;
}

export function SocialPage({onOnline}:{onOnline:()=>void}) {
  const locale=useLocale(),text=(ko:string,en:string)=>locale==='ko'?ko:localize(en);
  const [tab,setTab]=useState<'friends'|'requests'|'ladder'|'matches'>('matches');
  return <div className="community-page"><header className="battle-heading"><span className="home-eyebrow">{localize("PLAY TOGETHER")}</span><h1>{text('소셜','Social')}</h1></header>
    <div className={(tab==='matches'||tab==='ladder')?'social-layout with-archive':'social-layout'}><section className="social-roster"><nav className="social-tabs" aria-label={text('소셜 분류','Social categories')}><button aria-pressed={tab==='matches'} onClick={()=>setTab('matches')}><Swords size={19}/>{text('내 대전 기록','My matches')}</button><button aria-pressed={tab==='ladder'} onClick={()=>setTab('ladder')}><Trophy size={19}/>{text('글로벌 랭킹','Global rankings')}</button><button aria-pressed={tab==='friends'} onClick={()=>setTab('friends')}><Users size={19}/>{text('친구','Friends')}</button><button aria-pressed={tab==='requests'} onClick={()=>setTab('requests')}><UserPlus size={19}/>{text('친구 요청','Friend requests')}</button></nav>
      {tab==='matches'?<MatchArchive/>:tab==='ladder'?<Leaderboard/>:<div className="social-empty" key={tab}>{tab==='friends'?<Users size={52}/>:<UserPlus size={52}/>}<h2>{tab==='friends'?text('친구 기능을 준비하고 있어요','Friends are coming soon'):text('친구 요청 기능을 준비하고 있어요','Friend requests are coming soon')}</h2><p>{text('계정과 친구 목록이 연결되면 이곳에서 관리할 수 있습니다. 지금은 온라인 방으로 함께 플레이할 수 있어요.','You’ll be able to manage friends here once accounts are linked. For now, invite a friend to an online room.')}</p></div>}
    </section><aside className="social-invite"><Swords size={32}/><span className="community-kicker">{localize("ONLINE MATCH")}</span><h2>{text('친구와 한 판','Challenge a friend')}</h2><p>{text('온라인 대전에서 방을 만들거나 참가하세요.','Create or join a room in online play.')}</p><button onClick={onOnline}>{text('온라인 대전으로','Go to online play')}<ArrowRight size={18}/></button></aside></div>
  </div>;
}
