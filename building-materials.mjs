import * as T from 'three';

const hash=`
float noiseKey(vec2 p) {
  vec3 a=fract(vec3(p.xyx)*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float surfaceNoise(vec2 point) {
  vec2 grid=floor(point);
  vec2 t=fract(point);
  t=t*t*(3.-2.*t);
  return mix(mix(noiseKey(grid),noiseKey(grid+vec2(1.,0.)),t.x),
    mix(noiseKey(grid+vec2(0.,1.)),noiseKey(grid+vec2(1.)),t.x),t.y);
}
float carved(float field, float aa) {
  return 1.-smoothstep(-aa,aa,field);
}
`;

export function facadeMaterial(windowLight) {
  const material=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`
      attribute vec2 wallUV;
      attribute vec4 wallSpec;
      varying vec2 facadeUV;
      varying vec4 facadeSpec;
      varying float facadeDepth;
      varying float facadeFacing;
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      facadeUV=wallUV;
      facadeSpec=wallSpec;
      facadeDepth=-mvPosition.z;
      facadeFacing=abs(dot(normalize(transformedNormal),normalize(mvPosition.xyz)));
    `);
    shader.uniforms.windowLight=windowLight;
    shader.fragmentShader=`
      uniform float windowLight;
      varying vec2 facadeUV;
      varying vec4 facadeSpec;
      varying float facadeDepth;
      varying float facadeFacing;
      ${hash}
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=windowEmission;
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      float lengthM=max(.1,facadeSpec.x), floors=facadeSpec.y, seed=facadeSpec.z;
      float variation=noiseKey(vec2(seed,48.));
      float character=mod(facadeSpec.w,8.);
      float mappedTint=floor(facadeSpec.w/8.);
      bool timber=character>.5 && character<1.5;
      bool historic=character>1.5 && character<2.5;
      bool stone=character>2.5 && character<3.5;
      bool industrial=character==4.;
      bool commerce=character==5.;
      bool brick=character==6.;
      vec3 buff=mix(vec3(.38,.30,.24),vec3(.68,.56,.43),variation);
      vec3 lime=mix(vec3(.43,.43,.39),vec3(.72,.67,.56),variation);
      vec3 rose=mix(vec3(.42,.24,.18),vec3(.69,.42,.34),variation);
      vec3 plaster=variation<.26 ? rose : variation<.58 ? buff : lime;
      if(timber || historic) {
        vec3 ochre=vec3(.66,.43,.22), burgundy=vec3(.40,.16,.12);
        vec3 sage=vec3(.33,.44,.39), cream=vec3(.72,.60,.45);
        plaster=variation<.23 ? sage : variation<.43 ? burgundy :
          variation<.65 ? ochre : cream;
        if(timber) plaster*=.83+.16*variation;
      }
      if(stone) plaster=mix(vec3(.44,.31,.24),vec3(.68,.58,.43),variation);
      if(industrial) plaster=mix(vec3(.29,.33,.33),vec3(.51,.47,.41),variation);
      if(brick) plaster=mix(vec3(.36,.16,.105),vec3(.56,.29,.21),variation);
      if(mappedTint>0.) {
        float tintCode=mappedTint-1.;
        vec3 srgb=vec3(floor(tintCode/2048.)/31.,
          mod(floor(tintCode/32.),64.)/63.,mod(tintCode,32.)/31.);
        plaster=pow(srgb,vec3(2.2))*.84;
      }
      float u=facadeUV.x, story=facadeUV.y, floorLevel=floor(story);
      float setback=1.-smoothstep(.6,2.6,floors-story);
      float corners=1.-smoothstep(.035,.45,min(u,lengthM-u));
      vec3 color=plaster*(.82+.18*smoothstep(0.,max(1.,floors*.72),story))*(1.-.12*corners);
      vec3 windowEmission=vec3(0.);
      float viewDetail=1.-smoothstep(100.,mix(340.,480.,windowLight),facadeDepth);
      if(viewDetail>.01) {
        float vertical=fract(story);
        float aa=max(.015,min(.11,fwidth(story)*.65));
        float band=1.-smoothstep(.024,.024+aa,min(vertical,1.-vertical));
        float topShade=smoothstep(.91,.99,vertical)*setback;
        float closeDetail=1.-smoothstep(21.,92.,facadeDepth);
        if(closeDetail>.01) {
          vec2 plasterCell=floor(vec2(u,story*3.)*8.);
          color*=1.+(noiseKey(plasterCell+seed)-.5)*.1*closeDetail;
          if(stone || brick) {
            float course=story*(brick?36.:10.);
            float joint=u*(brick?4.1:1.45)+mod(floor(course),2.)*.5;
            float mortar=min(fract(course),fract(joint));
            float grout=(1.-smoothstep(.022,.12,mortar))*(1.-smoothstep(.22,.6,fwidth(course)));
            color=mix(color,color*.68,grout*closeDetail*.72);
          }
        }
        color*=1.-(timber?.11:.06)*band*viewDetail;
        color=mix(color,color*.69,topShade*viewDetail*.55);
        if(timber) {
          float boards=fract(story*12.);
          float seam=1.-smoothstep(.035,.18,min(boards,1.-boards));
          color*=1.-.16*seam*(1.-smoothstep(.065,.18,fwidth(story)))*viewDetail;
        }
        // Margins at wall corners keep windows off shared edges and narrow returns.
        float widthHint=timber ? 2.12 : 2.55 + variation*.44;
        float count=floor(max(0.,(lengthM-.85)/widthHint)+.5);
        if(count>=1. && lengthM>1.8 && !industrial && story>0. && story<floors) {
          float line=(u-.35)/max(1.,lengthM-.7)*count;
          float column=floor(line);
          float center=abs(fract(line)-.5);
          float v=vertical;
          bool shop=commerce && floorLevel==0.;
          float fill=shop ? .385 : timber ? .247 : historic ? .219 : .202;
          float sillY=shop ? .105 : .23;
          float widthAA=max(.013,min(.10,fwidth(line)*.63));
          float edge=max((center-fill)/max(.28,widthAA/aa),
            max(sillY-v,v-.79));
          float opening=carved(edge,aa);
          float surround=carved(max(center-fill-.046,max(sillY-.038-v,v-.83)),aa);
          float sill=carved(max(center-fill-.068,abs(v-sillY+.013)-.022),aa);
          float header=carved(max(center-fill-.05,abs(v-.794)-.021),aa);
          float lively=noiseKey(vec2(seed+floorLevel*7.13,column+2.));
          vec3 trim=timber ? mix(vec3(.21,.18,.14),vec3(.67,.58,.44),variation) :
            mix(plaster*.64,vec3(.70,.63,.49),.75);
          color=mix(color,trim,max(surround,max(sill,header))*.96*viewDetail);
          vec3 glass=mix(vec3(.018,.026,.029),vec3(.122,.15,.159),lively*lively);
          float reflectedSky=(.15+.50*pow(1.-clamp(facadeFacing,0.,1.),3.))*smoothstep(.36,.74,v);
          glass=mix(glass,vec3(.30,.40,.49),reflectedSky*(1.-.92*windowLight));
          float reveal=carved(max(center-fill+.031,max(sillY+.038-v,v-.766)),aa);
          color=mix(color,vec3(.027,.023,.020),opening*.96*viewDetail);
          color=mix(color,glass,reveal*viewDetail);
          float sillShadow=carved(max(center-fill-.026,abs(v-sillY+.047)-.018),aa);
          color*=1.-.26*sillShadow*viewDetail;
          float verticalRail=carved(center-.016,widthAA);
          float horizontalRail=carved(abs(v-.54)-.017,aa);
          color=mix(color,trim,max(verticalRail,horizontalRail)*opening*viewDetail*.82);
          if(shop) {
            float signBand=carved(max(center-.395,abs(v-.865)-.040),aa);
            vec3 signColour=mix(vec3(.19,.26,.22),vec3(.32,.14,.09),variation);
            color=mix(color,signColour,signBand*viewDetail*.86);
          }
          bool door=floorLevel<1. && (timber || historic) && lively>.72;
          if(!door && lively>.73 && column>=0. && column<count) {
            float frame=max(verticalRail,horizontalRail);
            vec3 lamp=mix(vec3(1.,.49,.16),vec3(.79,.73,.51),variation);
            windowEmission=lamp*windowLight*reveal*(1.-frame*.94)*viewDetail
              *mix(.55,1.12,noiseKey(vec2(seed+77.,floorLevel+column*13.)));
          }
          if(door) {
            float doorMask=carved(max(center-.20,max(.032-v,v-.72)),aa);
            float jamb=carved(max(center-.242,max(.013-v,v-.76)),aa);
            color=mix(color,trim,jamb*viewDetail*.85);
            color=mix(color,mix(vec3(.082,.069,.048),plaster*.36,lively),doorMask*viewDetail);
          }
        }
        float plinth=(1.-smoothstep(.11,.25,story))*viewDetail;
        color=mix(color,mix(color*.68,vec3(.30,.28,.25),.4),plinth*.76);
      }
      diffuseColor.rgb*=color;
    `);
  };
  return material;
}

export function tiledRoofMaterial() {
  const material=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`
      attribute vec2 roofFinish;
      varying vec3 roofPosition;
      varying vec2 roofStyle;
      varying float roofDepth;
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      roofPosition=position;
      roofStyle=roofFinish;
      roofDepth=-mvPosition.z;
    `);
    shader.fragmentShader=`
      varying vec3 roofPosition;
      varying vec2 roofStyle;
      varying float roofDepth;
      ${hash}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float seed=roofStyle.x;
      float tone=noiseKey(vec2(seed,17.));
      float finish=roofStyle.y;
      vec3 clay=mix(vec3(.21,.077,.051),vec3(.52,.222,.137),tone);
      vec3 flatRoof=mix(vec3(.25,.24,.22),vec3(.51,.46,.39),tone);
      vec3 zinc=mix(vec3(.16,.195,.215),vec3(.37,.39,.38),tone);
      vec3 color=finish<.5 ? flatRoof : finish<1.5 ? clay : zinc;
      float detail=1.-smoothstep(44.,150.,roofDepth);
      vec3 dx=dFdx(roofPosition),dy=dFdy(roofPosition);
      vec3 norm=cross(dx,dy);
      if(detail>.01 && finish>.5) {
        vec2 slope=length(norm.xz)>0.000001 ? normalize(norm.xz) : vec2(0.,1.);
        vec2 axis=vec2(-slope.y,slope.x), p=roofPosition.xz;
        float course=dot(p,slope)*2.05, row=floor(course);
        float tooth=dot(p,axis)*3.0+mod(row,2.)*.5;
        float courseAA=clamp(fwidth(course),.03,.3), tileAA=clamp(fwidth(tooth),.035,.3);
        float breakLine=1.-smoothstep(.03,.03+courseAA,fract(course));
        float tileLine=1.-smoothstep(.035,.035+tileAA,abs(fract(tooth)-.5));
        float roughness=noiseKey(vec2(row+seed,floor(tooth)));
        float runoff=surfaceNoise(vec2(dot(p,axis)*.68,dot(p,slope)*.26)+seed);
        float weather=finish<1.5 ? .18*breakLine+.12*tileLine : .23*tileLine;
        float curvedTile=.05*cos(tooth*6.2831853)*(1.-smoothstep(.08,.34,tileAA));
        color*=1.+detail*((roughness-.5)*.16+(runoff-.5)*.12+curvedTile-weather);
      } else if(detail>.01) {
        float drains=surfaceNoise(roofPosition.xz*.58+seed);
        color*=1.+(drains-.5)*.19*detail;
      }
      diffuseColor.rgb*=color;
    `);
  };
  return material;
}

export function towerStonework(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 towerSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      towerSurface=position;
    `);
    shader.fragmentShader=`
      varying vec3 towerSurface;
      ${hash}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Full courses around the tower avoid an interrupted texture seam.
      float course=1.63*towerSurface.y;
      float row=floor(course);
      float bearing=atan(towerSurface.z,towerSurface.x)/6.2831853+.5;
      float block=bearing*42.+mod(row,2.)*.50;
      float gap=min(min(fract(course),1.-fract(course)),
        min(fract(block),1.-fract(block)));
      float sampleSize=max(fwidth(course),fwidth(block));
      float closeDetail=1.-smoothstep(.15,.70,sampleSize);
      float seam=1.-smoothstep(.025,.09,gap);
      float variation=noiseKey(vec2(mod(floor(block),42.),row));
      diffuseColor.rgb*=1.+closeDetail*((variation-.49)*.16-seam*.23);
    `);
  };
}
