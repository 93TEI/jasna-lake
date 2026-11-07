import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {rewardArt,disposeReward} from './reward-art';
import type {Reward} from '../core/rewards';
/** Reuses one lit showcase and GPU targets across catches. */
export class RewardPreview {
 private renderer:T.WebGLRenderer|undefined;private composer:EffectComposer|undefined;private bloom:UnrealBloomPass|undefined;
 private scene=new T.Scene();private model:T.Group|undefined;private width=0;
 private camera=new T.PerspectiveCamera(42,280/220,.1,20);
 constructor(){this.camera.position.set(0,.1,2.85);this.camera.lookAt(0,0,0);this.scene.add(new T.HemisphereLight('#dce8ff','#293c4e',1));const key=new T.DirectionalLight('#fff0d8',2.5);key.position.set(-2,3,4);this.scene.add(key);const rim=new T.DirectionalLight('#a7d7ff',2);rim.position.set(2,1,-2);this.scene.add(rim);}
 show(reward:Reward,container:HTMLElement){
  if(!this.renderer){this.renderer=new T.WebGLRenderer({antialias:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setClearColor('#cfdfc9');this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.95;const pmrem=new T.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.scene.environment=pmrem.fromScene(room,.04).texture;this.scene.environmentIntensity=.65;room.dispose();pmrem.dispose();this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(this.scene,this.camera));this.bloom=new UnrealBloomPass(new T.Vector2(280,220),.5,.55,1.1);this.composer.addPass(this.bloom);this.composer.addPass(new OutputPass());}
  this.renderer.domElement.style.cssText='width:100%;height:220px;display:block;border-radius:12px';this.renderer.domElement.setAttribute('aria-label',reward.name+' 3D 보상');
  if(this.model){this.scene.remove(this.model);disposeReward(this.model);}this.model=rewardArt(reward);this.scene.add(this.model);this.bloom!.strength=reward.tier==='very-rare'?.48:.1;container.classList.remove('mythic');container.replaceChildren(this.renderer.domElement);this.width=0;
 }
 render(now:number){if(this.renderer&&this.model&&this.renderer.domElement.isConnected){const w=Math.max(1,Math.round(this.renderer.domElement.clientWidth));if(w!==this.width){this.width=w;this.renderer.setSize(w,220,false);this.composer!.setSize(w,220);this.camera.aspect=w/220;this.camera.updateProjectionMatrix();}this.model.userData.animate(now/1000);this.composer!.render();}}
}
