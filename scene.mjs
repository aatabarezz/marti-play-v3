import * as T from 'three';
import {ferryHull} from './ferries.mjs';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const stone=new T.MeshLambertMaterial({color:0xe2c49f});
const roof=new T.MeshLambertMaterial({color:0x5e7776});
const dark=new T.MeshLambertMaterial({color:0x404c52});
const brick=new T.MeshLambertMaterial({color:0xb8866c});
const sandstone=new T.MeshLambertMaterial({color:0xd6c6a8});
const lead=new T.MeshLambertMaterial({color:0x657077});
const gold=new T.MeshLambertMaterial({color:0xb9a05b});
const tileRoof=new T.MeshLambertMaterial({color:0x956651});
const feather=new T.MeshLambertMaterial({color:0xfff7dd});
function model(group,geometry,material,x,y,z) {
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  group.add(mesh);
  return mesh;
}
const box=(g,w,h,d,x,y,z,m=stone)=>model(g,new T.BoxGeometry(w,h,d),m,x,y,z);
const column=(g,top,bottom,h,x,y,z,m=stone)=>model(g,new T.CylinderGeometry(top,bottom,h,9),m,x,y,z);
function dome(g,r,h,x,y,z,material=lead) {
  const mesh=model(g,new T.SphereGeometry(r,24,12,0,Math.PI*2,0,Math.PI/2),material,x,y,z);
  mesh.scale.y=h/r;
}
function line(g,points,material) {
  g.add(new T.Line(new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p))),material));
}
function arch(g, width, height, x, y, z, yaw=0) {
  const radius=width/2, spring=height-radius;
  const shape=new T.Shape();
  shape.moveTo(-radius,0);
  shape.lineTo(radius,0);
  shape.lineTo(radius,spring);
  shape.absarc(0,spring,radius,0,Math.PI,false);
  shape.lineTo(-radius,0);
  const panel=model(g,new T.ShapeGeometry(shape,7),dark,x,y,z);
  panel.rotation.y=yaw;
}

function minaret(g,{x,z,height,radius,balconies,material=sandstone}) {
  const cap=height*.17, shaft=height-cap;
  box(g,radius*2.5,6,radius*2.5,x,3,z,material);
  column(g,radius*.69,radius,shaft,x,shaft/2,z,material);
  for(const fraction of balconies) {
    const y=height*fraction;
    column(g,radius*1.38,radius*.84,1.3,x,y-.8,z,material);
    column(g,radius*1.42,radius*1.42,.72,x,y,z,material);
    column(g,radius*1.32,radius*1.37,.75,x,y+.55,z,material);
  }
  column(g,.1,radius*.91,cap,x,shaft+cap*.5,z,lead);
  column(g,.045,.13,1.1,x,height+.55,z,gold);
}

function drum(g,r,h,x,y,z,material) {
  column(g,r,r,h,x,y+h/2,z,material);
  for(let i=0;i<16;i++) {
    const angle=i*Math.PI/8, distance=r+.12;
    arch(g,r*.085,h*.72,x+Math.sin(angle)*distance,y+.45,z+Math.cos(angle)*distance,angle);
  }
}

function hagiaSophia(g) {
  g.rotation.y=Math.PI*46/180;
  box(g,73,8,84,0,-2,0,brick);
  box(g,67,22,76,0,11,0,brick);
  box(g,42,18,52,0,27,0,brick);
  for(const side of [-1,1]) {
    const z=side*29;
    column(g,19,19,22,0,11,z,brick);
    dome(g,19,13,0,22,z);
    for(const x of [-13,13]) {
      column(g,8,8,13,x,6.5,z+side*12,brick);
      dome(g,8,6,x,13,z+side*12);
    }
    for(const dz of [-23,0,23]) {
      box(g,9,26,10,side*30,13,dz,brick);
      box(g,7,9,8,side*26,29,dz,brick);
      arch(g,3.1,6,side*33.65,14,dz+7,side*Math.PI/2);
    }
    const facade=side*37.9;
    for(let x=-20;x<=20;x+=8) arch(g,2.5,6,x,15,facade,side<0?Math.PI:0);
  }
  drum(g,16.2,5,0,36,0,brick);
  dome(g,16.4,13.5,0,41,0);
  column(g,.05,.38,1.65,0,55,0,gold);
  minaret(g,{x:-35,z:-38,height:52,radius:2.05,balconies:[.61]});
  minaret(g,{x:35,z:-36,height:58,radius:2.35,balconies:[.62]});
  minaret(g,{x:-37,z:36,height:58,radius:2.3,balconies:[.62]});
  minaret(g,{x:36,z:35,height:53,radius:2,balconies:[.60],material:brick});
}

function sultanahmet(g) {
  g.rotation.y=Math.PI*39/180;
  box(g,68,7,71,0,-2,0,sandstone);
  box(g,62,14,65,0,7,0,sandstone);
  box(g,42,11,45,0,17,0,sandstone);
  drum(g,12,5.3,0,27,0,sandstone);
  dome(g,12.2,10.6,0,32.3,0);
  column(g,.03,.27,1.25,0,43.3,0,gold);
  for(const side of [-1,1]) {
    for(const [x,z] of [[side*18,0],[0,side*20]]) {
      drum(g,10,3,x,17,z,sandstone);
      dome(g,10.3,8.8,x,20,z);
    }
    for(const z of [-21,21]) {
      column(g,4.2,4.4,19,side*22,9.5,z,sandstone);
      dome(g,4.6,3.5,side*22,19,z);
      minaret(g,{x:side*31,z:z<0?-28:30,height:z<0?62:64,radius:1.32,balconies:[.40,.54,.68]});
    }
    box(g,7.6,6.4,49,side*27,3.2,-56,sandstone);
    for(let z=-76;z<=-37;z+=7.8) {
      dome(g,3.9,2.65,side*27,6.4,z);
      arch(g,2.9,4.1,side*23.16,1,z,-side*Math.PI/2);
    }
    minaret(g,{x:side*31,z:-83,height:55,radius:1.25,balconies:[.47,.63]});
  }
  box(g,55,6.4,8,0,3.2,-81,sandstone);
  for(let x=-23.4;x<24;x+=7.8) dome(g,3.9,2.65,x,6.4,-81);
  column(g,3.6,3.7,3,0,1.5,-54,sandstone);
  dome(g,3.8,2,0,3,-54);
}

function topkapi(g,parts={}) {
  const fallbacks={
    kitchens:[36,-1,139],council:[-43,0,59],justice:[-57,0,61],gate:[-73,-1,184],
    baghdad:[42,0,-131],mecidiye:[147,-4,-80],audience:[45,0,24],treasury:[113,-3,1]
  };
  function section(key) {
    const part=new T.Group();
    part.position.fromArray(parts[key]?.offset || fallbacks[key]);
    part.rotation.y=-.46;
    g.add(part);
    return part;
  }
  const kitchens=section('kitchens');
  box(kitchens,21,16,163,0,3,0,sandstone);
  for(let i=0;i<10;i++) {
    const z= -72+i*16;
    dome(kitchens,9,4,0,11,z);
    arch(kitchens,2.2,5.4,10.54,3.7,z,Math.PI/2);
    for(const x of [-3.9,3.9]) {
      column(kitchens,1.02,1.44,4.4,x,15.6,z,brick);
      column(kitchens,.18,1.22,1.6,x,18.6,z,tileRoof);
    }
  }
  const council=section('council');
  box(council,14,11,25,0,3.8,0,sandstone);
  for(const z of [-7,0,7]) dome(council,4.2,3.3,0,9.3,z);
  const justice=section('justice');
  box(justice,8.1,29,8.1,0,12.5,0,sandstone);
  box(justice,9.6,1.2,9.6,0,26.8,0,stone);
  column(justice,3.8,4.1,5.2,0,29.5,0,sandstone);
  column(justice,.16,4.2,9.6,0,36.9,0,lead);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    arch(justice,1.15,2.65,Math.sin(a)*3.91,27.1,Math.cos(a)*3.91,a);
  }
  const gate=section('gate');
  box(gate,22,10,10,0,2.5,0,sandstone);
  arch(gate,4.4,6.2,0,0,5.02);
  for(const x of [-9.5,9.5]) {
    column(gate,3.4,3.75,12,x,4.8,0,sandstone);
    column(gate,.09,3.65,6,x,13.8,0,lead);
  }
  for(const [role,w,d,h,domed] of [
    ['baghdad',16,19,7,true],['mecidiye',26,18,9,false],
    ['audience',22,18,6,false],['treasury',19,55,10,false]
  ]) {
    const part=section(role);
    box(part,w,h+4,d,0,(h-4)/2,0,sandstone);
    box(part,w+.9,.55,d+.9,0,h,0,stone);
    if(domed) dome(part,w*.45,4.5,0,h,0);
    else box(part,w*.88,1.3,d*.9,0,h+.68,0,tileRoof);
    for(const side of [-1,1]) for(let x= -w*.36;x<=w*.4;x+=4) {
      arch(part,1.45,2.65,x,h*.45,side*(d/2+.02),side<0?Math.PI:0);
    }
  }
}

function masonryOutline(g,outline,y,height,material,holes=[]) {
  const path=(shape,ring)=>{
    shape.moveTo(ring[0][0],-ring[0][1]);
    for(const [x,z] of ring.slice(1)) shape.lineTo(x,-z);
    shape.closePath();
  };
  const shape=new T.Shape();
  path(shape,outline);
  for(const ring of holes) {
    const hole=new T.Path();path(hole,ring);shape.holes.push(hole);
  }
  const geometry=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}).rotateX(-Math.PI/2);
  model(g,geometry,material,0,y,0);
}

function galleryRoof(g,a,b,width,rise,material,vaulted=false,depth=.4) {
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
  if(length<.1) return;
  const profile=new T.Shape();
  profile.moveTo(-width/2,-depth);
  profile.lineTo(-width/2,0);
  if(vaulted) profile.quadraticCurveTo(0,rise*2,width/2,0);
  else {profile.lineTo(0,rise);profile.lineTo(width/2,0);}
  profile.lineTo(width/2,-depth);
  profile.closePath();
  const mesh=model(g,new T.ExtrudeGeometry(profile,{depth:length+.4,steps:1,bevelEnabled:false}),
    material,a[0],a[1],a[2]);
  mesh.rotation.y=Math.atan2(dx,dz);
  // The aisle follows the ground profile without tilting its cross section.
  const position=mesh.geometry.attributes.position;
  for(let i=0;i<position.count;i++) position.setY(i,position.getY(i)+position.getZ(i)/length*(b[1]-a[1]));
  mesh.geometry.computeVertexNormals();
}

function grandBazaar(g,item) {
  const sections=[
    {width:47,depth:31,yaw:.2,rows:3,columns:5,radius:4.6,height:10},
    {width:33,depth:40,yaw:.04,rows:5,columns:4,radius:3.9,height:9}
  ];
  sections.forEach(({width,depth,yaw,rows,columns,radius,height},i)=>{
    const bedesten=new T.Group();
    bedesten.position.fromArray(item.outlines[i].offset);bedesten.rotation.y=yaw;g.add(bedesten);
    box(bedesten,width,height+2,depth,0,height/2-1,0,sandstone);
    box(bedesten,width+.7,.5,depth+.7,0,height-.12,0,brick);
    for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
      const x=(col-(columns-1)/2)*width/columns,z=(row-(rows-1)/2)*depth/rows;
      column(bedesten,radius*.92,radius*.93,1.25,x,height+.62,z,brick);
      dome(bedesten,radius,radius*.75,x,height+1.25,z);
    }
    for(const sign of [-1,1]) {
      arch(bedesten,3.2,4.4,0,0,sign*(depth/2+.04),sign<0?Math.PI:0);
      arch(bedesten,3.2,4.4,sign*(width/2+.04),0,0,sign*Math.PI/2);
    }
  });
  for(const [index,aisle] of item.aisles.entries()) {
    const width=index<2 ? 10.4 : 7.5;
    const points=aisle.map(([x,y,z])=>[x,y+(index<2?12.6:10.4),z]);
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      const lower=([x,y,z])=>[x,y-3.1,z];
      galleryRoof(g,lower(a),lower(b),width+7,1.1,tileRoof,false,1);
      galleryRoof(g,lower(a),lower(b),width+6,.2,sandstone,false,10);
      galleryRoof(g,a,b,width,.1,brick,false,3.2);
      galleryRoof(g,a,b,width+.6,1.95,tileRoof,true);
    }
  }
}

function spiceBazaar(g,item) {
  masonryOutline(g,item.outline,-2,11.1,sandstone);
  for(const y of [.35,1.4,2.45,7.85]) masonryOutline(g,item.outline,y,.19,brick);
  const joint=[0,9.3,0], arms=[[104,9.3,71],[51,9.3,-85]];
  for(const [i,end] of arms.entries()) {
    const width=i===0?24:28;
    galleryRoof(g,joint,end,width,4.3,tileRoof);
    const angle=Math.atan2(end[0],end[2]);
    const u=Math.sin(angle),v=Math.cos(angle);
    const portal=new T.Group();
    portal.position.set(end[0]+u*.9,0,end[2]+v*.9);
    portal.rotation.y=angle;g.add(portal);
    box(portal,10.5,12,3,0,5,0,sandstone);
    arch(portal,4.6,6.1,0,.25,1.52);
    arch(portal,1.65,2.3,-3.3,6.45,1.52);
    arch(portal,1.65,2.3,3.3,6.45,1.52);
    const dx=-v,dz=u,len=Math.hypot(end[0],end[2]);
    for(const side of [-1,1]) for(let s=10;s<len-9;s+=8) {
      arch(g,1.13,2,s*u+side*dx*(width/2+.32),5.6,s*v+side*dz*(width/2+.32),
        angle-side*Math.PI/2);
    }
  }
  box(g,15,1.7,14,0,9.16,0,brick);
  dome(g,7,3.5,0,10,0,tileRoof);
}

function yeniMosque(g,item) {
  masonryOutline(g,item.outline,-2,7.9,sandstone,[item.courtyard]);
  const mosque=new T.Group();
  mosque.rotation.y=.76;g.add(mosque);
  box(mosque,42,14,44,0,6,0,sandstone);
  box(mosque,27,9,29,0,17.5,0,sandstone);
  drum(mosque,9.2,3.6,0,22,0,sandstone);
  dome(mosque,9.4,8.3,0,25.6,0);
  column(mosque,.05,.25,1.4,0,34.25,0,gold);
  for(const side of [-1,1]) {
    for(const [x,z] of [[side*12.4,0],[0,side*13.3]]) {
      drum(mosque,7,2.9,x,14.2,z,sandstone);
      dome(mosque,7.15,6,x,17.1,z);
    }
    for(const z of [-15,15]) {
      column(mosque,4.35,4.42,15.3,side*15,7.7,z,sandstone);
      dome(mosque,4.5,3.9,side*15,15.3,z);
    }
    minaret(mosque,{x:side*21,z:-19,height:49+(side===1?1:0),radius:1.43,
      balconies:[.40,.54,.68]});
    box(mosque,5,6,28,side*16,3,-40,sandstone);
    for(let z=-51;z<=-29;z+=5.6) {
      dome(mosque,2.8,2.15,side*16,6,z);
      arch(mosque,1.7,3.1,side*13.49,1,z,-side*Math.PI/2);
    }
    for(let z=-16;z<=16;z+=5.3) arch(mosque,1.38,3.35,side*21.04,6.5,z,side*Math.PI/2);
  }
  box(mosque,34,6.1,5,0,3,-54.5,sandstone);
  for(let x=-13.6;x<=13.6;x+=5.45) dome(mosque,2.75,2.2,x,6.1,-54.5);
  column(mosque,2.4,2.6,2.5,0,1.3,-41,sandstone);
  dome(mosque,2.45,1.5,0,2.55,-41);
}

const palaceMarble=new T.MeshLambertMaterial({color:0xe7dbc4});
const fortressStone=new T.MeshLambertMaterial({color:0x9e927d});
const parapetStone=new T.MeshLambertMaterial({color:0xb5a68a});

function beylerbeyiPalace(g,item) {
  masonryOutline(g,item.outline,-2.8,15.4,palaceMarble);
  masonryOutline(g,item.outline,12.55,.55,stone);
  const front=new T.Group();front.rotation.y=.64;g.add(front);
  box(front,67,1.1,2.2,0,1.05,-21.5,stone);
  box(front,65,.38,1.5,0,6.12,-21.58,parapetStone);
  box(front,65,.6,2.25,0,11.7,-21.7,palaceMarble);
  for(const sign of [-1,1]) {
    for(const x of [3.2,8.0,12.0,16.0,21.4,26.0,30.1]) {
      const z=x>6 && x<18.1 ? -24.24 : -21.24;
      for(const y of [2.1,7.45]) {
        box(front,2.2,3.5,.4,sign*x,y+1.55,z+.07,stone);
        arch(front,1.54,2.77,sign*x,y+.12,z-.18,Math.PI);
        box(front,2.25,.2,.8,sign*x,y+.05,z-.38,palaceMarble);
      }
    }
    for(const x of [6.15,18.1]) {
      column(front,.22,.29,10.3,sign*x,6.6,-24.32,palaceMarble);
      box(front,1,.6,1.2,sign*x,11.68,-24.32,stone);
    }
    box(front,12.4,.85,1.66,sign*12.1,12.26,-24.28,palaceMarble);
    for(let x=7.3;x<=17.6;x+=1.45) box(front,.25,.66,.6,sign*x,12.94,-24.48,stone);
  }
  arch(front,2.5,3.9,0,1.05,-21.43,Math.PI);
  arch(front,1.75,3.26,0,7.0,-21.43,Math.PI);
  box(front,8,.34,3,0,.32,-23.1,stone);

  for(const p of item.kiosks) {
    const kiosk=new T.Group();kiosk.position.fromArray(p);g.add(kiosk);
    model(kiosk,new T.CylinderGeometry(6.5,6.5,6.1,8),palaceMarble,0,2.9,0);
    model(kiosk,new T.CylinderGeometry(.45,7.1,4.45,8),lead,0,8.12,0);
    column(kiosk,.045,.24,1.05,0,10.85,0,gold);
    for(let i=0;i<8;i++) {
      const a=(i+.5)*Math.PI/4;
      arch(kiosk,1.7,2.95,Math.sin(a)*6.03,1.9,Math.cos(a)*6.03,a);
    }
  }
}

function castleWall(g,a,b,width,height) {
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
  if(length<.25) return;
  const yaw=Math.atan2(dx,dz);
  const geometry=new T.BoxGeometry(width,height+2,length+.5).translate(0,height/2-1,length/2);
  const positions=geometry.attributes.position;
  for(let i=0;i<positions.count;i++) positions.setY(i,positions.getY(i)+positions.getZ(i)/length*(b[1]-a[1]));
  geometry.computeVertexNormals();
  model(g,geometry,fortressStone,...a).rotation.y=yaw;
  for(let t=1.30;t<length-.33;t+=2.6) {
    const u=t/length;
    box(g,Math.min(width,.78),.88,1.15,
      a[0]+dx*u,a[1]+(b[1]-a[1])*u+height+.34,a[2]+dz*u,parapetStone).rotation.y=yaw;
  }
}

function defenseTower(g,{position,radius,height},sides=16) {
  const [x,y,z]=position;
  model(g,new T.CylinderGeometry(radius,radius*1.035,height+1.4,sides),
    fortressStone,x,y+height/2-.7,z);
  model(g,new T.CylinderGeometry(radius*1.025,radius,.62,sides),parapetStone,x,y+height-.38,z);
  model(g,new T.CylinderGeometry(radius*.80,radius*.80,.12,sides),dark,x,y+height+.02,z);
  const count=Math.max(12,Math.round(Math.PI*radius*2/2.2));
  for(let i=0;i<count;i++) {
    const angle=i/count*Math.PI*2;
    const crenel=box(g,1.0,1.15,.86,
      x+Math.sin(angle)*radius*.96,y+height+.57,z+Math.cos(angle)*radius*.96,parapetStone);
    crenel.rotation.y=angle;
  }
  for(let i=0;i<sides;i+=3) {
    const a=(i+.5)*Math.PI*2/sides;
    for(const level of [.36,.69]) arch(g,.40,1.8,x+Math.sin(a)*radius*.994,
      y+height*level,z+Math.cos(a)*radius*.994,a);
  }
}

function straitFortress(g,item) {
  if(item.id==='rumeli') {
    for(let i=1;i<item.enclosure.length;i++) castleWall(g,item.enclosure[i-1],item.enclosure[i],3.8,7);
    item.towers.forEach((tower,i)=>defenseTower(g,tower,i===1?12:20));
  } else {
    for(const wall of item.wallPaths) for(let i=1;i<wall.length;i++) castleWall(g,wall[i-1],wall[i],1.95,6.4);
    masonryOutline(g,item.outline,-2.5,25.5,fortressStone);
    masonryOutline(g,item.outline,22.6,.45,parapetStone);
    for(let i=1;i<item.outline.length;i++) {
      const [x,z]=item.outline[i-1], [a,b]=item.outline[i];
      const length=Math.hypot(a-x,b-z);
      for(let t=.7;t<length-.3;t+=1.6) {
        const ratio=t/length;
        box(g,.65,1.02,.82,x+(a-x)*ratio,23.49,z+(b-z)*ratio,parapetStone).rotation.y=Math.atan2(a-x,b-z);
      }
    }
    item.towers.forEach(tower=>defenseTower(g,tower,12));
  }
}

const slate=new T.MeshLambertMaterial({color:0x394f52});
const ceramic=new T.MeshLambertMaterial({color:0x34777e});

function haydarpasaStation(g,item) {
  masonryOutline(g,item.outline,-1.25,22.4,sandstone);
  masonryOutline(g,item.outline,20.85,.65,stone);
  const facade=new T.Group();
  facade.rotation.y=-.94;g.add(facade);
  galleryRoof(facade,[-25,21.7,-8],[25,21.7,-8],17,7.2,slate);
  for(const sign of [-1,1]) {
    const x=sign*28;
    galleryRoof(facade,[x,21.7,-9],[x,21.7,sign>0?-77:-42],17.4,6.5,slate);
    model(facade,new T.CylinderGeometry(6.1,6.45,25.7,20),sandstone,sign*30,12.75,.35);
    model(facade,new T.CylinderGeometry(6.45,6.15,1.05,20),stone,sign*30,25.54,.35);
    model(facade,new T.CylinderGeometry(.15,6.42,10.3,20),slate,sign*30,31.2,.35);
    column(facade,.043,.15,1.15,sign*30,36.8,.35,lead);
    for(const angle of [-.88,-.45,0,.45,.88]) for(const y of [4,10,15.3,21.9]) {
      arch(facade,1.48,y>20?2.45:3.05,sign*30+Math.sin(angle)*6.31,y,.35+Math.cos(angle)*6.31,angle);
    }
    for(const x of [5,10,15,20]) {
      for(const [y,height] of [[2.6,4.15],[8.25,3.42],[13.05,3.62],[17.45,2.4]]) {
        box(facade,2.7,height+.22,.30,sign*x,y+height/2,2.04,stone);
        arch(facade,1.91,height-.25,sign*x,y+.07,2.22);
        box(facade,2.57,.22,.52,sign*x,y,2.26,stone);
      }
    }
  }
  for(const y of [2.12,7.48,12.27,16.95,20.66]) box(facade,48,.34,.83,0,y,2.06,stone);
  box(facade,11.2,25.5,3.4,0,12.4,2.42,sandstone);
  arch(facade,3.85,6.1,0,.72,4.14);
  galleryRoof(facade,[0,24.9,4.55],[0,24.9,-5],12.4,4.4,slate);
  model(facade,new T.CircleGeometry(1.43,24),palaceMarble,0,22,4.15);
  box(facade,.14,1.17,.05,-.10,22.12,4.19,dark).rotation.z=-.31;
  box(facade,.13,.89,.05,.20,21.88,4.20,dark).rotation.z=-.98;
  for(let step=0;step<5;step++) box(facade,10.4-step*.38,.22,3.5-step*.5,0,.13+step*.21,5.08-step*.19,stone);
}

function haydarpasaPier(g,item) {
  masonryOutline(g,item.outline,-.25,4.95,palaceMarble);
  const facade=new T.Group();
  facade.rotation.y=-.94;g.add(facade);
  box(facade,15.8,.65,15.5,0,-.34,.75,stone);
  for(const x of [-6.6,0,6.6]) for(const z of [-5.8,6.5]) column(facade,.22,.24,2.3,x,-1.25,z,dark);
  galleryRoof(facade,[0,4.82,6.6],[0,4.82,-6.45],14.7,2.55,tileRoof);
  for(const x of [-3.45,0,3.45]) {
    box(facade,2.28,3.57,.19,x,2.25,5.25,ceramic);
    arch(facade,x===0?1.65:1.36,2.93,x,.62,5.38);
    for(const dx of [-.98,.98]) box(facade,.18,2.95,.26,x+dx,2.04,5.36,stone);
  }
  box(facade,11.9,.25,.37,0,4.3,5.27,stone);
  box(facade,13.7,.24,2.1,0,3.84,6.07,lead);
}

function batchLandmark(group) {
  const batches=new Map();
  const meshes=[];
  group.traverse(object=>{if(object.isMesh) meshes.push(object);});
  group.updateMatrixWorld(true);
  const inverse=group.matrixWorld.clone().invert();
  for(const mesh of meshes) {
    const geometry=mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld));
    if(!batches.has(mesh.material)) batches.set(mesh.material,[]);
    batches.get(mesh.material).push(geometry);
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for(const child of [...group.children]) if(child.isGroup) group.remove(child);
  for(const [material,geometry] of batches) {
    group.add(new T.Mesh(mergeGeometries(geometry),material));
    geometry.forEach(part=>part.dispose());
  }
}
const blueGlass=new T.MeshLambertMaterial({color:0x526f7f});
const shadedGlass=new T.MeshLambertMaterial({color:0x304c5c});
const grassPitch=new T.MeshLambertMaterial({color:0x57744a});
const lightPitch=new T.MeshLambertMaterial({color:0x628454});
const pinkGranite=new T.MeshLambertMaterial({color:0xb48d77});

function citySurface(vertices,indices) {
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// A closed surface between two elliptical profiles, used for the arena and ship.
function ovalBand(g,inside,outside,material,n=64) {
  const vertices=[],indices=[];
  for(const [rx,rz,y] of [inside,outside]) for(let i=0;i<n;i++) {
    const angle=i*2*Math.PI/n;
    vertices.push(rx*Math.cos(angle),y,rz*Math.sin(angle));
  }
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    if(inside[0]===outside[0]&&outside[2]>inside[2]) indices.push(i,i+n,j,j,i+n,j+n);
    else indices.push(i,j,i+n,j,j+n,i+n);
  }
  return model(g,citySurface(vertices,indices),material,0,0,0);
}

function stadium(g) {
  const [rx,rz]=[106,84];
  ovalBand(g,[rx,rz,0],[rx,rz,27],sandstone);
  ovalBand(g,[70,47,2],[rx-7,rz-7,24],dark);
  for(let i=0;i<6;i++) ovalBand(g,[70+i*4,47+i*4,2+i*3.5],[72+i*4,49+i*4,2.6+i*3.5],feather);
  ovalBand(g,[73,55,39],[rx+2,rz+2,33],feather);
  ovalBand(g,[rx+2,rz+2,33],[rx+2,rz+2,30],lead);
  for(let i=0;i<48;i++) {
    const t=i*Math.PI/24;
    box(g,2.1,30,2.1,(rx+.4)*Math.cos(t),15,(rz+.4)*Math.sin(t),feather);
    const rib=box(g,35,1.1,.75,(rx-14)*Math.cos(t),36,(rz-14)*Math.sin(t),lead);
    rib.rotation.y=-t;
  }
  box(g,117,.2,77,0,.20,0,grassPitch);
  for(let i=0;i<7;i++) box(g,7,.06,68,(i-3)*16,.34,0,lightPitch);
  for(const z of [-34,34]) box(g,105,.064,.20,0,.39,z,feather);
  for(const x of [-52.5,0,52.5]) box(g,.20,.064,68,x,.39,0,feather);
  ovalBand(g,[9,9,.43],[9.2,9.2,.43],feather,40);
}

function hotelFloors(g,x,z,width,depth,h,base=0,floors=11) {
  box(g,width,h,depth,x,base+h/2,z,blueGlass);
  const dy=h/floors;
  for(let i=0;i<=floors;i++) box(g,width+.35,.21,depth+.35,x,base+i*dy,z,feather);
  for(let i=0;i<=Math.round(width/5);i++) {
    const dx=(i/Math.round(width/5)-.5)*width;
    for(const side of [-1,1]) box(g,.24,h,.20,x+dx,base+h/2,z+side*depth/2,shadedGlass);
  }
}

function suzerPlaza(g) {
  hotelFloors(g,0,0,52,39,18,0,4);
  hotelFloors(g,0,0,40,29,104,18,26);
  hotelFloors(g,0,-1,32,24,20,122,5);
  for(const side of [-1,1]) {
    box(g,7,118,25,side*21,63,0,sandstone);
    box(g,2.4,135,2,side*16,70,-14,feather);
  }
  box(g,30,2,23,0,143,-1,lead);
  box(g,13,3,13,0,145,-3,dark);
  column(g,.12,.22,8,0,150,-3,lead);
}

function swissotel(g) {
  hotelFloors(g,4,0,97,48,11,0,3);
  hotelFloors(g,0,-5,75,33,43,11,12);
  hotelFloors(g,-45,2,25,35,28,11,8);
  hotelFloors(g,46,0,20,29,23,11,6);
  box(g,69,3.2,31,0,55,-5,sandstone);
  for(let i=0;i<9;i++) box(g,.76,48,1.6,(i-4)*8.6,29,12.7,feather);
}

function camlicaTower(g) {
  // Base to concrete crown and the 168 m broadcast mast, in metres.
  const shell=[[10,0],[9.5,21],[7.8,65],[8.3,107],[12,132],[17,151],
               [17.5,167],[14.6,183],[8.1,195],[4.7,201]];
  const vertices=[],indices=[],n=32;
  for(const [r,y] of shell) {
    for(let i=0;i<n;i++) {
      const a=i*2*Math.PI/n;
      const bend=6*Math.sin(y*Math.PI/220)**2;
      vertices.push(r*Math.cos(a)+bend,y,r*.78*Math.sin(a));
    }
  }
  for(let k=0;k<shell.length-1;k++) for(let i=0;i<n;i++) {
    const a=k*n+i,b=k*n+(i+1)%n;
    indices.push(a,a+n,b,b,a+n,b+n);
  }
  model(g,citySurface(vertices,indices),feather,0,0,0);
  for(const [y,r] of [[148,17.4],[158,18],[169,17.8],[178,16.4]]) {
    const glass=column(g,r-.28,r,2.9,6*Math.sin(y*Math.PI/220)**2,y,0,shadedGlass);
    glass.scale.z=.84;
  }
  const mast=[[201,4.3],[242,3.18],[270,2.45],[299,1.6],[334,.95],[354,.53],[369,.19]];
  for(let i=1;i<mast.length;i++) {
    const [a,r]=mast[i-1],[b,s]=mast[i];
    column(g,s,r,b-a,0,(a+b)/2,0,i%2?feather:lead);
    column(g,r+.35,r+.35,1.25,0,a+.55,0,dark);
  }
}

function roofHall(g,x,z,w,d,h,wall=brick,cap=tileRoof) {
  box(g,w,h,d,x,h/2,z,wall);
  const half=w/2,depth=d/2,rise=Math.min(w,d)*.16;
  const vertices=[-half,0,-depth,half,0,-depth,half,0,depth,-half,0,depth,
                  -half,rise,0,half,rise,0];
  const indices=[0,4,1,1,4,5,3,2,4,2,5,4,0,3,4,1,5,2];
  model(g,citySurface(vertices,indices),cap,x,h,z);
  for(let i=0;i<Math.floor(w/6);i++) {
    const offset=(i+.5)*6-w/2;
    const front=z+d/2+.08;
    arch(g,2.7,h*.45,x+offset,h*.22,front);
    arch(g,2.7,h*.45,x+offset,h*.22,z-d/2-.08,Math.PI);
  }
}

function waterfrontLandmark(g,kind) {
  if(kind==='galataport') {
    box(g,258,1.1,17,0,.4,29,sandstone);
    for(const [x,d,w,h] of [[-91,32,72,17],[-13,40,72,18],[61,37,64,20],[110,28,31,15]]) {
      box(g,w,h,d,x,h*.5,-3,brick);
      box(g,w+.8,.5,d+.8,x,h,-3,sandstone);
      for(let dx=-w/2+3;dx<w/2;dx+=5) for(const y of [4.1,8.4,12.7])
        box(g,2.6,2.7,.15,x+dx,y,d/2-2.9,shadedGlass);
    }
    return;
  }
  if(kind==='tersane') {
    for(const [x,z,w,d,h] of [[-123,-7,56,32,15],[-52,-11,75,42,16],[31,-12,76,44,16],[111,-8,69,37,17]]) {
      roofHall(g,x,z,w,d,h,sandstone,tileRoof);
    }
    box(g,275,1.3,11,-2,.3,26,lead);
    for(const x of [-76,64]) {
      column(g,1.65,2.3,24,x,12,19,dark);
      const crane=box(g,34,2.5,2.3,x+8,24,19,lead);
      crane.rotation.z=.20;
    }
    return;
  }
  roofHall(g,-28,-9,44,24,10,sandstone,tileRoof);
  roofHall(g,17,-10,43,23,10,brick,tileRoof);
  roofHall(g,22,12,63,16,11,brick,tileRoof);
  box(g,72,1.25,10,15,.45,26,lead);
  for(const x of [-23,5,34]) column(g,.84,1.2,16,x,8,-19,brick);
  box(g,30,2.4,9,-13,1.4,15,dark);
  box(g,25,3.4,7,-13,4.2,15,feather);
  column(g,1.2,1.2,4,-12,7,15,lead);
}

function cruiseShip(g) {
  const cabins=new T.MeshLambertMaterial({
    color:0x304650,emissive:0xffbd71,emissiveIntensity:0
  });
  const deckLamps=new T.MeshLambertMaterial({
    color:0xa5aaa7,emissive:0xffecd4,emissiveIntensity:0
  });
  g.userData.cruiseLights=[cabins,deckLamps];
  // X is the longitudinal axis. Station widths preserve a raked bow and rounded stern.
  const shape=[[-1,.16],[-.97,.67],[-.86,.91],[-.70,1],[.59,1],[.78,.81],[.93,.45],[1,.035]];
  function shell(length,width,lower,upper,material) {
    const verts=[],indices=[];
    const outline=[...shape.map(([x,z])=>[x,z]),...shape.slice().reverse().map(([x,z])=>[x,-z])];
    for(const [y,scale] of [lower,upper]) for(const [x,z] of outline) verts.push(x*length*.5*scale,y,z*width*.5*scale);
    const n=outline.length;
    for(let i=0;i<n;i++) {
      const k=(i+1)%n;
      indices.push(i,k,i+n,k,k+n,i+n);
    }
    for(let i=1;i<n-1;i++) indices.push(n,i+n,1+i+n);
    model(g,citySurface(verts,indices),material,0,0,0);
  }
  shell(286,36,[-4,.91],[9,1],dark);
  shell(286,36,[7.5,1],[15,1.015],feather);
  for(let level=0;level<7;level++) {
    const length=240-level*7,width=32-level*.95,y=14+level*3.25;
    box(g,length,3.10,width,-5,y+1.5,0,feather);
    for(const z of [-1,1]) {
      box(g,length-13,1.45,.28,-6,y+1.65,z*width*.5,shadedGlass);
      for(let x=-length*.44,bay=0;x<length*.44;x+=5.7,bay++) {
        const side=z*width*.5;
        box(g,.35,1.65,.50,x-5,y+1.65,side,feather);
        if(x+5.7>=length*.44) continue;
        const lit=(bay*37+level*19+(z>0?23:0)+bay*level*3)%17<11;
        if(lit) box(g,4.9,1.25,.035,x-2.15,y+1.65,side+z*.16,cabins);
        if(level%3===0 && bay%3===0) box(g,.72,.12,.27,x-2.15,y+.60,side+z*.18,deckLamps);
      }
    }
  }
  const bridge=box(g,28,3.75,26,71,39.2,0,feather);
  bridge.rotation.y=.025;
  box(g,.4,2.05,25,85,39.5,0,shadedGlass);
  for(const z of [-1,1]) for(let x=-72;x<=42;x+=19) box(g,15,2.4,3.1,x,18,z*17,tileRoof);
  box(g,18,8,10,-32,44,0,dark);
  box(g,19,1.7,11,-32,48.1,0,brick);
  column(g,.17,.28,12,57,46,0,lead);
  box(g,12,.3,.4,57,49,0,lead);
  box(g,17,.17,8,-9,37,0,blueGlass);
  for(const z of [-11.8,11.8]) for(let x=-90;x<=91;x+=15) {
    box(g,.65,.24,.24,x,37.08,z,deckLamps);
  }
  // A steady white mast light for the ship at berth.
  column(g,.30,.30,.40,57,52.18,0,deckLamps);
}

function obelisk(g) {
  box(g,6,.36,5,0,.18,0,sandstone);
  box(g,4.6,1.35,4.1,0,1.0,0,feather);
  box(g,3.65,3.9,3.30,0,3.60,0,sandstone);
  for(const side of [-1,1]) {
    box(g,3.34,.23,.20,0,5.08,side*1.66,feather);
    for(let i=0;i<7;i++) column(g,.11,.14,1,(i-3)*.36,3.84,side*1.68,feather);
    for(const x of [-1,1]) box(g,.53,.42,.52,x,5.75,side,dark);
  }
  const shaft=model(g,new T.CylinderGeometry(1,1.86,18.15,4),pinkGranite,0,15.14,0);
  shaft.rotation.y=Math.PI/4;
  const tip=model(g,new T.CylinderGeometry(0,1,1.35,4),pinkGranite,0,24.89,0);
  tip.rotation.y=Math.PI/4;
  for(let i=0;i<14;i++) for(const side of [-1,1]) {
    const y=7.6+i*1.07,z=(1.30-i*.038)*side;
    box(g,.39,.053,.026,0,y,z,sandstone);
    box(g,.055,.23,.026,(i%3-1)*.12,y+.12,z,sandstone);
  }
}

function germanFountain(g) {
  const oct=(r,h,y,material)=>model(g,new T.CylinderGeometry(r,r,h,8),material,0,y,0);
  oct(4.82,.33,.165,sandstone);
  oct(4.60,.29,.46,feather);
  oct(4.34,.31,.76,sandstone);
  oct(2.27,.55,1.15,stone);
  oct(2.15,.22,1.50,blueGlass);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    column(g,.16,.22,4,3.43*Math.sin(a),3.06,3.43*Math.cos(a),shadedGlass);
    column(g,.28,.25,.39,3.43*Math.sin(a),5.06,3.43*Math.cos(a),gold);
    const b=a+Math.PI/8;
    const trim=box(g,2.72,.43,.36,3.18*Math.sin(b),5.52,3.18*Math.cos(b),sandstone);
    trim.rotation.y=b;
  }
  oct(3.77,.37,5.88,gold);
  dome(g,3.75,2.65,0,6.07,0,roof);
  column(g,.05,.18,.72,0,9.07,0,gold);
}

function halicCrossing(g,item) {
  const [[ax,az],[bx,bz]]=item.span;
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  g.position.set((ax+bx)/2,0,(az+bz)/2);
  g.rotation.y=-Math.atan2(dz,dx);
  const metro=item.id==='halic-metro', floating=item.id==='ataturk-koprusu';
  const deck=metro?14.5:floating?5.7:22;
  const width=metro?14:floating?25:32;
  box(g,length,metro?2.7:1.7,width,0,deck-1,0,dark);
  box(g,length,.32,width,0,deck,0,lead);
  for(const side of [-1,1]) {
    box(g,length,.35,1.45,0,deck+.30,side*(width/2-.86),sandstone);
    box(g,length,.12,.14,0,deck+1.21,side*(width/2-.37),lead);
    for(let x=-length/2+6;x<length/2-4;x+=6) {
      box(g,.19,.87,.16,x,deck+.78,side*(width/2-.37),lead);
    }
  }
  if(metro) {
    const tower=new T.MeshLambertMaterial({color:0xaaa59e,emissive:0xffb466,emissiveIntensity:0});
    g.userData.towerFinish=tower;
    const rig=new T.MeshLambertMaterial({color:0xd3ccc1});
    const towerX=item.towersOnSpan.map(([x,z])=>
      ((x-g.position.x)*dx+(z-g.position.z)*dz)/length);
    const stationX=(towerX[0]+towerX[1])/2;
    for(const [index,x] of towerX.entries()) {
      const side=index===0?-1:1;
      box(g,9,15,8,x,6.8,0,stone);
      const mast=model(g,new T.CylinderGeometry(1.25,2.16,40.5,10),tower,x,34.65,0);
      mast.rotation.z=side*.065;
      for(const direction of [-1,1]) for(let i=0;i<7;i++) {
        const from=new T.Vector3(x-side*.9,50.6-i*2.2,0);
        const to=new T.Vector3(x+direction*(12+i*9.2),deck+.57,direction*3.9);
        const cable=model(g,new T.CylinderGeometry(.105,.105,from.distanceTo(to),5),rig,
          ...from.clone().lerp(to,.5));
        cable.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),from.sub(to).normalize());
      }
    }
    for(const side of [-1,1]) {
      box(g,175,.45,3,stationX,deck+.48,side*5.5,sandstone);
      const canopy=new T.Group();
      canopy.position.set(stationX,deck+4.82,side*5.35);
      canopy.rotation.x=side*.10;
      box(canopy,119,.32,4.2,0,0,0,lead);
      g.add(canopy);
      for(let x=-55;x<=55;x+=10) box(g,.23,4.2,.23,x+stationX,deck+2.67,side*5.4,stone);
      for(const track of [-.70,.70]) box(g,length,.12,.07,0,deck+.24,side*2+track,dark);
    }
    box(g,25,12,4,stationX,6.1,0,stone);
  } else {
    const count=floating?8:10;
    for(let i=1;i<=count;i++) {
      const x=(i/(count+1)-.5)*length;
      if(floating) {
        box(g,23,3.14,width-2,x,.8,0,lead);
        box(g,9,3.9,width-5,x,3,0,stone);
      } else {
        for(const side of [-1,1]) box(g,5.8,deck-1,4.6,x,(deck-1)/2,side*width*.26,stone);
        box(g,8.7,1.6,width-2,x,deck-3,0,parapetStone);
      }
    }
    if(!floating) box(g,length,.72,.8,0,deck+.54,0,sandstone);
  }
}

function galatasarayIslet(group,item) {
  masonryOutline(group,item.outline,-1.25,2.88,fortressStone);
  masonryOutline(group,item.outline,1.63,.40,palaceMarble);
  const decks=new T.Group();
  decks.rotation.y=.94;
  group.add(decks);
  const poolWater=new T.MeshPhongMaterial({color:0x258eac,shininess:78});
  const timber=new T.MeshLambertMaterial({color:0xa48766});
  const timberSeam=new T.MeshLambertMaterial({color:0x836a51});
  box(decks,124,.17,24,-4,2.10,3,timber);
  for(let z=-8;z<15;z+=.57) box(decks,124,.012,.030,-4,2.194,z,timberSeam);
  box(decks,47,.40,18.6,-28,2.14,2,stone);
  box(decks,44,.035,15.6,-28,2.37,2,poolWater);
  for(const side of [-1,1]) {
    box(decks,46,.17,.72,-28,2.45,2+side*8.35,palaceMarble);
    box(decks,.72,.17,16.9,-28+side*22.72,2.45,2,palaceMarble);
    box(decks,117,.13,.13,-1,2.92,side*14.2,lead);
    for(let x=-58;x<58;x+=4.1) box(decks,.12,.93,.12,x,2.49,side*14.2,sandstone);
  }
  const charcoal=new T.MeshLambertMaterial({color:0x303f45});
  box(decks,48,4.6,19,40,4.26,-1,charcoal);
  box(decks,51,.32,21.4,40,6.65,-1,lead);
  box(decks,51,.76,.16,40,3.17,8.62,charcoal);
  box(decks,51,.22,5,40,5.4,9.8,palaceMarble);
  box(decks,35,.15,5,34,2.11,16.7,timber);
  for(let x=12;x<=59;x+=6) {
    column(decks,.08,.11,3.2,x,3.76,12,sandstone);
  }
  for(const x of [-61,-55,1,8]) {
    box(decks,2.15,.47,1.34,x,2.42,12,stone);
    model(decks,new T.SphereGeometry(.68,8,5),grassPitch,x,2.90,12).scale.set(1.4,.64,1);
  }
  for(const x of [-69,-56,-43]) {
    box(decks,.19,1.6,.23,x,1.46,20.9,dark);
  }
  for(const side of [-1,1]) for(let x=19;x<63;x+=3.15) {
    box(decks,2.47,2.68,.095,x,4.18,-1+side*9.53,shadedGlass);
    box(decks,.17,3.3,.27,x+1.45,4.20,-1+side*9.57,sandstone);
  }
  const red=new T.MeshLambertMaterial({color:0xa82727});
  const yellow=new T.MeshLambertMaterial({color:0xe6aa32});
  for(const x of [6,13]) column(decks,.068,.093,9.1,x,6.68,10.7,sandstone);
  box(decks,2.76,.85,.045,7.38,10.48,10.72,red);
  box(decks,2.76,.85,.045,7.38,9.63,10.72,yellow);
  box(decks,2.76,1.70,.045,14.38,10.05,10.72,red);
  box(decks,.96,4.08,.84,18.6,4.16,11,palaceMarble);
  box(decks,1.10,.14,1.02,18.6,6.27,11,lead);
}

function pierRoof(group,width,depth,eave,rise,finish,x=0,z=0) {
  const w=width/2,d=depth/2;
  return model(group,citySurface([
    -w,eave,-d, w,eave,-d, w,eave,d, -w,eave,d,
    -w*.72,eave+rise,0, w*.72,eave+rise,0
  ],[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]),finish,x,0,z);
}

function pierSign(group,name,width,y,z,{darkSign=false,flip=false}={}) {
  if(typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=128;
  const context=canvas.getContext('2d');
  context.fillStyle=darkSign?'#29373e':'#efe9df';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.fillStyle=darkSign?'#f1ecdf':'#253540';
  context.textBaseline='middle';
  context.textAlign='center';
  context.font='bold 62px sans-serif';
  context.fillText(name,512,66,960);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map});
  model(group,new T.PlaneGeometry(width,width/8),material,0,y,z).rotation.y=flip?0:Math.PI;
}

function pierApron(group,length,depth,elevation) {
  box(group,length,.56,depth,0,elevation-.27,0,dark);
  box(group,length,.16,depth,0,elevation,0,stone);
  const front=-depth/2;
  for(let x=-length/2+1.8;x<length/2-1;x+=4.7) {
    box(group,.45,.80,.72,x,elevation-.24,front+.06,dark);
    column(group,.14,.24,.43,x,elevation+.29,front+1.03,gold);
  }
  for(const side of [-1,1]) {
    box(group,.075,.11,depth-2,side*(length/2-.33),elevation+1.04,0,lead);
    for(let z=-depth/2+1;z<depth/2-1;z+=2.15) {
      box(group,.082,1.04,.092,side*(length/2-.33),elevation+.55,z,lead);
    }
  }
}

function pierGlazing(group,length,depth,y,height,step,trim=palaceMarble) {
  for(const side of [-1,1]) {
    const face=side*(depth/2+.03);
    box(group,length-.6,height,.075,0,y,face,shadedGlass);
    for(let x=-length/2+.4;x<length/2-.25;x+=step) {
      box(group,.15,height+.15,.13,x,y,face+side*.045,trim);
    }
    box(group,length,.14,.18,0,y+height/2,face,trim);
    box(group,length,.15,.18,0,y-height/2,face,trim);
  }
}

function kadikoyOldPier(group) {
  pierApron(group,42,19,1.1);
  box(group,33.5,7.57,11.2,0,4.98,1.55,palaceMarble);
  box(group,35.2,.27,12.5,0,8.91,1.55,stone);
  pierRoof(group,34.8,12.7,9.0,2.13,tileRoof,0,1.55);
  const tile=new T.MeshLambertMaterial({color:0x448890});
  for(const side of [-1,1]) {
    const face=1.55+side*5.64;
    box(group,34,.17,.19,0,4.93,face,stone);
    box(group,34,.25,.24,0,8.14,face,stone);
    for(const x of [-12,-8,-4,0,4,8,12]) {
      arch(group,1.54,2.87,x,5.24,face+side*.06,side<0?Math.PI:0);
      box(group,1.76,.14,.29,x,5.24,face+side*.07,palaceMarble);
      box(group,1.69,.45,.055,x,8.04,face+side*.11,tile);
      box(group,.07,2.05,.065,x,6.38,face+side*.14,sandstone);
      arch(group,x===0?2.04:1.61,2.63,x,1.41,face+side*.065,side<0?Math.PI:0);
    }
  }
  for(const x of [-14.4,14.4]){
    box(group,3.4,4.35,3.9,x,7.72,-3.34,palaceMarble);
    box(group,3.65,.42,4.18,x,9.96,-3.34,stone);
    drum(group,1.56,.65,x,9.78,-3.34,lead);
    dome(group,1.66,1.93,x,10.42,-3.34,lead);
    column(group,.036,.12,.66,x,12.51,-3.34,gold);
  }
  pierSign(group,'KADIKÖY ESKİ İSKELE',10.4,4.44,-4.14);
  pierSign(group,'İSKELE KÜTÜPHANESİ',9.7,4.44,7.23,{flip:true});
}

function detailedPier(group,item) {
  if(item.id==='kadikoy-eski') {kadikoyOldPier(group);return;}
  const karakoy=item.id==='karakoy-iskele', eminonu=item.id==='eminonu-iskele';
  const ido=item.id==='kadikoy-ido';
  const length=karakoy?81:eminonu?28:ido?43:76;
  const depth=karakoy?27.6:eminonu?18:ido?17:18;
  const deck=1.1;
  const hall=karakoy?73:eminonu?23.2:ido?38:70;
  const hallDepth=karakoy?19.4:eminonu?12.15:ido?12.5:14.3;
  const eave=karakoy?8.45:eminonu?5.35:ido?6.9:7.2;
  const cap=eminonu?roof:ido?blueGlass:palaceMarble;
  const fascia=karakoy?tileRoof:palaceMarble;
  pierApron(group,length,depth,deck);
  if(karakoy) {
    box(group,81,3.5,27.6,0,-.22,0,lead);
    box(group,16,.42,5.7,-44.8,1.12,.8,stone);
    for(const z of [-1.91,3.51]) {
      box(group,15,.09,.12,-44.8,2.23,z,lead);
      for(let x=-51;x<-38;x+=2.6) box(group,.075,1.08,.075,x,1.70,z,lead);
    }
  } else box(group,length*.96,1.15,depth*.93,0,.52,0,lead);
  box(group,hall,eave-deck,hallDepth,0,(eave+deck)/2,0,fascia);
  pierGlazing(group,hall,hallDepth,deck+(eave-deck)*.41,(eave-deck)*.61,karakoy?2.80:2.35);
  box(group,hall+2,.37,hallDepth+2.7,0,eave,0,cap);
  if(eminonu) pierRoof(group,hall+2,hallDepth+2.7,eave+.18,1.45,lead);
  if(karakoy) {
    box(group,23,1.36,13,0,8.98,1.2,lead);
    box(group,24,.20,14,0,9.72,1.2,palaceMarble);
    const glazing=new T.MeshLambertMaterial({color:0x334e59});
    for(const x of [-30,-24,24,30]) {
      const porthole=model(group,new T.CylinderGeometry(.78,.78,.10,16),glazing,x,7.01,-hallDepth/2-.13);
      porthole.rotation.x=Math.PI/2;
      const rim=model(group,new T.TorusGeometry(.79,.07,6,16),sandstone,x,7.01,-hallDepth/2-.19);
      rim.rotation.y=Math.PI;
    }
  }
  if(ido) {
    box(group,hall*.90,.44,hallDepth+1.27,0,5,0,blueGlass);
    box(group,hall+1.1,.18,3.4,0,3.88,-hallDepth/2-1.13,palaceMarble);
  }
  if(item.id==='kadikoy-yeni') {
    pierRoof(group,72,16.5,eave+.18,1.55,lead);
    const balcony=-hallDepth/2-1.04;
    box(group,56,.39,2.54,0,4.44,balcony,palaceMarble);
    box(group,56,.105,.108,0,5.45,balcony-1.29,lead);
    for(let x=-27.8;x<=28;x+=1.16) box(group,.068,.91,.087,x,5.02,balcony-1.29,lead);
    for(let x=-24;x<=24;x+=8) {
      const buoy=model(group,new T.TorusGeometry(.28,.066,7,16),brick,x,5.06,balcony-1.36);
      buoy.rotation.y=Math.PI;
    }
    for(let x=-34;x<=34;x+=3.2) {
      model(group,new T.TorusGeometry(.46,.15,6,14),dark,x,.63,-depth/2-.11).rotation.y=Math.PI;
    }
    for(const x of [-13,13]) arch(group,3.4,2.67,x,1.29,-hallDepth/2-.065,Math.PI);
    box(group,4.2,2.55,.12,0,2.49,-hallDepth/2-.09,palaceMarble);
    for(const x of [-1.02,1.02]) box(group,1.03,1.70,.055,x,2.55,-hallDepth/2-.18,shadedGlass);

  }
  const front=-depth/2;
  for(const x of [-hall*.34,hall*.34]) {
    box(group,5.5,.17,4.2,x,deck+.08,front+1.93,stone);
    box(group,5.4,.18,3.7,x,4.12,front+1.66,cap);
    for(const rail of [-2.41,2.41]) box(group,.12,2.93,.15,x+rail,deck+1.41,front+.25,lead);
  }
  const text=karakoy?'KARAKÖY':eminonu?'EMİNÖNÜ · KADIKÖY':ido?'İDO KADIKÖY İSKELESİ':'KADIKÖY İSKELESİ';
  const newPier=item.id==='kadikoy-yeni';
  pierSign(group,text,eminonu?9.5:14,newPier?4.21:eave-.48,-hallDepth/2-(newPier?2.35:.15),{darkSign:karakoy||ido});
}

export function landmark(item) {
  const g=new T.Group();
  g.position.set(item.position[0],item.ground || 0,item.position[1]);
  g.rotation.y=item.yaw || 0;
  switch(item.kind) {
    case 'detailed-pier': detailedPier(g,item); break;
    case 'galatasaray-islet': galatasarayIslet(g,item); break;
    case 'halic-crossing': halicCrossing(g,item); break;
    case 'kuleli':
      box(g,116,15,25,0,6.5,0,sandstone);
      for(const x of [-29.7,29.7]) {
        box(g,9.5,24.6,8.4,x,12.3,-10,sandstone);
        column(g,.1,2.6,16,x,33,-10,slate);
      }
      break;
    case 'hilton-harbiye': box(g,100,36,21,0,17,0,palaceMarble); break;
    case 'arena': stadium(g); break;
    case 'suzer': suzerPlaza(g); break;
    case 'swissotel': swissotel(g); break;
    case 'camlica': camlicaTower(g); break;
    case 'galataport':
    case 'tersane':
    case 'koc': waterfrontLandmark(g,item.kind); break;
    case 'cruise': cruiseShip(g); break;
    case 'ido-pier':
      box(g,7.2,1.18,82,0,.56,0,sandstone);
      box(g,.16,.18,79,-3.48,1.20,0,lead);
      for(const z of [-32,-15,2,19,35]) column(g,.15,.23,.68,-2.8,1.49,z,dark);
      break;
    case 'obelisk': obelisk(g); break;
    case 'fountain': germanFountain(g); break;
    case 'dome':
      if(item.id==='hagia') hagiaSophia(g);
      else sultanahmet(g);
      break;
    case 'tower': {
      if(item.id==='maiden') {
        const quay=column(g,13,14,2.2,0,.9,0,dark);
        quay.scale.set(1.28,1,.75);
        box(g,24,.45,14,0,2,0);
        for(const z of [-6.5,6.5]) box(g,23,2.6,1,0,3.2,z);
        for(const x of [-11,11]) box(g,1,2.6,13,x,3.2,0);
        box(g,11,4.2,10,4.8,4.1,0);
        box(g,6.2,12.3,6.2,2.8,8.15,0);
        box(g,7.2,.65,7.2,2.8,14.35,0);
        column(g,3.2,3.4,1.4,2.8,15.3,0);
        column(g,2.6,2.6,2.6,2.8,17.1,0,dark);
        for(let i=0;i<8;i++) {
          const angle=i*Math.PI/4;
          column(g,.11,.11,2.7,2.8+2.58*Math.cos(angle),17.1,2.58*Math.sin(angle));
        }
        dome(g,3,2.35,2.8,18.55,0);
        column(g,.06,.16,1.1,2.8,21.4,0,dark);
        break;
      }
      const h=item.height,r=8;
      column(g,r,r*1.06,h*.72,0,h*.36,0);
      column(g,r*1.15,r,h*.11,0,h*.775,0,dark);
      column(g,0,r*1.22,h*.17,0,h*.915,0,roof);
      break;
    }
    case 'bazaar':
      if(item.id==='grand') grandBazaar(g,item);
      else spiceBazaar(g,item);
      break;
    case 'yeni':
      yeniMosque(g,item);
      break;
    case 'station':
      haydarpasaStation(g,item);
      break;
    case 'historic-pier':
      haydarpasaPier(g,item);
      break;
    case 'coastal-palace':
      beylerbeyiPalace(g,item);
      break;
    case 'fortress':
      straitFortress(g,item);
      break;
    case 'palace':
      topkapi(g,item.parts);
      break;
    case 'bridge': {
      const [[ax,az],[bx,bz]]=item.span;
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
      g.position.set((ax+bx)/2,0,(az+bz)/2); g.rotation.y=-Math.atan2(dz,dx);
      box(g,length,4,34,0,63,0,dark);
      const towerFinish=new T.MeshLambertMaterial({color:0x706a64,emissive:0xff7741,emissiveIntensity:0});
      g.userData.towerFinish=towerFinish;
      for(const x of [-length*.344,length*.344]) {
        for(const z of [-17,17]) box(g,9,165,8,x,82.5,z,towerFinish);
        box(g,8,7,42,x,143,0,towerFinish);
      }
      const cable=new T.LineBasicMaterial({color:0x665d56});
      for(const z of [-17,17]){
        const n=32;
        const points=Array.from({length:n+1},(_,i)=>{
          const x=(i/n-.5)*length,t=Math.abs(x/length);
          const y=t<=.344?67+98*(t/.344)**2:165-100*(t-.344)/.156;
          return [x,y,z];
        });
        line(g,points,cable);
        const ties=[];
        for(const [x,y,z] of points) ties.push(x,65,z,x,y,z);
        g.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',
          new T.Float32BufferAttribute(ties,3)),cable));
      }
      break;
    }
  }
  batchLandmark(g);
  return g;
}
export function gull() {
  const root=new T.Group(), shape=new T.Group();
  root.add(shape);
  const body=model(shape,new T.SphereGeometry(1,12,8),feather,0,0,0);
  body.scale.set(.36,.32,1.22);
  model(shape,new T.SphereGeometry(.32,10,8),feather,0,.15,-.91);
  const beak=model(shape,new T.ConeGeometry(.14,.45,6),new T.MeshLambertMaterial({color:0xe9ad4d}),0,.06,-1.28);
  beak.rotation.x=-Math.PI/2;
  const wings=[-1,1].map(side=>{
    const group=new T.Group();
    const geom=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
      0,0,-.6, side*1.65,.14,-.48, side*1.43,.04,.51,
      0,0,-.6, side*1.43,.04,.51, 0,0,.85,
      side*1.65,.14,-.48, side*3.45,.36,.39, side*1.43,.04,.51
    ],3));
    geom.addGroup(0,6,0);geom.addGroup(6,3,1);geom.computeVertexNormals();
    const mat=feather.clone();mat.side=T.DoubleSide;
    const tips=dark.clone();tips.side=T.DoubleSide;
    group.add(new T.Mesh(geom,[mat,tips]));shape.add(group);
    return group;
  });
  return {root,shape,wings};
}


export function waterfront(features) {
  const group=new T.Group();
  const quay=new T.MeshLambertMaterial({color:0x838178,side:T.DoubleSide});
  const facade=new T.MeshLambertMaterial({color:0xd9cbb6,side:T.DoubleSide});
  const hardscape=[], buildings=[];
  for (const feature of features) {
    if (feature.area) {
      const [start,...rest]=feature.points;
      const shape=new T.Shape();
      shape.moveTo(start[0],-start[1]);
      for(const [x,z] of rest) shape.lineTo(x,-z);
      shape.closePath();
      const depth=({palace:17,terminal:7,breakwater:2,bridge:2})[feature.kind] ?? 1.1;
      const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).rotateX(-Math.PI/2);
      if(feature.kind==='bridge') geometry.translate(0,5,0);
      else if(feature.ground) geometry.translate(0,feature.ground,0);
      (feature.kind==='palace'||feature.kind==='terminal'?buildings:hardscape).push(geometry);
      continue;
    }
    const width=feature.kind==='breakwater'?6:4;
    for(let i=1;i<feature.points.length;i++) {
      const [[x,z],[a,b]]=feature.points.slice(i-1,i+1);
      const length=Math.hypot(a-x,b-z);
      if(!length) continue;
      const box=new T.BoxGeometry(length+.25,1.4,width);
      const geometry=box.toNonIndexed().rotateY(-Math.atan2(b-z,a-x)).translate((x+a)/2,.5,(z+b)/2);
      box.dispose();
      hardscape.push(geometry);
    }
  }
  for(const [geometries,material] of [[hardscape,quay],[buildings,facade]]) {
    if (!geometries.length) continue;
    group.add(new T.Mesh(mergeGeometries(geometries),material));
    geometries.forEach(geometry=>geometry.dispose());
  }
  return group;
}

const ferryPaint = {
  hull: new T.MeshLambertMaterial({color:0x182631}),
  stripe: new T.MeshLambertMaterial({color:0x9b362c}),
  funnel: new T.MeshLambertMaterial({color:0xe8b13e}),
  motor: new T.MeshLambertMaterial({color:0x18628d}),
  lifeRing: new T.MeshLambertMaterial({color:0xe76a30})
};

export function ferryLighting() {
  const warm=new T.Color(0xffbb72);
  const windows=new T.MeshLambertMaterial({color:0x183943,emissive:warm,emissiveIntensity:0});
  const glazing=new Set([windows]);
  const glazingNames=new Set(['Dark marine glazing','Smoked panoramic glazing',
    'Cabin glass · Bosphorus blue','Cabin glass · cooler panels']);
  const strength={value:0};
  const lanterns=new T.ShaderMaterial({
    uniforms:{strength},
    transparent:true,
    depthWrite:false,
    vertexShader:`
      attribute vec3 lampColor;
      attribute vec3 sector;
      varying vec3 color;
      varying float alpha;
      uniform float strength;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        vec3 eye = cameraPosition - world.xyz;
        vec2 heading = vec2(dot(eye,modelMatrix[0].xyz),dot(eye,modelMatrix[2].xyz));
        heading /= max(length(heading),.001);
        alpha = strength * smoothstep(sector.z-.045,sector.z+.015,dot(heading,sector.xy));
        color = lampColor;
        vec4 viewPosition = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = clamp(420. / max(8.,-viewPosition.z),3.,15.);
      }`,
    fragmentShader:`
      varying vec3 color;
      varying float alpha;
      void main() {
        float radius = length(gl_PointCoord-.5)*2.;
        if(radius>=1. || alpha<.01) discard;
        float core = 1.-smoothstep(.20,.44,radius);
        float halo = (1.-smoothstep(.20,1.,radius))*.38;
        gl_FragColor = vec4(color * (1.+core),alpha*max(core,halo));
        #include <colorspace_fragment>
      }`
  });
  lanterns.visible=false;
  function update(value) {
    strength.value=value;
    lanterns.visible=value>.01;
    for(const material of glazing) material.emissiveIntensity=value*.94;
  }
  return {
    windows,update,
    get level() { return strength.value; },
    addGlazing(model) {
      model.traverse(object=>{
        const assigned=Array.isArray(object.material) ? object.material : [object.material];
        for(const material of assigned) {
          if(!glazingNames.has(material?.name)) continue;
          material.emissive.copy(warm);
          material.emissiveIntensity=strength.value*.94;
          glazing.add(material);
        }
      });
    },
    addLanterns(boat,line) {
      const [length,beam]=line.dimensions;
      const ido=line.operator==='İDO', motor=line.operator==='Dentur Avrasya';
      const classic=['pasabahce','baris-manco'].includes(line.model);
      const sideY=ido?6.5:motor?4.7:8.4;
      const dentur=line.model==='dentur-besiktas';
      const mastY=ido?11.4:dentur?12.15:motor?7.4:12.60;
      const mastZ=classic?-length*.265+.62:dentur?0:-length*.23;
      const sideX=beam*(ido?.49:.44);
      // Boats face -Z. Port is local -X and starboard is local +X.
      const lamps=[
        [-sideX,sideY,-length*.19,0xff222f,-56.25,56.25],
        [sideX,sideY,-length*.19,0x21ff6b,56.25,56.25],
        [0,mastY,mastZ,0xfff2d8,0,112.5],
        [0,ido?3.9:motor?3.2:5.5,length*.47,0xfff2d8,180,67.5]
      ];
      const positions=[],colors=[],sectors=[];
      for(const [x,y,z,color,center,width] of lamps) {
        const angle=T.MathUtils.degToRad(center);
        positions.push(x,y,z);
        colors.push(...new T.Color(color).toArray());
        sectors.push(Math.sin(angle),-Math.cos(angle),Math.cos(T.MathUtils.degToRad(width)));
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('lampColor',new T.Float32BufferAttribute(colors,3));
      geometry.setAttribute('sector',new T.Float32BufferAttribute(sectors,3));
      boat.add(new T.Points(geometry,lanterns));
    }
  };
}

export function ferry(line,lighting) {
  const motor=line.operator==='Dentur Avrasya';
  const [length,beam]=line.dimensions;
  const root=new T.Group(), g=new T.Group();
  root.add(g);
  root.userData.hull=g;
  const hull=ferryHull(line.dimensions,line.doubleEnded);
  masonryOutline(g,hull,-.55,.72,ferryPaint.stripe);
  masonryOutline(g,hull,.17,motor?1.75:3.2,ferryPaint.hull);
  masonryOutline(g,hull,motor?1.9:3.34,.24,feather);
  const decks=motor?1:2;
  for(let deck=0;deck<decks;deck++) {
    const y=(motor?2:3.55)+deck*2.9;
    const width=beam*(deck===0?.81:.71), depth=length*(deck===0?.70:.59);
    box(g,width,2.52,depth,0,y+1.26,0,feather);
    box(g,width+.45,.24,depth+.75,0,y+2.57,0,feather);
    for(const side of [-1,1]) {
      for(let z=-depth/2+1.8;z<depth/2-1;z+=2.45) {
        box(g,.10,.95,1.65,side*width/2,y+1.5,z,lighting.windows);
      }
      box(g,.12,.22,depth,side*width/2,y+.62,0,motor?ferryPaint.motor:ferryPaint.funnel);
      box(g,width*.83,.92,.10,0,y+1.61,side*depth/2,lighting.windows);
    }
  }
  const bridgeY=motor?5.5:10.3;
  box(g,beam*.52,1.85,length*.14,0,bridgeY,-length*.25,feather);
  box(g,beam*.46,.76,.10,0,bridgeY+.15,-length*.32,lighting.windows);
  for(const side of [-1,1]) {
    for(const z of [-length*.19,length*.19]) {
      const ring=model(g,new T.TorusGeometry(.42,.10,6,12),ferryPaint.lifeRing,side*beam*.42,motor?3.1:5,z);
      ring.rotation.y=Math.PI/2;
    }
  }
  if(!motor) {
    column(g,.95,1.08,3.75,0,11.3,length*.14,ferryPaint.funnel);
    column(g,.97,.97,.72,0,13.19,length*.14,ferryPaint.hull);
  }
  column(g,.06,.13,motor?3.4:5,0,bridgeY+2,-length*.24,feather);
  batchLandmark(g);
  lighting.addLanterns(root,line);
  root.userData.setBoarding=boardingGangway(root,beam,line.operator==='İDO'?2.36:motor?2:3.55);
  root.name=line.vessel;
  return root;
}

function boardingGangway(boat,beam,deck) {
  const boarding = new T.Group();
  boarding.visible=false;
  boat.add(boarding);
  const platform=box(boarding,1.65,.15,1,0,0,0,lead);
  const people=[dark,tileRoof,roof].map((material,index)=>{
    const person=new T.Group();
    column(person,.18,.20,1.14,0,.61,0,material);
    model(person,new T.SphereGeometry(.15,8,5),sandstone,0,1.37,0);
    boarding.add(person);
    return {person,offset:index/3};
  });
  const onPier=new T.Vector3(), onDeck=new T.Vector3(), across=new T.Vector3();
  const axis=new T.Vector3(0,0,1), up=new T.Vector3(0,1,0);
  return (quay,seconds)=>{
    boarding.visible=Boolean(quay);
    if(!quay) return;
    onPier.set(quay[0],1.16,quay[1]);
    boat.worldToLocal(onPier);
    onDeck.set(Math.sign(onPier.x)*beam*.48,deck,0);
    across.subVectors(onPier,onDeck);
    platform.scale.z=across.length();
    platform.position.copy(onDeck).addScaledVector(across,.5);
    platform.quaternion.setFromUnitVectors(axis,across.normalize());
    across.crossVectors(up,across);
    for(const [index,{person,offset}] of people.entries()) {
      const progress=(seconds*.18+offset)%1;
      person.position.lerpVectors(onDeck,onPier,index===1?1-progress:progress)
        .addScaledVector(across,index===1?-.40:.36);
    }
  };
}
