import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {Avatar} from '../src/world/avatar';
import {AvatarInstances} from '../src/world/avatar-instances';
import {rewards} from '../src/core/rewards';
import type {Phase} from '../src/core/fishing';

function parts(avatar:Avatar){const result:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[];for(const child of avatar.group.children)if(child!==avatar.token)child.traverse(o=>{if(o instanceof T.Mesh)result.push(o as typeof result[number]);});return result;}
function batches(scene:T.Scene){return scene.children.filter(o=>o instanceof T.InstancedMesh) as T.InstancedMesh[];}

it('preserves authored geometry, material color and independent animated poses across instances',()=>{
 const scene=new T.Scene(),pool=new AvatarInstances(scene);
 scene.position.set(3,2,-5);
 const avatars=['#ff5533','#33aaff'].map((color,i)=>{const avatar=new Avatar(scene,color);avatar.group.position.set(i*8,1,-20);avatar.group.rotation.y=i*.7;pool.add(avatar);return avatar;});
 for(const [step,phase] of ['idle','casting','waiting','retrieving','result'].entries()){
  avatars[0].animate(1000+step*200,true,phase as Phase);avatars[1].play('greet',1000);avatars[1].animate(1000+step*200,false,phase as Phase);pool.update();scene.updateMatrixWorld(true);
  expect(batches(scene)).toHaveLength(parts(avatars[0]).length);
  avatars.forEach((avatar,slot)=>parts(avatar).forEach((part,index)=>{
   const batch=batches(scene)[index],matrix=new T.Matrix4();batch.getMatrixAt(slot,matrix);matrix.premultiply(batch.matrixWorld);
   for(let j=0;j<16;j++)expect(matrix.elements[j]).toBeCloseTo(part.matrixWorld.elements[j],5);
   for(const name of Object.keys(part.geometry.attributes))expect(Array.from(batch.geometry.attributes[name].array)).toEqual(Array.from(part.geometry.attributes[name].array));
   expect(Array.from(batch.geometry.index!.array)).toEqual(Array.from(part.geometry.index!.array));
   const color=new T.Color();batch.getColorAt(slot,color);expect(color.r).toBeCloseTo(part.material.color.r,6);expect(color.g).toBeCloseTo(part.material.color.g,6);expect(color.b).toBeCloseTo(part.material.color.b,6);
   expect(batch.castShadow).toBe(false);expect(part.visible).toBe(false);
  }));
 }
 for(const avatar of avatars){pool.remove(avatar);avatar.dispose();}expect(scene.children).toHaveLength(0);
});

it('compacts departing visitors, grows safely and releases batches before reconnect',()=>{
 const scene=new T.Scene(),pool=new AvatarInstances(scene),avatars=Array.from({length:31},(_,i)=>{const a=new Avatar(scene,i%2?'#ff0000':'#0000ff');a.group.position.x=i;pool.add(a);return a;});pool.update();
 const old=batches(scene),disposed=old.map(o=>vi.fn());old.forEach((o,i)=>o.addEventListener('dispose',disposed[i]));
 const gone=avatars.splice(7,1)[0];pool.remove(gone);gone.dispose();expect(batches(scene).every(b=>b.count===30)).toBe(true);
 const m=new T.Matrix4();batches(scene)[0].getMatrixAt(7,m);expect(m.elements[12]).toBeCloseTo(8);
 for(const a of avatars){pool.remove(a);a.dispose();}expect(scene.children).toHaveLength(0);expect(disposed.every(fn=>fn.mock.calls.length===1)).toBe(true);
 const next=new Avatar(scene,'#00ff00');pool.add(next);pool.update();expect(batches(scene).every(b=>b.count===1)).toBe(true);pool.remove(next);next.dispose();expect(scene.children).toHaveLength(0);
});

it('disposes mythical particle buffers and instanced fish scales on avatar removal and reward changes',()=>{
 const scene=new T.Scene(),avatar=new Avatar(scene,'#ff5533');
 for(const reward of [rewards.find(r=>r.tier==='very-rare')!,rewards.find(r=>r.tier==='common')!]){
  avatar.setReward(reward.id);const releases:ReturnType<typeof vi.fn>[]=[];let renderables=0;
  avatar.token.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points){renderables++;for(const resource of [o.geometry,...(Array.isArray(o.material)?o.material:[o.material]),...(o instanceof T.InstancedMesh?[o]:[])]){const fn=vi.fn();resource.addEventListener('dispose',fn);releases.push(fn);}}});
  expect(renderables).toBeGreaterThan(0);if(reward.tier==='very-rare')avatar.setReward(null);else avatar.dispose();
  expect(releases.every(fn=>fn.mock.calls.length===1)).toBe(true);
 }
 expect(scene.children).toHaveLength(0);
});
