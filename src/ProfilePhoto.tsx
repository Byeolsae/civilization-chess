import { useRef, useState } from 'react';
import { Camera, UserRound } from 'lucide-react';
import { translateUi as t } from './i18n';
import {publishPhoto} from './rankClient';
import {api} from './onlineEndpoint';

const key = 'civilization-chess.profile-photo.v1';
const sharedKey = key+'.shared';

export function PublicPhoto({photo}:{photo?:string}) {
  const [broken,setBroken]=useState('');
  if(!photo||broken===photo)return null;
  return <img className="public-photo" alt="" loading="lazy" src={api+'?photo='+encodeURIComponent(photo)}
    onError={()=>setBroken(photo)}/>;
}

async function publicThumbnail(url:string) {
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error();
  ctx.fillStyle='#101b29';
  ctx.fillRect(0,0,96,96);
  ctx.drawImage(image,0,0,96,96);
  for(const quality of [.84,.65,.45]){
    const data=canvas.toDataURL('image/webp',quality);
    if(data.startsWith('data:image/webp;base64,')&&data.length<=11023)return data.split(',')[1];
  }
  throw Error();
}

function readPhoto() {
  try {
    const url = localStorage.getItem(key);
    return url && /^data:image\/(webp|png);base64,/.test(url) ? url : '';
  } catch { return ''; }
}

async function thumbnail(file: File) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error();
    const side = Math.min(image.width,image.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,256,256);
    return canvas.toDataURL('image/webp',0.88);
  } finally { image.close(); }
}

export default function ProfilePhoto({editable=false}:{editable?:boolean}) {
  const [photo,setPhoto] = useState(readPhoto);
  const [shared,setShared] = useState(()=>{
    try {return localStorage.getItem(sharedKey)==='1';} catch {return false;}
  });
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function change(file:File|string|null) {
    setBusy(true);
    setFailed(false);
    try {
      const next = typeof file==='string'?file:file ? await thumbnail(file) : '';
      if(next || shared)await publishPhoto(next?await publicThumbnail(next):null);
      setShared(!!next);
      setPhoto(next);
      if (next) {
        localStorage.setItem(key,next);
        localStorage.setItem(sharedKey,'1');
      } else {
        localStorage.removeItem(key);
        localStorage.removeItem(sharedKey);
      }
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  const portrait = photo ? <img className="profile-photo" src={photo} alt=""/> : <UserRound size={editable?64:17}/>;
  if (!editable) return portrait;
  return <div className="photo-editor">
    <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (file) void change(file);
    }}/>
    <button type="button" disabled={busy} onClick={()=>input.current?.click()}>
      <span className="profile-avatar">{portrait}<i><Camera aria-hidden/></i></span>
      {t('사진 변경')}
    </button>
    {photo && !shared && <button type="button" disabled={busy} onClick={()=>void change(photo)}>{t('사진 공개')}</button>}
    {(photo||shared) && <button type="button" disabled={busy} onClick={()=>void change(null)}>{t('기본 사진으로 복원')}</button>}
    <small>{t('새로 선택하거나 공개한 사진은 글로벌 랭킹과 온라인 대전에 표시됩니다.')}</small>
    {failed && <p role="alert">{t('사진을 저장하지 못했어요. 이미지 형식과 연결 상태를 확인해 주세요.')}</p>}
  </div>;
}
