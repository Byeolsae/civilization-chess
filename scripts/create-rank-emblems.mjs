import {writeFileSync,mkdirSync} from 'node:fs';

// Highlight, brushed face, bevel, and inlay.
const palettes = [
  'd2cfcb 928f8f 56565b b6b1af',
  'ffcf9f c38962 84513c dd9e6d',
  'f3f8ff bfcada 73849b e0e7f2',
  'fff0b8 e3b562 957039 f2ce81',
  'defbfd 87c7ce 487888 c8f4ec',
  'b9ffe1 52ba94 23665d 9ce2b3',
  'e1f4ff 85b9fb 4064a8 cceaff',
  'ebe2ff ab93dd 644d9e cbbbfe',
  'ffd7c6 db6059 842c3b ff9b76',
  'fff4ce eac483 9b712f e6f3f7',
];

function emblem(i) {
  const [light,face,bevel,accent]=palettes[i].split(' ').map(value=>'#'+value);
  const gold='#eaca8c', ivory='#f3ead4';
  const path=(d,fill=face)=>`<path fill="${fill}" d="${d}"/>`;
  const mirror=content=>`${content}\n<g transform="translate(240 0) scale(-1 1)">${content}</g>`;
  const half=(shape,facet,edge,trim=false)=>path(shape,trim?gold:face)
    +(facet?path(facet,trim?'#a57d45':bevel):'')
    +(edge?path(edge,trim?ivory:light):'');
  // Open contours. The helm and the rook share the same central axis.
  const sides=[
    'M66 60 79 72V108L101 131 66 114Z',
    'M57 49 78 64V109L105 137 63 114Z',
    'M49 40 77 63V108L50 87Z M54 100 108 143 66 126Z',
    'M42 35 77 60V104L57 89Z M52 95 109 145 70 127Z',
    'M35 42 74 57 77 99 53 81Z M51 89 106 140 71 126Z',
    'M33 31 73 58 76 101 54 84Z M51 88 109 144 70 127Z',
    'M26 40 75 55 75 95 50 77Z M47 84 110 144 66 122Z',
    'M14 39 73 58 74 93 47 76Z M40 79 110 145 61 119Z',
    'M9 33 73 56 74 92 44 74Z M35 77 109 145 60 119Z',
    'M4 28 72 55 74 89 40 70Z M30 73 109 143 53 113Z'
  ];
  let flank=path(sides[i]);
  if(i<2){
    flank+=path(i?'M57 49 78 64 78 74Z':'M66 60 79 72 79 82Z',light);
    flank+=path(i?'M63 114 78 109 105 137Z':'M66 114 79 108 101 131Z',bevel);
  }else{
    const [x,y]=[[49,40],[42,35],[35,42],[33,31],[26,40],[14,39],[9,33],[4,28]][i-2];
    flank+=path(`M${x} ${y} 74 ${i===2?64:58} 74 68Z`,light);
    if(i>2)flank+=path(`M${x} ${y} ${i>=7?46:54} ${i>=7?74:81} 74 ${i>=7?91:96}Z`,bevel);
  }
  if(i>=4&&i<6)flank+=path('M61 22 92 44 78 51 71 47Z',accent);
  if(i===6)flank+=path('M52 22 91 40 77 48Z M29 89 51 115 38 108Z',accent);
  if(i===7)flank+=path('M38 20 89 41 74 50Z M20 72 49 108 28 93Z M73 136 101 147 84 146Z',gold);
  if(i===8)flank+=path('M36 17 89 42 74 48Z M12 67 46 109 26 96Z M63 133 102 149 76 147Z',gold)
    +path('M65 7 85 25 77 24Z',light);
  if(i===9)flank+=path('M23 15 89 41 73 47Z M7 57 43 106 21 91Z M52 124 102 148 72 145Z',ivory)
    +path('M53 4 88 25 74 22Z M22 105 50 125 35 119Z',gold);
  // A cutout visor with a narrow bridge, cheek plates and a sharpened lower chevron.
  const helm=half('M120 45 84 62 84 76 112 86 115 108 120 114Z',
    'M84 76 112 86 115 108 120 114 120 81Z','M84 62 120 45 120 51Z')
    +half('M84 86 104 94 105 123 84 105Z','M84 86 96 104 105 123 84 105Z','M84 86 104 94 104 99Z');
  const tower=half('M120 54H113V67H101V54H85V80L96 89 91 108 120 128Z',
    'M85 80 120 85 120 94 96 89Z M91 108 120 116 120 128Z','M85 54H101V58H85Z M113 54H120V58H113Z');
  let core=i===0?tower:helm;
  if(i===0)core+=path('M120 96Q112 96 112 104V115L120 118Z','#171e26');
  if(i===1)core+=path('M92 51 84 32 113 41Z',accent);
  if(i>=2)core+=half('M120 126 111 118 111 132 120 141Z',null,null,i>=7);
  if(i===2)core+=path('M120 21 93 36 96 48 120 37Z',accent);
  if(i===3)core+=path('M120 16 109 35 87 24 93 49 120 37Z',light);
  if(i===4)core+=path('M120 9 97 29 99 46 120 36Z',light)+path('M120 9 97 29 120 26Z',bevel);
  if(i>=5&&i<=7)core+=half('M120 8 103 43 120 35Z','M120 8 103 43 120 23Z',null,i>=7)
    +path('M101 27 86 17 95 43Z',i>=7?gold:accent);
  if(i===8)core+=half('M120 6 109 29 88 12 99 45 120 35Z','M88 12 99 45 109 29Z','M120 6 109 29 120 35Z',true);
  if(i===9)core+=path('M120 2H115V11H106V19H115V28L88 8 100 44 120 35Z',ivory)
    +path('M88 8 100 44 105 29Z',gold);
  if(i>=7)core+=path('M120 165 98 150 120 156Z',gold);
  if(i===9)core+=path('M120 56 113 68 120 74Z',ivory);
  const hiColor=i===0?light:accent;
  const scale=[1.28,1.14,1.08,1.05,1,1,1,1,1,1][i];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
<g transform="translate(120 90) scale(${scale}) translate(-120 -90)">
${mirror(flank)}
${core}
<g transform="translate(240 0) scale(-1 1)">${core.replaceAll(light,hiColor).replaceAll(face,accent).replaceAll(bevel,face)}</g>
</g>
</svg>\n`;
}

const dir='public/ranks';
mkdirSync(dir,{recursive:true});
palettes.forEach((_,i)=>writeFileSync(dir+'/'+i+'.svg',emblem(i)));
