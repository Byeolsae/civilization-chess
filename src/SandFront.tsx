import { memo, useId } from 'react';

// Each strip meets its own leading edge after travelling one board width.
export const SandFront = memo(function SandFront(){
  const id = useId();
  return <svg className="sand-front" viewBox="0 0 800 440" preserveAspectRatio="none">
    <defs>
      <linearGradient id={id+'-haze'} x2="0" y2="1">
        <stop stopColor="#75422b"/><stop offset=".43" stopColor="#c08140"/>
        <stop offset=".82" stopColor="#edb65f"/><stop offset="1" stopColor="#ffe7a4"/>
      </linearGradient>
      <g id={id+'-cloud'}>
        <path fill="#f3bd6a" d="M0 204C70 206 103 173 112 158Q130 136 160 145C200 86 264 115 275 125Q330 122 389 158T545 169Q588 119 639 120Q723 121 746 181Q758 202 800 204V440H0Z"/>
        <path fill="#c37d3c" d="M0 228C94 228 121 155 219 159C310 163 378 252 524 204S729 228 800 228V440H0Z"/>
        <path fill="#ffda88" d="M0 299C90 299 126 237 218 243Q239 212 285 219Q310 169 373 182C449 191 458 239 539 254C674 279 699 299 800 299V440H0Z"/>
        <path fill="#ab6732" d="M0 341C87 341 202 294 310 308C556 341 539 241 675 284C723 299 745 341 800 341V440H0Z"/>
      </g>
      <g id={id+'-gust'} fill="#ffe5a0">
        <path d="M0 0C124 9 234 -75 285 -35C314 -11 269 17 251 -7Q245 -22 264 -23Q253 -16 260 -10C279 2 296 -22 275 -32C229 -55 115 20 0 0Z"/>
        <path d="M84 9C150 7 211 -28 240 -19C202 -19 142 20 84 9Z"/>
        <path d="M167 -44Q245 -87 286 -53Q245 -77 167 -44Z"/>
      </g>
      <g id={id+'-stream'}>
        <use href={'#'+id+'-gust'} transform="translate(43 118) scale(.8)"/>
        <use href={'#'+id+'-gust'} transform="translate(448 244) scale(1.05)"/>
        <use href={'#'+id+'-gust'} transform="translate(122 360) scale(.64)"/>
        <path fill="#fff1bc" d="M356 107Q467 102 624 52Q505 105 356 107ZM73 246Q227 186 373 188Q263 194 73 246ZM441 387Q556 346 719 324Q608 346 441 387Z"/>
      </g>
      <g id={id+'-grit'}>
        {Array.from({length:105},(_,i)=>{
          const x = 16+(i*137+i*i*29)%768, y = 6+(i*89+i*i*7)%415;
          return <ellipse key={i} cx={x} cy={y} rx={i%8===0?12:1+i%4} ry={.8+i%3*.38}
            fill={i%3?'#fff1c7':'#794320'} transform={`rotate(-9 ${x} ${y})`}/>;
        })}
      </g>
    </defs>
    <rect width="800" height="440" fill={`url(#${id}-haze)`}/>
    {['cloud','stream','grit'].map(layer=>
      <g key={layer} className={'sand-'+layer}>
        <use href={'#'+id+'-'+layer} x="-800"/>
        <use href={'#'+id+'-'+layer}/>
      </g>)}
  </svg>;
});
