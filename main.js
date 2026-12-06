import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const $=id=>document.getElementById(id), canvas=$('view');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<760?1.35:1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8bb4c6);scene.fog=new THREE.FogExp2(0x9bb9bd,.0034);
const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.1,900);
scene.add(new THREE.HemisphereLight(0xd9edff,0x526044,2.0));const sun=new THREE.DirectionalLight(0xffe2b5,3.1);sun.position.set(-90,140,65);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<760?1024:2048,innerWidth<760?1024:2048);sun.shadow.camera.left=-130;sun.shadow.camera.right=130;sun.shadow.camera.top=130;sun.shadow.camera.bottom=-130;scene.add(sun);
const mat=(color,rough=.85,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const mats={grass:mat(0x527b48),sand:mat(0xc9b887),road:mat(0x45494b),concrete:mat(0x777b78),wall:mat(0xb7aa91),roof:mat(0x554b46),dark:mat(0x222b32),leaf:mat(0x315d39),trunk:mat(0x59432e),water:new THREE.MeshStandardMaterial({color:0x367e91,roughness:.22,metalness:.12}),glass:new THREE.MeshStandardMaterial({color:0x83b8c4,roughness:.2,metalness:.35}),loot:mat(0xa96cff),metal:mat(0x525b63,.35,.75)};
// High-resolution PBR texture set (4K terrain albedo + 2K detail maps).
const textureLoader=new THREE.TextureLoader();
const pbrTextures={};
function loadPbrSet(name, repeatX=1, repeatY=1){
  const textureCap=innerWidth<760?1024:4096;
  const load=(suffix,color=false)=>{const t=textureLoader.load(`assets/textures/${name}_${suffix}.jpg`,tex=>{const img=tex.image;if(img&&Math.max(img.width,img.height)>textureCap){const scale=textureCap/Math.max(img.width,img.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);tex.image=c;tex.needsUpdate=true;}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=Math.min(innerWidth<760?2:8,renderer.capabilities.getMaxAnisotropy());if(color)t.colorSpace=THREE.SRGBColorSpace;return t;};
  return {map:load('albedo',true),normalMap:load('normal'),roughnessMap:load('roughness')};
}
const pbr={grass:loadPbrSet('grass',16,16),concrete:loadPbrSet('concrete',2,2),asphalt:loadPbrSet('asphalt',9,9),linen:loadPbrSet('linen',2,2),skin:loadPbrSet('skin',1,1)};
function applyPbr(material,set){material.map=set.map;material.normalMap=set.normalMap;material.roughnessMap=set.roughnessMap;material.color.set(0xffffff);material.roughness=.94;material.needsUpdate=true;}
applyPbr(mats.grass,pbr.grass);applyPbr(mats.concrete,pbr.concrete);applyPbr(mats.wall,pbr.concrete);applyPbr(mats.road,pbr.asphalt);
const groundGeo=new THREE.PlaneGeometry(520,520,100,100);groundGeo.rotateX(-Math.PI/2);const pos=groundGeo.attributes.position;for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i);pos.setY(i,Math.sin(x*.027)*1.7+Math.cos(z*.031)*1.5+Math.sin((x+z)*.014)*2.1);}groundGeo.computeVertexNormals();const ground=new THREE.Mesh(groundGeo,mats.grass);ground.receiveShadow=true;scene.add(ground);
// Coastal water and sandy edge
const sea=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),mats.water);sea.rotation.x=-Math.PI/2;sea.position.y=-3.6;scene.add(sea);
const islandEdge=new THREE.Mesh(new THREE.CylinderGeometry(178,190,13,96,1,true),mat(0x746d51));islandEdge.position.y=-5;scene.add(islandEdge);
function box(parent,x,y,z,sx,sy,sz,material,shadow=true){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
function building(x,z,w,d,h,style=0){
  const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
  const wallMat=mats.wall.clone();wallMat.color.setHex(style===1?0xc3c5bd:0xe1d7c4);
  const trim=mat(style===1?0x5d6561:0x75685a), floorMat=mats.concrete.clone();
  const t=.42, door=1.55, frontZ=d/2;
  // Floor, roof and four structural walls; the front wall is split around a real doorway.
  box(g,0,.10,0,w-.2,.20,d-.2,floorMat,false);
  box(g,0,h+.12,0,w+.65,.34,d+.65,mats.roof);
  box(g,-(w+door)/4,h/2,frontZ,(w-door)/2,h,t,wallMat);
  box(g,(w+door)/4,h/2,frontZ,(w-door)/2,h,t,wallMat);
  box(g,0,(h+2.45)/2,frontZ,door,h-2.45,t,wallMat);
  box(g,0,h/2,-d/2,w,h,t,wallMat);
  box(g,-w/2,h/2,0,t,h,d,wallMat);box(g,w/2,h/2,0,t,h,d,wallMat);
  // Interior skirting, pillars, light fixtures and windows.
  for(const side of [-1,1]){
    box(g,side*(w/2-.28),1.35,0,.12,2.7,.12,trim,false);
    box(g,side*(w/2+.015),h*.60,-d*.17,.04,h*.25,d*.22,mats.glass,false);
    box(g,side*(w/2+.045),h*.60,-d*.17,.055,.08,d*.24,trim,false);
  }
  for(const side of [-1,1]){
    box(g,side*w*.25,h*.62,-d/2-.015,w*.19,h*.23,.045,mats.glass,false);
    box(g,side*w*.25,h*.62,-d/2-.045,.07,h*.27,.06,trim,false);
  }
  box(g,0,.06,frontZ+.24,door+.12,.12,.48,mats.concrete,false);
  box(g,0,2.45,0,1.7,.06,1.7,mats.metal,false);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),new THREE.MeshBasicMaterial({color:0xffd58b}));lamp.position.set(0,h-.38,0);g.add(lamp);
  return g;
}
// road network
for(let [x,z,w,d] of [[0,0,12,300],[-70,15,160,9],[75,-48,130,9],[0,95,210,8]]){box(scene,x,.04,z,w,.08,d,mats.road,false);for(let i=-Math.floor((w>d?w:d)/9);i<Math.floor((w>d?w:d)/9);i++)if(w>d)box(scene,x+i*9,.095,z,.15,.025,.5,mat(0xd7cda7),false);else box(scene,x,.095,z+i*9,.5,.025,.15,mat(0xd7cda7),false);}
// named districts
building(-48,-38,18,15,9);building(-25,-45,15,18,7);building(42,-68,22,16,11,1);building(68,-65,17,16,8);building(-80,42,24,18,10,1);building(-48,62,16,15,7);building(70,55,23,18,10);building(95,20,16,14,8);building(5,110,20,16,8);
// trees as instanced meshes
const trunkGeo=new THREE.CylinderGeometry(.35,.55,5,7),crownGeo=new THREE.IcosahedronGeometry(2.7,1),trunks=new THREE.InstancedMesh(trunkGeo,mats.trunk,260),crowns=new THREE.InstancedMesh(crownGeo,mats.leaf,260);let dummy=new THREE.Object3D(),count=0;for(let i=0;i<260;i++){let a=Math.random()*Math.PI*2,r=35+Math.random()*130,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<17||Math.abs(z)<17)continue;let y=Math.sin(x*.027)*1.7+Math.cos(z*.031)*1.5+Math.sin((x+z)*.014)*2.1;dummy.position.set(x,y+2.5,z);dummy.scale.setScalar(.7+Math.random()*.8);dummy.updateMatrix();trunks.setMatrixAt(count,dummy.matrix);dummy.position.y=y+6;dummy.scale.setScalar(.8+Math.random()*.8);dummy.rotation.set(Math.random(),Math.random()*6,Math.random());dummy.updateMatrix();crowns.setMatrixAt(count,dummy.matrix);count++;}trunks.count=count;crowns.count=count;trunks.castShadow=true;crowns.castShadow=true;scene.add(trunks,crowns);
// rocks, fences, street lamps
for(let i=0;i<75;i++){let x=(Math.random()-.5)*290,z=(Math.random()-.5)*290;if(Math.abs(x)<18&&Math.abs(z)<18)continue;let r=.6+Math.random()*1.8;let rock=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),mat(0x77786e));rock.position.set(x,r*.55,z);rock.scale.y=.55;rock.castShadow=true;scene.add(rock);}
for(let i=0;i<22;i++){let x=-100+i*9;box(scene,x,2,-10,.18,4,.18,mats.metal);box(scene,x,3.9,-10,3,.15,.15,mats.metal);}
// Player character: custom multi-part humanoid, tactical clothing and face details
const player=new THREE.Group();scene.add(player);const skin=mat(0xc58e69),shirt=mat(0xddd4c2),pants=mat(0x303b48),shoe=mat(0x171b20),hair=mat(0x241c19),gold=mat(0xc49a4c,.28,.7);
let baseCharacterModel=null, playerRig=null, rifleModel=null, crateModel=null;
const gltfLoader=new GLTFLoader();
const avatarMaterials={
  fabric:new THREE.MeshStandardMaterial({map:pbr.linen.map,normalMap:pbr.linen.normalMap,roughnessMap:pbr.linen.roughnessMap,roughness:.88}),
  pants:new THREE.MeshStandardMaterial({map:pbr.linen.map,normalMap:pbr.linen.normalMap,roughnessMap:pbr.linen.roughnessMap,color:0x343a43,roughness:.94}),
  skin:new THREE.MeshStandardMaterial({map:pbr.skin.map,normalMap:pbr.skin.normalMap,roughnessMap:pbr.skin.roughnessMap,color:0xffffff,roughness:.72}),
  hair:new THREE.MeshStandardMaterial({color:0x211b19,roughness:.92}),
  metal:new THREE.MeshStandardMaterial({color:0xb99a54,metalness:.72,roughness:.32}),
  shoe:new THREE.MeshStandardMaterial({color:0x141719,roughness:.48,metalness:.08}),
  eye:new THREE.MeshStandardMaterial({color:0x201b18,roughness:.3})
};
function styleCharacter(root){root.traverse(o=>{if(!o.isMesh)return;const n=(o.name||'').toLowerCase();o.castShadow=true;o.receiveShadow=true;if(n.includes('skin_'))o.material=avatarMaterials.skin;else if(n.includes('fabric_'))o.material=avatarMaterials.fabric;else if(n.includes('pants_'))o.material=avatarMaterials.pants;else if(n.includes('hair_'))o.material=avatarMaterials.hair;else if(n.includes('metal_'))o.material=avatarMaterials.metal;else if(n.includes('shoe_'))o.material=avatarMaterials.shoe;else if(n.includes('eye_'))o.material=avatarMaterials.eye;});}
function collectRig(root){return {root,leftArm:root.getObjectByName('leftArmPivot'),rightArm:root.getObjectByName('rightArmPivot'),leftLeg:root.getObjectByName('leftLegPivot'),rightLeg:root.getObjectByName('rightLegPivot'),leftKnee:root.getObjectByName('leftKneePivot'),rightKnee:root.getObjectByName('rightKneePivot'),leftElbow:root.getObjectByName('leftElbowPivot'),rightElbow:root.getObjectByName('rightElbowPivot')};}
function animateRig(rig,phase,moving,sprint=false,bot=false){if(!rig)return;const swing=moving?Math.sin(phase*(sprint?12.5:9.2))*(sprint?.58:.40):Math.sin(phase*1.8)*.018;const reloadBlend=Math.min(1,reloadPose/1.15),shotBlend=Math.min(1,shotPose/.14);if(rig.leftLeg)rig.leftLeg.rotation.x=swing;if(rig.rightLeg)rig.rightLeg.rotation.x=-swing;if(rig.leftKnee)rig.leftKnee.rotation.x=Math.max(0,-swing)*.72;if(rig.rightKnee)rig.rightKnee.rotation.x=Math.max(0,swing)*.72;if(rig.leftArm)rig.leftArm.rotation.x=-.62+(bot?Math.sin(phase*5)*.08:Math.sin(phase*8)*.025)-reloadBlend*.44;if(rig.rightArm)rig.rightArm.rotation.x=-.78+(bot?Math.sin(phase*5+1)*.06:0)+reloadBlend*.58+shotBlend*.16;if(rig.leftElbow)rig.leftElbow.rotation.x=-.12-reloadBlend*.75;if(rig.rightElbow)rig.rightElbow.rotation.x=-.22-reloadBlend*.48;if(rig.root)rig.root.position.y=moving?Math.abs(Math.sin(phase*(sprint?12.5:9.2)))*.035:Math.sin(phase*1.8)*.009;}
function loadGameModels(){
  gltfLoader.load('assets/models/protagonist.glb',g=>{baseCharacterModel=g.scene;styleCharacter(baseCharacterModel);for(const c of player.children)c.visible=false;player.add(baseCharacterModel);playerRig=collectRig(baseCharacterModel);
    gltfLoader.load('assets/models/assault_rifle.glb',w=>{rifleModel=w.scene;rifleModel.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshStandardMaterial({color:0x343b42,metalness:.72,roughness:.38});o.castShadow=true;o.receiveShadow=true;}});const attachWeapon=root=>{const mount=root?.getObjectByName('weaponMount');if(mount){const weapon=rifleModel.clone(true);weapon.scale.setScalar(1);mount.add(weapon);}};attachWeapon(baseCharacterModel);for(const b of bots)if(b.rig)attachWeapon(b.rig.root);},undefined,e=>console.warn('Rifle GLB indisponível:',e));
    for(const b of bots){for(const c of b.g.children)c.visible=false;const clone=baseCharacterModel.clone(true);clone.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if((o.name||'').toLowerCase().includes('fabric_'))o.material.color.setHex(0x8e9b9d);}});b.g.add(clone);b.rig=collectRig(clone);}
  },undefined,e=>console.warn('Modelo do protagonista indisponível; usando personagem de contingência:',e);$('loading').textContent='MODELO EXTERNO INDISPONÍVEL — MODO DE CONTINGÊNCIA');
  gltfLoader.load('assets/models/supply_crate.glb',g=>{crateModel=g.scene;for(const l of loot){l.mesh.visible=false;const c=crateModel.clone(true);c.position.set(l.x,.62,l.z);c.scale.setScalar(.92);c.rotation.y=Math.random()*Math.PI*2;c.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshStandardMaterial({color:l.kind==='med'?0x617d52:0x92704b,roughness:.86});o.castShadow=true;o.receiveShadow=true;}});scene.add(c);l.mesh=c;}},undefined,e=>console.warn('Modelo de suprimentos indisponível:',e));
}

function sphere(parent,x,y,z,sx,sy,sz,material){const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m}
function limb(parent,a,b,r1,r2,material){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,v.length(),10),material);m.position.copy(A.add(B).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());m.castShadow=true;parent.add(m);return m;}
// pelvis, torso, shirt collar, head
sphere(player,0,1.02,0,.42,.3,.27,pants);const torso=new THREE.Mesh(new THREE.CylinderGeometry(.34,.43,.88,12),shirt);torso.position.y=1.62;torso.castShadow=true;player.add(torso);sphere(player,0,2.13,0,.22,.13,.2,shirt);sphere(player,0,2.42,0,.255,.32,.25,skin);sphere(player,0,2.66,-.005,.26,.12,.26,hair);sphere(player,-.255,2.43,0,.055,.11,.055,skin);sphere(player,.255,2.43,0,.055,.11,.055,skin);sphere(player,0,2.34,.22,.11,.055,.07,skin);sphere(player,0,2.22,.2,.12,.025,.025,hair);sphere(player,-.095,2.46,.218,.027,.018,.014,mat(0x211a16));sphere(player,.095,2.46,.218,.027,.018,.014,mat(0x211a16));
// shirt seams, belt, legs and arms
box(player,0,1.2,.285,.055,.65,.025,mat(0xaaa08f),false);box(player,0,1.12,.02,.72,.09,.52,gold,false);
limb(player,[-.2,.98,0],[-.23,.22,0],.18,.12,pants);limb(player,[.2,.98,0],[.23,.22,0],.18,.12,pants);sphere(player,-.23,.17,.04,.16,.12,.27,shoe);sphere(player,.23,.17,.04,.16,.12,.27,shoe);
const arms=[];for(let s of [-1,1]){limb(player,[s*.34,1.94,0],[s*.5,1.38,.12],.13,.105,shirt);limb(player,[s*.5,1.38,.12],[s*.48,1.12,.34],.105,.075,skin);sphere(player,s*.48,1.08,.36,.09,.1,.1,skin);arms.push(s);}
// rifle visible in hands
const rifle=new THREE.Group();player.add(rifle);rifle.position.set(.28,1.22,.48);rifle.rotation.x=-.05;box(rifle,0,0,0,.13,.13,.85,mats.dark);box(rifle,0,.1,-.2,.08,.06,.3,mats.metal);box(rifle,0,-.17,.03,.1,.24,.15,mat(0x3c2920));box(rifle,0,.09,.28,.06,.06,.18,mats.metal);const muzzle=new THREE.Object3D();muzzle.position.set(0,0,.48);rifle.add(muzzle);
player.position.set(0,0,12);
// collision world blockers and interiors doors as walk-through, buildings solid except doorway approximate
const obstacles=[];for(const [x,z,w,d,h] of [[-48,-38,18,15,9],[-25,-45,15,18,7],[42,-68,22,16,11],[68,-65,17,16,8],[-80,42,24,18,10],[-48,62,16,15,7],[70,55,23,18,10],[95,20,16,14,8],[5,110,20,16,8]])obstacles.push({x,z,w,d,h});
// bots with distinct silhouettes and simple state machine
const bots=[];const botMat=mat(0x343f4a),botSkin=mat(0x98715a),botVest=mat(0x6d5140);
function makeBot(x,z){const g=new THREE.Group();scene.add(g);sphere(g,0,1.0,0,.38,.28,.25,botMat);const body=new THREE.Mesh(new THREE.CylinderGeometry(.31,.39,.82,10),botVest);body.position.y=1.55;g.add(body);sphere(g,0,2.12,0,.23,.28,.22,botSkin);sphere(g,0,2.32,-.015,.24,.11,.24,hair);limb(g,[-.2,1.8,0],[-.43,1.2,.2],.12,.09,botMat);limb(g,[.2,1.8,0],[.43,1.2,.2],.12,.09,botMat);limb(g,[-.16,.88,0],[-.18,.2,0],.15,.11,pants);limb(g,[.16,.88,0],[.18,.2,0],.15,.11,pants);const gun=box(g,.28,1.2,.48,.1,.1,.65,mats.dark,false);g.position.set(x,0,z);bots.push({g,hp:100,alive:true,shoot:Math.random()*2,phase:Math.random()*8});}
for(let i=0;i<12;i++){let a=Math.PI*2*i/12,r=58+Math.random()*65;makeBot(Math.cos(a)*r,Math.sin(a)*r);}
// loot drops
const loot=[];for(let i=0;i<24;i++){let x=(Math.random()-.5)*210,z=(Math.random()-.5)*210;if(Math.abs(x)<12&&Math.abs(z)<12){x+=28;}let mesh=new THREE.Mesh(new THREE.OctahedronGeometry(.55),mats.loot);mesh.position.set(x,.8,z);mesh.castShadow=true;scene.add(mesh);loot.push({mesh,x,z,kind:i%5===0?'med':'ammo'});}
// safe zone ring
let zoneRadius=145;const ring=new THREE.Mesh(new THREE.TorusGeometry(zoneRadius,.35,8,160),new THREE.MeshBasicMaterial({color:0x9b72ff}));ring.rotation.x=Math.PI/2;ring.position.y=1;scene.add(ring);let zoneTimer=0;
// controls and state
const keys={};let started=false,paused=false,dead=false,health=100,armor=50,ammo=30,reserve=120,kills=0,medkits=2,reloading=false,fireCooldown=0,yaw=0,pitch=.22,mouseDown=false,touchFiring=false,joy={x:0,y:0},touchLook=null,lastTime=0;
const sounds={};let ambienceStarted=false,footstepTimer=0,shotPose=0,reloadPose=0;
for(const [key,file] of Object.entries({shot:'rifle_shot.wav',reload:'reload.wav',footstep:'footstep.wav',pickup:'pickup.wav',ambience:'island_ambience.wav'})){const a=new Audio(`assets/audio/${file}`);a.preload='auto';sounds[key]=a;}
function playSfx(key,volume=1){const base=sounds[key];if(!base)return;const a=base.cloneNode();a.volume=volume;a.play().catch(()=>{});}
function startAmbience(){if(ambienceStarted)return;ambienceStarted=true;sounds.ambience.loop=true;sounds.ambience.volume=.17;sounds.ambience.play().catch(()=>{});}
const muzzleFlash=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),new THREE.MeshBasicMaterial({color:0xffb34a,transparent:true,opacity:.95}));muzzleFlash.visible=false;scene.add(muzzleFlash);const muzzleLight=new THREE.PointLight(0xff8a32,0,7);scene.add(muzzleLight);let muzzleTimer=0;
const raycaster=new THREE.Raycaster();const forward=new THREE.Vector3();const clock=new THREE.Clock();
function say(t){$('message').textContent=t;clearTimeout(say.timer);say.timer=setTimeout(()=>$('message').textContent='',1800)}
function updateHud(){ $('healthFill').style.width=health+'%';$('healthNum').textContent=Math.ceil(health);$('armorFill').style.width=armor+'%';$('armorNum').textContent=Math.ceil(armor);$('ammo').textContent=ammo;$('kills').textContent=kills;$('alive').textContent=Math.max(1,bots.filter(b=>b.alive).length+1);}
function start(){startAmbience();started=true;paused=false;dead=false;health=100;armor=50;ammo=30;reserve=120;kills=0;medkits=2;zoneRadius=145;zoneTimer=0;player.position.set(0,0,12);yaw=0;pitch=.22;for(const b of bots){b.alive=true;b.hp=100;b.g.visible=true;b.g.position.set((Math.random()-.5)*160,0,(Math.random()-.5)*160);}for(const l of loot){l.mesh.visible=true;} $('lobby').classList.add('hidden');$('pauseScreen').classList.add('hidden');$('endScreen').classList.add('hidden');$('hud').classList.remove('hidden');$('loading').textContent='';updateHud();}
function finish(win=false){dead=true;started=false;$('endTitle').textContent=win?'VITÓRIA ROYALE':'FIM DE JOGO';$('endStats').textContent=`Eliminações: ${kills} · Sobreviventes restantes: ${bots.filter(b=>b.alive).length}`;$('endScreen').classList.remove('hidden');}
function pause(){if(!started)return;paused=true;document.exitPointerLock?.();$('pauseScreen').classList.remove('hidden');}
function resume(){paused=false;$('pauseScreen').classList.add('hidden');}
$('play').onclick=start;$('again').onclick=start;$('resume').onclick=resume;$('pause').onclick=pause;$('backLobby').onclick=$('endLobby').onclick=()=>{started=false;paused=false;$('hud').classList.add('hidden');$('pauseScreen').classList.add('hidden');$('endScreen').classList.add('hidden');$('lobby').classList.remove('hidden');};
$('reload').onclick=$('reloadTouch').onclick=()=>{if(reloading||ammo===30||reserve<=0)return;reloading=true;reloadPose=1.15;playSfx('reload',.8);say('RECARREGANDO…');setTimeout(()=>{let n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;reloading=false;updateHud();},1250)};
$('medkit').onclick=()=>{if(medkits>0&&health<100){medkits--;health=Math.min(100,health+45);updateHud();say('KIT MÉDICO UTILIZADO');}else say('SEM KIT OU VIDA CHEIA');};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&started)pause();if(e.code==='KeyR')$('reload').click();if(e.code==='KeyE')collect();if(e.code==='Space')e.preventDefault();});addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('click',()=>{if(started&&!paused&&innerWidth>700)canvas.requestPointerLock?.();});document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.0022;pitch=Math.max(-.15,Math.min(.85,pitch+e.movementY*.0018));}});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&started){touchLook={x:e.clientX,y:e.clientY,id:e.pointerId};}});canvas.addEventListener('pointermove',e=>{if(touchLook&&e.pointerId===touchLook.id){yaw-=(e.clientX-touchLook.x)*.006;pitch=Math.max(-.15,Math.min(.85,pitch+(e.clientY-touchLook.y)*.004));touchLook={x:e.clientX,y:e.clientY,id:e.pointerId};}});canvas.addEventListener('pointerup',e=>{if(touchLook&&e.pointerId===touchLook.id)touchLook=null;});
function shoot(){if(!started||paused||dead||reloading||fireCooldown>0)return;if(ammo<=0){say('SEM MUNIÇÃO');return;}ammo--;fireCooldown=.14;shotPose=.14;playSfx('shot',.72);muzzleTimer=.075;muzzleFlash.visible=true;muzzleLight.intensity=5.5;muzzleFlash.position.set(player.position.x+Math.sin(yaw)*.95,player.position.y+1.48,player.position.z+Math.cos(yaw)*.95);muzzleLight.position.copy(muzzleFlash.position);updateHud();const dir=new THREE.Vector3(Math.sin(yaw),-.03,Math.cos(yaw)).normalize();raycaster.set(camera.position,dir);raycaster.far=125;const targets=bots.filter(b=>b.alive).map(b=>b.g);const hits=raycaster.intersectObjects(targets,true);if(hits.length){let target=bots.find(b=>b.alive&&b.g.getObjectById(hits[0].object.id));if(target){target.hp-=34;if(target.hp<=0){target.alive=false;target.g.visible=false;kills++;say('ELIMINAÇÃO +1');updateHud();}}}}
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&started)mouseDown=true;});addEventListener('pointerup',e=>{if(e.pointerType==='mouse')mouseDown=false;});$('fireTouch').addEventListener('pointerdown',e=>{e.preventDefault();touchFiring=true;shoot();$('fireTouch').setPointerCapture(e.pointerId);});$('fireTouch').addEventListener('pointerup',()=>{touchFiring=false;});$('fireTouch').addEventListener('pointercancel',()=>{touchFiring=false;});
function collect(){if(!started)return;let found=loot.find(l=>l.mesh.visible&&Math.hypot(l.x-player.position.x,l.z-player.position.z)<3);if(!found){say('NENHUM ITEM PRÓXIMO');return;}found.mesh.visible=false;playSfx('pickup',.75);if(found.kind==='med'){medkits++;say('KIT MÉDICO COLETADO');}else{reserve+=30;say('MUNIÇÃO +30');}updateHud();}
// Mobile joystick
const stick=$('stick'),nub=$('nub');let stickOn=false;stick.addEventListener('pointerdown',e=>{stickOn=true;stick.setPointerCapture(e.pointerId);moveStick(e);});stick.addEventListener('pointermove',e=>{if(stickOn)moveStick(e);});stick.addEventListener('pointerup',()=>{stickOn=false;joy.x=joy.y=0;nub.style.transform='translate(0,0)';});function moveStick(e){let r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),k=Math.min(1,48/(len||1));dx*=k;dy*=k;joy.x=dx/48;joy.y=dy/48;nub.style.transform=`translate(${dx}px,${dy}px)`;}
$('jumpTouch').onclick=()=>{player.userData.vy=6.5;};$('pickupTouch').onclick=collect;
function collides(x,z){for(const o of obstacles){if(Math.abs(x-o.x)<o.w/2+.65&&Math.abs(z-o.z)<o.d/2+.65){ // leave front doorway gap
if(Math.abs(x-o.x)<.9&&z>o.z+o.d/2-.9&&z<o.z+o.d/2+1.8)return false;return true;}}return false;}
function movePlayer(dt){let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y,r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;let v=new THREE.Vector3(r,0,f);if(v.length()>1)v.normalize();let speed=(keys.ShiftLeft?12:7.2);let dx=(v.x*Math.cos(yaw)+v.z*Math.sin(yaw))*speed*dt,dz=(v.z*Math.cos(yaw)-v.x*Math.sin(yaw))*speed*dt;let nx=player.position.x+dx,nz=player.position.z+dz;if(!collides(nx,player.position.z))player.position.x=nx;if(!collides(player.position.x,nz))player.position.z=nz;let vy=player.userData.vy||0;if(keys.Space&&player.position.y<=.02)vy=6.5;vy-=17*dt;player.position.y=Math.max(0,player.position.y+vy*dt);player.userData.vy=player.position.y===0?0:vy;player.rotation.y=yaw;let moving=v.length()>.1;player.userData.moving=moving;player.userData.sprinting=!!keys.ShiftLeft;if(moving){footstepTimer-=dt;if(footstepTimer<=0){playSfx('footstep',.38);footstepTimer=keys.ShiftLeft?.29:.43;}}player.position.y+=moving?Math.sin(performance.now()*.012)*.025:0;}
function updateBots(dt,t){for(const b of bots){if(!b.alive)continue;let p=b.g.position,dist=p.distanceTo(player.position);b.phase+=dt;let target=player.position.clone();if(dist>25){target.x+=Math.sin(b.phase*.5)*7;target.z+=Math.cos(b.phase*.5)*7;}if(dist>3.5){let d=target.sub(p);d.y=0;d.normalize();p.addScaledVector(d,dt*(dist>45?2.3:3.2));b.g.rotation.y=Math.atan2(d.x,d.z);}b.shoot-=dt;if(dist<27&&b.shoot<=0){b.shoot=1.1+Math.random()*1.2;if(Math.random()<.45){let dmg=5+Math.random()*7;if(armor>0){let a=Math.min(armor,dmg);armor-=a;dmg-=a;}health=Math.max(0,health-dmg);updateHud();if(health<=0)finish(false);}}if(b.rig)animateRig(b.rig,t+b.phase,dist>3.5,false,true);}}
function updateCamera(dt){let target=new THREE.Vector3(player.position.x,player.position.y+2.15,player.position.z);let distance=5.8;let cp=Math.cos(pitch),sp=Math.sin(pitch);let desired=new THREE.Vector3(target.x-Math.sin(yaw)*distance*cp,target.y+distance*sp,target.z-Math.cos(yaw)*distance*cp);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target.x+Math.sin(yaw)*1.5,target.y-.1,target.z+Math.cos(yaw)*1.5);}
function updateZone(dt){zoneTimer+=dt;if(zoneTimer>22){zoneTimer=0;zoneRadius=Math.max(28,zoneRadius-12);ring.geometry.dispose();ring.geometry=new THREE.TorusGeometry(zoneRadius,.35,8,160);say('A ZONA SEGURA ESTÁ DIMINUINDO');}ring.position.set(0,1,0);if(Math.hypot(player.position.x,player.position.z)>zoneRadius){health=Math.max(0,health-7*dt);updateHud();$('zoneText').textContent='FORA DA ZONA!';if(health<=0)finish(false);}else $('zoneText').textContent='ZONA SEGURA';}
function drawMap(){const c=$('mapCanvas'),ctx=c.getContext('2d');ctx.clearRect(0,0,160,160);ctx.fillStyle='#263d35';ctx.fillRect(0,0,160,160);ctx.strokeStyle='#9b72ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(80,80,zoneRadius/260*80,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#8a8e88';for(const o of obstacles){ctx.fillRect(80+(o.x-player.position.x)*.48-o.w*.22,80+(o.z-player.position.z)*.48-o.d*.22,o.w*.44,o.d*.44);}ctx.fillStyle='#ff6464';for(const b of bots)if(b.alive){let x=80+(b.g.position.x-player.position.x)*.48,y=80+(b.g.position.z-player.position.z)*.48;if(x>0&&x<160&&y>0&&y<160)ctx.fillRect(x-2,y-2,4,4);}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(80,80,4,0,Math.PI*2);ctx.fill();}
function frame(){requestAnimationFrame(frame);let dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;if(started&&!paused&&!dead){if(keys.KeyE){}movePlayer(dt);animateRig(playerRig,t,!!player.userData.moving,!!player.userData.sprinting,false);updateBots(dt,t);updateZone(dt);if(mouseDown||touchFiring)shoot();if(fireCooldown>0)fireCooldown-=dt;if(shotPose>0)shotPose=Math.max(0,shotPose-dt);if(reloadPose>0)reloadPose=Math.max(0,reloadPose-dt);if(muzzleTimer>0){muzzleTimer-=dt;if(muzzleTimer<=0){muzzleFlash.visible=false;muzzleLight.intensity=0;}}for(const l of loot)if(l.mesh.visible)l.mesh.rotation.y+=dt*1.2;updateCamera(dt);drawMap();if(bots.every(b=>!b.alive))finish(true);}else{camera.position.set(Math.sin(t*.08)*95,42,Math.cos(t*.08)*95);camera.lookAt(0,0,0);player.rotation.y=Math.sin(t*.25)*.35;}renderer.render(scene,camera);}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<760?1.35:1.7));});
loadGameModels();$('loading').textContent='CARREGANDO MODELOS 3D, TEXTURAS PBR E ÁUDIO…';setTimeout(()=>$('loading').textContent='',4500);frame();
