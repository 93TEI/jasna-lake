import * as T from 'three';
import type {Avatar} from './avatar';

type Part = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;

/** Share draw calls, not poses: each original articulated part supplies its matrix.
 * Rewards remain independent because their geometry and animation differ by species.
 */
export class AvatarInstances {
  private sources = new Map<Avatar, Part[]>();
  private batches: T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  private capacity = 0;
  private colorsDirty = false;
  private inverse = new T.Matrix4();
  private matrix = new T.Matrix4();

  constructor(private scene: T.Scene) {}

  add(avatar: Avatar) {
    if (this.sources.has(avatar)) return;
    const parts: Part[] = [];
    for (const child of avatar.group.children) {
      if (child === avatar.token) continue;
      child.traverse(o => {
        if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
          parts.push(o as Part);
          o.visible = false;
        }
      });
    }
    this.sources.set(avatar, parts);
    if (this.sources.size > this.capacity) {
      this.releaseBatches();
      this.capacity = Math.max(30, this.sources.size * 2);
      this.batches = parts.map(part => {
        const material = part.material.clone();
        // Per-instance colors preserve the original linear-space material colors,
        // including each visitor's hat color, without adding a material per visitor.
        material.color.set(0xffffff);
        const batch = new T.InstancedMesh(part.geometry.clone(), material, this.capacity);
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        batch.count = 0;
        batch.castShadow = batch.receiveShadow = false;
        this.scene.add(batch);
        return batch;
      });
    }
    this.colorsDirty = true;
  }

  remove(avatar: Avatar) {
    const parts = this.sources.get(avatar);
    if (!parts) return;
    for (const part of parts) part.visible = true;
    this.sources.delete(avatar);
    this.colorsDirty = true;
    // Do not leave stale instances visible between a leave snapshot and update().
    if (this.sources.size) this.update();
    else { this.releaseBatches(); this.capacity = 0; }
  }

  update() {
    if (!this.sources.size) return;
    this.scene.updateWorldMatrix(true, false);
    this.inverse.copy(this.scene.matrixWorld).invert();
    let slot = 0;
    for (const [avatar, parts] of this.sources) {
      avatar.group.updateWorldMatrix(true, true);
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i], batch = this.batches[i];
        batch.setMatrixAt(slot, this.matrix.multiplyMatrices(this.inverse, part.matrixWorld));
        if (this.colorsDirty) batch.setColorAt(slot, part.material.color);
      }
      slot++;
    }
    for (const batch of this.batches) {
      batch.count = slot;
      batch.instanceMatrix.needsUpdate = true;
      if (this.colorsDirty && batch.instanceColor) batch.instanceColor.needsUpdate = true;
      // Bounds follow moving visitors; reflection cameras can see offscreen visitors.
      batch.computeBoundingSphere();
    }
    this.colorsDirty = false;
  }

  private releaseBatches() {
    for (const batch of this.batches) {
      batch.removeFromParent();
      batch.dispose();
      batch.geometry.dispose();
      batch.material.dispose();
    }
    this.batches = [];
  }
}
