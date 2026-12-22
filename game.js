import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const status = document.querySelector('#status');
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd6e8);
scene.fog = new THREE.Fog(0x9bd6e8,32,90);
const camera = new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.05,150);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
camera.position.set(0,1.65,0);

scene.add(new THREE.HemisphereLight(0xdaf7ff,0x385040,2));
const sun = new THREE.DirectionalLight(0xffffff,2.4); sun.position.set(10,22,8); sun.castShadow=true; scene.add(sun);

const mat = (c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const groundMat=mat(0x4d805c);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(120,120),groundMat); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);

const obstacles=[];
function box(x,y,z,sx,sy,sz,color=0x738b8e){
 const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
 obstacles.push({x,z,hx:sx/2+.32,hz:sz/2+.32,top:sy}); return m;
}
// Original compact forest arena
for(let i=0;i<18;i++){
 const a=i*Math.PI*2/18, r=19;
 const x=Math.cos(a)*r,z=Math.sin(a)*r;
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,3,8),mat(0x65452c));trunk.position.set(x,1.5,z);scene.add(trunk);
 const crown=new THREE.Mesh(new THREE.SphereGeometry(2.1,10,8),mat(0x28794e));crown.position.set(x,4,z);scene.add(crown);
}
box(-5,1.2,-5,4,2.4,4,0x92765c); box(6,1.5,-8,3,3,3,0x8a9a9c);
box(8,1,-1,5,2,2,0x92765c); box(-9,1,-10,3,2,5,0x8a9a9c);
for(let i=0;i<7;i++){let x=(Math.random()-.5)*26,z=(Math.random()-.5)*26;if(Math.hypot(x,z)>5)box(x,.65,z,1.5,1.3,1.5,0xb28b55);}

const player={vel:new THREE.Vector3(), monster:false, speed:1};
const npcMat=mat(0x44a9ff), monsterMat=mat(0xff3c49);
const npcs=[];
function makeCharacter(x,z,isPlayer=false){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.SphereGeometry(.48,14,12),isPlayer?monsterMat:npcMat);body.position.y=.95;body.scale.set(.8,1.15,.65);body.castShadow=true;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.37,14,12),isPlayer?monsterMat:npcMat);head.position.y=1.65;head.castShadow=true;g.add(head);
 const eyeMat=mat(0x101820);
 for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),eyeMat);e.position.set(s*.13,1.7,-.31);g.add(e);}
 const armGeo=new THREE.CapsuleGeometry(.14,.55,4,8);
 for(const s of [-1,1]){const a=new THREE.Mesh(armGeo,isPlayer?monsterMat:npcMat);a.position.set(s*.55,1.05,0);a.rotation.z=s*.35;g.add(a);}
 g.position.set(x,0,z);scene.add(g);return g;
}
for(let i=0;i<8;i++){let a=i*Math.PI/4;const g=makeCharacter(Math.cos(a)*9,Math.sin(a)*9);npcs.push({g,alive:true,vel:new THREE.Vector3(),think:0});}
const playerAvatar=makeCharacter(0,0,true);playerAvatar.visible=false;

let started=false,roundTime=120,tagCooldown=0,mouseDown=false,yaw=0,pitch=0;
const keys={};
addEventListener('keydown',e=>keys[e.code]=true);addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(started&&!renderer.xr.isPresenting)renderer.domElement.requestPointerLock?.();});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.002));}});
camera.rotation.order='YXZ';

const controllers=[];
for(let i=0;i<2;i++){const c=renderer.xr.getController(i);rig.add(c);controllers.push(c);const hand=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),mat(0xf1c7a4));c.add(hand);}
let lastHands=[null,null];
function enterMonster(){player.monster=true;document.querySelector('#role').textContent='MONSTER';document.querySelector('#role').style.color='#ff5964';}
function tag(n){if(!n.alive)return;n.alive=false;n.g.visible=false;setTimeout(()=>{if(started){n.alive=true;n.g.visible=true;n.g.position.set((Math.random()-.5)*20,0,(Math.random()-.5)*20);}},2600);}
function start(){started=true;document.querySelector('#overlay').style.display='none';status.textContent='';roundTime=120;}
document.querySelector('#start').onclick=()=>{start();};
const vrBtn=VRButton.createButton(renderer);vrBtn.textContent='ENTER VR';vrBtn.disabled=false;vrBtn.style.display='none';document.body.appendChild(vrBtn);
document.querySelector('#vr').disabled=false;document.querySelector('#vr').onclick=()=>{start();vrBtn.click();};
document.querySelector('#start').addEventListener('click',()=>{});
status.textContent='Ready. Start on desktop or enter VR.';
document.querySelector('#vr').disabled=false;

function collide(pos){
 for(const o of obstacles){const dx=pos.x-o.x,dz=pos.z-o.z;if(Math.abs(dx)<o.hx&&Math.abs(dz)<o.hz&&pos.y<o.top+1.7){if(Math.abs(dx/o.hx)>Math.abs(dz/o.hz))pos.x=o.x+Math.sign(dx||1)*o.hx;else pos.z=o.z+Math.sign(dz||1)*o.hz;}}
 const r=Math.hypot(pos.x,pos.z);if(r>25){pos.x*=25/r;pos.z*=25/r;}
}
function moveDesktop(dt){
 if(renderer.xr.isPresenting)return;
 camera.rotation.set(pitch,yaw,0,'YXZ');
 const f=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 let d=new THREE.Vector3();if(keys.KeyW)d.add(f);if(keys.KeyS)d.sub(f);if(keys.KeyD)d.add(right);if(keys.KeyA)d.sub(right);
 if(d.lengthSq()){d.normalize().multiplyScalar((keys.ShiftLeft?15:9)*dt);rig.position.add(d);}
 if(keys.Space&&rig.position.y<=0.001)player.vel.y=6;
 player.vel.y-=15*dt;rig.position.y=Math.max(0,rig.position.y+player.vel.y*dt);if(rig.position.y===0)player.vel.y=0;
}
function moveVR(dt){
 const session=renderer.xr.getSession();if(!session)return;
 let impulse=new THREE.Vector3();
 controllers.forEach((c,i)=>{
  const p=new THREE.Vector3();c.getWorldPosition(p);
  if(lastHands[i]){const delta=p.clone().sub(lastHands[i]);if(delta.y<-.025&&delta.length()<.35){impulse.x-=delta.x;impulse.z-=delta.z;}}
  lastHands[i]=p;
 });
 if(impulse.lengthSq()>0){impulse.y=0;impulse.multiplyScalar(42);player.vel.add(impulse);}
 player.vel.multiplyScalar(Math.pow(.90,dt*60));player.vel.y-=18*dt;
 rig.position.addScaledVector(player.vel,dt);
 if(rig.position.y<0){rig.position.y=0;player.vel.y=Math.max(0,player.vel.y);}
}
function updateNPCs(dt){
 const p=rig.position;
 for(const n of npcs){if(!n.alive)continue;n.think-=dt;
  if(n.think<=0){n.think=.25+Math.random()*.35;const away=n.g.position.clone().sub(p);away.y=0;
   if(away.length()<14){n.vel.copy(away.normalize().multiplyScalar(5.2));}
   else {n.vel.set((Math.random()-.5)*4,0,(Math.random()-.5)*4);}
  }
  n.g.position.addScaledVector(n.vel,dt);collide(n.g.position);
  if(n.vel.lengthSq()>.1)n.g.rotation.y=Math.atan2(n.vel.x,n.vel.z);
  if(player.monster&&n.g.position.distanceTo(p)<1.45&&tagCooldown<=0){tag(n);tagCooldown=.55;}
 }
}
function animate(){
 const dt=Math.min(renderer.clock?.getDelta?.()||.016,.04);
 if(started){
  if(renderer.xr.isPresenting)moveVR(dt);else moveDesktop(dt);
  collide(rig.position);updateNPCs(dt);tagCooldown=Math.max(0,tagCooldown-dt);
  roundTime-=dt;if(roundTime<=0){roundTime=120;enterMonster();}
  const alive=npcs.filter(n=>n.alive).length;
  document.querySelector('#count').textContent='Survivors: '+alive;
  document.querySelector('#timer').textContent=`${String(Math.floor(roundTime/60)).padStart(2,'0')}:${String(Math.floor(roundTime%60)).padStart(2,'0')}`;
  playerAvatar.position.copy(rig.position);playerAvatar.rotation.y=yaw;
 }
 renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
