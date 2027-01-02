import { mkdirSync, writeFileSync } from 'node:fs';

// Each die is drawn from the top centre to the bottom centre, on its right side.
// Keep the notches wide enough to survive at the 32px player-name size.
const metals = [
  'f1ebe2 a6a19e 534f52',
  'ffdfaf e59061 813f30',
  'ffffff c9dbf2 63728d',
  'fffbcf ffce54 a75c13',
  'f1ffff 90ebe7 33778b',
  'cdffed 3ee6a1 096455',
  'f6ffff 85c5ff 354fc0',
  'fff4ff c699ff 6235ac',
  'ffebce ff7360 971d3c',
  'ffffff d0edff 6387aa',
];

// Grow a single cut stone. Each pair of blades stays in the silhouette
// when the next pair opens above it.
const dies = [
  [[0,-24],[41,-24],[45,-14],[34,15],[0,38]],
  [[0,-20],[53,-37],[48,7],[0,48]],
  ...Array.from({length:8},(_,step)=>[
    [0,-44-step*5],[36+step,-19-step*2],[32+step,14],[0,48+step*5],
  ]),
];

const wings = [
  [], [],
  [[[46,-12],[64,-23],[58,9],[42,22]]],
  [[[48,-16],[74,-35],[64,9],[28,39],[44,12]]],
  [[[49,-18],[82,-46],[73,8],[23,49],[45,12]]],
  [[[50,-21],[90,-51],[79,-4],[45,21]],[[43,35],[78,10],[65,37],[16,61]]],
  [[[51,-23],[98,-59],[84,-5],[46,24]],[[44,37],[86,9],[70,41],[15,66]],[[36,-52],[59,-65],[48,-40]]],
  [[[52,-25],[106,-64],[92,-20],[50,6]],[[49,19],[91,-7],[80,21],[31,51]],[[29,62],[78,33],[62,56],[13,74]],[[35,-55],[62,-70],[48,-42]]],
  [[[53,-27],[111,-72],[98,-23],[51,6]],[[50,19],[97,-10],[85,23],[32,55]],[[30,66],[84,35],[66,61],[13,79]],[[33,-59],[63,-75],[48,-45]]],
  [[[54,-29],[114,-78],[102,-24],[52,6]],[[51,19],[102,-11],[91,24],[33,58]],[[31,69],[90,36],[72,64],[14,82]],[[32,-62],[64,-80],[48,-47]]],
];

function emblem(i) {
  const polygon = (points, fill, width=0, stroke=fill) =>
    `<polygon points="${points.map(p=>p.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const reflect = points => points.map(([x,y])=>[-x,y]);
  const metal = (name, palette) => {
    const [shine,mid,shadow] = palette.split(' ');
    return `<linearGradient id="${name}" x2="0" y2="1">
      <stop stop-color="#${mid}"/><stop offset=".39" stop-color="#${shine}"/>
      <stop offset=".53" stop-color="#${mid}"/><stop offset="1" stop-color="#${shadow}"/>
    </linearGradient>`;
  };
  function cast(points, finish) {
    return polygon(points,'#101019',10)
      + polygon(points,`url(#${finish})`,3,'#fff9')
      + polygon(points,'none',1.5,'#fff7');
  }
  const half = dies[i];
  const body = [...half,...reflect(half.slice(1,-1)).reverse()];
  const base = i===9?'gold':'steel';
  const blades = wings[i].map((points,row)=>{
    const trim = (i===7 && row===2) || (i===8 && row!==1) || (i===9 && row!==3);
    return cast(points,trim?'gold':'steel')
      + polygon([points[0],points[1],points.at(-1)],'#fff5');
  }).join('');
  const [peak,edge] = half;
  const [shoulder,foot] = half.slice(-2);
  const left = point=>[-point[0],point[1]];
  const facets = polygon([left(edge),peak,edge,[0,i===1?10:-3]],'#fff6')
    + (i<6?'':polygon([edge,[0,-3],foot],'#13236155')
      + polygon([left(edge),[0,-3],foot],'#fff4'));
  const r = 14+(i-4)*2;
  const gem = [[0,-r-7],[r,0],[0,r+11],[-r,0]];
  function cutDiamond() {
    const w=r+7, tip=[0,r+14], table=[r-4,-r-4], corner=[w,-6], ridge=[12,-6];
    const finish=i===9?'ice':i>=7?'gold':'steel';
    return cast([left(table),table,corner,tip,left(corner)],finish)
      + polygon([left(table),table,[0,-6]],'#fff9')
      + polygon([left(corner),left(table),left(ridge)],'#fff')
      + polygon([left(corner),left(ridge),tip],'#fff8')
      + polygon([corner,ridge,tip],'#09153c77')
      + polygon([table,corner,ridge],'#191a463d');
  }
  const inset = (i>0?facets:'') + (i<4?'':i>=6?cutDiamond():cast(gem,'steel')
    + polygon([gem[0],gem[1],gem[2]],'#14172d66')
    + polygon([gem[0],[0,0],gem[3]],'#fffb'));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -90 240 180">
<defs>${metal('steel',metals[i])}${metal('gold',metals[3])}${i===9?metal('ice','ecffff 59dfff 1751bb'):''}</defs>
<g transform="translate(0 ${i===0?-7:i===1?-5:-2})">
${blades}<g transform="scale(-1 1)">${blades}</g>
${cast(body,base)}
${polygon(half,'#16153230')}
${polygon([shoulder,foot,[-shoulder[0],shoulder[1]],[0,foot[1]-19]],'#12142955')}
${inset}
</g></svg>\n`;
}

mkdirSync('public/ranks',{recursive:true});
metals.forEach((_,i)=>writeFileSync(`public/ranks/${i}.svg`,emblem(i)));
writeFileSync('public/ranks/top100.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -90 240 180">
<defs>
  <linearGradient id="ice" x2="0" y2="1">
    <stop stop-color="#6ecaff"/><stop offset=".4" stop-color="#f6ffff"/>
    <stop offset=".58" stop-color="#8eeaff"/><stop offset="1" stop-color="#3758dd"/>
  </linearGradient>
  <g id="blade">
    <path d="M37 -19 78 -62 111 -62 76 -19Z M38 21 75 20 57 47 16 70Z" fill="url(#ice)" stroke="#0c1426" stroke-width="7"/>
    <path d="M45 -23 80 -58 94 -58Z M43 25 68 24 28 59Z" fill="#fff" opacity=".65"/>
  </g>
</defs>
<use href="#blade"/><use href="#blade" transform="scale(-1 1)"/>
<path d="M0 -84 26 -18 98 0 26 18 0 84 -26 18 -98 0 -26 -18Z" fill="url(#ice)" stroke="#0c1426" stroke-width="8" stroke-linejoin="round"/>
<path d="M0 -74V0L24 -15 83 0H0L-24 15 -83 0H0V74L24 15 0 0 -24 -15Z" fill="#2438a1" opacity=".45"/>
<path d="M0 -34 22 0 0 34 -22 0Z" fill="#fff5c3" stroke="#101629" stroke-width="8"/>
<path d="M0 -27 17 0 0 27 -17 0Z" fill="#ffca55"/><path d="M0 -27V0H-17Z" fill="white"/><path d="M0 27V0H17Z" fill="#b46b22"/>
</svg>\n`);
