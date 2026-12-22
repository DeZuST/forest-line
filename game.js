import * as THREE from 'three';
import {createWorld,bounds} from './world.js?v=4.1';
import {createNetwork} from './net.js?v=4.1';
import {createCombat} from './bots.js?v=4.1';
const panel=document.querySelector('#panel'),error=document.querySelector('#error');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();const world=createWorld(scene);world.setupEnvironment(renderer);
renderer.domElement.tabIndex=0;
const playing=()=>document.pointerLockElement===renderer.domElement||document.body.dataset.playing==='true';world.isPlaying=playing;
const camera=new THREE.PerspectiveCamera(88,innerWidth/innerHeight,.05,220);camera.position.set(0,.95,0);camera.rotation.order='YXZ';
const combat=createCombat(scene,camera,world);
const audio=createAudio();world.sound=audio.play;
const postScene=new THREE.Scene(),postCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const target=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,depthBuffer:true,samples:2});
const post=new THREE.ShaderMaterial({uniforms:{tDiffuse:{value:target.texture},time:{value:0},strength:{value:1},aberration:{value:.0012},grain:{value:.008}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D tDiffuse;uniform float time,strength,aberration,grain;varying vec2 vUv;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 p=vUv*2.-1.;float r=dot(p,p);vec2 uv=.5+p*(1.+strength*.075*r)*(.5/(1.+strength*.15));vec2 ca=p*aberration*r*strength;vec3 c=vec3(texture2D(tDiffuse,uv+ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-ca).b);float mask=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);c*=mask*(1.-strength*.13*r);c+=strength*grain*(hash(vUv*vec2(1920.,1080.)+fract(time)*100.)-.5);gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));
function quality(){const level=Number(document.querySelector('#quality').value);renderer.setPixelRatio(Math.min(devicePixelRatio,level>1.5?1.5:level>1?1:.8));world.setQuality(level);renderer.shadowMap.needsUpdate=true;renderer.shadowMap.enabled=level>1;target.samples=level>1.5?4:level>1?2:0;target.dispose();const size=renderer.getDrawingBufferSize(new THREE.Vector2());target.setSize(size.x,size.y);post.uniforms.strength.value=document.querySelector('#effects').checked?1:0;}
quality();
const keys=new Set();const net=createNetwork(scene,camera,combat,keys);combat.bindNetwork(net);
let yaw=0,pitch=0,last=performance.now(),stride=0,shadowTime=0,fpsTime=0,fpsFrames=0;
document.querySelector('#start').onclick=async()=>{if(combat.state.ended){combat.reset();error.textContent='';}audio.start();try{await renderer.domElement.requestPointerLock();}catch(e){document.body.dataset.playing='true';panel.style.display='none';renderer.domElement.focus();document.querySelector('#status').textContent='WASD — движение · ПКМ + мышь — обзор · ЛКМ — огонь · Esc — меню';}};
document.addEventListener('pointerlockchange',()=>{document.body.dataset.playing='false';panel.style.display=document.pointerLockElement===renderer.domElement?'none':'grid';keys.clear();});
document.addEventListener('mousemove',e=>{if(!playing()||(!document.pointerLockElement&&!(e.buttons&2)))return;yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.35,1.35);});
document.addEventListener('keydown',e=>{if(e.code==='Escape'&&!document.pointerLockElement){document.body.dataset.playing='false';panel.style.display='grid';keys.clear();}if(playing()){keys.add(e.code);if(['Space','Tab'].includes(e.code))e.preventDefault();}});document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
document.querySelector('#quality').onchange=quality;document.querySelector('#effects').onchange=quality;document.querySelector('#volume').oninput=e=>audio.volume(Number(e.target.value));
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);quality();});
function frame(now){requestAnimationFrame(frame);const elapsed=(now-last)/1000;const dt=Math.min(elapsed,.05);fpsTime+=elapsed;fpsFrames++;last=now;let moving=false;if(playing()&&combat.state.health>0){let x=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),z=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));const length=Math.hypot(x,z);moving=length>0;if(moving){x/=length;z/=length;const speed=keys.has('KeyC')?1.5:keys.has('ShiftLeft')?5:3;camera.position.x=THREE.MathUtils.clamp(camera.position.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*speed*dt,-bounds.x,bounds.x);camera.position.z=THREE.MathUtils.clamp(camera.position.z+(-x*Math.sin(yaw)+z*Math.cos(yaw))*speed*dt,-bounds.z,bounds.z);stride+=dt*speed*2.7;}}
 const targetY=keys.has('KeyC')?.05:.95;camera.position.y=THREE.MathUtils.lerp(camera.position.y,targetY+(moving?Math.sin(stride)*.035:0),1-Math.exp(-dt*12));net.update(dt);combat.update(dt);camera.rotation.set(pitch+combat.getKick(),yaw,moving?Math.cos(stride*.5)*.008:0);audio.update(camera,dt,moving);combat.animate?.(stride,moving);post.uniforms.time.value=now*.001;if(now-shadowTime>200){renderer.shadowMap.needsUpdate=true;shadowTime=now;}renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCamera);if(fpsTime>.5){document.querySelector('#fps').textContent=Math.round(fpsFrames/fpsTime)+' FPS';fpsTime=0;fpsFrames=0;const assets=world.getTextureStatus();document.querySelector('#assets').textContent=assets.failed?'Часть текстур недоступна':assets.loaded<15?'Загрузка материалов…':'';}}
requestAnimationFrame(frame);

function createAudio(){
 let ctx,master,wind,reverb,noise,stepClock=0;let volume=.5;
 function start(){if(ctx){ctx.resume();return;}const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;ctx=new Audio();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const data=noise.getChannelData(0);let brown=0;for(let i=0;i<data.length;i++){brown=(brown+Math.random()*.04-.02)/1.02;data[i]=brown*3;}
 const impulse=ctx.createBuffer(2,ctx.sampleRate*.65,ctx.sampleRate);for(let c=0;c<2;c++){const d=impulse.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)*.25;}reverb=ctx.createConvolver();reverb.buffer=impulse;reverb.connect(master);
 wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true;const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=650;const gain=ctx.createGain();gain.gain.value=.18;wind.connect(filter).connect(gain).connect(master);wind.start();const gust=ctx.createOscillator(),gustGain=ctx.createGain();gust.frequency.value=.13;gustGain.gain.value=.07;gust.connect(gustGain).connect(gain.gain);gust.start();
 }
 function play(kind,position){if(!ctx||ctx.state!=='running')return;const now=ctx.currentTime,explosion=kind==='blast',foot=kind==='step',reload=kind==='reload';const duration=explosion?1.2:foot?.12:reload?.16:.22;
 const source=ctx.createBufferSource();source.buffer=noise;source.playbackRate.value=explosion?.5:foot?.8:reload?2:3.2;
 const filter=ctx.createBiquadFilter();filter.type=foot?'lowpass':'bandpass';filter.frequency.value=explosion?180:foot?350:reload?1900:1300;filter.Q.value=.7;
 const envelope=ctx.createGain();envelope.gain.setValueAtTime(explosion?2.5:foot?.25:reload?.18:1.6,now);envelope.gain.exponentialRampToValueAtTime(.001,now+duration);
 const panner=ctx.createPanner();panner.panningModel='HRTF';panner.distanceModel='inverse';panner.refDistance=3;panner.maxDistance=140;panner.rolloffFactor=1;const p=position||new THREE.Vector3();panner.positionX.value=p.x;panner.positionY.value=p.y;panner.positionZ.value=p.z;source.connect(filter).connect(envelope).connect(panner);panner.connect(master);panner.connect(reverb);source.start();source.stop(now+duration);
 if(!foot&&!reload){const low=ctx.createOscillator(),g=ctx.createGain();low.frequency.setValueAtTime(explosion?90:150,now);low.frequency.exponentialRampToValueAtTime(35,now+duration);g.gain.setValueAtTime(explosion?.8:.25,now);g.gain.exponentialRampToValueAtTime(.001,now+duration);low.connect(g).connect(panner);low.start();low.stop(now+duration);}
 source.onended=()=>{source.disconnect();filter.disconnect();envelope.disconnect();panner.disconnect();};
 }
 return {start,play,volume(value){volume=value;if(master)master.gain.setTargetAtTime(value,ctx.currentTime,.05);},update(camera,dt,moving){if(!ctx)return;const l=ctx.listener,forward=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);if(l.positionX){for(const [axis,key] of [['X','x'],['Y','y'],['Z','z']]){l['position'+axis].value=camera.position[key];l['forward'+axis].value=forward[key];l['up'+axis].value=up[key];}}else{l.setPosition(camera.position.x,camera.position.y,camera.position.z);l.setOrientation(forward.x,forward.y,forward.z,up.x,up.y,up.z);}if(moving){stepClock-=dt;if(stepClock<=0){play('step',camera.position);stepClock=.4;}}else stepClock=0;}};
}
