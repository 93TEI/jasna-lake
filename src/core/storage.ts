import {rewardById,rewardTierForWait} from './rewards';
import { RARITIES, rarityForWait, type CatchRecord } from './fishing';
export const STORAGE_KEY = 'jasna.catches.v1';
export interface StoragePort { getItem(key: string): string | null; setItem(key: string, value: string): void; }
export type LoadResult = { records: CatchRecord[]; recovered: boolean; unavailable: boolean };
export function isRecord(value: unknown): value is CatchRecord {
  if (!value || typeof value !== 'object') return false;
  const v = value as CatchRecord;
  return typeof v.id === 'string' && v.id.length > 0 && v.id.length < 200 && (v.speciesId === null || typeof v.speciesId === 'string') && RARITIES.includes(v.rarity) && Number.isFinite(v.waitMs) && v.waitMs >= 5000 && v.waitMs <= 15000 && (v.speciesId===null?v.rarity===rarityForWait(v.waitMs):rewardById.get(v.speciesId)?.tier===v.rarity&&v.rarity===rewardTierForWait(v.waitMs)) && Number.isFinite(v.caughtAt) && v.caughtAt >= 0;
}
export function loadRecords(storage: StoragePort): LoadResult {
  let raw: string | null;
  try { raw = storage.getItem(STORAGE_KEY); } catch { return { records: [], recovered: false, unavailable: true }; }
  if (!raw) return { records: [], recovered: false, unavailable: false };
  try {
    const data = JSON.parse(raw);
    if (data.version !== 1 || !Array.isArray(data.records)) throw new Error('Invalid save');
    const ids = new Set<string>();
    const records = data.records.filter((r: unknown) => { if (!isRecord(r) || ids.has(r.id)) return false; ids.add(r.id); return true; }).slice(-2000);
    return { records, recovered: records.length !== data.records.length, unavailable: false };
  } catch { return { records: [], recovered: true, unavailable: false }; }
}
export function saveRecords(storage: StoragePort, records: readonly CatchRecord[]) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, records: records.slice(-2000) })); return true; } catch { return false; }
}
