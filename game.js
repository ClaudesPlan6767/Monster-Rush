import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const $ = s => document.querySelector(s);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91c9db);
scene.fog = new THREE.Fog(0x91c9db, 34, 95);
const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .05, 140);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
camera.position.set(0,1.65,0);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdaf7ff,0x314c39,2.1));
const sun = new THREE.DirectionalLight(0xffffff,2.1); sun.position.set(8,20,10); sun.castShadow=true; scene.add(sun);
const material = (color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(110,110),material(0x477b57));
floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);

const solids=[];
function addBox(x,y,z,w,h,d,color=0x88775f){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));
 mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
 solids.push({x,z,hx:w/2,hz:d/2,top:y+h/2,bottom:y-h/2});
 return mesh;
}
// Arena boundaries and climbable structures
for(let i=0;i<20;i++){
 const a=i*Math.PI/10, x=Math.cos(a)*23, z=Math.sin(a)*23;
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.48,3.3,8),material(0x60452d));
 trunk.position.set(x,1.65,z);scene.add(trunk);
 const leaves=new THREE.Mesh(new THREE.SphereGeometry(2.0,10,8),material(0x28754c));
 leaves.position.set(x,4.1,z);scene.add(leaves);
}
addBox(-5,1.1,-5,4,2.2,4,0x8c765e);
addBox(6,1.5,-8,3,3,3,0x7d9294);
addBox(8,1,-1,5,2,2,0x91765a);
addBox(-9,1,-10,3,2,5,0x7d9294);
addBox(-3,.6,8,6,1.2,2,0x987d5c);
addBox(12,1.4,8,3,2.8,3,0x778c91);

function makeMonkey(x,z,color=0x43a9ff){
 const g=new THREE.Group(), fur=material(color), dark=material(0x17202a);
 const body=new THREE.Mesh(new THREE.SphereGeometry(.47,14,12),fur);body.position.y=.9;body.scale.set(.82,1.13,.68);g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.34,14,12),fur);head.position.y=1.55;g.add(head);
 for(const s of [-1,1]){
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.05,8,8),dark);eye.position.set(s*.13,1.6,-.29);g.add(eye);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.62,4,8),fur);arm.position.set(s*.5,1.02,0);arm.rotation.z=s*.38;g.add(arm);
 }
 g.position.set(x,0,z);scene.add(g);return g;
}
const npcs=[];
for(let i=0;i<8;i++){const a=i*Math.PI/4;npcs.push({mesh:makeMonkey(Math.cos(a)*9,Math.sin(a)*9),alive:true,vel:new THREE.Vector3(),think:0,held:false});}

const monsterAvatar=makeMonkey(0,0,0xff4655);monsterAvatar.visible=false;
const velocity=new THREE.Vector3();
let isMonster=false, started=false, timeLeft=120, cooldown=0;
let yaw=0,pitch=0, desktopJump=0;
const keys={};
addEventListener('keydown',e=>keys[e.code]=true);
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(started&&!renderer.xr.isPresenting)renderer.domElement.requestPointerLock?.();});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.25,1.25);}});

const controllers=[renderer.xr.getController(0),renderer.xr.getController(1)];
const hands=[];
const handMat=material(0xf2c9a9);
for(const c of controllers){
 rig.add(c);
 const hand=new THREE.Mesh(new THREE.SphereGeometry(.145,14,12),handMat);c.add(hand);
 const arm=new THREE.Mesh(new THREE.CylinderGeometry(.095,.13,.72,10),material(0x3d8caa));
 arm.position.y=-.37;c.add(arm);hands.push({controller:c,previous:null,world:new THREE.Vector3(),delta:new THREE.Vector3(),grip:false,held:null,arm});
}
function gripPressed(c){
 const s=c.gamepad?.buttons;
 return !!(s && s[1] && s[1].value>.55);
}
function triggerPressed(c){
 const s=c.gamepad?.buttons;
 return !!(s && s[0] && s[0].value>.55);
}
function setMonster(){
 isMonster=true;$('#role').textContent='MONSTER';$('#role').style.color='#ff5664';$('#hint').textContent='GRIP: GRAB · SLAM TO ELIMINATE';
 monsterAvatar.visible=true;
}
function respawnNPC(n){
 n.alive=true;n.held=false;n.mesh.visible=true;n.mesh.position.set((Math.random()-.5)*22,0,(Math.random()-.5)*22);n.vel.set(0,0,0);
}
function eliminate(n){
 if(!n||!n.alive)return;
 n.alive=false;n.held=false;n.mesh.visible=false;
 setTimeout(()=>{if(started)respawnNPC(n);},4000);
}
function tryGrab(h){
 if(!isMonster||h.held)return;
 let nearest=null,dist=1.05;
 for(const n of npcs){if(!n.alive||n.held)continue;const d=n.mesh.position.clone().add(new THREE.Vector3(0,1.1,0)).distanceTo(h.world);if(d<dist){dist=d;nearest=n;}}
 if(nearest){nearest.held=true;h.held=nearest;nearest.mesh.position.copy(h.world).add(new THREE.Vector3(0,-1.05,0));}
}
function releaseGrab(h,slammed=false){
 if(!h.held)return;
 const n=h.held;h.held=null;
 if(slammed){eliminate(n);}
 else {n.held=false;n.vel.copy(velocity).multiplyScalar(.4);}
}
function clampArena(){
 const r=Math.hypot(rig.position.x,rig.position.z);
 if(r>26){rig.position.x*=26/r;rig.position.z*=26/r;velocity.x*=-.55;velocity.z*=-.55;}
}
function resolveBody(){
 // Simple body-vs-obstacle collision, retaining a little bounce.
 const p=rig.position;
 for(const o of solids){
  const dx=p.x-o.x,dz=p.z-o.z;
  if(Math.abs(dx)<o.hx+.35 && Math.abs(dz)<o.hz+.35 && p.y<o.top+.5 && p.y+1.6>o.bottom){
   const px=o.hx+.35-Math.abs(dx),pz=o.hz+.35-Math.abs(dz);
   if(px<pz){p.x=o.x+Math.sign(dx||1)*(o.hx+.36);velocity.x=Math.sign(dx||1)*Math.max(Math.abs(velocity.x)*.72,2.2);}
   else {p.z=o.z+Math.sign(dz||1)*(o.hz+.36);velocity.z=Math.sign(dz||1)*Math.max(Math.abs(velocity.z)*.72,2.2);}
  }
 }
 clampArena();
}
function updateHands(dt){
 let grounded=rig.position.y<.06;
 for(const h of hands){
  h.controller.getWorldPosition(h.world);
  if(h.previous)h.delta.copy(h.world).sub(h.previous);else h.delta.set(0,0,0);
  const grip=gripPressed(h.controller);
  if(isMonster&&grip&&!h.grip)tryGrab(h);
  if(h.held){
   h.held.mesh.position.copy(h.world).add(new THREE.Vector3(0,-1.08,0));
   // A sharp downward hand movement close to the floor counts as the game's stylized slam.
   if(h.world.y<.48&&h.delta.y<-.045)releaseGrab(h,true);
   else if(!grip)releaseGrab(h,false);
  }
  if(renderer.xr.isPresenting&&h.previous){
   // Hand-push locomotion: fast arm pull produces horizontal propulsion.
   const horizontal=new THREE.Vector3(h.delta.x,0,h.delta.z);
   const handSpeed=horizontal.length()/Math.max(dt,.001);
   if(handSpeed>.65 && h.world.y<2.0){
    const impulse=horizontal.multiplyScalar(-Math.min(1.0,handSpeed*.085)*1.9);
    velocity.x+=impulse.x;velocity.z+=impulse.z;
   }
   // Planting a hand low then pushing down launches the player upward.
   if(h.world.y<.43 && h.delta.y<-.018){
    velocity.y+=Math.min(8.5,Math.abs(h.delta.y)/Math.max(dt,.001)*.42);
    const push=new THREE.Vector3(-h.delta.x,0,-h.delta.z);
    velocity.addScaledVector(push,2.4);
   }
   // Pressing a hand into a nearby obstacle pushes away from its surface.
   if(h.world.y>.25){
    for(const o of solids){
     const dx=h.world.x-o.x,dz=h.world.z-o.z;
     if(Math.abs(dx)<o.hx+.34&&Math.abs(dz)<o.hz+.34&&h.world.y<o.top+.25){
      const px=o.hx+.34-Math.abs(dx),pz=o.hz+.34-Math.abs(dz);
      if(px<pz&&Math.abs(h.delta.x)>.006)velocity.x+=Math.sign(dx||1)*Math.abs(h.delta.x)*13;
      else if(Math.abs(h.delta.z)>.006)velocity.z+=Math.sign(dz||1)*Math.abs(h.delta.z)*13;
     }
    }
   }
  }
  h.grip=grip;
  h.previous=h.world.clone();
 }
}
function updateNPCs(dt){
 const playerPos=rig.position.clone();
 for(const n of npcs){
  if(!n.alive||n.held)continue;
  n.think-=dt;
  if(n.think<=0){
   n.think=.18+Math.random()*.24;
   const away=n.mesh.position.clone().sub(playerPos);away.y=0;
   if(away.length()<16)n.vel.copy(away.normalize().multiplyScalar(5.8));
   else n.vel.set((Math.random()-.5)*3,0,(Math.random()-.5)*3);
  }
  n.mesh.position.addScaledVector(n.vel,dt);
  const r=Math.hypot(n.mesh.position.x,n.mesh.position.z);if(r>22){n.vel.set(-n.mesh.position.x,0,-n.mesh.position.z).normalize().multiplyScalar(5); }
  if(n.vel.lengthSq()>.1)n.mesh.rotation.y=Math.atan2(n.vel.x,n.vel.z);
  if(isMonster&&n.mesh.position.distanceTo(playerPos)<1.35&&cooldown<=0){eliminate(n);cooldown=.5;}
 }
}
function desktopMove(dt){
 camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const dir=new THREE.Vector3();
 if(keys.KeyW)dir.add(forward);if(keys.KeyS)dir.sub(forward);if(keys.KeyD)dir.add(right);if(keys.KeyA)dir.sub(right);
 if(dir.lengthSq())velocity.addScaledVector(dir.normalize(),(keys.ShiftLeft?38:25)*dt);
 if(keys.Space&&rig.position.y<=.05&&desktopJump<=0){velocity.y=8.5;desktopJump=.3;}
}
let previousTime=performance.now();
function animate(){
 const now=performance.now(),dt=Math.min((now-previousTime)/1000,.035);previousTime=now;
 if(started){
  if(renderer.xr.isPresenting)updateHands(dt);else desktopMove(dt);
  velocity.y-=18*dt;
  const drag=Math.pow(renderer.xr.isPresenting?.985:.90,dt*60);
  velocity.x*=drag;velocity.z*=drag;
  rig.position.addScaledVector(velocity,dt);
  if(rig.position.y<0){rig.position.y=0;if(velocity.y<-.5)velocity.y=Math.min(0,-velocity.y*.28);else velocity.y=0;}
  resolveBody();updateNPCs(dt);
  cooldown=Math.max(0,cooldown-dt);desktopJump=Math.max(0,desktopJump-dt);
  timeLeft-=dt;if(timeLeft<=0){timeLeft=120;setMonster();}
  $('#alive').textContent='Monkeys: '+npcs.filter(n=>n.alive).length;
  $('#clock').textContent=`${String(Math.floor(timeLeft/60)).padStart(2,'0')}:${String(Math.floor(timeLeft%60)).padStart(2,'0')}`;
  monsterAvatar.position.copy(rig.position);monsterAvatar.rotation.y=yaw;
 }
 renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
$('#play').onclick=()=>{started=true;$('#menu').style.display='none';};
const vrButton=VRButton.createButton(renderer);vrButton.style.display='none';document.body.appendChild(vrButton);
$('#enter-vr').onclick=()=>{started=true;$('#menu').style.display='none';vrButton.click();};
$('#status').textContent='Ready. Use PLAY or ENTER VR.';
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
