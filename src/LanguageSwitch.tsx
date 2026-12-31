import { languages, setLocale, useLocale, type Locale } from './i18n';
import './languageSwitch.css';

const label = {ko:'언어 선택', en:'Choose language', de:'Sprache wählen', ja:'言語を選択'};
export default function LanguageSwitch() {
  const locale = useLocale();
  return <div className="language-switch" role="group" aria-label={label[locale]}>
    {(Object.keys(languages) as Locale[]).map(id =>
      <button key={id} type="button" lang={id} aria-pressed={locale===id}
        onClick={()=>setLocale(id)}>{languages[id]}</button>)}
  </div>;
}
