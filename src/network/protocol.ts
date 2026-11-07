import type {CatchRecord,Phase} from '../core/fishing';
export const VERSION=1;
export const viewpoints={lake:{x:18,z:-60,yaw:0},village:{x:-8,z:10,yaw:Math.PI},street:{x:36,z:-113,yaw:Math.PI*.5},resort:{x:-6,z:-62,yaw:Math.PI}};
export const normalizeName=(name:string)=>name.replace(/\s+/gu,' ').trim();
export type Point={x:number;z:number};
export type FishState={phase:Phase;startedAt:number;landedAt:number;waitMs:number;target:Point;result:CatchRecord|null};
export type Player=Point&{id:string;name:string;color:string;angle:number;connected:boolean;fish:FishState;emote:'greet'|'show'|null;emoteAt:number;reward:string|null};
type Envelope={v:1;eventId:string};
export type Command=Envelope&(
 {type:'join';token:string;name:string;lake?:string}|
 {type:'move';x:number;z:number;angle:number}|
 {type:'travel';view:keyof typeof viewpoints}|
 {type:'cast';target:Point}|
 {type:'cancel'|'reset'|'greet'|'ping'}|
 {type:'show';reward:string}|
 {type:'ack';catchId:string});
export type Mythic={eventId:string;playerId:string;name:string;target:Point;record:CatchRecord;at:number};
export type ServerEvent=Envelope&(
 {type:'welcome';self:string;lake:string;players:Player[];now:number;mythics:Mythic[]}|
 {type:'snapshot';players:Player[];now:number}|
 {type:'catch';playerId:string;record:CatchRecord}|
 {type:'mythic';effect:Mythic}|
 {type:'error';code:'full'|'invalid'|'move';message:string;position?:Point});
export function parseCommand(raw:string):Command|null{
 try{const c=JSON.parse(raw);if(c?.v!==1||typeof c.eventId!=='string'||c.eventId.length>100)return null;
 const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(n);
 switch(c.type){
 case 'join':return typeof c.token==='string'&&/^[\w-]{16,100}$/.test(c.token)&&typeof c.name==='string'&&[...normalizeName(c.name)].length>=2&&[...normalizeName(c.name)].length<=12&&(c.lake===undefined||typeof c.lake==='string'&&/^\d{1,8}$/.test(c.lake))?c:null;
 case 'move':return finite(c.x)&&finite(c.z)&&finite(c.angle)?c:null;
 case 'cast':return c.target&&finite(c.target.x)&&finite(c.target.z)?c:null;
 case 'travel':return Object.hasOwn(viewpoints,c.view)?c:null;
 case 'show':return typeof c.reward==='string'&&c.reward.length<100?c:null;
 case 'ack':return typeof c.catchId==='string'&&c.catchId.length<200?c:null;
 case 'cancel':case 'reset':case 'greet':case 'ping':return c;
 default:return null;
 }
 }catch{return null;}
}
