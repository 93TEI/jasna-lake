import {it,expect} from 'vitest';
import {NetworkFishing} from '../src/network/client';
import {loadRecords,saveRecords} from '../src/core/storage';
it('online fishing cannot resolve locally and only confirmed catch IDs are stored once',()=>{
 const f=new NetworkFishing();f.online=true;f.connected=true;const commands:unknown[]=[];f.send=c=>commands.push(c);expect(f.cast(true)).toBe(true);f.tick();expect(f.phase).toBe('idle');expect(f.result).toBeNull();expect(commands).toHaveLength(1);
 f.apply({phase:'waiting',startedAt:1000,landedAt:1850,waitMs:0,target:{x:18,z:-48},result:null},0);f.tick();expect(f.phase).toBe('waiting');f.connected=false;expect(f.cancel()).toBe(false);
 const record={id:'server-confirmed',speciesId:null,rarity:'common' as const,waitMs:5000,caughtAt:10000};let raw='';const store={getItem:()=>raw,setItem:(_key:string,value:string)=>{raw=value;}};saveRecords(store,[record,record]);expect(loadRecords(store).records).toHaveLength(1);
});
