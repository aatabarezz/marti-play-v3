// Wavelengths are scene presets in meters. Keep the bands and their angular
// frequencies fixed so changing wind strength does not jump wave phases.
const bands=[
  {wavelength:48,direction:[.973,.231],phase:.4,calm:.035,storm:.54},
  {wavelength:33,direction:[.87,-.493],phase:2.8,calm:.06,storm:.31},
  {wavelength:18,direction:[.91,.414],phase:1.7,calm:.195,storm:.10},
  {wavelength:11,direction:[.79,-.613],phase:4.3,calm:.105,storm:.045}
].map(({wavelength,direction,phase,calm,storm})=>{
  const k=Math.PI*2/wavelength;
  return {wavelength,direction,phase,calm,storm,k,omega:Math.sqrt(9.81*k)};
});

const zero=-.33, crestShape=.18, steepnessLimit=.43;
const blend=(low,high,ratio)=>low+(high-low)*ratio;

export function seaWindParameters(speed) {
  const t=Math.min(1,Math.max(0,(speed-5)/11));
  return {strength:Math.min(2.45,Math.max(.65,.65+speed*.085)),blend:t*t*(3-2*t)};
}

export function dominantWavelength(waveBlend) {
  let strongest=bands[0];
  for(const band of bands.slice(1)) {
    if(blend(band.calm,band.storm,waveBlend)>blend(strongest.calm,strongest.storm,waveBlend))
      strongest=band;
  }
  return strongest.wavelength;
}

export function sampleSeaHeight(x,z,time,windX,windZ,strength,waveBlend) {
  const qx=x*windX+z*windZ, qz=-x*windZ+z*windX;
  const px=qx+4.8*Math.sin(qz*.027-qx*.013-time*.16)+1.2*Math.sin(qz*.083+qx*.039);
  const pz=qz+3.6*Math.sin(qx*.027+qz*.019+time*.19)+1.5*Math.sin(qx*.068-qz*.067);
  let sum=0;
  for(const wave of bands) {
    const angle=(px*wave.direction[0]+pz*wave.direction[1])*wave.k-time*wave.omega+wave.phase;
    const crest=Math.sin(angle);
    sum+=(crest+crestShape*(crest*crest-.5))*blend(wave.calm,wave.storm,waveBlend);
  }
  const displacement=sum*strength;
  return zero+displacement/(1+Math.abs(displacement)*steepnessLimit);
}

const glslNumber=value=>Number.isInteger(value)?`${value}.`:`${value}`;
const glslBands=key=>`vec4(${bands.map(band=>glslNumber(band[key])).join(',')})`;
export const swell=`
uniform float waveBlend;
const vec4 waveNumber=${glslBands('k')};
const vec4 waveFrequency=${glslBands('omega')};
const vec4 calmWaveAmplitude=${glslBands('calm')};
const vec4 stormWaveAmplitude=${glslBands('storm')};
${bands.map((wave,i)=>`const vec2 waveDirection${i}=vec2(${wave.direction.join(',')});`).join('\n')}

vec4 waveAmplitude() {
  return mix(calmWaveAmplitude,stormWaveAmplitude,waveBlend);
}
vec2 windFrame(vec2 p) {
  return vec2(dot(p,wind),dot(p,vec2(-wind.y,wind.x)));
}
vec4 waves(vec2 q) {
  q+=vec2(4.8*sin(q.y*.027-q.x*.013-clock*.16)+1.2*sin(q.y*.083+q.x*.039),
          3.6*sin(q.x*.027+q.y*.019+clock*.19)+1.5*sin(q.x*.068-q.y*.067));
  return vec4(dot(q,waveDirection0),dot(q,waveDirection1),
              dot(q,waveDirection2),dot(q,waveDirection3))*waveNumber
    -clock*waveFrequency+${glslBands('phase')};
}
float seaHeight(vec2 p,vec2 center,float strength) {
  vec4 crests=sin(waves(windFrame(p)));
  float displacement=dot(crests+${crestShape}*(crests*crests-.5),waveAmplitude())*strength;
  float fade=1.-smoothstep(112.,350.,length(p-center));
  return ${zero}+fade*displacement/(1.+abs(displacement)*${steepnessLimit});
}
`;

// Put most mesh vertices inside 128 meters, where geometry and wakes need to
// follow short waves. The outer mesh retains coverage out to the horizon.
export const seaSegments=160;
export const seaGrid=`
const float seaHalfSteps=${glslNumber(seaSegments/2)};
float seaGridToMeters(float grid) {
  float s=abs(grid);
  float middle=(s-.625)*4.;
  float outer=(s-.875)*8.;
  float distance=s<=.625 ? s*204.8 :
    s<=.875 ? 128.+512.*middle*middle : 640.+51360.*outer*outer;
  return sign(grid)*distance;
}
float seaMetersToGrid(float meters) {
  float s=abs(meters);
  float grid=s<=128. ? s/204.8 :
    s<=640. ? .625+.25*sqrt((s-128.)/512.) : .875+.125*sqrt((s-640.)/51360.);
  return sign(meters)*grid;
}
vec2 seaGridPosition(vec2 grid,vec2 center) {
  return center+vec2(seaGridToMeters(grid.x),seaGridToMeters(grid.y));
}
vec2 seaSurfaceCenter(vec2 eye) {
  return round(eye/8.)*8.;
}
`;
