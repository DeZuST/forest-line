import * as THREE from 'three';
export const bots=[];
export function createCombat(scene,camera,world){
 const state={health:100,ammo:30,grenades:3,wave:0,kills:0,reload:0,ended:false};
 const mat=new THREE.MeshStandardMaterial({color:0x505b43,roughness:1});
 const dark=new THREE.MeshStandardMaterial({color:0x262b28,roughness:.7});
 const bodyGeo=new THREE.BoxGeometry(.55,.7,.32),headGeo=new THREE.SphereGeometry(.19,8,6),legGeo=new THREE.BoxGeometry(.17,.65,.19);
 const ray=new THREE.Raycaster(),direction=new THREE.Vector3();let cooldown=0,intermission=3,trigger=false,kick=0;
 const hud=document.createElement('div');hud.style.cssText='position:fixed;right:24px;top:24px;text-align:right;white-space:pre-line;pointer-events:none';document.body.append(hud);
 const gun=new THREE.Group();camera.add(gun);scene.add(camera);
 function part(w,h,d,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),dark);m.position.set(x,y,z);gun.add(m);}
 part(.12,.14,.6,.28,-.27,-.55);part(.045,.045,.45,.28,-.24,-1);part(.08,.27,.12,.28,-.43,-.5);part(.16,.18,.25,.28,-.26,-.23);
 const flash=new THREE.Mesh(new THREE.SphereGeometry(.09,6,4),new THREE.MeshBasicMaterial({color:0xffdd8b}));flash.position.set(.28,-.24,-1.23);gun.add(flash);flash.visible=false;
 const grenades=[],effects=[];const grenadeGeo=new THREE.SphereGeometry(.09,8,6);
 function active(){return document.pointerLockElement===document.querySelector('canvas')&&!state.ended;}
 document.addEventListener('mousedown',e=>{if(e.button===0&&active())trigger=true;});document.addEventListener('mouseup',()=>trigger=false);document.addEventListener('pointerlockchange',()=>trigger=false);
 document.addEventListener('keydown',e=>{if(!active()||e.repeat)return;if(e.code==='KeyR'&&state.ammo<30&&!state.reload)state.reload=2.2;if(e.code==='KeyG'&&state.grenades){state.grenades--;camera.getWorldDirection(direction);const mesh=new THREE.Mesh(grenadeGeo,dark);mesh.position.copy(camera.position);scene.add(mesh);grenades.push({mesh,velocity:direction.clone().multiplyScalar(15).add(new THREE.Vector3(0,5,0)),time:2});}});
 function spawn(){state.wave++;state.grenades=Math.min(3,state.grenades+1);for(let i=0;i<5+state.wave*2;i++){const mesh=new THREE.Group();const body=new THREE.Mesh(bodyGeo,mat);body.position.y=1.05;mesh.add(body);const head=new THREE.Mesh(headGeo,dark);head.position.y=1.65;mesh.add(head);for(const x of [-.16,.16]){const leg=new THREE.Mesh(legGeo,mat);leg.position.set(x,.35,0);mesh.add(leg);}const rifle=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.7),dark);rifle.position.set(.25,1.1,-.3);mesh.add(rifle);mesh.position.set((Math.random()-.5)*65,0,-38-Math.random()*30);scene.add(mesh);bots.push({mesh,hp:100,phase:Math.random()*6,shoot:2+Math.random()*3,flank:i%3===0,cover:i%world.covers.length});}}
 function hurt(bot,damage){if(bot.hp<=0)return;bot.hp-=damage;if(bot.hp<=0){state.kills++;scene.remove(bot.mesh);}}
 function shot(){state.ammo--;cooldown=.11;kick=.045;flash.visible=true;camera.getWorldDirection(direction);ray.set(camera.position,direction);const live=bots.filter(b=>b.hp>0);const hits=ray.intersectObjects([...world.solids,...live.map(b=>b.mesh)],true);if(hits.length){const hit=hits[0];const bot=live.find(b=>b.mesh===hit.object.parent);if(bot)hurt(bot,hit.object.geometry===headGeo?100:38);}}
 function blast(position){for(const b of bots)if(b.hp>0)hurt(b,Math.max(0,130*(1-b.mesh.position.distanceTo(position)/7)));const d=camera.position.distanceTo(position);if(d<7)state.health=Math.max(0,state.health-70*(1-d/7));const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:0xe9a35b,transparent:true,opacity:.6}));mesh.position.copy(position);scene.add(mesh);effects.push({mesh,time:.4});}
 return {state,update(dt){if(!active())return;cooldown-=dt;kick*=Math.exp(-dt*20);flash.visible=cooldown>.075;gun.rotation.x=kick;gun.position.y=state.reload?-.22*Math.sin(state.reload/2.2*Math.PI):0;
 if(state.reload){state.reload=Math.max(0,state.reload-dt);if(!state.reload)state.ammo=30;}else if(trigger&&cooldown<=0&&state.ammo)shot();
 for(const g of grenades){g.time-=dt;g.velocity.y-=9.8*dt;g.mesh.position.addScaledVector(g.velocity,dt);if(g.mesh.position.y<.1){g.mesh.position.y=.1;g.velocity.y=Math.abs(g.velocity.y)*.3;g.velocity.x*=.8;g.velocity.z*=.8;}if(g.time<=0){blast(g.mesh.position);scene.remove(g.mesh);}}for(let i=grenades.length-1;i>=0;i--)if(grenades[i].time<=0)grenades.splice(i,1);
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.time-=dt;e.mesh.scale.addScalar(dt*12);e.mesh.material.opacity=Math.max(0,e.time);if(e.time<=0){scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();effects.splice(i,1);}}
 for(const b of bots){if(b.hp<=0)continue;b.phase+=dt;const cover=world.covers[b.cover];const target=b.flank?new THREE.Vector3(camera.position.x>0?24:-24,0,-7):cover.clone();if(b.phase>9)target.set(camera.position.x,0,-6);const delta=target.sub(b.mesh.position);delta.y=0;if(delta.length()>1)b.mesh.position.addScaledVector(delta.normalize(),dt*(b.flank?2.3:1.6));b.mesh.lookAt(camera.position.x,0,camera.position.z);b.mesh.scale.y=(!b.flank&&b.phase<9&&delta.length()<1)?.65:1;b.shoot-=dt;if(b.shoot<=0){b.shoot=1.8+Math.random()*2;const origin=b.mesh.position.clone().add(new THREE.Vector3(0,1.5*b.mesh.scale.y,0));direction.subVectors(camera.position,origin);const distance=direction.length();ray.set(origin,direction.normalize());const blocked=ray.intersectObjects(world.solids,false).some(h=>h.distance<distance);if(!blocked&&Math.random()<.6)state.health=Math.max(0,state.health-7);}}
 if(!bots.some(b=>b.hp>0)){intermission-=dt;if(intermission<=0){bots.length=0;spawn();intermission=5;}}
 hud.textContent=`ЗДОРОВЬЕ ${Math.ceil(state.health)} · ВОЛНА ${state.wave}\n${state.reload?'ПЕРЕЗАРЯДКА':state.ammo+' / ∞'} · ГРАНАТЫ ${state.grenades}\nПоражено: ${state.kills} · Осталось: ${bots.filter(b=>b.hp>0).length}`;
 if(state.health<=0){state.ended=true;document.exitPointerLock();document.querySelector('#error').textContent='Позиция потеряна. Обновите страницу для нового боя.';}
 },getKick:()=>kick};
}
