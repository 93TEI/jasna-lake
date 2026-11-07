import {randomUUID} from 'node:crypto';
import {Fishing} from '../src/core/fishing';
import {rewardById} from '../src/core/rewards';
import {canWalk,isWater} from '../src/world/geography';
import {normalizeName,viewpoints,type Command,type Player,type ServerEvent,type Mythic} from '../src/network/protocol';
type Send=(e:ServerEvent)=>void;
type Session={token:string;lake:string;player:Player;fishing:Fishing;send:Send|null;expires:number;pausedAt?:number;lastMove:number;pending:Map<string,ServerEvent>;seen:Set<string>};
export class Lakes{
 sessions=new Map<string,Session>();rooms=new Map<string,Set<Session>>();private next=1;
 constructor(private now=Date.now,private rng=Math.random){}
 private event<T extends Omit<ServerEvent,'v'|'eventId'>>(e:T){return {...e,v:1,eventId:randomUUID()} as unknown as ServerEvent;}
 private broadcast(lake:string,event:ServerEvent){for(const s of this.rooms.get(lake)??[])s.send?.(event);}
 private effects=new Map<string,Mythic[]>();
 private state(s:Session){const f=s.fishing;Object.assign(s.player.fish,{phase:f.phase,startedAt:f.startedAt,landedAt:f.landedAt,waitMs:['retrieving','result'].includes(f.phase)?f.waitMs:0,result:f.result});}
 private snapshot(lake:string){this.broadcast(lake,this.event({type:'snapshot',players:[...this.rooms.get(lake)??[]].map(s=>s.player),now:this.now()}));}
 join(c:Extract<Command,{type:'join'}>,send:Send):Session|null{
  this.tick();let s=this.sessions.get(c.token);
  if(s?.send){send(this.event({type:'error',code:'invalid',message:'다른 탭에서 이미 접속 중이에요.'}));return null;}
  if(!s){let lake=c.lake;
   if(lake&&(this.rooms.get(lake)?.size??0)>=30){send(this.event({type:'error',code:'full',message:'친구의 호수가 만원이에요. 다른 공용 호수로 입장해 주세요.'}));return null;}
   if(!lake)lake=[...this.rooms].find(([,r])=>r.size<30)?.[0];
   if(!lake){while(this.rooms.has(String(this.next)))this.next++;lake=String(this.next++);}
   const room=this.rooms.get(lake)??new Set<Session>();this.rooms.set(lake,room);
   const used=new Set([...room].map(s=>s.player.color));let hue=0;while(used.has(`hsl(${hue},65%,60%)`))hue=(hue+137)%360;
   const fishing=new Fishing(this.rng,this.now,undefined,randomUUID);
   s={token:c.token,lake,player:{id:randomUUID(),name:normalizeName(c.name),color:`hsl(${hue},65%,60%)`,x:18,z:-60,angle:0,connected:true,fish:{phase:'idle',startedAt:0,landedAt:0,waitMs:0,target:{x:18,z:-48},result:null},emote:null,emoteAt:0,reward:null},fishing,send,expires:Infinity,lastMove:this.now(),pending:new Map(),seen:new Set()};
   const session=s;
   fishing.subscribe(e=>{this.state(session);if(e.record){session.player.reward=e.record.speciesId;const event=this.event({type:'catch',playerId:session.player.id,record:e.record});session.pending.set(e.record.id,event);session.send?.(event);
    if(e.record.rarity==='very-rare'){const effect:Mythic={eventId:e.record.id,playerId:session.player.id,name:session.player.name,target:{...session.player.fish.target},record:e.record,at:this.now()};const effects=(this.effects.get(session.lake)??[]).filter(e=>this.now()-e.at<12000);effects.push(effect);this.effects.set(session.lake,effects.slice(-4));this.broadcast(session.lake,this.event({type:'mythic',effect}));}
   }});
   room.add(s);this.sessions.set(c.token,s);
  }
  if(s.pausedAt&&s.fishing.active){const pause=this.now()-s.pausedAt;s.fishing.startedAt+=pause;s.fishing.landedAt+=pause;}s.pausedAt=undefined;this.state(s);s.send=send;s.expires=Infinity;s.player.connected=true;s.lastMove=this.now();
  send(this.event({type:'welcome',self:s.player.id,lake:s.lake,players:[...this.rooms.get(s.lake)!].map(s=>s.player),now:this.now(),mythics:(this.effects.get(s.lake)??[]).filter(e=>this.now()-e.at<12000)}));
  for(const event of s.pending.values())send(event);this.snapshot(s.lake);return s;
 }
 disconnect(s:Session,send:Send){if(s.send!==send)return;s.send=null;s.pausedAt=this.now();s.expires=this.now()+30000;s.player.connected=false;this.snapshot(s.lake);}
 command(s:Session,c:Command){if(c.type==='join'||s.seen.has(c.eventId))return;s.seen.add(c.eventId);if(s.seen.size>256)s.seen.delete(s.seen.values().next().value!);
 const p=s.player,f=s.fishing,now=this.now();
 switch(c.type){
 case 'move':{if(now-s.lastMove<90)break;const elapsed=Math.min(1,(now-s.lastMove)/1000);if(f.active||!canWalk(c.x,c.z)||Math.hypot(c.x-p.x,c.z-p.z)>elapsed*5.5+.25){s.send?.(this.event({type:'error',code:'move',message:'위치를 다시 맞췄어요.',position:{x:p.x,z:p.z}}));break;}p.x=c.x;p.z=c.z;p.angle=c.angle;s.lastMove=now;break;}
 case 'travel':if(!f.active){const v=viewpoints[c.view];p.x=v.x;p.z=v.z;p.angle=-v.yaw;s.lastMove=now;f.reset();}break;
 case 'cast':if(isWater(c.target.x,c.target.z)&&Math.hypot(c.target.x-p.x,c.target.z-p.z)<20&&f.cast(true)){p.fish.target={...c.target};p.angle=Math.atan2(c.target.x-p.x,c.target.z-p.z);}break;
 case 'cancel':f.cancel();break;case 'reset':f.reset();break;
 case 'greet':p.emote='greet';p.emoteAt=now;break;
 case 'show':if(rewardById.has(c.reward)){p.reward=c.reward;p.emote='show';p.emoteAt=now;}break;
 case 'ack':s.pending.delete(c.catchId);break;
 }
 this.state(s);
 }
 tick(){const now=this.now();const dirty=new Set<string>();for(const s of this.sessions.values()){
 if(!s.send&&s.expires<=now){this.sessions.delete(s.token);this.rooms.get(s.lake)?.delete(s);dirty.add(s.lake);if(!this.rooms.get(s.lake)?.size){this.rooms.delete(s.lake);this.effects.delete(s.lake);}continue;}
 // Disconnected fishing pauses; preserve its remaining time on resume.
 if(s.send)s.fishing.tick();;
 this.state(s);
 }for(const lake of dirty)this.snapshot(lake);}
 pulse(){this.tick();for(const lake of this.rooms.keys())this.snapshot(lake);}
}
