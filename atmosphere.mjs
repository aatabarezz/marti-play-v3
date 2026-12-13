import * as T from 'three';
import {downwind} from './conditions.mjs';
import {dominantWavelength,sampleSeaHeight,seaWindParameters,seaGrid,seaSegments,swell} from './wave-field.mjs';

const air=`
uniform vec3 sun, moon;
uniform float clock, coverage, daylight, twilight, fogDensity;
uniform vec3 haze;
uniform vec2 wind;
vec3 skyLight(vec3 ray) {
  float height=pow(clamp(ray.y,0.,1.),.5);
  vec3 low=mix(vec3(.022,.032,.063),vec3(.43,.58,.69),daylight);
  low=mix(low,vec3(.68,.30,.12),twilight*pow(max(0.,dot(ray,sun)),3.));
  vec3 high=mix(vec3(.005,.012,.033),vec3(.047,.26,.53),daylight);
  return mix(low,high,height);
}
float hash21(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
    mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
}
float cloudMask(vec2 p) {
  float field=.55*noise(p)+.28*noise(p*2.07)+.12*noise(p*4.17)+.05*noise(p*8.33);
  float edge=mix(.82,.16,coverage);
  return smoothstep(edge-.08,edge+.11,field)*smoothstep(.02,.16,coverage);
}
`;
const output=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
function rippleTexture() {
  const size=128, horizontal=new Float32Array(size*size), lateral=new Float32Array(size*size);
  let seed=1247;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/0x100000000);
  const angle=2*Math.PI/size;
  // Integer frequencies make a tileable slope field. Use independent phases and
  // wavelengths to avoid the visible grid made by a handful of directional ripples.
  for(let band=0;band<28;band++) {
    const x=2+Math.floor(random()*13), z=Math.floor(random()*25)-12;
    const phase=random()*2*Math.PI, amplitude=(.55+.45*random())*.05;
    const axis=Math.hypot(x,z);
    const step=angle*x, sinStep=Math.sin(step), cosStep=Math.cos(step);
    for(let row=0;row<size;row++) {
      const start=phase+row*z*angle;
      let sine=Math.sin(start), cosine=Math.cos(start);
      for(let col=0;col<size;col++) {
        const i=row*size+col, slope=amplitude*cosine/axis;
        horizontal[i]+=slope*x;
        lateral[i]+=slope*z;
        const nextSine=sine*cosStep+cosine*sinStep;
        cosine=cosine*cosStep-sine*sinStep;
        sine=nextSine;
      }
    }
  }
  const pixels=new Uint8Array(size*size*4);
  for(let i=0;i<horizontal.length;i++) {
    pixels[i*4]=Math.round(T.MathUtils.clamp(.5+horizontal[i],0,1)*255);
    pixels[i*4+1]=Math.round(T.MathUtils.clamp(.5+lateral[i],0,1)*255);
    pixels[i*4+3]=255;
  }
  const texture=new T.DataTexture(pixels,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

export function environment(scene) {
  const time={value:0}, wind={value:new T.Vector2(0,1)};
  const uniforms={
    clock:time,wind,sun:{value:new T.Vector3(0,1,0)},moon:{value:new T.Vector3(0,-1,0)},
    coverage:{value:0},daylight:{value:1},twilight:{value:0},fogDensity:{value:.00012},
    haze:{value:new T.Color()},waveStrength:{value:1},waveBlend:{value:0},whitecaps:{value:0},
    ripples:{value:rippleTexture()}
  };
  scene.fog=new T.FogExp2(0x9aafbd,.00012);
  const fill=new T.HemisphereLight(0xd3e5ff,0x74706c,1);
  const sunLight=new T.DirectionalLight(0xffe4bf,1);
  const moonLight=new T.DirectionalLight(0xb0caff,.2);
  scene.add(fill,sunLight,moonLight);

  const sky=new T.Mesh(new T.SphereGeometry(10000,24,12),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 local;
      void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 local;
      ${air}
      void main(){
        vec3 ray=normalize(local);
        vec3 color=skyLight(ray);
        float sd=max(0.,dot(ray,sun)),md=max(0.,dot(ray,moon));
        color+=vec3(1.,.64,.3)*pow(sd,34.)*(.3+.6*twilight)*smoothstep(-.17,.01,sun.y);
        float above=smoothstep(-.006,.006,ray.y);
        color+=vec3(4.5,3.5,2.)*smoothstep(.999984,.999990,sd)*above;
        if(md>.99997 && ray.y>0.) {
          vec3 normal=normalize((ray-moon*md)/.005-moon*sqrt(max(0.,1.-(1.-md*md)/.000025)));
          float lit=max(0.,dot(normal,sun));
          color+=vec3(.56,.66,.85)*lit*smoothstep(.999986,.999990,md);
        }
        if(ray.y>.006 && coverage>.02) {
          vec2 p=ray.xz/(ray.y+.12)*1.9+wind*clock*.009;
          float mask=cloudMask(p)*smoothstep(.006,.19,ray.y);
          vec3 cloud=mix(vec3(.030,.043,.072),vec3(.76,.81,.86),daylight);
          cloud*=.76+.24*noise(p*1.6);
          cloud+=vec3(.23,.10,.045)*twilight*pow(sd,4.);
          color=mix(color,cloud,mask*.97);
        }
        color=mix(color,haze,(1.-smoothstep(-.01,.24,ray.y))*clamp(fogDensity*210.,.02,1.));
        gl_FragColor=vec4(color,1.);
        ${output}
      }`
  }));
  sky.renderOrder=-1;scene.add(sky);

  const water=new T.Mesh(new T.PlaneGeometry(2,2,seaSegments,seaSegments).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      uniform float clock, waveStrength;
      uniform vec2 wind;
      ${swell}
      ${seaGrid}
      varying vec3 world;
      void main(){
        vec2 center=seaSurfaceCenter(cameraPosition.xz);
        vec2 p=seaGridPosition(position.xz,center);
        world=vec3(p.x,seaHeight(p,center,waveStrength),p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      ${air}
      uniform float waveStrength, whitecaps;
      uniform sampler2D ripples;
      ${swell}
      vec2 channel(vec2 p) {
        // Approximate the southern Bosphorus axis in MARTI's east/south meter grid.
        float z=p.y;
        float upstream=-z;
        float x=5220.+350.*clamp((upstream-5232.)/1158.,0.,1.);
        x+=975.*clamp((upstream-6390.)/1308.,0.,1.);
        x-=145.*clamp((upstream-7698.)/1802.,0.,1.);
        x+=770.*clamp((upstream-9500.)/1000.,0.,1.);
        x-=987.*clamp((z+5232.)/1837.,0.,1.);
        x-=1377.*clamp((z+3395.)/1280.,0.,1.);
        x-=1260.*clamp((z+2115.)/1336.,0.,1.);
        x-=84.*clamp((z+779.)/1781.,0.,1.);
        return vec2(p.x-x,z);
      }
      // Water's refractive index is about 1.33, giving F0 close to .02.
      float schlick(float cosine) {
        float grazing=1.-clamp(cosine,0.,1.);
        return .0204+.9796*grazing*grazing*grazing*grazing*grazing;
      }
      float glint(vec3 n,vec3 v,vec3 source,float spread) {
        vec3 halfway=normalize(v+source);
        float ndh=clamp(dot(n,halfway),0.,1.);
        float roughness=spread*spread;
        float lobe=1.-(1.-roughness)*ndh*ndh;
        return schlick(dot(v,halfway))*roughness/max(.00008,lobe*lobe);
      }
      void main(){
        vec2 p=world.xz,q=windFrame(p);
        vec2 acrossWind=vec2(-wind.y,wind.x);
        float dist=length(cameraPosition-world);
        vec4 phase=waves(q), crests=sin(phase);
        // Attenuate wavelengths smaller than a pixel before approaching the horizon.
        vec4 resolved=1.-smoothstep(vec4(.50),vec4(2.15),fwidth(phase));
        vec4 amplitudes=waveAmplitude();
        vec4 relativeEnergy=amplitudes/dot(amplitudes,vec4(1.));
        vec4 gradient=cos(phase)*(1.+.36*crests)*amplitudes*waveNumber*resolved;
        vec2 surface=(waveDirection0*gradient.x+waveDirection1*gradient.y+
          waveDirection2*gradient.z+waveDirection3*gradient.w);
        vec2 fineCoord=(q-vec2(1.65,.28)*clock)/42.;
        vec2 crossCoord=vec2(q.x*.64-q.y*.77,q.x*.77+q.y*.64);
        crossCoord=(crossCoord-vec2(1.2,.36)*clock)/16.;
        vec2 fine=texture2D(ripples,fineCoord).rg-.5;
        vec2 small=texture2D(ripples,crossCoord).rg-.5;
        surface+=fine*mix(.88,.47,waveBlend)+
          vec2(small.x*.64+small.y*.77,-small.x*.77+small.y*.64)*mix(.63,.28,waveBlend);
        vec2 slope=(wind*surface.x+acrossWind*surface.y)*waveStrength;
        vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
        vec3 v=normalize(cameraPosition-world);
        // At grazing angles, keep reflected rays above the horizon.
        vec3 reflection=reflect(-v,n);
        reflection.y=max(.008,reflection.y);
        vec3 reflected=skyLight(reflection);
        vec2 skyPatch=reflection.xz/(reflection.y+.15)*2.+wind*clock*.009;
        if(coverage>.02) {
          float cloud=coverage*smoothstep(.27,.78,noise(skyPatch*.78));
          vec3 skyCover=mix(vec3(.026,.032,.045),vec3(.35,.40,.45),daylight);
          reflected=mix(reflected,skyCover,cloud*.86);
        }
        float fresnel=schlick(dot(n,v));
        float waveShape=dot(crests*resolved,relativeEnergy);
        vec3 deep=mix(vec3(.003,.009,.015),vec3(.011,.070,.090),daylight);
        deep*=1.+.32*waveShape*waveStrength;
        vec3 color=mix(deep,reflected,fresnel);
        // Unresolved surface slopes widen reflections instead of creating a hard mirror.
        float spread=mix(.095,.23,smoothstep(.65,2.45,waveStrength))+.095*smoothstep(45.,270.,dist);
        float sunGlint=glint(n,v,sun,spread)*smoothstep(-.02,.10,sun.y)*(1.-coverage*.89);
        color+=vec3(.70,.55,.37)*min(sunGlint,1.9);
        if(daylight<.98) {
          float moonGlint=glint(n,v,moon,spread*.67)*smoothstep(0.,.10,moon.y)*(1.-coverage*.83);
          color+=vec3(.13,.19,.30)*moonGlint*(1.-daylight);
        }
        vec2 stream=channel(p);
        float current=(1.-smoothstep(320.,820.,abs(stream.x)))*
          smoothstep(-11200.,-10000.,stream.y)*(1.-smoothstep(-300.,2100.,stream.y));
        float currentDetail=current*(1.-smoothstep(550.,2300.,dist));
        if(currentDetail>.001) {
          float downstream=stream.y-clock*1.5;
          vec2 streak=vec2((stream.x+.9*sin(downstream*.013))*.12,downstream*.037);
          float filament=smoothstep(.63,.93,noise(streak));
          color+=filament*currentDetail*vec3(.022,.037,.039)*(.25+.75*daylight);
        }
        if(whitecaps>.001 && dist<1550.) {
          vec2 advected=q-vec2(clock*.51,clock*.42*current);
          float patches=smoothstep(.40,.73,noise(advected*mix(vec2(.44,.20),vec2(.18,.11),waveBlend)));
          // Break only the steep leeward parts of crossing crests. The broken edges
          // and sparse shorter-lived remnants stay subdued under night lighting.
          float lee=dot(sin(phase-vec4(.33,.23,.17,.13))*resolved,relativeEnergy);
          float cap=smoothstep(.52,.84,lee)*patches*whitecaps;
          cap*=1.-smoothstep(340.,1550.,dist);
          color=mix(color,vec3(.73,.82,.82)*(.15+.85*daylight),cap*.86);
        }
        float fog=1.-exp(-pow(dist*fogDensity,2.));
        gl_FragColor=vec4(mix(color,haze,fog),1.);
        ${output}
      }`
  }));
  water.frustumCulled=false;scene.add(water);

  function updateSeaWind(speed) {
    const state=seaWindParameters(speed);
    uniforms.waveStrength.value=state.strength;
    uniforms.waveBlend.value=state.blend;
    uniforms.whitecaps.value=T.MathUtils.smoothstep(speed,5.7,15);
  }

  function update(bodies,weather) {
    uniforms.sun.value.fromArray(bodies.sun.vector);
    uniforms.moon.value.fromArray(bodies.moon.vector);
    const day=T.MathUtils.smoothstep(bodies.sun.altitude,-11,9);
    const twilight=1-T.MathUtils.smoothstep(Math.abs(bodies.sun.altitude+1),1,13);
    wind.value.fromArray(downwind(weather.bearing));
    uniforms.coverage.value=weather.cloud;
    uniforms.daylight.value=day;
    uniforms.twilight.value=twilight;
    uniforms.fogDensity.value=1.98/T.MathUtils.clamp(weather.fog ? Math.min(1000,weather.visibility) :
      weather.visibility,160,45000);
    uniforms.haze.value.setRGB(.014+.39*day+.10*twilight,.025+.45*day,.054+.48*day);
    scene.fog.color.copy(uniforms.haze.value);scene.fog.density=uniforms.fogDensity.value;
    sunLight.position.copy(uniforms.sun.value).multiplyScalar(500);
    sunLight.color.setRGB(1,.88-.29*twilight,.73-.36*twilight);
    sunLight.intensity=2.1*T.MathUtils.smoothstep(bodies.sun.altitude,-1,12)*(1-weather.cloud*.68);
    moonLight.position.copy(uniforms.moon.value).multiplyScalar(500);
    moonLight.intensity=.25*(1-day)*T.MathUtils.smoothstep(bodies.moon.altitude,0,20)*
      (1-weather.cloud*.75);
    fill.intensity=.27+1.15*day;
  }
  return {time,sky,update,updateSeaWind,marineUniforms:uniforms,
    sampleSeaHeight:(x,z)=>sampleSeaHeight(x,z,time.value,wind.value.x,wind.value.y,
      uniforms.waveStrength.value,uniforms.waveBlend.value),
    seaState:()=>({
      dominantWavelength:dominantWavelength(uniforms.waveBlend.value),
      waveStrength:uniforms.waveStrength.value,waveBlend:uniforms.waveBlend.value
    })};
}
