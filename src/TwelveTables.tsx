import { Swords, ChevronsUp, Users } from 'lucide-react';
import { romanLaws, type RomanLaw } from './romanLaws';
import { translateUi } from './i18n';
import './twelveTables.css';

const symbols = { 'military-code': Swords, 'march-law': ChevronsUp, 'conscription-law': Users };
export const numerals = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];

export function LawSymbol({law, size=26}:{law:RomanLaw; size?:number}) {
  const Icon = symbols[law];
  return <Icon size={size} strokeWidth={1.8}/>;
}

export function TwelveTables({law}:{law?:RomanLaw}) {
  const index = romanLaws.findIndex(item => item.id === law);
  const title = translateUi(romanLaws[index]?.name ?? '12표법');
  return <g transform="translate(400 400)" textAnchor="middle" fill="#ffdf94">
    <g className="law-rite">
      {numerals.map((n,i)=>{
        const col = i%6;
        const distance = Math.abs(col-2.5);
        const chosen = i === index;
        return <g key={n} transform={`translate(${(col<3?-1:1)*(90+distance*56)} ${i<6?-41:41})`}>
          <g className="law-leaf" style={{animationDelay:(distance*75+(i<6?0:55))+'ms'}}>
            <path d="M-25 -29L-18 -36H18L25 -29V35H-25Z" fill={chosen?'#ae2632':'#331c21'} stroke={chosen?'#fff5b0':'#c69752'} strokeWidth={chosen?4:2}/>
            <text y="-5" fontFamily="Georgia,serif" fontSize={n.length>3?16:20} fontWeight="bold">{n}</text>
            <path d="M-15 6H15M-15 13H15M-15 20H6" stroke="currentColor" color="#dcb477" strokeWidth="2"/>
          </g>
        </g>;
      })}
      <g className="law-stamp">
        <path d="M-86 -85L-65 -106H65L86 -85V91L68 109H-68L-86 91Z" fill="#37171c" stroke="#996128" strokeWidth="5"/>
        <path d="M-85 -91L-65 -111H65L85 -91V84L67 102H-67L-85 84Z" fill="#791d2a" stroke="#ffdf94" strokeWidth="4"/>
        <path d="M-76 -87L-61 -102H61L76 -87V80L63 93H-63L-76 80Z" fill="#501724" stroke="#cf9957" strokeWidth="2"/>
        <text y="-68" fontFamily="Georgia,serif" fontWeight="bold" fontSize="27">{numerals[index]}</text>
        <path d="M-56 -77H-29M29 -77H56M-57 37H57" stroke="#e9b869" strokeWidth="2"/>
        <g className="law-inscription">
          {[-1,1].map(side=><g key={side} transform={`translate(0 -20) scale(${side} 1)`}>
            <path d="M2 46Q56 38 47 -18" stroke="#edbf6d" strokeWidth="2" fill="none"/>
            {[0,1,2,3,4].map(k=><path key={k} transform={`rotate(${k*18-19})`} d="M47 0Q41 -13 48 -20Q53 -9 47 0M47 1Q50 -11 61 -12Q59 -1 47 1" fill="#ffda83"/>)}
          </g>)}
          {law&&<g transform="translate(-28 -49)" color="#fff4c2"><LawSymbol law={law} size={56}/></g>}
          <text y="75" fontSize={Math.min(30,214/title.length)} fontWeight="800" fill="#fff1ce">{title}</text>
        </g>
        <path className="law-glint" d="M-85 -91L-65 -111H65L85 -91V84L67 102H-67L-85 84Z" fill="#fff7c5"/>
      </g>
    </g>
  </g>;
}
