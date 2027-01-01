export const regions=['east','sea','na','sa','eu','oc','mea'] as const;
export type Region=typeof regions[number];
export type RegionChoice=Region|'auto';
export function isRegion(value:unknown):value is Region {
  return regions.some(region=>region===value);
}

// Coarse matchmaking groups only. Never persist country or coordinates.
export function detectRegion(cf?:{country?:string;continent?:string}):Region {
  const country=cf?.country??'';
  if(['KR','JP','CN','TW','HK','MO','MN','KP'].includes(country))return 'east';
  if(['AE','BH','CY','IQ','IR','IL','JO','KW','LB','OM','PS','QA','SA','SY','TR','YE'].includes(country))return 'mea';
  switch(cf?.continent){
    case 'AS':return 'sea';
    case 'NA':return 'na';
    case 'SA':return 'sa';
    case 'EU':return 'eu';
    case 'OC':return 'oc';
    case 'AF':return 'mea';
    default:return 'east';
  }
}

export const hints:Record<Region,string>={
  east:'apac-ne',sea:'apac-se',na:'enam',sa:'sam',eu:'weur',oc:'oc',mea:'me'
};

// Symmetric search windows: local, neighbors, extended, worldwide.
const neighbors=[['east','sea'],['sea','oc'],['na','sa'],['eu','mea']];
const extended=[['east','oc'],['east','na'],['na','eu'],['sa','eu'],['sea','mea'],['sa','mea']];
export function delay(a:Region,b:Region) {
  if(a===b)return 0;
  const connects=(pair:string[])=>pair.includes(a)&&pair.includes(b);
  return neighbors.some(connects)?30000:extended.some(connects)?60000:90000;
}
export function searchStage(elapsed:number,expand:boolean) {
  return expand?Math.min(3,Math.floor(elapsed/30000)):0;
}
