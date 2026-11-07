import {NetworkFishing,LakeClient} from './network/client';
import {RemotePlayers} from './network/remote';
import {normalizeName,viewpoints} from './network/protocol';
import {MythicCelebration} from './world/mythic-celebration';
import {RewardPreview} from './world/reward-preview';
import {rewards,rewardById} from './core/rewards';
import {moveOnGround} from './world/movement';
import './style.css';
import * as T from 'three';
import { buildWorld, obstacles } from './world/scene';
import { walkingHeight } from './world/walking';
import { terrainHeight, terrainCoverage } from './world/terrain';
import settlement from './world/settlement.json';
import { Avatar } from './world/avatar';
import { buildingAt, canWalk, isWater, onPier, shoreline, waterBodies, waterHeight } from './world/geography';
import { Fishing, RARITIES, RARITY_INFO, rarityForWait, type CatchRecord } from './core/fishing';
import { loadRecords, saveRecords } from './core/storage';

const icons: Record<string,string> = {
 mountain:'<path d="m2 17 7-11 4 6 3-4 6 9M6 11l3 2 3-2"/>',
 book:'<path d="M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Z"/>',
 sound:'<path d="m11 5-5 4H3v6h3l5 4ZM15 8q5 4 0 8m3-11q8 7 0 14"/>',
 mute:'<path d="m11 5-5 4H3v6h3l5 4ZM16 9l5 6m0-6-5 6"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 3v.1"/>',
 rod:'<path d="m4 21 9-16q1-2 3-1c2 1 3 4 3 6v6q0 4-3 3l-1-2m-9-3 3 2M13 5l2-2"/>',
 wave:'<path d="M8 13 5 8q-1-2 1-2l4 5-3-7q0-2 2-1l4 7-1-7q1-2 2 0l2 7 1-5q2-1 2 1v9q0 6-6 6-4 0-6-4l-4-4q0-2 2-1l3 2"/>',
 fish:'<path d="M17 12c-5-8-12-7-15 0 3 7 10 8 15 0Zm0 0 5-5v10Z"/><circle cx="6" cy="11" r=".7"/><path d="m9 6 3-3 2 4m-5 10 3 3 2-4"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 leaf:'<path d="M20 3C7 2 2 8 6 15s14 4 14-12ZM5 20l9-11"/>',
 reset:'<path d="M4 9a8 8 0 1 1 0 7m0-12v5h5"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
};
const icon=(name:string,cls='')=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${icons[name]}</svg>`;
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`
<canvas id="world" tabindex="0" aria-label="야스나 호수 3D 세계. WASD 또는 방향키로 이동, 드래그로 시점 회전, F로 낚시"></canvas><div class="vignette"></div>
<div class="hud">
  <header class="brand"><div class="lake-stamp" aria-hidden="true">${icon('mountain')}</div><div><h1>야스나 호수</h1><p>오늘도, 느긋하게</p></div></header>
  <div class="place"><span class="dot"></span> 북쪽 호숫가 <span style="opacity:.5"> / </span> 산책 중</div>
  <nav class="top-actions" aria-label="메뉴"><button id="journal" class="glass journal-button">${icon('book')}<span>발견 도감</span><span id="catch-count">0</span></button><button id="sound" class="glass round" aria-label="자연 소리 켜기" title="자연 소리 켜기">${icon('mute')}</button><button id="help" class="glass round" aria-label="조작 방법" title="조작 방법">${icon('help')}</button></nav>
  <div id="mythic-announcement" role="status" aria-live="polite" hidden></div>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>
  <div class="location-note"><strong>고요함을 낚는 곳</strong>46°28′ N &nbsp; 13°47′ E<br>Jezero Jasna · Julian Alps</div>
  <div id="fishing-card" class="glass fishing-card" hidden></div>
  <div class="controls"><div id="status" class="status" role="status" aria-live="polite"></div><div class="action-tray glass"><button id="cast" class="cast">${icon('rod')}<span>낚싯대 던지기</span><kbd>F</kbd></button><button id="greet" class="emote" title="손 흔들어 인사하기">${icon('wave')}<span>인사</span></button><button id="show" class="emote" disabled title="먼저 낚시로 포획 기록을 남겨 주세요" aria-describedby="show-hint">${icon('fish')}<span>자랑</span></button></div><div class="help-line"><span class="desktop-hint"><kbd>W A S D</kbd> 이동 &nbsp; · &nbsp; </span>화면 드래그로 둘러보기 <span class="desktop-hint"> &nbsp; · &nbsp; 스크롤로 거리 조절</span></div><span id="show-hint">처음 포획한 뒤 자랑할 수 있어요.</span></div>
  <div id="joystick" class="joystick" role="group" aria-label="터치 이동 조이스틱"><i></i><span>움직이기</span></div>
  <select id="viewpoint" aria-label="전망 장소 이동"><option value="lake">북쪽 호숫가</option><option value="village">마을 바라보기</option><option value="street">마을 산책길</option><option value="resort">리조트 앞</option></select><button id="reset-view" class="view-button">${icon('reset')} 시점 정면으로</button>
  <div class="mini-map"><span class="north">N ↑</span><canvas id="map" width="240" height="212" aria-label="두 호수와 현재 위치"></canvas><p>JEZERO JASNA</p></div>
</div>
<dialog id="journal-modal" class="modal" aria-labelledby="journal-title"><div class="modal-inner"><div class="modal-head"><div><div class="eyebrow">나의 호숫가 수첩</div><h2 id="journal-title">발견 도감</h2></div><button class="close" aria-label="도감 닫기">${icon('close')}</button></div><p class="intro">이 호수에서 만난 작은 순간들.<br>물고기 10종 · 뜻밖의 물건 10종 · 신화의 보물 10종을 찾아보세요.</p><div class="journal-tabs" role="group" aria-label="도감 분류"><button data-filter="all" aria-pressed="true">모두</button><button data-filter="common" aria-pressed="false">물고기</button><button data-filter="rare" aria-pressed="false">물건</button><button data-filter="very-rare" aria-pressed="false">신화</button></div><div id="collection"></div><p class="modal-footer">기록은 이 브라우저에 저장됩니다. 최근 2,000개의 기록을 보관합니다.<br>중복 발견도 추억으로 기록됩니다. 물고기 목록은 재미를 위한 구성입니다.</p></div></dialog>
<dialog id="help-modal" class="modal" aria-labelledby="help-title"><div class="modal-inner"><div class="modal-head"><div><div class="eyebrow">호숫가 안내소</div><h2 id="help-title">천천히, 호수 곁으로</h2></div><button class="close" aria-label="도움말 닫기">${icon('close')}</button></div><p class="intro">호숫가를 걷다가 마음에 드는 물가에서 낚싯대를 던져 보세요.</p><div class="keys"><b>WASD / 방향키</b><span>이동 · 모바일은 왼쪽 조이스틱</span><b>화면 드래그</b><span>시점 회전 · 스크롤로 확대/축소</span><b>F / 낚싯대 버튼</b><span>앞쪽 물 위로 던지기</span><b>물 클릭 / 탭</b><span>가까운 물에 원하는 지점으로 던지기</span><b>5–15초 기다리기</b><span>자동으로 건져 올려요. 오래 기다릴수록 더 희귀한 기록이 됩니다.</span><b>Esc / 취소</b><span>진행 중인 낚시 취소</span><b>인사 / 자랑</b><span>낚시 중에도 인사할 수 있어요. 자랑은 첫 포획 후 열립니다.</span></div><div class="divider"></div><p class="intro">실제 야스나 호수의 지도와 사진을 참고한 첫 번째 탐험판입니다. 호수·건물 배치·길은 지도 데이터, 산은 공개 고도 데이터를 사용했습니다. 리조트 외관과 숲·시설은 사진을 참고해 재구성한 근사입니다.</p><p class="modal-footer">공용 호수 최대 30명 · 닉네임은 본인 인증이 아닙니다<br><a href="https://kranjska-gora.si/en/attractions/jasna-lake" target="_blank" rel="noreferrer">사진·장소 참고: Kranjska Gora 관광청</a><br>호수·마을 지도: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors · ODbL</a><br>자연·건축 재질: <a href="https://polyhaven.com" target="_blank" rel="noreferrer">Poly Haven · CC0</a><br>지역 지형: GURS DMR1 · CC BY 4.0<br>배경산: Mapzen Terrain Tiles · Copernicus EU-DEM / USGS<br><a href="/data/ATTRIBUTION.md" target="_blank" rel="noreferrer">자료 출처·라이선스·정확도</a></p></div></dialog>
<div id="loading" class="loading"><div><h2>JASNA</h2><p>호숫가로 가는 중…</p></div></div>`;
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
let toastUntil=0;
function toast(message:string){$('toast').textContent=message;$('toast').classList.add('visible');toastUntil=performance.now()+4000;}
const store={getItem:(key:string)=>localStorage.getItem(key),setItem:(key:string,value:string)=>localStorage.setItem(key,value)};
const loaded=loadRecords(store);let records:CatchRecord[]=loaded.records;
let storageWarning=loaded.unavailable;
const fishing=new NetworkFishing();
const rewardPreview=new RewardPreview();
let renderer:T.WebGLRenderer;
try{renderer=new T.WebGLRenderer({canvas:$<HTMLCanvasElement>('world'),antialias:true,powerPreference:'high-performance'});}catch{app.innerHTML='<div class="error"><h1>호수를 열 수 없어요</h1><p>이 브라우저에서 WebGL을 사용할 수 없습니다. 브라우저의 하드웨어 가속을 켜거나 최신 Chrome 또는 Safari에서 다시 열어 주세요.</p></div>';throw new Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,window.innerWidth<760?1.5:1.8));renderer.setSize(window.innerWidth,window.innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const {scene,waters,updateVegetation,updateShadows}=await buildWorld(renderer);
const camera=new T.PerspectiveCamera(53,window.innerWidth/window.innerHeight,.1,50000);
const reference=import.meta.env.DEV? (await import('./dev/reference-panel')).setupReference():null;
const walkthrough=import.meta.env.DEV?(await import('./dev/walkthrough')).setupWalkthrough(obstacles):null;
const mythicCelebration=new MythicCelebration(scene);
const avatar=new Avatar(scene);if(reference)avatar.group.visible=false;
let yaw=0,pitch=.14,distance=11;
const target=new T.Vector3(),castTarget=new T.Vector3();
const bobber=new T.Mesh(new T.SphereGeometry(.11,12,8),new T.MeshStandardMaterial({color:'#d86342',emissive:'#7e2716',emissiveIntensity:.2}));bobber.visible=false;scene.add(bobber);
const bobberTop=new T.Mesh(new T.SphereGeometry(.07,10,6),new T.MeshStandardMaterial({color:'#f8e6b9'}));bobberTop.position.y=.12;bobber.add(bobberTop);
const lineGeometry=new T.BufferGeometry().setFromPoints(Array.from({length:25},()=>new T.Vector3()));
const line=new T.Line(lineGeometry,new T.LineBasicMaterial({color:'#f4ebce',transparent:true,opacity:.72}));line.frustumCulled=false;line.visible=false;scene.add(line);
const ring=new T.Mesh(new T.RingGeometry(.45,.49,48),new T.MeshBasicMaterial({color:'#eef1ce',transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.12;scene.add(ring);
const ripples=Array.from({length:3},()=>{const r=new T.Mesh(new T.RingGeometry(.95,1,64),new T.MeshBasicMaterial({color:'#d4eee0',transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false}));r.rotation.x=-Math.PI/2;r.visible=false;scene.add(r);return r;});
const canvas=$<HTMLCanvasElement>('world');const keys=new Set<string>();let moveX=0,moveY=0;
let isDragging=false,dragX=0,dragY=0,dragDistance=0,pointerStart=0,activePointer:number|null=null;
function modalOpen(){return !!document.querySelector('dialog[open]');}
function defaultTarget(){const p=avatar.group.position;return target.set(p.x-Math.sin(yaw)*12,.1,p.z+Math.cos(yaw)*12);}
function validTarget(v:T.Vector3){return isWater(v.x,v.z)&&Math.hypot(v.x-avatar.group.position.x,v.z-avatar.group.position.z)<20;}
function cast(v=defaultTarget()){
  if(modalOpen())return;
  if(fishing.phase==='result'){fishing.reset();return;}
  if(fishing.active)return;
  if(!validTarget(v)){toast('가까운 물을 바라본 뒤 던져 주세요.');return;}
  castTarget.copy(v).setY(waterHeight(v.x,v.z)!+.12);avatar.group.rotation.y=Math.atan2(v.x-avatar.group.position.x,v.z-avatar.group.position.z);
  fishing.target={x:v.x,z:v.z};if(fishing.cast(true))keys.clear();
}
canvas.addEventListener('pointerdown',e=>{if(activePointer!==null)return;activePointer=e.pointerId;isDragging=true;dragX=e.clientX;dragY=e.clientY;dragDistance=0;pointerStart=performance.now();canvas.setPointerCapture(e.pointerId);canvas.focus();});
canvas.addEventListener('pointermove',e=>{if(!isDragging||e.pointerId!==activePointer)return;const dx=e.clientX-dragX,dy=e.clientY-dragY;dragDistance+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.004;pitch=T.MathUtils.clamp(pitch+dy*.003,-.12,1.1);dragX=e.clientX;dragY=e.clientY;});
canvas.addEventListener('pointerup',e=>{if(e.pointerId!==activePointer)return;isDragging=false;activePointer=null;if(dragDistance<7&&performance.now()-pointerStart<500){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1),camera);const hit=new T.Vector3();for(const body of waterBodies){if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-body.height),hit)&&waterHeight(hit.x,hit.z)===body.height&&isWater(hit.x,hit.z)){cast(hit);break;}}}});
canvas.addEventListener('pointercancel',()=>{isDragging=false;activePointer=null;});
canvas.addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance+e.deltaY*.009,5,23);},{passive:false});
window.addEventListener('keydown',e=>{if(modalOpen())return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyF','Escape'].includes(e.code))e.preventDefault();if(e.code==='KeyF'&&!e.repeat)cast();else if(e.code==='Escape'){if(!fishing.cancel())fishing.reset();}else keys.add(e.code);});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();moveX=moveY=0;isDragging=false;activePointer=null;});
const joystick=$('joystick');let joyId:number|null=null;
function updateJoy(e:PointerEvent){const rect=joystick.getBoundingClientRect();const dx=e.clientX-rect.left-50,dy=e.clientY-rect.top-50,len=Math.hypot(dx,dy),s=Math.min(1,35/Math.max(1,len));moveX=dx*s/35;moveY=-dy*s/35;joystick.querySelector('i')!.style.transform=`translate(${dx*s}px,${dy*s}px)`;}
joystick.addEventListener('pointerdown',e=>{if(joyId!==null)return;joyId=e.pointerId;joystick.setPointerCapture(e.pointerId);updateJoy(e);});joystick.addEventListener('pointermove',e=>{if(joyId===e.pointerId)updateJoy(e);});
function stopJoy(){joyId=null;moveX=moveY=0;joystick.querySelector('i')!.style.transform='';}
joystick.addEventListener('pointerup',stopJoy);joystick.addEventListener('pointercancel',stopJoy);
let currentView="lake";

$<HTMLSelectElement>('viewpoint').onchange=()=>{const selector=$<HTMLSelectElement>('viewpoint');if(fishing.active){toast('낚시를 마치거나 취소한 뒤 이동해 주세요.');selector.value=currentView;return;}const v=viewpoints[selector.value as keyof typeof viewpoints];currentView=selector.value;if(fishing.online){if(!fishing.connected)return;network?.send({type:"travel",view:selector.value as keyof typeof viewpoints});}fishing.reset();avatar.group.position.set(v.x,.37,v.z);yaw=v.yaw;avatar.group.rotation.y=-yaw;pitch=.14;distance=11;keys.clear();toast(selector.selectedOptions[0].text+'에 도착했어요.');};
const requestedView=new URLSearchParams(location.search).get('view');if(requestedView&&requestedView in viewpoints){currentView=requestedView;const v=viewpoints[requestedView as keyof typeof viewpoints];avatar.group.position.set(v.x,.37,v.z);yaw=v.yaw;avatar.group.rotation.y=-yaw;$<HTMLSelectElement>('viewpoint').value=requestedView;}
$('cast').onclick=()=>cast();$('reset-view').onclick=()=>{yaw=0;pitch=.14;distance=11;};
$('greet').onclick=()=>{avatar.play('greet',performance.now());if(fishing.online)network?.send({type:'greet'});toast('안녕! 호수에서 만나요.');};
$('show').onclick=()=>{const last=records.at(-1);if(!last)return;if(fishing.online&&last.speciesId)network?.send({type:'show',reward:last.speciesId});avatar.setReward(last.speciesId);avatar.play('show',performance.now(),last.rarity);toast(`${rewardById.get(last.speciesId??'')?.name??'이전 탐험의 기록'}을 자랑하고 있어요!`);};
function refreshCollection(){
  document.querySelectorAll<HTMLButtonElement>('.journal-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter==='all')));
  $('show-hint').hidden=records.length>0;$('catch-count').textContent=`${new Set(records.map(r=>r.speciesId).filter(Boolean)).size}/30`;$<HTMLButtonElement>('show').disabled=records.length===0;$('show').title=records.length?'마지막 발견 자랑하기':'먼저 낚시로 포획 기록을 남겨 주세요';
  $('collection').innerHTML=`<div class="rarity-grid">${(['common','rare','very-rare'] as const).map(r=>`<div class="rarity-cell"><span class="count">${records.filter(c=>c.rarity===r).length}</span><small>${RARITY_INFO[r].label}</small><small class="range">${RARITY_INFO[r].range}</small></div>`).join('')}</div>${records.length?`<div class="section-label">최근 포획 기록 · ${records.length}</div><div class="records">${records.slice(-50).reverse().map(r=>`<div class="record"><span class="record-icon">${rewardById.get(r.speciesId??'')?.icon??'✨'}</span><div class="record-text">${rewardById.get(r.speciesId??'')?.name??'이전 탐험의 기록'}<small>${new Date(r.caughtAt).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${(r.waitMs/1000).toFixed(1)}초 기다림</small></div><span class="badge">${RARITY_INFO[r.rarity].label}</span></div>`).join('')}</div>`:`<div class="empty">${icon('fish')}<br>아직 비어 있는 첫 페이지.<br>호수에 낚싯대를 던져 첫 기록을 남겨 보세요.</div>`}`;
  $('collection').insertAdjacentHTML('afterbegin',`<div class="discovery-grid">${rewards.map(item=>{const count=records.filter(r=>r.speciesId===item.id).length;return `<div data-tier="${item.tier}" class="discovery ${count?'found':'locked'} ${item.tier}" title="${count?item.description:'아직 발견하지 못했어요'}"><span>${count?item.icon:'?'}</span><b>${count?item.name:'미발견'}</b><small>${RARITY_INFO[item.tier].label} · ${count}개</small></div>`;}).join('')}</div>`);
}
document.querySelectorAll<HTMLButtonElement>('.journal-tabs button').forEach(button=>button.onclick=()=>{document.querySelectorAll('.journal-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));document.querySelectorAll<HTMLElement>('.discovery').forEach(slot=>slot.hidden=button.dataset.filter!=='all'&&slot.dataset.tier!==button.dataset.filter);});
for(const [button,id] of [['journal','journal-modal'],['help','help-modal']]){const dialog=$<HTMLDialogElement>(id);$(button).onclick=()=>{keys.clear();stopJoy();refreshCollection();dialog.showModal();};dialog.querySelector<HTMLButtonElement>('.close')!.onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener('close',()=>canvas.focus());}
refreshCollection();
function updatePhase(){
  const phase=fishing.phase,card=$('fishing-card');card.hidden=phase==='idle';card.dataset.phase=phase;card.dataset.tier=fishing.result?.rarity??'';const castButton=$<HTMLButtonElement>('cast');castButton.disabled=fishing.active;castButton.querySelector('span')!.textContent=phase==='result'?'다시 호수로':fishing.active?'낚시 중…':'낚싯대 던지기';
  if(phase==='casting')card.innerHTML='<div class="eyebrow">퐁당!</div><h2>물 위에 작은 인사</h2><p>찌가 물에 닿으면 기다림이 시작돼요.</p><button class="cancel">낚시 취소</button>';
  if(phase==='waiting')card.innerHTML='<div class="eyebrow">둥실둥실</div><h2>기다림도 여행의 일부</h2><p>물결을 바라보세요. 자동으로 건져 올려요.</p><div class="progress"><i></i></div><p><span id="wait-time">0.0</span>초 &nbsp; / &nbsp; 최대 15초</p><button class="cancel">낚시 취소</button>';
  if(phase==='retrieving')card.innerHTML='<div class="eyebrow">찌가 움직여요!</div><h2>무언가 찾아왔어요!</h2><p>천천히 건져 올리는 중…</p><button class="cancel">낚시 취소</button>';
  if(phase==='result'&&fishing.result){const r=fishing.result;const info=RARITY_INFO[r.rarity];card.innerHTML=`<div class="eyebrow">오늘의 발견!</div><div class="reward-emblem ${r.rarity==='very-rare'?'mythic':''}">${rewardById.get(r.speciesId??'')?.icon??'✨'}</div><h2 style="color:${info.color}">${rewardById.get(r.speciesId??'')?.name??info.label}</h2><p>${info.label} · ${(r.waitMs/1000).toFixed(1)}초의 기다림<br>${rewardById.get(r.speciesId??'')?.description??'오래된 탐험의 추억이에요.'}</p>`;const reward=rewardById.get(r.speciesId??'');if(reward)rewardPreview.show(reward,card.querySelector('.reward-emblem')!);avatar.setReward(r.speciesId);avatar.play('show',performance.now(),r.rarity);}
  const cancel=card.querySelector<HTMLButtonElement>('.cancel');if(cancel)cancel.onclick=()=>{fishing.cancel();toast('낚시를 취소했어요.');};
}
fishing.subscribe(e=>{if(e.type==='catch'&&e.record){if(!records.some(r=>r.id===e.record!.id)){records=[...records,e.record].slice(-2000);if(!fishing.online&&e.record.rarity==='very-rare'){const reward=rewardById.get(e.record.speciesId??'');mythicCelebration.trigger(castTarget,reward?.color??'#f9d985',performance.now());const announcement=$('mythic-announcement');announcement.textContent=`✦ 신화 출현 · ${reward?.name??'신화의 보물'} ✦`;announcement.hidden=false;}if(!saveRecords(store,records)){storageWarning=true;toast('저장 공간을 사용할 수 없어 이번 기록은 현재 세션에만 남아요.');}refreshCollection();}}updatePhase();});
let audio:AudioContext|null=null,soundOn=false,audioGain:GainNode|null=null;
$('sound').onclick=async()=>{
  try{if(!audio){audio=new AudioContext();audioGain=audio.createGain();audioGain.gain.value=0;audioGain.connect(audio.destination);const buffer=audio.createBuffer(1,audio.sampleRate*8,audio.sampleRate);const data=buffer.getChannelData(0);let b=0;for(let i=0;i<data.length;i++){b=(b+(Math.random()*2-1)*.02)/1.02;data[i]=b*3;}const source=audio.createBufferSource();source.buffer=buffer;source.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=600;source.connect(filter).connect(audioGain);source.start();}await audio.resume();soundOn=!soundOn;audioGain!.gain.setTargetAtTime(soundOn?.28:0,audio.currentTime,.8);$('sound').innerHTML=icon(soundOn?'sound':'mute');$('sound').classList.toggle('sound-on',soundOn);$('sound').setAttribute('aria-label',soundOn?'자연 소리 끄기':'자연 소리 켜기');}catch{toast('이 브라우저에서 소리를 재생할 수 없어요.');}
};
document.addEventListener('visibilitychange',()=>{keys.clear();stopJoy();if(!document.hidden){fishing.tick();if(soundOn)void audio?.resume();}else void audio?.suspend();});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
const map=$<HTMLCanvasElement>('map').getContext('2d')!;
function drawMap(){map.clearRect(0,0,240,212);const scale=.53;const mx=(x:number)=>105+x*scale,mz=(z:number)=>128+z*scale;map.fillStyle='#d7c9a27a';for(const b of settlement.buildings){map.save();map.translate(mx(b.x),mz(b.z));map.rotate(-b.rotation);map.fillRect(-b.width*scale/2,-b.depth*scale/2,b.width*scale,b.depth*scale);map.restore();}map.strokeStyle='#ddd5b044';map.lineWidth=1;for(const r of settlement.roads){map.beginPath();r.points.forEach(([x,z],i)=>i?map.lineTo(mx(x),mz(z)):map.moveTo(mx(x),mz(z)));map.stroke();}map.fillStyle='#8fbdb1';map.strokeStyle='#c1c9a466';map.lineWidth=5;map.beginPath();shoreline.forEach(([x,z],i)=>{if(i===0)map.moveTo(mx(x),mz(z));else map.lineTo(mx(x),mz(z));});map.closePath();map.stroke();map.fill();const p=avatar.group.position;map.save();map.translate(mx(p.x),mz(p.z));map.rotate(yaw);map.fillStyle='#fff4cb';map.beginPath();map.moveTo(0,8);map.lineTo(-4,-4);map.lineTo(4,-4);map.closePath();map.fill();map.restore();}
const shadowPosition=new T.Vector3(Infinity,Infinity,Infinity);let shadowAngle=NaN;
let last=performance.now(),frame=0,lastStatus='';const rodTip=new T.Vector3();
function animate(){requestAnimationFrame(animate);const now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;if(document.hidden)return;fishing.tick();if(fishing.online&&fishing.connected&&!fishing.active&&now-lastMoveSent>=100){network?.send({type:"move",x:avatar.group.position.x,z:avatar.group.position.z,angle:avatar.group.rotation.y});lastMoveSent=now;}mythicCelebration.update(now);$('mythic-announcement').hidden=!mythicCelebration.group.visible;
  let forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+moveY;
  let side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+moveX;
  const moving=(!fishing.online||fishing.connected)&&!walkthrough&&!fishing.active&&!modalOpen()&&Math.hypot(forward,side)>.08;
  if(moving){const len=Math.max(1,Math.hypot(forward,side));forward/=len;side/=len;const dx=(-Math.sin(yaw)*forward-Math.cos(yaw)*side)*dt*4.8,dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)*dt*4.8;const p=avatar.group.position;moveOnGround(p,dx,dz,obstacles);avatar.group.rotation.y=Math.atan2(dx,dz);if(fishing.phase==='result')fishing.reset();}
  if(walkthrough){const stop=walkthrough.sample(now);if(stop){avatar.group.position.x=stop.x;avatar.group.position.z=stop.z;yaw=stop.leg>=10?Math.PI:Math.atan2(stop.x,-stop.z+25);}}
  const p=avatar.group.position;p.y=walkingHeight(p.x,p.z)-(onPier(p.x,p.z)?0:.04);avatar.animate(now,moving,fishing.phase);updateShadows(!shadowPosition.equals(p)||shadowAngle!==avatar.group.rotation.y||fishing.active||fishing.phase==='result'||avatar.emote!==null);shadowPosition.copy(p);shadowAngle=avatar.group.rotation.y;
  const camTarget=new T.Vector3(p.x,p.y+2.6,p.z);let clearDistance=distance;for(let d=1.5;d<distance;d+=.35){if(buildingAt(p.x+Math.sin(yaw)*Math.cos(pitch)*d,p.z-Math.cos(yaw)*Math.cos(pitch)*d,.3)&&camTarget.y+Math.sin(pitch)*d<terrainHeight(p.x+Math.sin(yaw)*Math.cos(pitch)*d,p.z-Math.cos(yaw)*Math.cos(pitch)*d)+8){clearDistance=Math.max(1.5,d-.4);break;}}camera.position.set(p.x+Math.sin(yaw)*Math.cos(pitch)*clearDistance,camTarget.y+Math.sin(pitch)*clearDistance,p.z-Math.cos(yaw)*Math.cos(pitch)*clearDistance);camera.lookAt(camTarget);
  for(const water of waters)water.material.uniforms.time.value+=dt*.45;updateVegetation(now/1000);
  const candidate=defaultTarget(),valid=validTarget(candidate);ring.visible=fishing.phase==='idle'&&valid;ring.position.set(candidate.x,(waterHeight(candidate.x,candidate.z)??0)+.08,candidate.z);ring.scale.setScalar(1+Math.sin(now*.002)*.08);
  const status=fishing.phase==='idle'?(valid?'호수는 서두르지 않아요. 준비되면 던져 보세요.':'물가로 걸어가 가까운 물을 바라보세요.'):fishing.phase==='result'?'새로운 순간이 도감에 담겼어요.':'찌를 던진 자리에서 잠시 쉬어 가요.';
  if(status!==lastStatus){$('status').innerHTML=icon('leaf')+status;lastStatus=status;}
  const elapsed=Date.now()-fishing.startedAt;bobber.visible=line.visible=fishing.active;
  if(fishing.active){avatar.tip.getWorldPosition(rodTip);let f=1;
    if(fishing.phase==='casting'){f=Math.min(1,elapsed/fishing.config.castMs);bobber.position.lerpVectors(rodTip,castTarget,f);bobber.position.y+=Math.sin(f*Math.PI)*3;}
    else if(fishing.phase==='retrieving'){f=T.MathUtils.clamp((Date.now()-fishing.landedAt-fishing.waitMs)/fishing.config.retrieveMs,0,1);bobber.position.lerpVectors(castTarget,rodTip,f);bobber.position.y+=Math.sin(f*Math.PI)*1.4;}
    else bobber.position.copy(castTarget).setY(castTarget.y+Math.sin(now*.006)*.045);
    if(fishing.phase==='retrieving'){avatar.setReward(fishing.pendingReward?.id??null);avatar.token.visible=true;avatar.token.position.copy(avatar.group.worldToLocal(bobber.position.clone()));avatar.token.rotation.z=now*.008;}
    const pos=line.geometry.attributes.position;for(let i=0;i<25;i++){const t=i/24;pos.setXYZ(i,T.MathUtils.lerp(rodTip.x,bobber.position.x,t),T.MathUtils.lerp(rodTip.y,bobber.position.y,t)-Math.sin(t*Math.PI)*.35,T.MathUtils.lerp(rodTip.z,bobber.position.z,t));}pos.needsUpdate=true;
  }
  ripples.forEach((r,i)=>{r.visible=fishing.phase==='waiting';if(r.visible){const f=((now*.00045+i/3)%1);r.position.set(castTarget.x,castTarget.y-.07+i*.005,castTarget.z);r.scale.setScalar(.2+f*1.8);(r.material as T.MeshBasicMaterial).opacity=(1-f)*.38;}});
  if(fishing.phase==='waiting'){const elapsed=fishing.elapsedWait();const time=$('wait-time');if(time)time.textContent=(elapsed/1000).toFixed(1);const bar=document.querySelector<HTMLElement>('.progress i');if(bar)bar.style.transform=`scaleX(${elapsed/15000})`;}
  if(now>toastUntil)$('toast').classList.remove('visible');
  if(frame++%5===0){drawMap();const place=document.querySelector('.place')!;place.innerHTML=`<span class="dot"></span> ${p.z<-90?'야스나 마을':p.x>65?'호숫가 산책길':p.z>12?'남쪽 호숫가':'북쪽 호숫가'} <span style="opacity:.5"> / </span> 산책 중`;}if(reference){const r=reference.frame.getBoundingClientRect();if(canvas.dataset.referenceSize!==`${Math.round(r.width)}x${Math.round(r.height)}`){renderer.setSize(Math.round(r.width),Math.round(r.height),false);canvas.dataset.referenceSize=`${Math.round(r.width)}x${Math.round(r.height)}`;}canvas.style.left=r.left+'px';canvas.style.top=r.top+'px';canvas.style.width=r.width+'px';canvas.style.height=r.height+'px';renderer.render(scene,reference.camera);}else {remotes.update(now,camera,avatar.group.position);renderer.render(scene,camera);}
  if(fishing.phase==='result')rewardPreview.render(now);
  if(frame===1){$('loading').classList.add('done');if(loaded.recovered)toast('손상된 저장 기록을 복구했어요. 유효한 기록만 불러왔습니다.');else if(storageWarning)toast('저장을 사용할 수 없어 현재 세션에서만 기록됩니다.');}
}
let network:LakeClient|null=null,lastMoveSent=0;
const remotes=new RemotePlayers(scene,toast);
const social=document.createElement('section');social.className='lake-social glass';social.innerHTML='<strong id="lake-number">함께 걷는 호수</strong><p id="connection-state" role="status">닉네임을 입력해 입장해 주세요.</p><button id="invite" disabled>친구 초대 링크 복사</button><button id="online-entry">온라인 입장</button>';document.querySelector('.hud')!.append(social);
const entry=document.createElement('dialog');entry.className='modal entry-modal';entry.innerHTML='<form class="modal-inner"><div class="eyebrow">함께 걷는 야스나 호수</div><h2>어떤 이름으로 만날까요?</h2><p>공백 정리 후 2–12자 · 중복 이름 가능<br>로그인 없이 임시 이름으로 입장해요.</p><input id="nickname" aria-label="닉네임" maxlength="40" required autocomplete="nickname"><p id="entry-status" role="status">공용 호수에서 최대 30명이 함께 산책해요.</p><button type="submit">공용 호수 입장 / 재시도</button><button id="other-lake" type="button" hidden>다른 공용 호수 입장</button><button id="solo" type="button">혼자 플레이</button><p class="modal-footer">무료 서버는 15분간 수신 트래픽이 없으면 쉬어요. 다음 접속 때 약 1분 준비할 수 있어요.</p></form>';document.body.append(entry);
const nickname=$<HTMLInputElement>('nickname');try{nickname.value=localStorage.getItem('jasna.nickname')??'';}catch{}
let token='';try{token=localStorage.getItem('jasna.session')??'';}catch{}if(!token){token=crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint8Array(20)),x=>x.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('jasna.session',token);}catch{}}
function enterOnline(lake=new URLSearchParams(location.search).get('lake')??undefined){const name=normalizeName(nickname.value);if([...name].length<2||[...name].length>12){$('entry-status').textContent='닉네임을 2–12자로 입력해 주세요.';return;}if(!fishing.online&&fishing.active){$('entry-status').textContent='혼자 낚시를 마치거나 취소한 뒤 입장해 주세요.';return;}try{localStorage.setItem('jasna.nickname',name);}catch{}network?.stop();remotes.clear();fishing.online=true;fishing.connected=false;fishing.clear();
 network=new LakeClient(token,name,event=>{
 if(event.type==='welcome'){fishing.connected=true;entry.close();$('invite').removeAttribute('disabled');$('online-entry').hidden=true;const self=event.players.find(p=>p.id===event.self)!;avatar.group.position.set(self.x,walkingHeight(self.x,self.z),self.z);fishing.apply(self.fish,network!.offset);castTarget.set(self.fish.target.x,(waterHeight(self.fish.target.x,self.fish.target.z)??0)+.12,self.fish.target.z);remotes.sync(event.players,event.self);event.mythics.forEach(e=>remotes.mythic(e,network!.offset));$('lake-number').textContent=`호수 ${event.lake} · ${event.players.length}/30명`;}
 if(event.type==='snapshot'){remotes.sync(event.players,network!.self);$('lake-number').textContent=`호수 ${network!.lake} · ${event.players.length}/30명`;const self=event.players.find(p=>p.id===network!.self);if(self){fishing.apply(self.fish,network!.offset);castTarget.set(self.fish.target.x,(waterHeight(self.fish.target.x,self.fish.target.z)??0)+.12,self.fish.target.z);}}
 if(event.type==='catch'&&event.playerId===network!.self){fishing.confirmed(event.record);network!.send({type:'ack',catchId:event.record.id});}
 if(event.type==='mythic')remotes.mythic(event.effect,network!.offset);
 if(event.type==='error'){if(event.position)avatar.group.position.set(event.position.x,walkingHeight(event.position.x,event.position.z),event.position.z);if(event.code==='full'){$('other-lake').hidden=false;$('entry-status').textContent=event.message;}else toast(event.message);}
 },status=>{$('connection-state').textContent=status;$('entry-status').textContent=status;if(status!=='연결됨'){fishing.connected=false;$('invite').setAttribute('disabled','');$('online-entry').hidden=false;}});
 fishing.send=network.send;network.connect(lake);
}
entry.querySelector('form')!.onsubmit=e=>{e.preventDefault();enterOnline();};$('other-lake').onclick=()=>{network?.stop();if(network)network.lake='';const url=new URL(location.href);url.searchParams.delete('lake');history.replaceState(null,'',url);enterOnline();};
$('solo').onclick=()=>{network?.stop();remotes.clear();fishing.online=false;fishing.connected=false;fishing.clear();entry.close();$('connection-state').textContent='혼자 플레이 · 기록은 이 브라우저에 저장';$('lake-number').textContent='나만의 호수';$('online-entry').hidden=false;$('invite').setAttribute('disabled','');};
$('online-entry').onclick=()=>{if(fishing.active&&!fishing.online){toast('낚시를 마치거나 취소한 뒤 온라인에 입장해 주세요.');return;}entry.showModal();};
$('invite').onclick=async()=>{if(!network?.lake)return;const url=new URL(location.href);url.searchParams.set('lake',network.lake);url.searchParams.delete('view');try{await navigator.clipboard.writeText(url.href);toast('친구 초대 링크를 복사했어요.');}catch{prompt('친구에게 이 주소를 공유해 주세요.',url.href);}};
entry.addEventListener('cancel',e=>e.preventDefault());entry.showModal();
animate();
// Read-only development diagnostics for browser QA, excluded from the production build.
if(import.meta.env.DEV)Object.defineProperty(window,'__jasna',{get:()=>({network:{self:network?.self,lake:network?.lake,connected:fishing.connected,remoteCount:remotes.players.size},walkthrough:walkthrough?.report(),terrainCoverage:{...terrainCoverage},reference:reference?.report(),mythicActive:mythicCelebration.group.visible,mythicOrigin:mythicCelebration.group.position.toArray(),rewardScale:avatar.token.scale.x,phase:fishing.phase,waitMs:fishing.waitMs,records:records.map(r=>({...r})),position:avatar.group.position.toArray(),target:defaultTarget().toArray(),validTarget:validTarget(defaultTarget()),emote:avatar.emote,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,buildings:settlement.buildings.length})});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('그래픽 연결이 끊겼어요. 페이지를 새로고침해 주세요.');});
