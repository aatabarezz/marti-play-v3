import * as T from 'three';

// Approximate architectural lighting, independent of model LOD.
const facadeFixtures={
  hagia:[[-42,47,0,22,0,2600],[58,-37,0,22,0,2600]],
  blue:[[-42,47,0,22,0,2600],[58,-37,0,22,0,2600]],
  topkapi:[[-68,-30,-18,7,-8,2600],[114,-84,30,7,-22,2600]],
  galata:[[-22,16,0,21,0,3100],[20,-15,0,41,0,3100]],
  maiden:[[-16,15,0,9,0,1050],[19,-14,0,13,0,1250]],
  yeni:[[37,-32,0,14,0,2300],[-32,32,0,17,0,2400]],
  beylerbeyi:[[-52,10,-21,9,0,2300],[8,38,12,10,0,2100]],
  haydarpasa:[[-51,-30,-8,14,0,3400],[18,-53,8,17,0,3800]],
  'haydarpasa-iskele':[[-12,7.5,-2.45,2.55,2.0,185,0xffe5c6],[9,-7,2.6,2.05,-1.8,155]],
  'galatasaray-adasi':[[31,1,24,3,-20,500],[8,-32,16,3,-21,520]],
  'kadikoy-eski':[[-13,-14,-10,5,-4,630],[13,-14,10,5,-4,630]],
  'kadikoy-yeni':[[-23,-19,-17,4,-7,720],[24,-19,19,4,-7,720]],
  'kadikoy-ido':[[-14,-15,-11,4,-6,680],[16,-15,12,4,-6,680]],
  'karakoy-iskele':[[-24,-21,-20,5,-10,800],[23,-21,20,5,-10,800]],
  'eminonu-iskele':[[-10,-14,-7,3.4,-6,500],[9,-14,7,3.4,-6,500]],
  kuleli:[[-30,-31,-27,16,-9,3900],[30,-32,28,16,-9,3900]],
  anadolu:[[-23,15,0,11,0,1450],[24,-14,0,13,0,1500]]
};

export function landmarkLighting(scene,landmarks,objects,waterfront) {
  const fixtures=[], bridges=[];
  const towerFinishes=new Set(), glazing=new Set(), cruiseLights=[];
  const bulb=new T.SphereGeometry(.78,8,4);
  const litDeck=new T.MeshBasicMaterial({color:0xffc487});
  const litTower=new T.MeshBasicMaterial({color:0xff7840});
  function marks(group,positions,material) {
    const batch=new T.InstancedMesh(bulb,material,positions.length);
    const matrix=new T.Matrix4();
    positions.forEach(([x,y,z],i)=>batch.setMatrixAt(i,matrix.makeTranslation(x,y,z)));
    group.add(batch);
  }
  function bridgeLamps(group,length,halfWidth,height) {
    const positions=[];
    const count=Math.floor(length/24);
    for(let i=1;i<count;i++) for(const side of [-1,1]) {
      positions.push([(i/count-.5)*length,height,side*halfWidth]);
    }
    marks(group,positions,litDeck);
    bridges.push(group);
    group.visible=false;
  }
  function spot(group,from,to,intensity,distance=115,color=0xffce92) {
    const light=new T.SpotLight(color,intensity,distance,.55,.58,2);
    light.position.fromArray(from);
    light.target.position.fromArray(to);
    light.visible=false;
    group.add(light,light.target);
    fixtures.push({light,intensity});
  }
  for(const [index,item] of landmarks.entries()) {
    const group=new T.Group();
    const model=objects[index];
    if(model.userData.cruiseLights) cruiseLights.push(...model.userData.cruiseLights);
    group.position.copy(model.position);
    group.rotation.copy(model.rotation);
    if(item.id==='bridge') {
      towerFinishes.add(model.userData.towerFinish);
      const [[ax,az],[bx,bz]]=item.span;
      const length=Math.hypot(bx-ax,bz-az);
      bridgeLamps(group,length,17,66.6);
      const towerMarks=[];
      for(const x of [-length*.344,length*.344]) for(const side of [-1,1]) {
        towerMarks.push([x,166,side*17],[x,143,side*22]);
        spot(group,[x,87,side*25],[x,143,side*17],5200,95);
      }
      marks(group,towerMarks,litTower);
    } else if(item.kind==='halic-crossing') {
      const [[ax,az],[bx,bz]]=item.span;
      const metro=item.id==='halic-metro', floating=item.id==='ataturk-koprusu';
      bridgeLamps(group,Math.hypot(bx-ax,bz-az),metro?6.2:floating?12:15.6,metro?16.1:floating?7.2:23.5);
      if(model.userData.towerFinish) towerFinishes.add(model.userData.towerFinish);
    } else if(item.id==='rumeli') {
      for(const {position:[x,y,z],radius,height} of item.towers) {
        spot(group,[x+radius+11,y+1.5,z+4],[x,y+height*.58,z],2250,75);
      }
    } else if(facadeFixtures[item.id]) {
      for(const [x,z,tx,ty,tz,intensity,color] of facadeFixtures[item.id]) {
        spot(group,[x,3,z],[tx,ty,tz],intensity,undefined,color);
      }
    } else continue;
    scene.add(group);
  }
  const galata=waterfront.find(feature=>feature.kind==='bridge'&&feature.id===280961352);
  if(galata) {
    const group=new T.Group();
    // Endpoints lie along the roadway in the mapped bridge footprint.
    const [ax,az]=[-844,-695], [bx,bz]=[-1020,-356];
    group.position.set((ax+bx)/2,0,(az+bz)/2);
    group.rotation.y=-Math.atan2(bz-az,bx-ax);
    bridgeLamps(group,Math.hypot(bx-ax,bz-az),16,7.75);
    for(const x of [-75,75]) spot(group,[x,12,17],[x,6,0],950,57);
    scene.add(group);
  }

  function update(level,viewer) {
    for(const bridge of bridges) bridge.visible=level>.08;
    for(const finish of towerFinishes) finish.emissiveIntensity=level*.23;
    for(const material of glazing) material.emissiveIntensity=level*.7;
    for(const material of cruiseLights) material.emissiveIntensity=level*.95;
    litDeck.color.setHex(0xffc487).multiplyScalar(level);
    litTower.color.setHex(0xff7840).multiplyScalar(level);
    // Limit active spotlights before rendering instead of adding a light per window or street lamp.
    const nearest=level>.04 ? fixtures.map(fixture=>{
      fixture.light.getWorldPosition(lampPosition);
      return {fixture,distance:lampPosition.distanceToSquared(viewer)};
    }).filter(item=>item.distance<850**2).sort((a,b)=>a.distance-b.distance).slice(0,4) : [];
    const selected=new Set(nearest.map(item=>item.fixture));
    for(const fixture of fixtures) {
      fixture.light.visible=selected.has(fixture);
      fixture.light.intensity=fixture.intensity*level;
    }
  }
  const lampPosition=new T.Vector3();
  function addGlazing(model) {
    model.traverse(object=>{
      const materials=Array.isArray(object.material) ? object.material : [object.material];
      for(const material of materials) if(material?.name==='Night glazing'||material?.name==='Galata · Glazing') {
        material.emissive.setHex(0xffc37c);
        material.emissiveIntensity=0;
        glazing.add(material);
      }
    });
  }
  return {update,addGlazing};
}
