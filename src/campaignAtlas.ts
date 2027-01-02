import { civilizations, type Civilization } from './civilizations';
import { civilizationEras } from './civilizationFilters';

export const ages = ['고대', '중세', '근세·근대', '현대'] as const;
export type Age = typeof ages[number];
export type Site = {id:string; name:string; civ?:Civilization; lon:number; lat:number};

// Representative centres for gameplay. These are neither political borders
// nor claims that every settlement in an era existed at the same time.
const anchors:Record<Civilization,[number,number]>={
  'dai-viet':[105.85,21], khmer:[103.87,13.4], siam:[100.56,14.35], majapahit:[112.38,-7.55],
  maurya:[85.15,25.6],chola:[79.14,10.8],mughal:[78.02,27.18],'nepal-kingdom':[85.32,27.71],
  'ancient-persia':[52.9,29.94],sumer:[45.64,31.32],assyria:[43.15,36.36],abbasid:[44.37,33.31],
  ottoman:[28.98,41.01],macedon:[22.52,40.76],venice:[12.34,45.44],byzantium:[28.98,41.01],
  carthage:[10.32,36.85],phoenicia:[35.2,33.27],celts:[14.2,48.2],huns:[20.2,46.6],scythia:[34,48],
  aksum:[38.72,14.13],'ethiopian-empire':[37.47,12.6],mali:[-8.3,11.38],songhai:[-.04,16.27],
  morocco:[-5,34],kongo:[14.24,-6.27],buganda:[32.58,.31],kush:[33.75,16.94],normans:[1.1,49.44],
  'british-empire':[-.12,51.51],'french-empire':[2.35,48.86],'spanish-empire':[-3.7,40.42],
  'portugal-kingdom':[-9.14,38.72],'dutch-republic':[4.3,52.08],'poland-kingdom':[19.94,50.06],
  'hungary-kingdom':[19.04,47.5],'holy-roman-empire':[8.68,50.11],austria:[16.37,48.21],
  'georgia-kingdom':[44.8,41.72],'bulgarian-empire':[25.64,43.08],vikings:[10.99,55.6],
  'sweden-kingdom':[18.07,59.33],'scotland-kingdom':[-3.19,55.95],'iceland-commonwealth':[-21.13,64.26],
  'brazil-empire':[-43.17,-22.91],'gran-colombia':[-74.07,4.71],iroquois:[-76.15,42.96],
  shoshone:[-113,43],mississippian:[-90.06,38.65],mapuche:[-72.6,-38.7],'hawaii-polynesia':[-157.86,21.31],
  'tonga-empire':[-175.11,-21.18],maori:[175,-38],'pirate-republic':[-77.35,25.05],
  ming:[118.8,32.06],greece:[23.73,37.98],rome:[12.49,41.89],egypt:[31.25,29.85],
  tang:[108.94,34.34],song:[114.31,34.8],han:[108.85,34.38],qing:[116.39,39.91],qin:[108.7,34.33],
  korea:[126.98,37.58],goryeo:[126.55,37.97],goguryeo:[126.19,41.12],baekje:[126.91,36.28],
  silla:[129.22,35.86],heian:[135.77,35.01],edo:[139.75,35.68],meiji:[139.76,35.68],sengoku:[136.14,35.15],
  wei:[112.45,34.62],shu:[104.07,30.67],wu:[118.8,32.06],gojoseon:[125.75,39.03],kamakura:[139.55,35.32],
  'mongol-empire':[102.84,47.2],yuan:[116.4,39.95],'russian-empire':[30.32,59.94],prussia:[13.4,52.52],
  inca:[-71.97,-13.52],aztec:[-99.13,19.43],maya:[-89.62,17.22],gaul:[4.5,47.53],babylon:[44.42,32.54],
};

// Map-only locations until the modern campaign roster is defined.
const modern:[string,number,number][]=[
  ['대한민국',126.98,37.56],['일본',139.69,35.68],['중국',116.4,39.9],['인도',77.21,28.61],
  ['이집트',31.24,30.04],['영국',-.12,51.51],['프랑스',2.35,48.86],['독일',13.4,52.52],
  ['미국',-77.04,38.9],['캐나다',-75.7,45.42],['브라질',-47.88,-15.79],['호주',149.13,-35.28],
  ['멕시코',-99.13,19.43],['남아프리카공화국',28.19,-25.75],['튀르키예',32.86,39.93],['러시아',37.62,55.75],
  ['이탈리아',12.49,41.89],['인도네시아',106.83,-6.17],['나이지리아',7.49,9.06],['아르헨티나',-58.38,-34.6],
];
export function sitesFor(age:Age):Site[]{
  if(age==='현대')return modern.map(([name,lon,lat])=>({id:'modern-'+name,name,lon,lat}));
  return civilizations.filter(c=>{
    const periods=civilizationEras[c.id];
    return age==='근세·근대' ? periods.includes('근세') || periods.includes('근대') : periods.includes(age);
  }).map(({id,name})=>{
    const [lon,lat]=anchors[id];
    return {id,name,civ:id,lon,lat};
  });
}
export type Camera={lon:number;lat:number;zoom:number};
export const overview:Camera={lon:0,lat:14,zoom:1};
export const scale=(cam:Camera)=>cam.zoom*6.8;
export function bound(cam:Camera):Camera{
  const zoom=Math.max(1,Math.min(16,cam.zoom));
  const dx=Math.max(0,180-100/zoom),dy=Math.max(0,90-52/zoom);
  return {zoom,lon:zoom===1?0:Math.min(dx,Math.max(-dx,cam.lon)),lat:zoom===1?14:Math.min(dy,Math.max(-dy,cam.lat))};
}
export function project(site:Pick<Site,'lon'|'lat'>,cam:Camera){
  return {x:1280+(site.lon-cam.lon)*scale(cam),y:735-(site.lat-cam.lat)*scale(cam)};
}
export function groupsFor(sites:Site[],cam:Camera,selected?:Site){
  const groups:{x:number;y:number;sites:Site[]}[]=[];
  const priority=(s:Site)=>s.id===selected?.id?0:['greece','egypt','rome','korea','aztec','han','goryeo','ming'].includes(s.id)?1:2;
  for(const s of [...sites].sort((a,b)=>priority(a)-priority(b))){
    const {x,y}=project(s,cam);
    if(x<0||x>2560||y<90||y>1420)continue;
    const near=groups.find(g=>Math.abs(g.x-x)<112&&Math.abs(g.y-y)<99);
    if(near)near.sites.push(s);
    else groups.push({x,y,sites:[s]});
  }
  return groups;
}
