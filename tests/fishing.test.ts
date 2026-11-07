import { describe, expect, it } from 'vitest';
import { Fishing, sampleWait, rarityForWait, RARITIES, createCatchId } from '../src/core/fishing';
import { loadRecords, saveRecords, STORAGE_KEY, type StoragePort } from '../src/core/storage';
import { buildingAt, canWalk, isWater, inPolygon } from '../src/world/geography';
function setup(random = .5) { let now = 1000; const game = new Fishing(() => random, () => now, undefined, () => 'test'); const events: string[] = []; game.subscribe(e => events.push(e.type === 'catch' ? 'catch' : e.phase)); return { game, events, setTime: (value: number) => { now = value; game.tick(); } }; }
describe('waiting duration and rarity', () => {
  it('samples inclusive 5–15 second bounds, clamps malformed RNG', () => { expect(sampleWait(() => 0)).toBe(5000); expect(sampleWait(() => 1)).toBe(15000); expect(sampleWait(() => -1)).toBe(5000); expect(sampleWait(() => 4)).toBe(15000); expect(sampleWait(() => NaN)).toBe(5000); });
  it.each([[5000,'common'],[7999,'common'],[8000,'uncommon'],[10999,'uncommon'],[11000,'rare'],[12999,'rare'],[13000,'very-rare'],[15000,'very-rare']])('maps boundary %i to %s',(ms,rarity)=>expect(rarityForWait(ms as number)).toBe(rarity));
  it('never lowers rarity as wait increases, across every millisecond',()=>{let previous=-1;for(let wait=5000;wait<=15000;wait++){const current=RARITIES.indexOf(rarityForWait(wait));expect(current).toBeGreaterThanOrEqual(previous);previous=current;}});
});
describe('fishing state machine',()=>{
  it('rejects land and duplicate casts including result',()=>{const {game,setTime}=setup();expect(game.cast(false)).toBe(false);expect(game.phase).toBe('idle');expect(game.cast(true)).toBe(true);expect(game.cast(true)).toBe(false);setTime(1850);expect(game.cast(true)).toBe(false);setTime(11850);expect(game.cast(true)).toBe(false);setTime(13350);expect(game.cast(true)).toBe(false);expect(game.reset()).toBe(true);expect(game.cast(true)).toBe(true);});
  it.each([0,1])('wait starts at landing, catches at exact boundary with RNG %i',(rng)=>{const {game,setTime,events}=setup(rng);game.cast(true);setTime(1849);expect(game.phase).toBe('casting');setTime(1850);expect(game.phase).toBe('waiting');const end=1850+(rng===0?5000:15000);setTime(end-1);expect(game.phase).toBe('waiting');setTime(end);expect(game.phase).toBe('retrieving');setTime(end+1499);expect(game.phase).toBe('retrieving');setTime(end+1500);expect(game.phase).toBe('result');expect(events.filter(e=>e==='catch')).toHaveLength(1);expect(game.result?.waitMs).toBe(rng===0?5000:15000);});
  it('resuming after an hour emits exactly one catch, using sampled duration',()=>{const {game,setTime,events}=setup(.7);game.cast(true);setTime(3600000);setTime(3600100);game.tick();expect(events.filter(e=>e==='catch')).toHaveLength(1);expect(game.result?.rarity).toBe('rare');expect(game.result?.caughtAt).toBe(15350);expect(game.result?.waitMs).toBe(12000);});
  it.each([1001,2000,12000])('cancellation at %i never catches later and permits recast',(time)=>{const {game,setTime,events}=setup();game.cast(true);setTime(time);expect(game.cancel()).toBe(true);setTime(50000);expect(game.phase).toBe('idle');expect(events.filter(e=>e==='catch')).toHaveLength(0);expect(game.cast(true)).toBe(true);});
  it('reset and cancel are safe outside their eligible states',()=>{const {game}=setup();expect(game.cancel()).toBe(false);expect(game.reset()).toBe(false);game.cast(true);expect(game.reset()).toBe(false);});
  it('supports configurable thresholds and injected time',()=>{const game=new Fishing(()=>.4,()=>0,{minWait:5000,maxWait:15000,thresholds:[6000,7000,8000],castMs:0,retrieveMs:0});expect(game.cast(true)).toBe(true);expect(game.waitMs).toBe(9000);expect(rarityForWait(game.waitMs,game.config.thresholds)).toBe('very-rare');});
});
it('generates a catch ID on HTTP LAN contexts without randomUUID',()=>{const cryptoPort={getRandomValues:<T extends ArrayBufferView | null>(a:T):T=>{(a as Uint32Array).fill(42);return a;}};expect(createCatchId(cryptoPort)).toBe('0000002a-0000002a-0000002a-0000002a');});
describe('persistence',()=>{
  const record={id:'one',speciesId:null,rarity:'rare' as const,waitMs:12000,caughtAt:1700000000000};
  function storage(initial:string|null=null){let data=initial;return {getItem:()=>data,setItem:(_k:string,v:string)=>{data=v;}} satisfies StoragePort;}
  it('restores catch and rarity after a complete roundtrip',()=>{const s=storage();expect(saveRecords(s,[record])).toBe(true);expect(loadRecords(s)).toEqual({records:[record],recovered:false,unavailable:false});});
  it('starts empty with missing storage',()=>expect(loadRecords(storage()).records).toEqual([]));
  it.each(['{broken','null','{"version":3,"records":[]}','{"version":1,"records":{}}'])('recovers corrupted/unsupported storage %s',raw=>expect(loadRecords(storage(raw))).toEqual({records:[],recovered:true,unavailable:false}));
  it('salvages valid entries, rejects impossible rarity and duration, deduplicates',()=>{const s=storage(JSON.stringify({version:1,records:[record,record,{...record,id:'bad',waitMs:4000},{...record,id:'bad2',rarity:'common'},null]}));expect(loadRecords(s).records).toEqual([record]);expect(loadRecords(s).recovered).toBe(true);});
  it('handles denied reads and quota failures',()=>{const s={getItem:()=>{throw Error('denied');},setItem:()=>{throw Error('full');}};expect(loadRecords(s).unavailable).toBe(true);expect(saveRecords(s,[record])).toBe(false);});
  it('caps history predictably at 2000',()=>{const s=storage();saveRecords(s,Array.from({length:2002},(_,i)=>({...record,id:String(i)})));const r=loadRecords(s);expect(r.records).toHaveLength(2000);expect(r.records[0].id).toBe('2');});
  void STORAGE_KEY;
});
describe('mapped shoreline collision',()=>{
  it('spawn is walkable and initial casting target is water',()=>{expect(canWalk(18,-60)).toBe(true);expect(isWater(18,-48)).toBe(true);});
  it('blocks lake interior and world boundaries while supporting the pier',()=>{expect(inPolygon(0,-25)).toBe(true);expect(canWalk(0,-25)).toBe(false);expect(canWalk(-36.11,-18.57)).toBe(true);expect(isWater(-36.11,-18.57)).toBe(false);expect(canWalk(500,0)).toBe(false);expect(canWalk(36.4615,-.419)).toBe(true);expect(isWater(36.4615,-.419)).toBe(false);});
});

describe('village collision',()=>{
  it('blocks the mapped resort footprint and leaves viewpoint spawns walkable',()=>{
    expect(buildingAt(-6.23,-79.45)).toBe(true);expect(canWalk(-6.23,-79.45)).toBe(false);
    for(const [x,z] of [[18,-60],[-8,10],[36,-113]])expect(canWalk(x,z)).toBe(true);
    expect(canWalk(36,-216)).toBe(false);
  });
});
