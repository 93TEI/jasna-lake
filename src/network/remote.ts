import * as T from 'three';
import {Avatar} from '../world/avatar';
import {AvatarInstances} from '../world/avatar-instances';
import {walkingHeight} from '../world/walking';
import {waterHeight} from '../world/geography';
import {rewardById} from '../core/rewards';
import {MythicCelebration} from '../world/mythic-celebration';
import type {Player,Mythic} from './protocol';
type Remote={avatar:Avatar;label:HTMLDivElement;state:Player;from:T.Vector3;to:T.Vector3;at:number;emoteAt:number;bobber:T.Mesh;line:T.Line;reward:string|null|undefined};
export class RemotePlayers{
 players=new Map<string,Remote>();private effects:MythicCelebration[]=[];private seen=new Set<string>();private nextEffect=0;
 private bodies:AvatarInstances;private projected=new T.Vector3();private tip=new T.Vector3();
 constructor(private scene:T.Scene,private announce:(s:string)=>void){this.bodies=new AvatarInstances(scene);}
 sync(players:Player[],self:string){const ids=new Set(players.filter(p=>p.id!==self).map(p=>p.id));for(const [id,r] of this.players)if(!ids.has(id)){this.bodies.remove(r.avatar);r.avatar.dispose();r.label.remove();r.bobber.removeFromParent();r.bobber.geometry.dispose();(r.bobber.material as T.Material).dispose();r.line.removeFromParent();r.line.geometry.dispose();(r.line.material as T.Material).dispose();this.players.delete(id);}
 for(const p of players){if(p.id===self)continue;let r=this.players.get(p.id);if(!r){const avatar=new Avatar(this.scene,p.color);avatar.group.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});this.bodies.add(avatar);const label=document.createElement('div');label.className='player-label';label.style.borderColor=p.color;document.body.append(label);const bobber=new T.Mesh(new T.SphereGeometry(.12,8,6),new T.MeshBasicMaterial({color:p.color}));const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:'#f4ebce'}));this.scene.add(bobber,line);avatar.group.position.set(p.x,walkingHeight(p.x,p.z),p.z);r={avatar,label,state:p,from:avatar.group.position.clone(),to:avatar.group.position.clone(),at:performance.now(),emoteAt:0,bobber,line,reward:undefined};this.players.set(p.id,r);}
 r.from.copy(r.avatar.group.position);r.to.set(p.x,walkingHeight(p.x,p.z),p.z);r.at=performance.now();r.state=p;const opacity=p.connected?'1':'0.5';if(r.label.style.opacity!==opacity)r.label.style.opacity=opacity;
 if(p.emote&&p.emoteAt!==r.emoteAt){r.emoteAt=p.emoteAt;const age=Date.now()-p.emoteAt;if(age<2800)r.avatar.play(p.emote,performance.now()-Math.max(0,age));}
 }
 }
 update(now:number,camera:T.Camera,local:T.Vector3){const detailed=new Set([...this.players].filter(([,r])=>r.avatar.emote==='show'||r.state.fish.phase==='result').sort((a,b)=>a[1].to.distanceToSquared(local)-b[1].to.distanceToSquared(local)).slice(0,6).map(([id])=>id));
 for(const [id,r] of this.players){const p=r.state;r.avatar.group.position.lerpVectors(r.from,r.to,Math.min(1,(now-r.at)/100));r.avatar.group.rotation.y+=Math.atan2(Math.sin(p.angle-r.avatar.group.rotation.y),Math.cos(p.angle-r.avatar.group.rotation.y))*.3;
 const detailedReward=detailed.has(id)?p.reward:null;if(r.reward!==detailedReward){r.reward=detailedReward;r.avatar.setReward(detailedReward);r.avatar.token.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});}r.avatar.animate(now,r.from.distanceToSquared(r.to)>.001,p.fish.phase);
 const showing=r.avatar.emote==='show'||p.fish.phase==='result';const labelText=p.name+(p.connected?'':' · 재접속 중')+(showing&&!detailedReward?` · ${rewardById.get(p.reward??'')?.icon??'✨'}`:'');if(r.label.textContent!==labelText)r.label.textContent=labelText;
 const projected=this.projected.copy(r.avatar.group.position);projected.y+=3;projected.project(camera);const visible=projected.z<1&&projected.z> -1&&Math.abs(projected.x)<1.1&&Math.abs(projected.y)<1.1;if(r.label.hidden===visible)r.label.hidden=!visible;if(visible)r.label.style.transform=`translate(-50%,-100%) translate(${(projected.x+1)*innerWidth/2}px,${(1-projected.y)*innerHeight/2}px)`;
 const active=['casting','waiting','retrieving'].includes(p.fish.phase);r.bobber.visible=r.line.visible=active;
 if(active){const t=p.fish.target;r.bobber.position.set(t.x,(waterHeight(t.x,t.z)??0)+.15+Math.sin(now*.006)*.04,t.z);const tip=this.tip;r.avatar.tip.getWorldPosition(tip);const attr=r.line.geometry.attributes.position;attr.setXYZ(0,tip.x,tip.y,tip.z);attr.setXYZ(1,r.bobber.position.x,r.bobber.position.y,r.bobber.position.z);attr.needsUpdate=true;}
 }this.bodies.update();for(const effect of this.effects)effect.update(now);
 }
 mythic(effect:Mythic,offset:number){if(this.seen.has(effect.eventId))return;this.seen.add(effect.eventId);if(this.seen.size>512)this.seen.delete(this.seen.values().next().value!);const age=Date.now()+offset-effect.at;if(age>=12000)return;let fx=this.effects[this.nextEffect];if(!fx){fx=new MythicCelebration(this.scene);this.effects[this.nextEffect]=fx;}this.nextEffect=(this.nextEffect+1)%4;fx.trigger(new T.Vector3(effect.target.x,waterHeight(effect.target.x,effect.target.z)??0,effect.target.z),rewardById.get(effect.record.speciesId??'')?.color??'#f9d985',performance.now()-Math.max(0,age));this.announce(`${effect.name}님이 신화를 발견했어요!`);}
 clear(){this.sync([],'');this.effects.forEach(e=>e.dispose());this.effects=[];this.nextEffect=0;}
}
