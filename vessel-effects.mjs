import * as T from 'three';
import {seaGrid,swell} from './wave-field.mjs';

const wakeInterval=.32, wakeLifetime=27, across=16;
const rows=Math.ceil(wakeLifetime/wakeInterval)+3, smokeCount=32;
const noise=`
float rand(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),
    mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
}
`;

export function vesselEffects(scene,uniforms) {
  const wakeMaterial=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform float clock,waveStrength;
      uniform vec2 wind;
      attribute vec4 foam;
      attribute float trailDistance;
      varying vec4 wake;
      varying vec3 world;
      varying vec2 wakeWave;
      ${swell}
      ${seaGrid}
      float renderedSeaHeight(vec2 p,vec2 center) {
        // Match the triangles of the nonuniform water mesh.
        vec2 offsetMeters=p-center;
        vec2 grid=vec2(seaMetersToGrid(offsetMeters.x),seaMetersToGrid(offsetMeters.y));
        vec2 base=floor((grid+1.)*seaHalfSteps)/seaHalfSteps-1.;
        vec2 lo=seaGridPosition(base,center), hi=seaGridPosition(base+1./seaHalfSteps,center);
        vec2 offset=clamp((p-lo)/(hi-lo),0.,1.);
        float x=seaHeight(vec2(hi.x,lo.y),center,waveStrength);
        float z=seaHeight(vec2(lo.x,hi.y),center,waveStrength);
        if(offset.x+offset.y<1.) {
          float corner=seaHeight(lo,center,waveStrength);
          return corner*(1.-offset.x-offset.y)+x*offset.x+z*offset.y;
        }
        float opposite=seaHeight(hi,center,waveStrength);
        return opposite*(offset.x+offset.y-1.)+x*(1.-offset.y)+z*(1.-offset.x);
      }
      void main() {
        wake=foam;
        vec2 center=seaSurfaceCenter(cameraPosition.xz);
        float side=abs(foam.x);
        // The diverging waves move outward from the churn and lose height behind the stern.
        float envelope=foam.z*exp(-trailDistance/71.-foam.y/15.)
          *smoothstep(.34,.84,side)*(1.-smoothstep(1.14,1.64,side));
        float phase=trailDistance*.67-side*10.2+clock*2.3;
        float crest=.5+.5*sin(phase+.32*sin(phase*.47));
        float lift=envelope*crest*.68;
        wakeWave=vec2(crest,envelope);
        world=vec3(position.x,renderedSeaHeight(position.xz,center)+.13+lift,position.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float clock,daylight,fogDensity;
      uniform vec3 haze;
      varying vec4 wake;
      varying vec3 world;
      varying vec2 wakeWave;
      ${noise}
      void main() {
        float lateral=abs(wake.x), age=wake.y, power=wake.z;
        vec2 p=world.xz;
        float churn=noise(p*.62+vec2(0.,clock*.65));
        float patches=noise(p*.22+vec2(clock*.13,0.));
        float grain=noise(p*1.75+vec2(0.,clock*.35));
        float edge=1.-smoothstep(.76+.14*patches,1.,lateral);
        float core=1.-smoothstep(.08,.64,lateral);
        float jets=exp(-pow(abs(lateral-.39)*5.8,2.));
        float crests=exp(-pow(abs(lateral-.73)*10.,2.))*
          (.48+.52*sin(age*2.4+churn*3.)*.5);
        float white=mix(core,max(jets,core*.55),wake.w)
          *smoothstep(.20,.83,patches*.55+churn*.25+grain*.20);
        float outer=crests*smoothstep(.35,.80,churn);
        float foamAlpha=power*edge*(white*.93+outer*.47)*(1.-smoothstep(2.,27.,age));
        vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
        normal*=normal.y<0. ? -1. : 1.;
        vec3 eye=normalize(cameraPosition-world);
        float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        float crestLight=smoothstep(.54,1.,wakeWave.x);
        vec3 waveColor=mix(vec3(.018,.13,.17),vec3(.35,.57,.66),fresnel*.66+crestLight*.27);
        waveColor*=mix(.19,1.,daylight);
        float waveAlpha=wakeWave.y*(.34+.34*crestLight);
        vec3 foamColor=vec3(.75,.88,.88)*mix(.16,1.,daylight)*(.76+.24*grain);
        float opacity=foamAlpha+waveAlpha*(1.-foamAlpha);
        vec3 color=mix(waveColor,foamColor,foamAlpha/max(opacity,.001));
        float fog=1.-exp(-pow(length(cameraPosition-world)*fogDensity,2.));
        gl_FragColor=vec4(mix(color,haze,fog),opacity*(1.-fog));
        #include <colorspace_fragment>
      }`
  });
  const smokeMaterial=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 smoke;
      varying vec3 puff;
      varying float distanceToCamera;
      void main() {
        vec4 view=viewMatrix*vec4(position,1.);
        distanceToCamera=length(view.xyz);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(smoke.x*740./max(6.,-view.z),2.,58.);
        puff=smoke;
      }`,
    fragmentShader:`
      uniform float daylight,fogDensity;
      varying vec3 puff;
      varying float distanceToCamera;
      ${noise}
      void main() {
        vec2 p=gl_PointCoord-.5;
        float fray=noise(p*8.+vec2(puff.z,2.));
        float opacity=(1.-smoothstep(.05,.47,length(p)+.11*(fray-.5)))*puff.y;
        float fog=1.-exp(-pow(distanceToCamera*fogDensity,2.));
        vec3 color=mix(vec3(.074,.088,.11),vec3(.24,.26,.27),daylight)*( .83+.32*fray);
        gl_FragColor=vec4(color,opacity*(1.-fog));
        #include <colorspace_fragment>
      }`
  });
  function attribute(size,stride) {
    return new T.BufferAttribute(new Float32Array(size*stride),stride).setUsage(T.DynamicDrawUsage);
  }

  return function create(line) {
    const [length,beam]=line.dimensions, catamaran=line.operator==='İDO';
    const geometry=new T.BufferGeometry(), count=rows*(across+1);
    const position=attribute(count,3), foam=attribute(count,4), trailDistance=attribute(count,1);
    geometry.setAttribute('position',position);
    geometry.setAttribute('foam',foam);
    geometry.setAttribute('trailDistance',trailDistance);
    const indices=[];
    for(let row=1;row<rows;row++) for(let col=0;col<across;col++) {
      const i=row*(across+1)+col, j=i-across-1;
      indices.push(j,i,j+1,j+1,i,i+1);
    }
    geometry.setIndex(indices);
    const ribbon=new T.Mesh(geometry,wakeMaterial);
    ribbon.frustumCulled=false;
    ribbon.visible=false;
    scene.add(ribbon);

    let plume;
    if(line.operator==='Şehir Hatları') {
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',attribute(smokeCount,3));
      geometry.setAttribute('smoke',attribute(smokeCount,3));
      plume=new T.Points(geometry,smokeMaterial);
      plume.frustumCulled=false;
      plume.visible=false;
      scene.add(plume);
    }

    const trail=[], exhaust=[];
    const exhaustOrigin=new T.Vector3();
    let lastSample=-Infinity, lastUpdate=-Infinity, lastX=0, lastZ=0, lastPuff=-Infinity;
    function update(boat,speed,now,distanceSquared,wind) {
      if(distanceSquared>900**2) {
        hide();
        return;
      }
      const {x,z}=boat.position, yaw=boat.rotation.y;
      if(now-lastUpdate>1.8 || Math.hypot(x-lastX,z-lastZ)>28) {
        trail.length=0;
        exhaust.length=0;
        lastSample=-Infinity;
        lastPuff=-Infinity;
      }
      lastUpdate=now;lastX=x;lastZ=z;
      const sin=Math.sin(yaw), cos=Math.cos(yaw);
      const stern=length*(catamaran?.44:.47);
      const power=T.MathUtils.smoothstep(speed,.8,catamaran?7:4.6);
      const head={x:x+sin*stern,z:z+cos*stern,sin,cos,time:now,power};
      if(now-lastSample>=wakeInterval) {
        if(power>.006 || trail.length) trail.push(head);
        lastSample=now;
      }
      while(trail.length&&now-trail[0].time>=wakeLifetime) trail.shift();
      // The live stern row keeps the trail attached between fixed samples.
      const current=now>trail.at(-1)?.time ? [...trail,head] : trail;
      ribbon.visible=current.length>1&&trail.some(row=>row.power>.006)&&distanceSquared<720**2;
      if(ribbon.visible) {
        let distanceFromStern=0;
        for(let row=current.length-1;row>=0;row--) {
          const point=current[row], next=current[row+1];
          if(next) distanceFromStern+=Math.hypot(next.x-point.x,next.z-point.z);
          const age=now-point.time;
          const strength=point.power*T.MathUtils.smoothstep(row,0,3);
          const width=beam*(.29+point.power*.13)+age*(.22+.26*point.power);
          for(let col=0;col<=across;col++) {
            const lateral=1.65*(2*col/across-1), i=row*(across+1)+col;
            position.setXYZ(i,point.x+point.cos*lateral*width,0,
              point.z-point.sin*lateral*width+age*.24);
            foam.setXYZW(i,lateral,age,strength,catamaran?1:0);
            trailDistance.setX(i,distanceFromStern);
          }
        }
        geometry.setDrawRange(0,(current.length-1)*across*6);
        position.needsUpdate=true;foam.needsUpdate=true;trailDistance.needsUpdate=true;
      }

      if(!plume) return;
      const engine=T.MathUtils.smoothstep(speed,0,5);
      if(now-lastPuff>=.60-engine*.24) {
        const offset=length*(boat.userData.model==='pasabahce'?.054:
          boat.userData.model==='baris-manco'?.022:.14);
        const height=boat.userData.model?12.66:13.6;
        exhaustOrigin.set(0,height,offset).applyEuler(boat.rotation).add(boat.position);
        exhaust.push({x:exhaustOrigin.x,y:exhaustOrigin.y,z:exhaustOrigin.z,time:now,
          driftX:wind.x*.57-sin*speed*.17,driftZ:wind.z*.57-cos*speed*.17,engine});
        lastPuff=now;
      }
      while(exhaust.length&&now-exhaust[0].time>=8) exhaust.shift();
      plume.visible=distanceSquared<600**2;
      if(!plume.visible) return;
      const smokePosition=plume.geometry.attributes.position;
      const smoke=plume.geometry.attributes.smoke;
      exhaust.forEach((point,i)=>{
        const age=now-point.time, flutter=Math.sin(point.time*5.3+age*.83);
        smokePosition.setXYZ(i,point.x+point.driftX*age+.19*age*flutter,
          point.y+1.18*age+.64*Math.sqrt(age),point.z+point.driftZ*age+.13*age*flutter);
        smoke.setXYZ(i,.83+age*.59,(.15+point.engine*.29)*(1.-T.MathUtils.smoothstep(age,.4,8)),point.time%30);
      });
      plume.geometry.setDrawRange(0,exhaust.length);
      smokePosition.needsUpdate=true;smoke.needsUpdate=true;
    }
    function hide() {
      ribbon.visible=false;
      if(plume) plume.visible=false;
    }
    function dispose() {
      ribbon.removeFromParent();geometry.dispose();
      if(plume) {plume.removeFromParent();plume.geometry.dispose();}
    }
    return {update,hide,dispose};
  };
}
