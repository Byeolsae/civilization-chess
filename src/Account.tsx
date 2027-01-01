import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {UserRound,LogOut,X} from 'lucide-react';
import {formatMessage,translateUi as t,useLocale} from './i18n';
import './account.css';

type Provider='google'|'discord';
type User={provider:Provider;name:string;tag:string};
type AccountState={user:User|null;providers:Provider[]};
type Access={user:User|null;login:()=>void;refresh:()=>void;logout:()=>void};
const Context=createContext<Access>({user:null,login:()=>{},refresh:()=>{},logout:()=>{}});
export const useAccount=()=>useContext(Context);
const titles={google:'Google',discord:'Discord'};
const privacyUrls={ko:'/privacy.html',en:'/privacy.html#en'};
export function AccountProvider({children}:{children:ReactNode}){
  const locale=useLocale();
  const [data,setData]=useState<AccountState>();
  const [error,setError]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const seq=useRef(0);
  const refresh=useCallback(async()=>{
    const n=++seq.current;
    try{
      const response=await fetch('/api/auth',{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();
      const next:AccountState=await response.json();
      if(n!==seq.current)return;
      setData(next);setError(false);
      if(next.user)dialog.current?.close();
    }catch{if(n===seq.current)setError(true);}
  },[]);
  useEffect(()=>{
    void refresh();
    const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('cc-auth'):null;
    if(channel)channel.onmessage=e=>{
      if(e.data==='failed'){if(dialog.current?.open)setError(true);}
      else void refresh();
    };
    const focus=()=>{if(dialog.current?.open)void refresh();};
    window.addEventListener('focus',focus);
    return ()=>{channel?.close();window.removeEventListener('focus',focus);};
  },[refresh]);
  async function logout(){
    try{
      const response=await fetch('/api/auth?logout=1',{method:'POST',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();
      seq.current++;
      setData(prev=>prev&&{...prev,user:null});setError(false);
      if(typeof BroadcastChannel!=='undefined'){
        const channel=new BroadcastChannel('cc-auth');channel.postMessage('logout');channel.close();
      }
    }catch{setError(true);dialog.current?.showModal();}
  }
  function login(){dialog.current?.showModal();void refresh();}
  return <Context.Provider value={{user:data?.user??null,login,refresh,logout}}>
    {children}
    <dialog ref={dialog} className="account-dialog" aria-labelledby="account-title">
      <button className="account-close" aria-label={t('닫기')} onClick={()=>dialog.current?.close()}><X/></button>
      <UserRound size={36}/>
      <h2 id="account-title">{t('계정 로그인')}</h2>
      <p>{t('로그인하면 다른 기기에서도 랭크와 RP를 이어갈 수 있습니다.')}</p>
      {error&&<p role="alert">{t('계정 연결에 실패했습니다. 다시 시도하세요.')}</p>}
      {(['google','discord'] as const).map(provider=>
        <form key={provider} action={'/api/auth?start='+provider} method="post" target="_blank" rel="noopener">
          <button disabled={!data?.providers.includes(provider)}>
            {formatMessage('{0}로 로그인',[titles[provider]])}
            {data&&!data.providers.includes(provider)&&<small>{t('연동 준비 중')}</small>}
          </button>
        </form>)}
      <button className="account-guest" onClick={()=>dialog.current?.close()}>{t(data?.user?'닫기':'게스트로 계속하기')}</button>
      <small>{t('게스트는 AI, 로컬, 친구 초대 대전을 이용할 수 있습니다.')}</small>
      <a href={privacyUrls[locale==='ko'?'ko':'en']} target="_blank" rel="noopener noreferrer">{t('개인정보 처리 안내')}</a>
    </dialog>
  </Context.Provider>;
}

export function AccountButton(){
  const {user,login,logout}=useAccount();
  useLocale();
  return <button className="account-button" onClick={user?logout:login}>
    {user?<LogOut size={18}/>:<UserRound size={18}/>}
    {user?<><span>{user.name}</span> · {t('로그아웃')}</>:t('로그인')}
  </button>;
}
export function AccountLabel(){
  const {user}=useAccount();
  return <>{user?titles[user.provider]+' · #'+user.tag:t('게스트')}</>;
}
