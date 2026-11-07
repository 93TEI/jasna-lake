import * as T from 'three';
import {pierAt,pierApproachAt,type Point} from './geography';
import {terrainHeight} from './terrain';
/** One land surface at dock approaches; do not stack a second apron on the terrain. */
export function shoreSurfaceHeight(x:number,z:number){
 const base=terrainHeight(x,z),approach=pierApproachAt(x,z);if(!approach)return base;
 const deck=pierAt(x,z);return deck?Math.min(base,deck.height-.23):approach.pier.height*(1-approach.distance/.8)+base*approach.distance/.8;
}
/** Match the ground tessellator's dyadic boundary subdivisions and heights. A bank
 * with only the original map corners leaves slits where a dock raises the shore.
 */
export function bankGeometry(ring:readonly Point[],inner:readonly (readonly number[])[],height=shoreSurfaceHeight){
 const vertices:number[]=[],uvs:number[]=[];
 for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length,a=ring[i],b=ring[j],count=2**Math.max(0,Math.ceil(Math.log2(Math.hypot(b[0]-a[0],b[1]-a[1])/1.3)));
  const outer=(t:number)=>{const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;return [x,height(x,z)+.015,z];};
  const below=(t:number)=>inner[i].map((v,k)=>v+(inner[j][k]-v)*t);
  for(let k=0;k<count;k++){const t=k/count,u=(k+1)/count,q=[outer(t),outer(u),below(t),below(u)];for(const id of [0,2,1,1,2,3]){vertices.push(...q[id]);uvs.push(q[id][0],q[id][2]);}}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();return geometry;
}
