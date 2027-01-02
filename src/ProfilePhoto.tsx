import { useRef, useState } from 'react';
import { Camera, UserRound } from 'lucide-react';
import { translateUi as t } from './i18n';

const key = 'civilization-chess.profile-photo.v1';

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
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function change(file?:File) {
    setBusy(true);
    setFailed(false);
    try {
      const next = file ? await thumbnail(file) : '';
      if (next) localStorage.setItem(key,next);
      else localStorage.removeItem(key);
      setPhoto(next);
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
    {photo && <button type="button" disabled={busy} onClick={()=>void change()}>{t('기본 사진으로 복원')}</button>}
    {failed && <p role="alert">{t('사진을 저장하지 못했어요. JPG, PNG, WebP 파일과 브라우저 저장 공간을 확인해 주세요.')}</p>}
  </div>;
}
