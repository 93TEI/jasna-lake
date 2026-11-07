import {it,expect} from 'vitest';
import * as T from 'three';
import {spatialMeshes} from '../src/world/spatial-mesh';
it('preserves every vertex attribute and triangle exactly once, including triangles crossing cell boundaries',()=>{
 const g=new T.PlaneGeometry(130,130,13,13);g.rotateX(-Math.PI/2);const original=Array.from(g.index!.array);const group=spatialMeshes(g,new T.MeshStandardMaterial(),30);const all:number[]=[];
 expect(group.children.length).toBeGreaterThan(4);
 for(const o of group.children){const mesh=o as T.Mesh;expect(mesh.geometry.attributes.position).toBe(g.attributes.position);expect(mesh.geometry.attributes.normal).toBe(g.attributes.normal);expect(mesh.geometry.attributes.uv).toBe(g.attributes.uv);const ids=Array.from(mesh.geometry.index!.array);all.push(...ids);for(const id of ids){const v=new T.Vector3().fromBufferAttribute(g.attributes.position,id);expect(mesh.geometry.boundingBox!.containsPoint(v)).toBe(true);expect(mesh.geometry.boundingSphere!.containsPoint(v)).toBe(true);}}
 const triangles=(a:number[])=>Array.from({length:a.length/3},(_,i)=>a.slice(i*3,i*3+3).join(',')).sort();expect(triangles(all)).toEqual(triangles(original));
});
it('also partitions non-indexed authored triangles without simplification',()=>{const g=new T.BoxGeometry(100,5,100).toNonIndexed();const group=spatialMeshes(g,new T.MeshBasicMaterial(),25);expect(group.children.reduce((n,o)=>n+(o as T.Mesh).geometry.index!.count,0)).toBe(g.attributes.position.count);});
