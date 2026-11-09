import * as T from 'three';

export function mesh(geo: T.BufferGeometry, material: T.Material, parent: T.Object3D, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function limb(parent: T.Object3D, material: T.Material, a: T.Vector3, b: T.Vector3, r: number, r2 = r) {
  const m = mesh(new T.CylinderGeometry(r2, r, a.distanceTo(b), 8), material, parent);
  m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return m;
}
