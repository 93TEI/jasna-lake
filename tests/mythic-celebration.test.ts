import {expect,it} from 'vitest';
import {Scene,Vector3} from 'three';
import {MythicCelebration} from '../src/world/mythic-celebration';
it('keeps the burst at the catch location, expires and reuses bounded geometry',()=>{
 const scene=new Scene(),burst=new MythicCelebration(scene),origin=new Vector3(12,2,35);
 expect(burst.group.visible).toBe(false);burst.trigger(origin,'#ffd777',1000);origin.x=999;
 burst.update(4000);expect(burst.group.visible).toBe(true);expect(burst.group.position.x).toBe(12);
 expect(burst.group.children).toHaveLength(5);burst.update(13000);expect(burst.group.visible).toBe(false);
 burst.trigger(new Vector3(5,0,6),'#ff88ee',20000);expect(burst.group.children).toHaveLength(5);expect(burst.group.visible).toBe(true);
 burst.dispose();expect(scene.children).toHaveLength(0);
});
