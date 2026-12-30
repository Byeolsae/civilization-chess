import { useEffect, useId, useState } from 'react';

// Sample the long seams as well as the hem so the trim follows the fabric.
function seam(...vertices: number[]) {
  const points = [vertices.slice(0, 2)];
  for (let i = 2; i < vertices.length; i += 2) {
    const x = vertices[i-2], y = vertices[i-1];
    const dx = vertices[i]-x, dy = vertices[i+1]-y;
    const steps = Math.ceil(Math.hypot(dx, dy) / 32);
    for (let j = 1; j <= steps; j++) points.push([x + dx*j/steps, y + dy*j/steps]);
  }
  return points;
}

const outline = seam(1,0, 1,1010, 240,1156, 479,1010, 479,0);
const trim = [
  seam(15,0, 15,1001, 240,1138, 465,1001, 465,0),
  seam(25,0, 25,995, 240,1126, 455,995, 455,0),
  seam(25,89, 240,180, 455,89), seam(25,107, 240,198, 455,107),
  seam(240,1017, 258,1051, 240,1085, 222,1051, 240,1017),
];
const ornaments = [
  seam(25,107, 240,198, 455,107, 240,211, 25,107),
  seam(240,205, 252,228, 240,251, 228,228),
  seam(25,995, 25,910, 39,987, 142,1053, 25,995),
  seam(455,995, 455,910, 441,987, 338,1053, 455,995),
  seam(240,1126, 166,1081, 240,1109, 314,1081),
  seam(240,1034, 249,1051, 240,1068, 231,1051),
];

function clothPath(lines: number[][][], phase: number) {
  return lines.map(line => 'M' + line.map(([x,y]) => {
    const depth = y / 1160;
    const wave = phase - depth * 6 + x / 110;
    const sway = depth * (21 * Math.sin(phase - depth * 5) + 8 * Math.sin(wave * 2));
    const lift = depth * depth * (13 * Math.cos(wave) + 7 * Math.sin(wave * 2));
    return (x+sway).toFixed(1) + ' ' + (y+lift).toFixed(1);
  }).join('L')).join('');
}

// SVG interpolates the precomputed poses without re-rendering the game.
function poses(lines: number[][][]) {
  const frames = Array.from({length:32}, (_,i) => clothPath(lines, i*Math.PI/16));
  return {d:lines.map(line => 'M'+line.map(point=>point.join(' ')).join('L')).join(''), values:[...frames,frames[0]].join(';')};
}
const fabric = poses([outline]), borders = poses(trim), motifs = poses(ornaments);

export default function VictoryStandard({right}: {right:boolean}) {
  const id = useId();
  const [moving,setMoving] = useState(false);
  useEffect(()=>{
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setMoving(!motion.matches);
    sync();
    motion.addEventListener('change',sync);
    return () => motion.removeEventListener('change',sync);
  },[]);
  const timing = {dur:'4s',begin:right?'-1.3s':'0s',repeatCount:'indefinite'};
  return <svg className="victory-standard" viewBox="0 0 480 1160" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="240" y1="0" y2="12" spreadMethod="repeat">
        <stop stopColor="#000" stopOpacity=".05"/>
        <stop offset=".23" stopColor="#000" stopOpacity=".26"/>
        <stop offset=".62" stopColor="#fff" stopOpacity=".11"/>
        <stop offset="1" stopColor="#000" stopOpacity=".05"/>
        {moving && <animateTransform attributeName="gradientTransform" type="skewX" values="0;2;0;-2;0" calcMode="spline" keySplines=".33 .52 .66 1;.33 0 .66 .48;.33 .52 .66 1;.33 0 .66 .48" {...timing}/>}
      </linearGradient>
      <path id={id+'-cloth'} d={fabric.d}>
        {moving && <animate attributeName="d" values={fabric.values} {...timing}/>}
      </path>
    </defs>
    <use href={'#'+id+'-cloth'} fill="var(--cloth)" stroke="currentColor" strokeWidth="3"/>
    <use href={'#'+id+'-cloth'} fill={'url(#'+id+')'}/>
    <path d={borders.d} fill="none" stroke="currentColor" strokeOpacity=".7" strokeWidth="2">
      {moving && <animate attributeName="d" values={borders.values} {...timing}/>}
    </path>
    <path d={motifs.d} fill="currentColor">
      {moving && <animate attributeName="d" values={motifs.values} {...timing}/>}
    </path>
  </svg>;
}
