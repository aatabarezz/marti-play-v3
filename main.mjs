import * as T from 'three';
import {ferry,ferryLighting,gull,landmark,waterfront} from './scene.mjs';
import {environment} from './atmosphere.mjs';
import {downwind, fetchWeather, istanbulTime, offline, previewDate, previews, skyPositions} from './conditions.mjs';
import {streamer} from './stream.mjs';
import {flightAudio,windSchedule} from './wind.mjs';
import {ferryTraffic} from './ferries.mjs';
import {refreshableIdo} from './ido.mjs';
import {gullFlocks} from './flock.mjs';
import {landmarkLighting} from './landmark-lighting.mjs';
import {vesselEffects} from './vessel-effects.mjs';
import {corridorSkyline} from './corridor-skyline.mjs';
import {towerStonework} from './building-materials.mjs';

const element=id=>document.getElementById(id);
function fail(error) {
  console.error(error);
  element('error').textContent='Uçuş başlatılamadı. WebGL 2 ve yerel sunucuyu kontrol edin.';
  element('error').hidden=false;
}
async function start() {
  const response=await fetch('./world.json');
  if (!response.ok) throw Error(`World ${response.status}`);
  const world=await response.json();
  if (world.coverage!=='sketch') {
    const link=document.createElement('a');
    link.href='https://www.openstreetmap.org/copyright';link.textContent=world.attribution;
    element('source').append(link,world.coverage==='osm-land' ? ' · OSM kıyısı (20 m)' :
      world.coverage==='hybrid' ? ' · Kısmi veri, kıyı yaklaşık' : ' · Yaklaşık kıyı ve yapı yükseklikleri');
  } else {
    const link=document.createElement('a');
    link.href='https://www.openstreetmap.org/copyright';link.textContent='Köprü · OSM';
    element('source').append('Şematik kıyı ve yapılar · ',link);
  }
  if(world.elevation) {
    const link=document.createElement('a');
    link.href=world.elevation.license;
    link.textContent='Copernicus DEM';
    link.title=world.elevation.attribution;
    element('source').append(' · ',link);
  }
  if(world.landCover) {
    const link=document.createElement('a');
    link.href=world.landCover.record;
    link.textContent='ESA WorldCover';
    link.title=world.landCover.attribution;
    element('source').append(' · ',link);
  }
  const scene=new T.Scene();
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  element('flight').prepend(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();fail(Error('WebGL context lost'));});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{element('error').hidden=true;});
  const camera=new T.PerspectiveCamera(64,1,.5,world.skyline?52000:14500);
  const {time,sky,update:relight,updateSeaWind,marineUniforms,sampleSeaHeight,seaState}=environment(scene);
  const tiles=streamer(scene,world);
  const marineLights=ferryLighting();
  const skylineLandmarks=corridorSkyline(scene,world.landmarks);
  const mode=element('conditions');
  const report=element('weather');
  const windReport=element('wind');
  const windHeading=new T.Vector2(), windVelocity=new T.Vector3();
  let weather=null, bodies, activeWeather=offline, gustFraction=0,surgeFraction=0;
  let groundSpeed=0,windSeconds=0,seaWind=offline.wind;
  let sampleWind=windSchedule();
  function resetWind() {
    sampleWind=windSchedule({demo:mode.value==='storm'});
    windSeconds=0;seaWind=activeWeather.wind;
  }
  function updateConditions() {
    const selected=mode.value;
    const date=selected==='live' ? new Date() : previewDate(selected,world.origin);
    activeWeather=selected==='live' ? weather || offline : previews[selected];
    windHeading.fromArray(downwind(activeWeather.bearing));
    bodies=skyPositions(date,world.origin);
    relight(bodies,activeWeather);
    const lighting=1-T.MathUtils.smoothstep(bodies.sun.altitude,-5,4);
    tiles.setWindowLight(lighting);
    skylineLandmarks.setWindowLight(lighting);
    marineLights.update(lighting);
    const weatherLabel=selected!=='live' ? 'Gösterim' : weather ?
      'Hava '+istanbulTime.format(new Date(weather.sampledAt*1000)) : 'Örnek hava';
    report.textContent=istanbulTime.format(date)+' · '+weatherLabel;
    const from=(Math.round(activeWeather.bearing)%360+360)%360;
    windReport.textContent=`Rüzgâr ${from}° · ${Math.round(activeWeather.wind*3.6)} / ${Math.round(activeWeather.gust*3.6)} km/sa`;
  }
  async function refreshWeather() {
    weather=await fetchWeather(world.origin).catch(()=>null);
    updateConditions();
  }
  if(['yanasma','baris-manco','dentur','ido','ido-damen','ido-yenikapi'].includes(new URLSearchParams(location.search).get('view'))) mode.value='day';
  mode.addEventListener('change',()=>{updateConditions();resetWind();});
  updateConditions();
  const deterministic=new URLSearchParams(location.search).has('diagnostics');
  if(!deterministic) {
    refreshWeather();
    setInterval(refreshWeather,15*60*1000);
    setInterval(updateConditions,30*1000);
  }
  const sound=flightAudio({analyse:deterministic}),soundButton=element('wind-audio');
  let soundRequested=false,gestureUsed=false;
  soundButton.hidden=!sound.supported;
  async function setSound(enable) {
    soundRequested=enable;
    const played=await sound.setEnabled(enable);
    if(soundRequested!==enable) return;
    soundButton.setAttribute('aria-pressed',String(played));
    if(enable && !played) soundRequested=false;
  }
  function flightGesture() {
    if(gestureUsed || !sound.supported) return;
    gestureUsed=true;
    void setSound(true);
  }
  soundButton.addEventListener('click',()=>{
    gestureUsed=true;
    void setSound(!soundRequested);
  });
  renderer.domElement.addEventListener('pointerdown',flightGesture,{once:true});
  const params=new URLSearchParams(location.search);
  const referenceView=params.get('view');
  const flock=gullFlocks(scene,tiles.groundAt,sound,{demo:referenceView==='martilar'});
  scene.add(waterfront((world.waterfront || []).map(feature=>
    feature.id===112174276?{...feature,kind:'pier'}:feature)));
  const bird=gull();scene.add(bird.root);
  const objects=world.landmarks.map(item=>landmark(item));scene.add(...objects);
  const nearbyModels=new Map();
  const loadedModels=new Set();
  let pageActive=true;
  addEventListener('pagehide',()=>{pageActive=false;});
  addEventListener('pageshow',()=>{pageActive=true;});
  const architectureLights=landmarkLighting(scene,world.landmarks,objects,world.waterfront || []);
  let prepareFerry;
  if(world.models.length) {
    const fallback=(name,error)=>{if(pageActive) console.warn(`Using procedural ${name}`,error);};
    const loader=import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader());
    const load=id=>loader.then(value=>value.loadAsync(`./models/${id}.glb`)).then(result=>result.scene);
    const replace=(id,target,model)=>{
      target.traverse(object=>object.geometry?.dispose());
      target.clear();target.add(model);
      loadedModels.add(id);
    };
    const ferryModels=new Map();
    prepareFerry=(id,boat)=>{
      if(!world.models.includes(id)) return;
      if(!ferryModels.has(id)) ferryModels.set(id,load(id).then(model=>{
        marineLights.addGlazing(model);
        return model;
      }).catch(error=>{
        fallback(id,error);
        return null;
      }));
      void ferryModels.get(id).then(model=>{
        if(!model || !pageActive) return;
        replace(id,boat.userData.hull,model.clone(true));
        boat.userData.model=id;
      });
    };
    if(world.models.includes('gull')) load('gull').then(model=>{
      if(!pageActive) return;
      model.scale.setScalar(2.4);
      replace('gull',bird.shape,model);
      bird.wings=['WingLeft','WingRight'].map(name=>model.getObjectByName(name)).filter(Boolean);
    }).catch(error=>fallback('gull',error));
    world.landmarks.forEach((item,index)=>{
      if(!world.models.includes(item.id)) return;
      const object=objects[index];
      const activate=()=>load(item.id).then(model=>{
        if(!pageActive) return;
        replace(item.id,object,model);
        architectureLights.addGlazing(model);
      })
        .catch(error=>fallback(item.name,error));
      if(item.id==='galata') {
        const silhouette=activate();
        if(world.models.includes('galata-detail')) nearbyModels.set(object,{range:760,activate:async()=>{
          await silhouette;
          if(!pageActive) return;
          try {
            const model=await load('galata-detail');
            if(!pageActive) return;
            model.traverse(part=>{
              if(part.material?.name==='Galata · limestone') towerStonework(part.material);
            });
            replace('galata-detail',object,model);
            architectureLights.addGlazing(model);
          } catch(error) {
            fallback('Galata detail',error);
          }
        }});
      } else nearbyModels.set(object,{activate,range:item.id==='topkapi'?680:950});
    });
  }
  const fleetPreview=referenceView==='yanasma'?'dock':referenceView==='baris-manco'?'baris':referenceView==='dentur'?'dentur':
    referenceView==='vapurlar'&&(deterministic||params.has('gosterim'));
  const ferries=ferryTraffic(scene,line=>ferry(line,marineLights),{demo:fleetPreview,prepareVessel:prepareFerry,createEffects:vesselEffects(scene,marineUniforms),sampleSurface:sampleSeaHeight,idoSchedule:deterministic?undefined:refreshableIdo()});
  const route=['topkapi','hagia','blue','grand','spice','yeni','galata','maiden','beylerbeyi','bridge','rumeli','anadolu']
    .map(id=>world.landmarks.find(item=>item.id===id));
  const marker=new T.Mesh(new T.TorusGeometry(41,2,7,28),new T.MeshBasicMaterial({color:0xffd087}));
  scene.add(marker);
  const keys=new Set(), valid=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS']);
  addEventListener('keydown',event=>{if(!(event.target instanceof HTMLSelectElement) && valid.has(event.code)){event.preventDefault();flightGesture();keys.add(event.code);}});
  addEventListener('keyup',event=>keys.delete(event.code));
  addEventListener('blur',()=>keys.clear());
  for(const button of document.querySelectorAll('[data-key]')) {
    button.addEventListener('pointerdown',event=>{flightGesture();button.setPointerCapture(event.pointerId);keys.add(button.dataset.key);});
    button.addEventListener('lostpointercapture',()=>keys.delete(button.dataset.key));
  }
  const resize=()=>{
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  };
  resize();addEventListener('resize',resize);
  const testing=deterministic;
  const cityViews={
    'kadikoy-eski':[-38,30,-120],'kadikoy-yeni':[-77,39,-95],'kadikoy-ido':[-97,34,-74],
    'karakoy-iskele':[130,29,12],'eminonu-iskele':[94,41,-57],
    levent:[670,205,390],maslak:[570,194,260],'kuzey-silueti':[4800,280,4750],
    'galatasaray-adasi':[-166,39,63],kuleli:[-245,61,43],'hilton-harbiye':[-156,63,-72],
    'halic-metro':[207,82,178],'ataturk-koprusu':[180,76,190],'halic-koprusu':[260,105,205],
    tupras:[320,108,230],suzer:[250,85,160],swissotel:[270,55,180],
    galataport:[225,85,300],'galataport-cruise':[240,75,285],
    camlica:[-870,165,410],tersane:[0,79,270],koc:[-135,46,155],
    galata:[65,35,85],dikilitas:[-57,21,45],'alman-cesmesi':[-53,14,30]
  };
  const districtViews={levent:'kanyon',maslak:'spine-tower','kuzey-silueti':'istanbul-sapphire'};
  const focusId=districtViews[referenceView] ?? referenceView;
  const cityFocus=world.landmarks.find(item=>item.id===focusId &&
    (Object.hasOwn(cityViews,referenceView)||item.kind==='corridor'));
  const cityOffset=cityViews[referenceView] ?? (cityFocus&&[165,Math.max(38,cityFocus.height*.72),185]);
  const slowView=cityFocus||['balat','zeyrek','martilar','haydarpasa','haydarpasa-iskele','vapurlar','yanasma','baris-manco','dentur','ido','ido-damen','ido-yenikapi'].includes(referenceView);
  const still=testing && params.has('still');
  const viewpoints={
    hagia:[-220,117,875],blue:[-805,115,945],topkapi:[420,125,545],
    ufuk:[1850,300,-1060],strait:[2050,34,-1500],uskudar:[2350,142,-970],
    bridge:[3248,145,-2621],'galata-koprusu':[-530,47,-478],
    grand:[-1505,110,685],spice:[-1280,70,-347],yeni:[-920,75,-475],
    beylerbeyi:[4440,75,-3440],rumeli:[6440,106,-7620],anadolu:[6590,72,-7630],adalar:[6900,310,14930],balat:[-3027,43,-1713],zeyrek:[-2404,61,-510],martilar:[460,31,-475],haydarpasa:[2740,34,2150],'haydarpasa-iskele':[2810,12,2126],vapurlar:[2860,25,2240],yanasma:[-461,27,-730],'baris-manco':[1175,36,305],dentur:[2210,23,-2270],ido:[2755,18,2547],'ido-damen':[2755,18,2547],'ido-yenikapi':[-2240,18,1580]
  };
  let yaw,pitch,speed,checkpoint,bank;
  const position=new T.Vector3(), forward=new T.Vector3(), target=new T.Vector3();
  const right=new T.Vector2();
  const ideal=new T.Vector3(), look=new T.Vector3(), velocity=new T.Vector3();
  function reset() {
    if(cityFocus) {
      const [x,y,z]=cityOffset;
      position.set(cityFocus.position[0]+x,(cityFocus.ground||0)+y,cityFocus.position[1]+z);
    } else position.fromArray(Object.hasOwn(viewpoints,referenceView) ? viewpoints[referenceView] : [460,116,-580]);
    const referenceStop=route.findIndex(item=>item.id===referenceView);
    const focus=cityFocus || route[referenceStop] || world.landmarks.find(item=>item.id===referenceView) ||
      (['uskudar','strait'].includes(referenceView) ? route.find(item=>item.id==='maiden') : route[0]);
    yaw=referenceView==='balat' || referenceView==='martilar' ? -2.88 : referenceView==='zeyrek' ? 1.50 :
      referenceView==='galata-koprusu' ? -1.47 : referenceView==='ido-yenikapi' ? .80 : ['ido','ido-damen'].includes(referenceView) ? 2.30 : referenceView==='baris-manco' ? -1.51 : referenceView==='dentur' ? -1.08 : referenceView==='yanasma' ? -1.69 : referenceView==='vapurlar' ? -2.57 : referenceView==='adalar' ? Math.PI : referenceView==='ufuk' ? .48 :
      Math.atan2(focus.position[0]-position.x,position.z-focus.position[1]);
    pitch=0;speed=slowView?12:24;checkpoint=Math.max(0,referenceStop);bank=0;keys.clear();resetWind();
    camera.position.set(position.x-12*Math.sin(yaw),position.y+5,position.z+12*Math.cos(yaw));
  }
  element('reset').addEventListener('click',reset);reset();
  let last=performance.now(),updateAt=0,frameMs=0,distance=0,flockSeconds=0;
  const frameIntervals=[];
  renderer.setAnimationLoop(now=>{
    const elapsed=now-last;last=now;
    if (elapsed>0 && testing) {
      frameIntervals.push(elapsed);
      if(frameIntervals.length>180) frameIntervals.shift();
    }
    const dt=still||referenceView==='yanasma' ? 0 : Math.max(0,Math.min(elapsed/1000,.05));frameMs=elapsed;
    const turn=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    const climb=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
    const throttle=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const seconds=now/1000;
    windSeconds+=still ? 0 : Math.max(0,Math.min(elapsed/1000,.25));
    const event=sampleWind(windSeconds);
    gustFraction=event.gust;surgeFraction=event.surge;
    const headroom=activeWeather.gust-activeWeather.wind;
    const gust=Math.max(3.5,headroom)*gustFraction;
    const surge=Math.max(3,headroom*.64+activeWeather.wind*.1)*surgeFraction;
    const windSpeed=activeWeather.wind+surge+gust;
    seaWind=T.MathUtils.damp(seaWind,activeWeather.wind+surge+gust*.25,.39,dt);
    updateSeaWind(seaWind);
    const crosswind=windHeading.dot(right.set(Math.cos(yaw),Math.sin(yaw)));
    const buffeting=Math.sin(seconds*2.8+position.x*.019);
    const gustRoll=.36*Math.tanh(crosswind*gust*.20);
    yaw+=(turn*1.05+gustRoll*.75)*dt;
    pitch=T.MathUtils.damp(pitch,climb*.66+.14*Math.tanh(gust*.10)*buffeting,4,dt);
    bank=T.MathUtils.damp(bank,-turn*.58+gustRoll,5,dt);
    speed=T.MathUtils.clamp(speed+throttle*dt*17,12,66);
    forward.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    windVelocity.set(windHeading.x*windSpeed,.20*gust*buffeting,windHeading.y*windSpeed);
    velocity.copy(forward).multiplyScalar(speed).add(windVelocity);
    groundSpeed=Math.hypot(velocity.x,velocity.z);
    sound.update(windSpeed,speed,gustFraction,surgeFraction);
    position.addScaledVector(velocity,dt);
    const [west,north,east,south]=world.bounds;
    position.x=T.MathUtils.clamp(position.x,west,east);
    position.z=T.MathUtils.clamp(position.z,north,south);
    position.y=T.MathUtils.clamp(position.y,tiles.groundAt(position.x,position.z)+8,480);
    bird.root.position.copy(position);bird.root.rotation.set(pitch,-yaw,bank,'YXZ');
    bird.wings.forEach((wing,i)=>{wing.rotation.z=(i===0?-1:1)*Math.sin(seconds*8)*(.16+.10*Math.tanh(gust*.18));});
    ideal.copy(position).addScaledVector(forward,-14);ideal.y+=5.5;
    camera.position.lerp(ideal,1-Math.exp(-6*dt));
    look.copy(position).addScaledVector(forward,45);look.y-=slowView?2.5:7;
    camera.lookAt(look);
    sky.position.copy(camera.position);time.value=now/1000;
    flockSeconds+=Math.max(0,Math.min(elapsed/1000,.25));
    flock.update(flockSeconds,position,yaw);
    ferries.update(flockSeconds,position,new Date(),windVelocity);
    const next=route[checkpoint];
    marker.visible=Boolean(next);
    if(next) {
      target.set(next.position[0],Math.max(82,(next.ground || 0)+next.height+16),next.position[1]);
      marker.position.copy(target);
      marker.rotation.y=-yaw;
      distance=Math.hypot(position.x-target.x,position.z-target.z);
      if (distance<(next.radius || 120)) checkpoint++;
    }
    if (now>=updateAt) {
      updateAt=now+95;tiles.update(position);
      for(const object of objects) object.visible=object.position.distanceToSquared(position)<3900**2;
      architectureLights.update(marineLights.level,position);
      for(const [object,{activate,range}] of nearbyModels) {
        if(object.position.distanceToSquared(position)>range**2) continue;
        nearbyModels.delete(object);
        void activate();
      }
      const bearing=(Math.round(T.MathUtils.radToDeg(yaw))%360+360)%360;
      element('altitude').value=Math.round(position.y);
      element('speed').value=Math.round(groundSpeed*3.6);
      element('bearing').value=String(bearing).padStart(3,'0');
      element('count').textContent=checkpoint<route.length?`ROTA · ${checkpoint+1}/${route.length}`:'ROTA TAMAMLANDI';
      element('target').textContent=route[checkpoint]?.name || 'Serbest uçuş';
      const heading=Math.atan2(target.x-position.x,position.z-target.z);
      const delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));
      element('distance').textContent=checkpoint<route.length?
        `${Math.round(distance)} m · ${Math.abs(delta)<.14?'İleri':delta<0?'Sola dön':'Sağa dön'}`:
        'Boğazı keşfet';
    }
    tiles.cull(camera);
    renderer.render(scene,camera);
  });
  if(testing) window.martiDiagnostics=()=>({position:position.toArray(),yaw,checkpoint,frameMs,
    districtSkyline:skylineLandmarks.stats(camera,position),
    sea:seaState(),
    conditions:{mode:mode.value,bodies,nightLighting:marineLights.level,...activeWeather},ground:tiles.groundAt(position.x,position.z),windVelocity:windVelocity.toArray(),gustFraction,surgeFraction,
    audio:{playing:sound.playing(),rms:sound.rms(),clips:sound.clips()},flock:flock.stats(),ferries:ferries.stats(),models:[...loadedModels],groundSpeed,frames:[...frameIntervals],renderer:renderer.info.render.calls,coverage:world.coverage, ...tiles.stats()});
}
start().catch(fail);
