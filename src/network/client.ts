import {Fishing,type CatchRecord} from '../core/fishing';
import {createCatchId} from '../core/fishing';
import type {Command,ServerEvent,FishState} from './protocol';
export type CommandBody=Command extends infer C?C extends Command?Omit<C,'v'|'eventId'>:never:never;
export class NetworkFishing extends Fishing{
 online=false;connected=false;private lastAction=0;
 private action(c:CommandBody){if(Date.now()-this.lastAction<300)return false;this.lastAction=Date.now();this.send(c);return true;}send:(c:CommandBody)=>void=()=>{};target={x:18,z:-48};
 override cast(water:boolean){if(!this.online)return super.cast(water);if(!this.connected||this.phase!=='idle'||!water)return false;return this.action({type:'cast',target:this.target});}
 override cancel(){if(!this.online)return super.cancel();if(!this.connected||!this.active)return false;return this.action({type:'cancel'});}
 override reset(){if(!this.online)return super.reset();if(!this.connected||this.phase!=='result')return false;return this.action({type:'reset'});}
 override tick(){if(!this.online)super.tick();}
 override elapsedWait(){return this.online?Math.max(0,Math.min(15000,Date.now()-this.landedAt)):super.elapsedWait();}
 apply(state:FishState,offset:number){const previous=this.phase;this.phase=state.phase;this.startedAt=state.startedAt-offset;this.landedAt=state.landedAt-offset;this.waitMs=state.waitMs;this.result=state.result;this.pendingReward=null;this.target={...state.target};if(previous!==this.phase)this.emit({type:'phase',phase:this.phase});}
 confirmed(record:CatchRecord){this.emit({type:'catch',phase:'result',record});}
 clear(){this.phase='idle';this.result=null;this.emit({type:'phase',phase:'idle'});}
}
export class LakeClient{
 socket:WebSocket|null=null;self='';lake='';offset=0;stopped=true;private retry=0;private generation=0;
 constructor(private token:string,private name:string,private onEvent:(e:ServerEvent)=>void,private onStatus:(status:string)=>void){}
 send=(c:CommandBody)=>{if(this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify({...c,v:1,eventId:createCatchId()}));};
 connect(lake?:string){this.stopped=false;const generation=++this.generation;clearTimeout(this.retry);this.socket?.close();this.onStatus('서버 준비 중… 무료 서버는 약 1분 걸릴 수 있어요.');
 const ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws`);this.socket=ws;
 ws.onopen=()=>{if(generation!==this.generation)return;this.send({type:'join',token:this.token,name:this.name,lake:lake??(this.lake||undefined)});};
 ws.onmessage=e=>{if(generation!==this.generation)return;let event:ServerEvent;try{event=JSON.parse(e.data);}catch{return;}if(event.v!==1)return;
 if(event.type==='welcome'){this.self=event.self;this.lake=event.lake;this.offset=event.now-Date.now();this.onStatus('연결됨');}
 if(event.type==='error'&&(event.code==='full'||event.code==='invalid')){this.stopped=true;this.onStatus(event.message);ws.close();}
 this.onEvent(event);};
 ws.onclose=()=>{if(generation!==this.generation)return;if(!this.stopped)this.onStatus('연결이 끊겼어요. 낚시를 멈추고 재접속 중…');if(!this.stopped)this.retry=window.setTimeout(()=>this.connect(lake),2500);};
 ws.onerror=()=>ws.close();
 }
 stop(){this.stopped=true;++this.generation;clearTimeout(this.retry);this.socket?.close();this.socket=null;this.self='';}
}
