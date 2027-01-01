import type { RoomStore } from '../server/rooms';
import type { IncomingMessage,ServerResponse } from 'node:http';
export function localPvp(config?:Record<string,string>):{
  auth:(req:IncomingMessage,res:ServerResponse)=>Promise<void>;
  resolve:(req:IncomingMessage)=>Promise<string|undefined>;
  store:RoomStore;
  queue:(player:string|undefined,token:string,action:string,now:number,options:{region?:unknown;expand?:unknown})=>Promise<unknown>;
  close:()=>void;
};
