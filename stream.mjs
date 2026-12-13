import * as THREE from 'three';
import {distantTerrain,localTerrain} from './terrain.mjs';
import {facadeMaterial,tiledRoofMaterial} from './building-materials.mjs';

export function streamer(scene,world) {
  const available=new Set(world.tiles);
  const distant=world.skyline ? distantTerrain(scene,world) : null;
  let skylineState=distant?'pending':'unavailable';
  const loaded=new Map(), pending=new Map(), retry=new Map();
  const view=new THREE.Frustum(), projection=new THREE.Matrix4();
  const landMaterial=new THREE.MeshLambertMaterial({color:0xb6a47c});
  const roofMaterial=new THREE.MeshLambertMaterial({color:0x9b6954,side:THREE.DoubleSide});
  const windowLight={value:0};
  const walls=facadeMaterial(windowLight), roofs=tiledRoofMaterial();
  const cityMaterial=new THREE.MeshLambertMaterial({color:0xc2a58e,side:THREE.DoubleSide});
  const box=new THREE.BoxGeometry();
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const dummy=new THREE.Object3D();
  let errors=0;

  function instances(values,stride,mesh,transform) {
    for(let i=0;i<values.length;i+=stride) {
      transform(...values.slice(i,i+stride));
      dummy.updateMatrix();
      mesh.setMatrixAt(i/stride,dummy.matrix);
    }
    return mesh;
  }
  function wallAttributes(geometry,tile) {
    const count=tile.city.length/3;
    const uv=new Float32Array(count*2), spec=new Float32Array(count*4);
    for(let i=0,j=0;i<tile.facades.length;i+=7,j+=6) {
      const [length,lowA,lowB,height,floors,seed,style]=tile.facades.slice(i,i+7);
      const a=lowA/height*floors,b=lowB/height*floors;
      uv.set([0,a,length,b,0,floors,length,b,length,floors,0,floors],j*2);
      for(let k=0;k<6;k++) spec.set([length,floors,seed,style],(j+k)*4);
    }
    geometry.setAttribute('wallUV',new THREE.BufferAttribute(uv,2));
    geometry.setAttribute('wallSpec',new THREE.BufferAttribute(spec,4));
  }
  function roofAttributes(geometry,tile) {
    const finish=new Float32Array(tile.roofs.length/3*2);
    for(let i=0;i<tile.roofFinishes.length;i+=2) {
      const [seed,style]=tile.roofFinishes.slice(i,i+2);
      finish.set([seed,style,seed,style,seed,style],i*3);
    }
    geometry.setAttribute('roofFinish',new THREE.BufferAttribute(finish,2));
  }
  function make(tile) {
    const group=new THREE.Group();
    group.position.set(tile.origin[0],0,tile.origin[1]);
    if(tile.heights?.length) {
      const terrain=localTerrain(tile,world.size);
      group.add(terrain.mesh);
      group.userData.ground=terrain.sample;
      group.userData.streetTriangles=terrain.streetTriangles;
    } else if(tile.land.length) {
      group.add(instances(tile.land,4,new THREE.InstancedMesh(plane,landMaterial,tile.land.length/4),
        (x,z,w,d)=>{dummy.position.set(x+w/2,.4,z+d/2);dummy.scale.set(w,1,d);}));
    }
    if(tile.detail) {
      for(const [vertices,modern,fallback,decorate] of [
        [tile.city,walls,cityMaterial,tile.facades?.length ? wallAttributes : null],
        [tile.roofs,roofs,roofMaterial,tile.roofFinishes?.length ? roofAttributes : null]
      ]) {
        if(!vertices?.length) continue;
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
        geometry.computeVertexNormals();
        decorate?.(geometry,tile);
        group.add(new THREE.Mesh(geometry,decorate ? modern : fallback));
      }
    } else if(tile.city.length) {
      const stride=tile.cityStride || 5;
      group.add(instances(tile.city,stride,new THREE.InstancedMesh(box,cityMaterial,tile.city.length/stride),
        (x,z,w,d,h,base=0)=>{dummy.position.set(x,base+h/2,z);dummy.scale.set(w,h,d);}));
    }
    group.userData.bays=tile.bays || 0;
    group.userData.facades=tile.facades?.length/7 || 0;
    group.updateMatrixWorld(true);
    for(const mesh of group.children) mesh.userData.worldBounds=new THREE.Box3().setFromObject(mesh);
    return group;
  }
  function remove(group) {
    scene.remove(group);
    for (const mesh of group.children) {
      if(mesh.isInstancedMesh) mesh.dispose();
      else mesh.geometry.dispose();
    }
  }
  async function request(id,lod,controller) {
    try {
      const res=await fetch(`./tiles/${world.revision}/${id}-${lod}.json`,{signal:controller.signal});
      if (!res.ok) throw Error(`Tile ${res.status}`);
      const tile=await res.json();
      if (controller.signal.aborted) return;
      const group=make(tile);
      if (loaded.has(id)) remove(loaded.get(id).group);
      loaded.set(id,{group,lod}); scene.add(group);distant?.set(id,true);
      if(loaded.size>=5 && skylineState==='pending') {
        skylineState='loading';
        void distant.show().then(()=>{skylineState='ready';}).catch(error=>{
          skylineState='failed'; console.warn('Distant terrain unavailable',error);
        });
      }
      retry.delete(id);
    } catch(error) {
      if (error.name!=='AbortError') {errors++; retry.set(id,performance.now()+3000);}
    } finally {
      if (pending.get(id)?.controller===controller) pending.delete(id);
    }
  }
  function update(position) {
    const centerX=Math.floor(position.x/world.size), centerZ=Math.floor(position.z/world.size);
    const desired=new Map();
    for(let dx=-3;dx<=3;dx++) for(let dz=-3;dz<=3;dz++) {
      const ring=Math.max(Math.abs(dx),Math.abs(dz));
      if (ring>2 && Math.abs(dx)+Math.abs(dz)>4) continue;
      const id=`${centerX+dx}_${centerZ+dz}`;
      if (available.has(id)) desired.set(id,{ring,lod:ring<=1?'near':'far'});
    }
    for(const [id,{group}] of loaded) if(!desired.has(id)) {remove(group);loaded.delete(id);distant?.set(id,false);}
    for(const id of retry.keys()) if(!desired.has(id)) retry.delete(id);
    for(const [id,{controller,lod}] of pending) if(desired.get(id)?.lod!==lod) {controller.abort();pending.delete(id);}
    const queue=[...desired].sort(([,a],[,b])=>a.ring-b.ring);
    for(const [id,{lod}] of queue) {
      if (pending.size>=6) break;
      if (pending.has(id) || loaded.get(id)?.lod===lod || retry.get(id)>performance.now()) continue;
      const controller=new AbortController();
      pending.set(id,{controller,lod});
      void request(id,lod,controller);
    }
  }
  function groundAt(x,z) {
    const i=Math.floor(x/world.size),j=Math.floor(z/world.size);
    return loaded.get(`${i}_${j}`)?.group.userData.ground?.(x-i*world.size,z-j*world.size) || 0;
  }
  function cull(camera) {
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    distant?.cull(view);
    for(const {group} of loaded.values()) for(const mesh of group.children) {
      mesh.visible=view.intersectsBox(mesh.userData.worldBounds);
    }
  }
  return {update,groundAt,cull,setWindowLight:value=>{windowLight.value=value;},stats:()=>({active:loaded.size,pending:pending.size,errors,skyline:skylineState,
    streetTriangles:[...loaded.values()].reduce((n,item)=>n+(item.group.userData.streetTriangles || 0),0),
    facades:[...loaded.values()].reduce((n,item)=>n+item.group.userData.facades,0),
    bays:[...loaded.values()].reduce((n,item)=>n+item.group.userData.bays,0),
    near:[...loaded.values()].filter(item=>item.lod==='near').length})};
}
