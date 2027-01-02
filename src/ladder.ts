export const rankPoints = {win:25, loss:-20, draw:0} as const;
export type Rating = {points:number; win:number; draw:number; loss:number};
export type Standing = Rating & {photo?:string; name?:string; tag:string; position:number|null};
export type Ladder = {me:Standing; top:Standing[]; total:number};
