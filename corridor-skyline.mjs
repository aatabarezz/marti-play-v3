import * as T from 'three';

const rectangle=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
function bevel(cut) {
  return [[-.5+cut,-.5],[.5-cut,-.5],[.5,-.5+cut],[.5,.5-cut],
    [.5-cut,.5],[-.5+cut,.5],[-.5,.5-cut],[-.5,-.5+cut]];
}
function circle(sides) {
  return Array.from({length:sides},(_,i)=>[.5*Math.cos(i*2*Math.PI/sides),.5*Math.sin(i*2*Math.PI/sides)]);
}

const shapes={
  rect:{ring:rectangle},
  cut:{ring:bevel(.12)},
  octagon:{ring:bevel(.22)},
  step:{ring:bevel(.15),tiers:[[0,1],[.77,1],[.77,.88,.035],[.9,.88,.035],[.9,.68,.045],[1,.68,.045]]},
  crown:{ring:bevel(.20),tiers:[[0,1],[.81,1],[.9,.93],[.94,.78],[1,.52]]},
  curve:{ring:circle(12),tiers:[[0,1],[.65,1],[1,.91,.08]]},
  barrel:{ring:circle(10),tiers:[[0,.86],[.17,1],[.87,1],[1,.83]]},
  crystal:{ring:[[-.48,-.31],[.15,-.5],[.47,-.27],[.39,.5],[-.24,.38],[-.5,.065]],
    tiers:[[0,.89],[.38,1,-.085],[.68,.86,.075],[1,.71,.12]],slope:.085},
  sapphire:{ring:bevel(.23),tiers:[[0,.93],[.28,1],[.75,.88,.025],[.92,.66,.062],[1,.51,.05]],slope:.026},
  spine:{ring:circle(18),tiers:[[0,.86],[.17,.94],[.62,1],[.91,.86],[1,.57]],slope:.018},
  cap:{ring:bevel(.08),tiers:[[0,1],[.91,1],[.92,.97],[1,.97]],roof:'red'},
  ribbon:{ring:[[-.5,-.43],[-.28,-.5],[.08,-.39],[.5,-.24],[.45,.24],[.06,.34],[-.28,.5],[-.5,.41]],
    tiers:[[0,1],[.36,1],[.70,.94],[1,.85]]},
  ridge:{ring:bevel(.20),tiers:[[0,1],[.42,1],[1,.73,.045]],slope:.42,roof:'green'}
};
const palette={
  blue:0x465f70, aqua:0x567c85, dark:0x394b58, silver:0x79898b,
  stone:0x908776, red:0x994646, green:0x66744c
};

function makeMaterial(windowLight) {
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.windowLight=windowLight;
    const varyings='varying vec3 wallDetail; varying float facadeDistance;';
    shader.vertexShader=`attribute vec3 corridorWall; ${varyings}\n`+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      wallDetail=corridorWall;
      facadeDistance=-mvPosition.z;
    `);
    shader.fragmentShader=`
      ${varyings}
      uniform float windowLight;
      float cellNoise(vec2 p) {
        vec3 k=fract(vec3(p.xyx)*.1031);
        k+=dot(k,k.yzx+33.33);
        return fract((k.x+k.y)*k.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 roomLight=vec3(0.);
      if(wallDetail.z>0.) {
        vec2 cell=wallDetail.xy/vec2(2.84,3.31);
        vec2 aa=clamp(fwidth(cell)*.7,vec2(.012),vec2(.23));
        vec2 center=abs(fract(cell)-.5);
        vec2 opening=1.-smoothstep(vec2(.40,.35)-aa,vec2(.40,.35)+aa,center);
        float pane=opening.x*opening.y;
        float detail=1.-smoothstep(160.,780.,facadeDistance);
        vec2 key=floor(cell)+wallDetail.zz*vec2(13.17,3.71);
        float varied=cellNoise(key);
        diffuseColor.rgb*=mix(1.,mix(1.30,.70+.32*varied,pane),detail);
        float occupied=step(.86,varied);
        roomLight=vec3(.75,.47,.22)*windowLight*occupied*pane*(1.-smoothstep(340.,1300.,facadeDistance))*.52;
      }
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=roomLight;
    `);
  };
  return material;
}

function districtMesh(items,material) {
  const positions=[], colors=[], walls=[];
  const color=new T.Color();
  function vertex(point,tint,u=0,v=0,seed=0) {
    positions.push(...point);
    colors.push(tint.r,tint.g,tint.b);
    walls.push(u,v,seed);
  }
  let seed=1;
  for(const item of items) for(const part of item.models) {
    const {ring,tiers=[[0,1],[1,1]],slope=0,roof}=shapes[part.form];
    const [x,z]=item.position, [ox,oz]=part.offset;
    const c=Math.cos(part.angle),s=Math.sin(part.angle);
    const rings=tiers.map(([height,width,shift=0])=>ring.map(([x0,z0])=>{
      const u=(x0*width+shift)*part.width, v=z0*width*part.depth;
      return [x+ox+u*c+v*s,item.ground+part.base+height*part.height+x0*slope*height*part.height,z+oz-u*s+v*c];
    }));
    const finish=palette[part.finish];
    for(let row=1;row<rings.length;row++) for(let i=0;i<ring.length;i++) {
      const j=(i+1)%ring.length;
      const a=rings[row-1][i],b=rings[row-1][j],d=rings[row][i],e=rings[row][j];
      const width=Math.hypot(b[0]-a[0],b[2]-a[2]), base=item.ground+part.base;
      const hasWindows=part.width>8 && tiers[row][0]>tiers[row-1][0];
      const wallColor=part.form==='cap' && row===3 ? palette.red : finish;
      color.setHex(wallColor).multiplyScalar(.88+(i%3)*.075);
      for(const [point,u] of [[a,0],[d,0],[b,width],[b,width],[d,0],[e,width]]) {
        vertex(point,color,u,point[1]-base,hasWindows?seed+i*.37:0);
      }
    }
    const top=rings.at(-1);
    const cap=top.reduce((p,q)=>p.map((v,i)=>v+q[i]/top.length),[0,0,0]);
    color.setHex(palette[roof]||finish).multiplyScalar(1.08);
    for(let i=0;i<top.length;i++){
      vertex(cap,color);vertex(top[(i+1)%top.length],color);vertex(top[i],color);
    }
    seed++;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('corridorWall',new T.Float32BufferAttribute(walls,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry,material);
}

export function corridorSkyline(scene,landmarks) {
  const windowLight={value:0};
  const material=makeMaterial(windowLight);
  const districts=new Map();
  for(const district of ['levent','maslak']) {
    const items=landmarks.filter(item=>item.district===district);
    if(!items.length) continue;
    const mesh=districtMesh(items,material);
    mesh.name=district;
    scene.add(mesh);
    districts.set(district,{items,mesh});
  }
  const frustum=new T.Frustum(), viewProjection=new T.Matrix4();
  return {
    setWindowLight:value=>{windowLight.value=value;},
    stats(camera,viewer) {
      viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(viewProjection);
      return Object.fromEntries([...districts].map(([name,{items,mesh}])=>{
        const center=mesh.geometry.boundingSphere.center;
        return [name,{landmarks:items.length,inView:frustum.intersectsObject(mesh),
          distance:Math.round(Math.hypot(center.x-viewer.x,center.z-viewer.z))}];
      }));
    }
  };
}
