import * as THREE from 'three';
export const bounds={x:22,z:3};
export function createWorld(scene){
 const solids=[],covers=[];
 scene.background=new THREE.Color(0x858e89);scene.fog=new THREE.FogExp2(0x858e89,.022);
 scene.add(new THREE.HemisphereLight(0xc9d2d3,0x41402c,2));
 const sun=new THREE.DirectionalLight(0xe3e4d7,1.5);sun.position.set(-25,40,15);scene.add(sun);
 const mats={mud:new THREE.MeshStandardMaterial({color:0x454334,roughness:1}),wood:new THREE.MeshStandardMaterial({color:0x514b3c,roughness:1}),bag:new THREE.MeshStandardMaterial({color:0x73705a,roughness:1})};
 function box(w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);scene.add(m);solids.push(m);return m;}
 box(240,.4,100,0,-.2,-54,mats.mud);box(240,.4,100,0,-.2,54,mats.mud);box(48,.3,8,0,-1.65,0,mats.mud);
 for(const side of [-1,1]){box(48,1.5,1,0,-.75,side*4,mats.mud);for(let x=-23;x<24;x+=1.2){box(1.13,.14,7,x,-1.43,0,mats.wood);for(let row=0;row<3;row++)box(1.12,.28,.7,x+(row%2)*.15,.13+row*.25,side*4,mats.bag);const log=box(.18,1.5,.2,x,-.65,side*3.48,mats.wood);log.rotation.z=.03*Math.sin(x);}}
 let seed=73;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const trunkGeo=new THREE.CylinderGeometry(.13,.25,9,5);const branchGeo=new THREE.CylinderGeometry(.04,.1,3,4);
 for(let i=0;i<180;i++){const x=(rnd()-.5)*180,z=(rnd()<.5?-1:1)*(9+rnd()*95);const tree=new THREE.Mesh(trunkGeo,mats.wood);tree.position.set(x,4,z);tree.rotation.z=(rnd()-.5)*.16;scene.add(tree);for(let j=0;j<3;j++){const b=new THREE.Mesh(branchGeo,mats.wood);b.position.set(x+(j%2?-.7:.7),4+j*1.3,z);b.rotation.z=j%2?.7:-.7;scene.add(b);}}
 for(let i=0;i<10;i++){const x=-30+i*6,z=-15-(i%3)*7;box(2.8,1.1,1,x,.55,z,mats.mud);covers.push(new THREE.Vector3(x,0,z-1.6));}
 for(let i=0;i<35;i++){const crater=new THREE.Mesh(new THREE.TorusGeometry(1+rnd()*1.7,.25,5,16),mats.mud);crater.rotation.x=Math.PI/2;crater.position.set((rnd()-.5)*100,.03,(rnd()<.5?-1:1)*(10+rnd()*45));scene.add(crater);}
 return {solids,covers};
}
