import type {Rules} from './matchRules.js';
import type { Color } from 'chess.js';
import type { AbilityAction, AbilitySave, PassivePlacement } from './AbilityGame.js';
export type RematchMode = 'civilizations' | 'loadouts';
export type RematchRequest = {color:Color; mode:RematchMode};
export type RoomCommand = {kind:'leave'} | {kind:'draw'} | {kind:'draw-answer'; accept:boolean} | {kind:'ban';choice:string} | {kind:'rematch'; mode:RematchMode} | {kind:'rematch-answer'; accept:boolean} | {kind:'color'; rules?:Rules; color:Color} | { kind:'pick'; choice:string } | {kind:'place'; placement:PassivePlacement} | {kind:'action'; action:AbilityAction} | {kind:'answer'; answer:number|null} | {kind:'resign'};
export type OnlinePlayer = {photo?:string;name?:string;tag:string;points:number};
export type RoomView = { closedBy?:Color; disconnected?:Partial<Record<Color,number>>; draftUntil?:number; forfeited?:Color;  profiles?:Partial<Record<Color,OnlinePlayer>>; region?:import('./regions.js').Region; automatched?:boolean; ranked?:boolean; rankChanges?: Record<Color,number>; rules?:Rules; bans?:string[]; drawOffer?:Color|null; id:string; revision:number; round?:number; rematch?:RematchRequest|null; joined:boolean; colorsChosen:boolean; hostColor:Color; picks:string[]; variant:AbilitySave|null; resigned:Color|null; expiresAt:number; serverTime:number; quiz:null|{color:Color; question:string; expiresAt:number}; };
export type RoomSession = {id:string; token:string; color:Color};
