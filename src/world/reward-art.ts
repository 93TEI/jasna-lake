import {rewardEffects} from './reward-effects';
import * as T from 'three';
import type {Reward} from '../core/rewards';
import {detailedReward} from './reward-models';
export function rewardArt(r:Reward){
 const root=new T.Group(),body=detailedReward(r),effects=rewardEffects(r);root.add(body,effects);
 root.userData.features=body.userData.features;
 root.userData.animate=(t:number)=>{body.userData.animate(t);body.rotation.y=Math.sin(t*.5)*.24;body.position.y=Math.sin(t*1.6)*.035;effects.userData.animate?.(t);};
 return root;
}
export function disposeReward(root:T.Object3D){const materials=new Set<T.Material>();root.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));}});materials.forEach(m=>m.dispose());}
