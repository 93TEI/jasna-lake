import * as T from 'three';
/** Partition triangles without resampling, decimating, or changing any vertex attributes.
 * Bounds include all triangle corners (not just centroids), so culling cannot cut edges.
 * Attribute buffers are shared; only the triangle index lists are partitioned.
 */
export function spatialMeshes(geometry:T.BufferGeometry,material:T.Material,cellSize=60){
 if(!(cellSize>0&&Number.isFinite(cellSize)))throw new Error('Invalid spatial cell size');
 const position=geometry.getAttribute('position'),index=geometry.getIndex();
 const cells=new Map<string,{indices:number[];bounds:T.Box3}>();
 const vertex=new T.Vector3();
 for(let i=0;i<(index?.count??position.count);i+=3){
  const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);
  const x=ids.reduce((s,id)=>s+position.getX(id),0)/3,z=ids.reduce((s,id)=>s+position.getZ(id),0)/3;
  const key=`${Math.floor(x/cellSize)},${Math.floor(z/cellSize)}`;
  let cell=cells.get(key);if(!cell){cell={indices:[],bounds:new T.Box3()};cells.set(key,cell);}
  cell.indices.push(...ids);for(const id of ids)cell.bounds.expandByPoint(vertex.fromBufferAttribute(position,id));
 }
 const group=new T.Group();
 for(const [key,cell] of cells){const part=new T.BufferGeometry();for(const [name,attribute] of Object.entries(geometry.attributes))part.setAttribute(name,attribute);part.setIndex(cell.indices);part.boundingBox=cell.bounds;part.boundingSphere=cell.bounds.getBoundingSphere(new T.Sphere());const mesh=new T.Mesh(part,material);mesh.name=`surface-cell:${key}`;mesh.receiveShadow=true;group.add(mesh);}
 return group;
}
