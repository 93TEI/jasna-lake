import {chooseReward,rewards,type Reward} from './rewards';
/** Pure local simulation. Future network adapters can consume events without owning rendering. */
export const RARITIES = ['common', 'uncommon', 'rare', 'very-rare'] as const;
export type Rarity = typeof RARITIES[number];
export const RARITY_INFO: Record<Rarity, { label: string; color: string; range: string }> = {
  common: { label: '일반', color: '#b5c9bb', range: '약 60%' },
  uncommon: { label: '특별', color: '#96c9a4', range: '8–11초' },
  rare: { label: '레어', color: '#8ecce4', range: '약 35%' },
  'very-rare': { label: '신화', color: '#dfbb79', range: '약 5%' },
};
export interface Species { id: string; name: string; asset?: string; }
// Includes playful objects and mythical finds as well as fish.
export const speciesRegistry: ReadonlyMap<string, Species> = new Map(rewards.map(r=>[r.id,r]));
export interface CatchRecord { id: string; speciesId: null | string; rarity: Rarity; waitMs: number; caughtAt: number; }
export type Phase = 'idle' | 'casting' | 'waiting' | 'retrieving' | 'result';
export interface FishingConfig { minWait: number; maxWait: number; thresholds: readonly [number, number, number]; castMs: number; retrieveMs: number; }
export const DEFAULT_CONFIG: FishingConfig = { minWait: 5000, maxWait: 15000, thresholds: [8000, 11000, 13000], castMs: 850, retrieveMs: 1500 };
export function rarityForWait(ms: number, thresholds = DEFAULT_CONFIG.thresholds): Rarity {
  return RARITIES[thresholds.filter(t => ms >= t).length];
}
export function sampleWait(rng: () => number, config = DEFAULT_CONFIG) {
  const n = rng();
  return config.minWait + Math.round(Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0)) * (config.maxWait - config.minWait));
}
/** randomUUID requires HTTPS on mobile LAN previews; getRandomValues also works over HTTP. */
export function createCatchId(cryptoPort: Pick<Crypto, 'getRandomValues'> & Partial<Pick<Crypto, 'randomUUID'>> = globalThis.crypto): string {
  if (typeof cryptoPort?.randomUUID === 'function') return cryptoPort.randomUUID();
  if (typeof cryptoPort?.getRandomValues === 'function') return Array.from(cryptoPort.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('-');
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
export interface FishingEvent { type: 'phase' | 'catch' | 'cancel'; phase: Phase; record?: CatchRecord; }
export class Fishing {
  phase: Phase = 'idle';
  startedAt = 0;
  landedAt = 0;
  waitMs = 0;
  result: CatchRecord | null = null;
  pendingReward:Reward|null=null;
  private listeners = new Set<(event: FishingEvent) => void>();
  private sequence = 0;
  constructor(private rng = Math.random, private now = Date.now, readonly config = DEFAULT_CONFIG, private makeId: () => string = createCatchId) {
    if (!(config.minWait >= 0 && config.maxWait >= config.minWait && config.castMs >= 0 && config.retrieveMs >= 0) || config.thresholds.some((v, i, a) => !Number.isFinite(v) || v < config.minWait || v > config.maxWait || (i > 0 && v < a[i - 1]))) throw new Error('Invalid fishing configuration');
  }
  get active() { return this.phase === 'casting' || this.phase === 'waiting' || this.phase === 'retrieving'; }
  subscribe(listener: (event: FishingEvent) => void) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  protected emit(event: FishingEvent) { for (const listener of this.listeners) listener(event); }
  private transition(phase: Phase) { this.phase = phase; this.emit({ type: 'phase', phase }); }
  cast(targetIsWater: boolean) {
    if (this.phase !== 'idle' || !targetIsWater) return false;
    this.sequence++;
    this.waitMs = sampleWait(this.rng, this.config);
    this.pendingReward=chooseReward(this.waitMs,this.rng);
    this.startedAt = this.now();
    this.landedAt = this.startedAt + this.config.castMs;
    this.result = null;
    this.transition('casting');
    return true;
  }
  tick() {
    const time = this.now();
    if (this.phase === 'casting' && time >= this.landedAt) this.transition('waiting');
    if (this.phase === 'waiting' && time >= this.landedAt + this.waitMs) this.transition('retrieving');
    if (this.phase === 'retrieving' && time >= this.landedAt + this.waitMs + this.config.retrieveMs) {
      const reward=this.pendingReward!;
      const record: CatchRecord = { id: `${this.makeId()}-${this.sequence}`, speciesId: reward.id, rarity: reward.tier, waitMs: this.waitMs, caughtAt: this.landedAt + this.waitMs + this.config.retrieveMs };
      this.result = record;
      // Commit state before notifying observers: repeated/resumed ticks cannot catch twice.
      this.phase = 'result';
      this.emit({ type: 'catch', phase: 'result', record });
      this.emit({ type: 'phase', phase: 'result' });
    }
  }
  cancel() {
    if (!this.active) return false;
    this.phase = 'idle'; this.result = null;
    this.emit({ type: 'cancel', phase: 'idle' });
    return true;
  }
  reset() { if (this.phase !== 'result') return false; this.result = null; this.transition('idle'); return true; }
  elapsedWait() { return Math.max(0, Math.min(this.waitMs, this.now() - this.landedAt)); }
}
