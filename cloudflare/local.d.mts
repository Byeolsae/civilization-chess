import type { RoomStore } from '../server/rooms';
export function localPvp():{
  store:RoomStore;
  queue:(player:string|undefined,token:string,action:string,now:number,options:{region?:unknown;expand?:unknown})=>Promise<unknown>;
  close:()=>void;
};
