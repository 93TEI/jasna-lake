import {rewardById} from '../core/rewards';
import {rewardArt,disposeReward} from './reward-art';
import * as T from 'three';
import { contactTexture } from './architectural-textures';
import { mesh, limb } from './scene';
import type { Phase, Rarity } from '../core/fishing';
import { RARITY_INFO } from '../core/fishing';
const material=(color:string)=>new T.MeshStandardMaterial({color,roughness:.8});
export class Avatar {
  group=new T.Group();
  leftArm=new T.Group();rightArm=new T.Group();leftLeg=new T.Group();rightLeg=new T.Group();
  rod=new T.Group();tip=new T.Object3D();token=new T.Group();
  emote: 'greet'|'show'|null=null;emoteUntil=0;
  constructor(scene:T.Scene,remoteColor?:string){
    const contact=new T.Mesh(new T.PlaneGeometry(1.25,.85),new T.MeshBasicMaterial({map:contactTexture(),transparent:true,opacity:.42,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.y=.065;if(!remoteColor)this.group.add(contact);else{contact.geometry.dispose();contact.material.dispose();}
    const skin=material('#c99973'),shirt=material('#e6d9b5'),pants=material('#455854'),boots=material('#464139'),hair=material('#3f3429');
    const torso=mesh(new T.CapsuleGeometry(.27,.53,5,12),shirt,this.group,0,1.15,0);torso.scale.z=.75;
    mesh(new T.SphereGeometry(.23,16,12),skin,this.group,0,1.86,0);
    const hairCap=mesh(new T.SphereGeometry(.234,12,8,0,Math.PI*2,0,Math.PI*.55),hair,this.group,0,1.89,-.015);hairCap.rotation.x=-.12;
    const brim=mesh(new T.CylinderGeometry(.36,.36,.045,24),material(remoteColor??'#d7c69b'),this.group,0,2.05,.015);
    brim.rotation.x=.07;mesh(new T.CylinderGeometry(.24,.27,.19,20),material(remoteColor??'#d7c69b'),this.group,0,2.15,0);
    mesh(new T.CylinderGeometry(.263,.271,.045,20),material('#665b42'),this.group,0,2.08,0);
    for(const x of [-.08,.08])mesh(new T.SphereGeometry(.019,6,6),hair,this.group,x,1.88,.208);
    const pack=mesh(new T.BoxGeometry(.42,.5,.22),material('#b1784d'),this.group,0,1.25,-.26);pack.geometry.translate(0,0,0);
    for(const x of [-.18,.18]){const strap=mesh(new T.BoxGeometry(.05,.54,.48),material('#7e6744'),this.group,x,1.3,-.03);strap.rotation.z=x*.3;}
    for(const [arm,x] of [[this.leftArm,-.35],[this.rightArm,.35]] as const){arm.position.set(x,1.5,0);this.group.add(arm);mesh(new T.CapsuleGeometry(.095,.37,4,8),shirt,arm,0,-.23,0);mesh(new T.SphereGeometry(.085,8,8),skin,arm,0,-.49,0);}
    for(const [leg,x] of [[this.leftLeg,-.15],[this.rightLeg,.15]] as const){leg.position.set(x,.81,0);this.group.add(leg);mesh(new T.CapsuleGeometry(.105,.48,4,8),pants,leg,0,-.28,0);const boot=mesh(new T.BoxGeometry(.23,.16,.36),boots,leg,0,-.67,.06);boot.rotation.x=.05;}
    this.rod.position.set(.39,1.03,.12);this.group.add(this.rod);
    limb(this.rod,material('#614a30'),new T.Vector3(),new T.Vector3(0,.5,.2),.04,.025);
    limb(this.rod,material('#343f37'),new T.Vector3(0,.5,.2),new T.Vector3(0,2,1.8),.023,.006);
    mesh(new T.CylinderGeometry(.085,.085,.07,12),material('#b7b5a1'),this.rod,.03,.22,.06).rotation.z=Math.PI/2;
    this.tip.position.set(0,2,1.8);this.rod.add(this.tip);
    // A neutral unassigned token, deliberately without species-specific anatomy.
    const tokenMat=new T.MeshStandardMaterial({color:'#b5c9bb',metalness:.45,roughness:.25});
    const tokenBody=mesh(new T.SphereGeometry(.24,16,12),tokenMat,this.token);tokenBody.scale.set(1.8,.8,.5);
    const tail=mesh(new T.ConeGeometry(.2,.28,3),tokenMat,this.token,-.48,0,0);tail.rotation.z=Math.PI/2;tail.scale.z=.55;
    this.token.visible=false;this.group.add(this.token);scene.add(this.group);
    this.group.position.set(18,.37,-60);
  }
  dispose(){this.group.removeFromParent();const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();this.group.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
  setReward(id:string|null){if(this.token.userData.rewardId===id)return;this.token.children.forEach(disposeReward);this.token.clear();this.token.userData.rewardId=id;const reward=id?rewardById.get(id):undefined;this.token.scale.setScalar(reward?.tier==='very-rare'?2.5:1);if(reward)this.token.add(rewardArt(reward));}
  play(emote:'greet'|'show',now:number,rarity?:Rarity){this.emote=emote;this.emoteUntil=now+2800;}
  animate(time:number,moving:boolean,phase:Phase){
    const t=time/1000;this.token.children.forEach(o=>o.userData.animate?.(t));this.leftLeg.rotation.x=moving?Math.sin(t*9)*.52:0;this.rightLeg.rotation.x=-this.leftLeg.rotation.x;
    this.leftArm.rotation.set(moving?-this.leftLeg.rotation.x*.6:.08,0,.1);this.rightArm.rotation.set(-.3,0,-.12);
    this.rod.rotation.x=phase==='casting'?-.8*Math.sin(t*6):phase==='retrieving'?-.5+Math.sin(t*12)*.09:-.1;
    this.rod.visible=true;this.token.visible=phase==='result';this.token.position.set(0,1.5,1.0);this.token.rotation.z=Math.sin(t*3)*.08;
    if(time>this.emoteUntil)this.emote=null;
    if(this.emote==='greet'){this.leftArm.rotation.z=2.5+Math.sin(t*12)*.25;this.leftArm.rotation.x=-.1;}
    if(this.emote==='show'){this.leftArm.rotation.x=-2.1;this.token.visible=true;this.token.position.set(-.35,2.05,.56);}
    if(this.token.scale.x>1&&phase!=='retrieving')this.token.position.set(0,3.6,.7);
    if(phase==='retrieving')this.leftArm.rotation.x=-.7+Math.sin(t*14)*.2;
  }
}
