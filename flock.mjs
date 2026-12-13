import * as T from 'three';

export const fishingAreas=[
  {x:420,z:-310,radius:143,count:7},
  {x:-1010,z:-500,radius:82,count:5},
  {x:1420,z:-750,radius:152,count:6},
  {x:6550,z:-7640,radius:145,count:6},
  {x:7700,z:14000,radius:245,count:6}
];
const roamingAreas=[
  [330,-750],[-840,-730],[1510,-510],[4420,-3380],[6540,-7570],[3750,3100],[7700,13700]
];
const range=(random,a,b)=>a+(b-a)*random();

function fishingBird(area,random) {
  const period=range(random,8.5,14.5);
  return {area,period,phase:period*random(),duration:range(random,3.5,5.0),
    angle:random()*Math.PI*2,speed:range(random,.105,.173),
    radius:area.radius*range(random,.34,.83),height:range(random,14,27),direction:random()>.5?1:-1};
}

export function fishPosition(bird,seconds,result) {
  const angle=bird.angle+bird.direction*seconds*bird.speed;
  const radius=bird.radius+bird.area.radius*.06*Math.sin(angle*2+bird.phase);
  const cycle=(seconds+bird.phase)%bird.period;
  const dive=cycle<bird.duration ? Math.max(0,Math.sin(cycle/bird.duration*Math.PI))**2 : 0;
  const cruise=bird.height+2.8*Math.sin(angle*1.6+bird.phase);
  result.set(bird.area.x+radius*Math.cos(angle),T.MathUtils.lerp(cruise,1.35,dive),
    bird.area.z+radius*Math.sin(angle));
}

function wingGeometry(side) {
  const corners=[[.11,0,-.34],[.56,.05,-.53],[1.68,.12,-.13],[1.53,.10,.19],
    [.74,-.04,.47],[.15,0,.43]];
  const positions=[],colors=[];
  const pale=new T.Color(0xc8ced0),shoulder=new T.Color(0xe7e6dc),tip=new T.Color(0x2e3639);
  for(const [triangle,color] of [[[0,1,4],pale],[[0,4,5],shoulder],[[1,2,3],tip],[[1,3,4],pale]]) {
    for(const i of triangle) {
      const [x,y,z]=corners[i];
      positions.push(x*side,y,z);
      colors.push(color.r,color.g,color.b);
    }
  }
  const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3))
    .setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

function roamingBird([x,z],random) {
  const waypoints=Array.from({length:6},(_,i)=>{
    const angle=i*Math.PI/3+range(random,-.42,.42),radius=range(random,80,350);
    return new T.Vector3(x+Math.cos(angle)*radius,range(random,27,108),z+Math.sin(angle)*radius);
  });
  return {curve:new T.CatmullRomCurve3(waypoints,true,'centripetal'),
    loop:range(random,58,115),phase:random(),direction:random()>.5?1:-1};
}

export function gullFlocks(scene,groundAt,sound,{random=Math.random,demo=false}={}) {
  const birds=fishingAreas.flatMap(area=>Array.from({length:area.count},()=>fishingBird(area,random)));
  for(const region of roamingAreas) for(let i=0;i<3;i++) birds.push(roamingBird(region,random));
  for(const bird of birds) {
    bird.position=new T.Vector3();bird.previous=new T.Vector3();
    bird.size=range(random,1.21,1.93);bird.beat=range(random,4.7,7.0);bird.offset=random()*6;
    bird.splash=-2;bird.catchUntil=-1;bird.skimming=false;bird.splashPosition=new T.Vector3();
  }
  const maxVisible=34;
  const body=new T.InstancedMesh(new T.SphereGeometry(1,9,6).scale(.17,.19,.69),
    new T.MeshLambertMaterial({color:0xecece2}),maxVisible);
  const wingMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const wings=[new T.InstancedMesh(wingGeometry(-1),wingMaterial,maxVisible),
    new T.InstancedMesh(wingGeometry(1),wingMaterial,maxVisible)];
  const splashes=new T.InstancedMesh(new T.RingGeometry(.75,1,13).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xbad9d2,transparent:true,opacity:.57,depthWrite:false}),maxVisible);
  const catches=new T.InstancedMesh(new T.SphereGeometry(1,8,5).scale(.27,.078,.10),
    new T.MeshLambertMaterial({color:0xb6cdd0}),maxVisible);
  const floatingMeshes=[body,...wings,splashes,catches];
  for(const mesh of floatingMeshes) {
    mesh.count=0;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
  }
  const pose=new T.Object3D(), wingPose=new T.Object3D(), splashPose=new T.Object3D();
  const wingWorld=new T.Matrix4(), catchTransform=new T.Matrix4().makeTranslation(0,-.15,-.59);
  const tangent=new T.Vector3();
  let last=-1,nextCall=Infinity,visible=0,fishing=0,roaming=0,skimming=0,heard=0,dives=0;
  let closest=Infinity;

  function update(seconds,listener,yaw) {
    const candidates=[],audible=[];
    for(const bird of birds) {
      const {position,previous}=bird;
      previous.copy(position);
      if(bird.area) {
        fishPosition(bird,seconds,position);
        const low=position.y<2.45;
        if(low && !bird.skimming && last>=0) {
          bird.splash=seconds;
          bird.splashPosition.copy(position);
          if(random()<.30) bird.catchUntil=seconds+2.2;
          if(listener.distanceToSquared(position)<800**2) dives++;
        }
        bird.skimming=low;
      } else {
        const t=((bird.phase+bird.direction*seconds/bird.loop)%1+1)%1;
        bird.curve.getPoint(t,position);
        if(listener.distanceToSquared(position)<1700**2)
          position.y=Math.max(position.y,groundAt(position.x,position.z)+11);
      }
      if(last<0) previous.copy(position);
      const distance=listener.distanceToSquared(position);
      if(distance<1350**2) candidates.push({bird,distance});
      if(distance<215**2) audible.push({bird,distance});
    }
    last=seconds;
    candidates.sort((a,b)=>a.distance-b.distance);
    visible=0;fishing=0;roaming=0;skimming=0;
    let rings=0,fish=0;
    for(const {bird,distance} of candidates.slice(0,maxVisible)) {
      const {position,previous}=bird;
      tangent.subVectors(position,previous);
      const heading=Math.atan2(tangent.x,-tangent.z);
      const pitch=T.MathUtils.clamp(Math.atan2(tangent.y,Math.hypot(tangent.x,tangent.z)),-.75,.75);
      const bank=.2*Math.sin(seconds*.81+bird.offset);
      pose.position.copy(position);pose.rotation.set(pitch,-heading,bank,'YXZ');
      pose.scale.setScalar(bird.size);pose.updateMatrix();
      body.setMatrixAt(visible,pose.matrix);
      const flap=(Math.sin(seconds*.72+bird.offset)>.35 || bird.skimming) ?
        .25*Math.sin(seconds*bird.beat+bird.offset) : .045*Math.sin(seconds*3+bird.offset);
      for(const [i,mesh] of wings.entries()) {
        wingPose.rotation.z=(i===0?-1:1)*flap;
        wingPose.updateMatrix();
        mesh.setMatrixAt(visible,wingWorld.multiplyMatrices(pose.matrix,wingPose.matrix));
      }
      if(seconds<bird.catchUntil && position.y>2.6 && distance<260**2) {
        catches.setMatrixAt(fish++,wingWorld.multiplyMatrices(pose.matrix,catchTransform));
      }
      if(bird.area) fishing++;
      else roaming++;
      if(bird.skimming) skimming++;
      const splashAge=seconds-bird.splash;
      if(splashAge>=0 && splashAge<1.12) {
        splashPose.position.set(bird.splashPosition.x,.085,bird.splashPosition.z);
        splashPose.scale.setScalar(.65+splashAge*3.25);
        splashPose.updateMatrix();
        splashes.setMatrixAt(rings++,splashPose.matrix);
      }
      visible++;
    }
    for(const mesh of floatingMeshes) {
      mesh.count=mesh===splashes?rings:mesh===catches?fish:visible;
      mesh.instanceMatrix.needsUpdate=true;
    }

    closest=candidates.length ? Math.sqrt(candidates[0].distance) : Infinity;
    if(!sound.playing() || !audible.length) {
      nextCall=Infinity;
    } else if(!Number.isFinite(nextCall)) {
      nextCall=seconds+(demo ? range(random,1.0,2.1) : range(random,3.5,8.5));
    } else if(seconds>=nextCall) {
      audible.sort((a,b)=>a.distance-b.distance);
      const selected=audible[Math.floor(random()*Math.min(3,audible.length))];
      const p=selected.bird.position,d=Math.sqrt(selected.distance);
      const pan=T.MathUtils.clamp(((p.x-listener.x)*Math.cos(yaw)+(p.z-listener.z)*Math.sin(yaw))/Math.max(d,1),-1,1);
      const gain=.62*(1-d/215)**1.12;
      if(sound.playGull(gain,pan)) {
        heard++;nextCall=seconds+range(random,7.5,16.5);
      } else nextCall=seconds+.75;
    }
  }
  return {update,stats:()=>({total:birds.length,visible,fishing,roaming,skimming,dives,heard,closest})};
}
