import * as THREE from 'three';
import {createWorld,bounds} from './world.js?v=3.1';
import {createNetwork} from './net.js?v=3.1';
import {createCombat} from './bots.js?v=3.1';
const panel=document.querySelector('#panel'),error=document.querySelector('#error');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();const world=createWorld(scene);
const camera=new THREE.PerspectiveCamera(88,innerWidth/innerHeight,.05,220);camera.position.set(0,.95,0);camera.rotation.order='YXZ';
const combat=createCombat(scene,camera,world);
const keys=new Set();const net=createNetwork(scene,camera,combat,keys);combat.bindNetwork(net);
let yaw=0,pitch=0,last=performance.now(),stride=0;
document.querySelector('#start').onclick=async()=>{try{await renderer.domElement.requestPointerLock();}catch(e){error.textContent='Не удалось захватить мышь. Нажмите кнопку снова.';}};
document.addEventListener('pointerlockchange',()=>{panel.style.display=document.pointerLockElement===renderer.domElement?'none':'grid';keys.clear();});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==renderer.domElement)return;yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.35,1.35);});
document.addEventListener('keydown',e=>{if(document.pointerLockElement===renderer.domElement){keys.add(e.code);if(['Space','Tab'].includes(e.code))e.preventDefault();}});document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
document.querySelector('#quality').onchange=e=>renderer.setPixelRatio(Math.min(devicePixelRatio,Number(e.target.value)));
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.05);last=now;let moving=false;if(document.pointerLockElement===renderer.domElement&&combat.state.health>0){let x=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),z=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));const length=Math.hypot(x,z);moving=length>0;if(moving){x/=length;z/=length;const speed=keys.has('KeyC')?1.5:keys.has('ShiftLeft')?5:3;camera.position.x=THREE.MathUtils.clamp(camera.position.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*speed*dt,-bounds.x,bounds.x);camera.position.z=THREE.MathUtils.clamp(camera.position.z+(-x*Math.sin(yaw)+z*Math.cos(yaw))*speed*dt,-bounds.z,bounds.z);stride+=dt*speed*2.7;}}
 const targetY=keys.has('KeyC')?.05:.95;camera.position.y=THREE.MathUtils.lerp(camera.position.y,targetY+(moving?Math.sin(stride)*.035:0),1-Math.exp(-dt*12));net.update(dt);combat.update(dt);camera.rotation.set(pitch+combat.getKick(),yaw,moving?Math.cos(stride*.5)*.008:0);renderer.render(scene,camera);}
requestAnimationFrame(frame);
