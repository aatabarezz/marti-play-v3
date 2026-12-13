import {CatmullRomCurve3, Vector3} from 'three';
import {goldenHornTimes,besiktasTimes} from './ferry-times.mjs';
import {scheduledIdo} from './ido.mjs';
import {boatMotion} from './boat-motion.mjs';

export const ferryLines = [
  {
    name: 'Kadıköy – Karaköy – Eminönü',
    operator: 'Şehir Hatları',
    vessel: 'Paşabahçe',
    model: 'pasabahce',
    stops: [0, 15, 25],
    quays: [[3237,2441],[-597,-713],[-752,-280]],
    dimensions: [73.84,12.98],
    points: [
      [3240,2414],[3283,2407],[3304,2390],[3292,2360],[3150,2350],[2910,2410],
      [2620,2310],[2440,2260],[1710,1560],[970,560],[620,-330],[-170,-474],
      [-450,-570],[-550,-643],[-570,-678],[-575,-713],[-566,-749],[-551,-760],
      [-488,-720],[-500,-660],[-557,-551],[-660,-439],[-754,-385],[-766,-357],
      [-766,-329],[-749,-311],[-708,-308],[-663,-328],[-530,-424],[190,-350],
      [853,84],[1480,1100],[2510,2300],[2980,2420],[3120,2403],[3200,2419],
    ]
  },
  {
    name: 'Kadıköy – Beşiktaş',
    operator: 'Şehir Hatları',
    vessel: 'Barış Manço',
    model: 'baris-manco',
    stops: [0, 15],
    quays: [[3154,2580],[1823,-2782]],
    dimensions: [64.4,12.2],
    points: [
      [3151,2564],[3112,2579],[3060,2584],[3025,2540],[2900,2440],[2630,2350],
      [1800,1650],[1130,650],[1090,-290],[1620,-910],[1910,-1740],[1920,-2500],
      [1775,-2690],[1783,-2723],[1812,-2741],[1841,-2763],[1873,-2786],[1910,-2767],
      [1917,-2700],[1760,-2240],[1750,-1560],[1510,-980],[1020,-310],[1040,690],
      [1630,1680],[2390,2320],[2590,2390],[2870,2440],[3050,2530],[3105,2547],
      [3194,2518],[3215,2525],[3209,2539],[3189,2551],
    ]
  },
  {
    name: 'Üsküdar – Beşiktaş',
    operator: 'Dentur Avrasya',
    vessel: 'Beşiktaş',
    model: 'dentur-besiktas',
    stops: [0, 10],
    quays: [[2678,-1469],[2006,-2922]],
    dimensions: [37,8],
    doubleEnded: true,
    points: [
      [2663,-1489],[2643,-1487],[2616,-1482],[2530,-1470],[2370,-1590],[2180,-2000],
      [2070,-2530],[2048,-2810],[2050,-2875],[2036,-2896],[2006,-2910],[1992,-2900],
      [1989,-2870],[1960,-2440],[2050,-2050],[2270,-1590],[2490,-1510],[2604,-1529],
      [2665,-1538],[2690,-1526],[2680,-1506],
    ]
  }
];

export function ferryHull([length,beam],doubleEnded=false) {
  const outline=doubleEnded ? [[-.3125,-.5],[.3125,-.5],[.5,-.3243],[.5,.3243],
    [.3125,.5],[-.3125,.5],[-.5,.3243],[-.5,-.3243]] :
    [[0,-.5],[.31,-.40],[.46,-.29],[.5,-.05],[.49,.32],[.39,.46],[.24,.5],
    [-.24,.5],[-.39,.46],[-.49,.32],[-.5,-.05],[-.46,-.29],[-.31,-.40]];
  return outline.map(([x,z])=>[x*beam,z*length]);
}

export function ferryCurve(line) {
  const curve = new CatmullRomCurve3(line.points.map(([x,z])=>new Vector3(x,0,z)),true);
  curve.arcLengthDivisions = curve.points.length*90;
  return curve;
}

const daySeconds=86400;
const dwell=600;
const cruiseSpeed=9.3*1852/3600;
const istanbulClock=new Intl.DateTimeFormat('en-GB',{
  timeZone:'Europe/Istanbul',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit',
  weekday:'short', month:'2-digit', day:'2-digit'
});
const fixedHolidays=new Set(['01-01','04-23','05-01','05-19','07-15','08-30','10-29']);

function clockSeconds(time,serviceDay=false) {
  const [hour,minute]=time.split(':').map(value=>Number.parseInt(value,10));
  return (hour+(serviceDay&&hour<4?24:0))*3600+minute*60;
}

function ringTimes(first,last) {
  const end=clockSeconds(last,true);
  const rows=[];
  for(let time=clockSeconds(first);time<end;time+=900) rows.push(time);
  if(end-rows.at(-1)<300) rows.pop();
  return [...rows,end];
}

function berthDistances(curve) {
  const count=curve.points.length;
  const lengths=curve.getLengths(count*200);
  const scale=curve.getLength()/lengths.at(-1);
  return Array.from({length:count+1},(_,index)=>lengths[index*200]*scale);
}

function tripSchedule(index, distances, weekend, holiday) {
  const saturday=weekend==='Sat', sunday=weekend==='Sun';
  const schedules=index===0?goldenHornTimes:index===1?besiktasTimes:null;
  const [firstPort,secondPort,thirdPort]=ferryLines[index].stops;
  const end=distances.length-1;
  const stops=index===0?[[firstPort,secondPort,thirdPort],[secondPort,thirdPort,end]]:
    [[firstPort,secondPort],[secondPort,end]];
  const schedule=schedules?.map(rows=>rows.map(row=>row.split('/'))) || [
    ringTimes(sunday||holiday?'06:20':'06:10','00:45').map(second=>[second]),
    ringTimes(sunday||holiday?'06:30':'06:20','01:00').map(second=>[second])
  ];
  return schedule.flatMap((rows,direction)=>rows.flatMap(([first,middle,last],row)=>{
    const stars=String(first).match(/\*+$/)?.[0].length || 0;
    if((stars===1&&(saturday||sunday||holiday))||(stars===2&&(sunday||holiday))) return [];
    const start=typeof first==='number'?first:clockSeconds(first,true);
    const [from,via,to]=stops[direction];
    const ports=index!==0?[from,via]:
      direction===0&&last==='-'?[from,via]:
      (direction===0&&middle?.endsWith('***'))||(direction===1&&middle==='-')?[from,to]:[from,via,to];
    const legs=[];
    let time=start;
    for(let i=1;i<ports.length;i++) {
      const port=ports[i]===end?firstPort:ports[i];
      const quay=ferryLines[index].quays[ferryLines[index].stops.indexOf(port)];
      const leg=sailingLeg(time,distances[ports[i-1]],distances[ports[i]],quay);
      legs.push(leg);
      time=leg.arrival+dwell;
    }
    const lastLeg=legs.at(-1);
    // Keep the same vessel through its berth stay and its exit maneuver.
    const exit=sailingLeg(time,lastLeg.destination,lastLeg.destination+420);
    legs.push(exit);
    return [{key:`${direction}/${row}`,start,end:exit.arrival,legs}];
  }));
}

function sailingLeg(time,origin,destination,quay=null) {
  const metres=destination-origin;
  const ramp=Math.min(72,Math.sqrt(metres*72/cruiseSpeed));
  const peak=cruiseSpeed*ramp/72;
  const arrival=time+metres/peak+ramp;
  return {time,arrival,origin,destination,ramp,peak,quay};
}

function ferryPosition(legs,second) {
  const following=legs.findIndex(({arrival})=>second<=arrival);
  const index=following<0?legs.length-1:following;
  const leg=legs[index];
  const {time,arrival,origin,destination,ramp,peak}=leg;
  const elapsed=second-time;
  const remaining=arrival-second;
  if(elapsed<0) return {distance:origin,speed:0,quay:legs[index-1]?.quay};
  if(remaining<0) return {distance:destination,speed:0};
  if(elapsed<ramp) return {distance:origin+peak*elapsed**2/(2*ramp),speed:peak*elapsed/ramp};
  if(remaining<ramp) return {distance:destination-peak*remaining**2/(2*ramp),speed:peak*remaining/ramp};
  return {distance:origin+peak*(elapsed-ramp/2),speed:peak};
}

function serviceClock(date) {
  const parts=Object.fromEntries(istanbulClock.formatToParts(date).map(({type,value})=>[type,value]));
  return {
    day:`${parts.weekday}/${parts.month}-${parts.day}`,weekend:parts.weekday,
    holiday:fixedHolidays.has(`${parts.month}-${parts.day}`),
    second:Number(parts.hour)*3600+Number(parts.minute)*60+Number(parts.second)
  };
}

function dockingPreview(entry,seconds) {
  const berth=entry.distances[entry.line.stops[1]];
  const approach=sailingLeg(0,berth-240,berth,entry.line.quays[1]);
  const departure=sailingLeg(approach.arrival+dwell,berth,berth+420);
  const phase=seconds%65;
  const time=phase<19?approach.arrival-19+phase:
    phase<39?approach.arrival+(phase-19)*30:departure.time+phase-39;
  return ferryPosition([approach,departure],time);
}

export function ferryTraffic(scene,createVessel,{demo=false,prepareVessel,createEffects,sampleSurface,idoSchedule=scheduledIdo}={}) {
  const lines=ferryLines.map(line=>{
    const curve=ferryCurve(line);
    return {line,curve,distances:berthDistances(curve),length:curve.getLength(),fleet:[],trips:[]};
  });
  let serviceDay, lastClockSecond, clock;
  const tangent=new Vector3();
  const active=[];
  const idoFleet=new Map();
  function plot(entry,slot,{distance}) {
    const {line,curve,length,fleet}=entry;
    if(!fleet[slot]) {
      const boat=createVessel(line);
      scene.add(boat);
      boat.userData.effects=createEffects?.(line);
      fleet[slot]=boat;
    }
    const boat=fleet[slot];
    const progress=(distance%length)/length;
    curve.getPointAt(progress,boat.position);
    curve.getTangentAt(progress,tangent);
    boat.rotation.y=Math.atan2(-tangent.x,-tangent.z);
    boat.position.y=.08;
    return boat;
  }
  function show(line,boat,speed,quay,seconds,player,wind,phase=0) {
    const distanceSquared=boat.position.distanceToSquared(player);
    boat.visible=distanceSquared<4200**2;
    if(sampleSurface && boat.visible) {
      boat.userData.followWaves??=boatMotion(line,sampleSurface);
      const pose=boat.userData.followWaves(boat.position.x,boat.position.z,boat.rotation.y,seconds,Boolean(quay));
      boat.position.y=.08+pose.heave;
      boat.rotation.set(pose.pitch,boat.rotation.y,pose.roll,'YXZ');
    } else if(!sampleSurface) {
      boat.position.y=.08+.09*Math.sin(seconds*1.6+phase);
    }
    boat.userData.setBoarding?.(quay,seconds);
    boat.userData.effects?.update(boat,speed,seconds,distanceSquared,wind);
    if(prepareVessel && line.model && !boat.userData.requestedModel &&
       distanceSquared<530**2 && (demo||seconds>8||line.operator==='İDO')) {
      boat.userData.requestedModel=true;
      prepareVessel(line.model,boat);
    }
    active.push({line,boat,speed,docked:!!quay});
  }
  function updateIdo(seconds,player,now,wind) {
    const running=new Set();
    for(const {id,line,position,rotation,speed,quay} of idoSchedule(now)) {
      const key=`${id}/${line.model}`;
      running.add(key);
      let boat=idoFleet.get(key);
      if(position.distanceToSquared(player)>4200**2) {
        if(boat) {boat.visible=false;boat.userData.effects?.hide();}
        continue;
      }
      if(!boat) {
        boat=createVessel(line);
        scene.add(boat);
        boat.userData.effects=createEffects?.(line);
        idoFleet.set(key,boat);
      }
      boat.position.copy(position);
      boat.position.y=.08;
      boat.rotation.y=rotation;
      show(line,boat,speed,quay,seconds,player,wind);
    }
    for(const [key,boat] of idoFleet) if(!running.has(key)) {
      for(const part of boat.children) {
        if(part===boat.userData.hull&&boat.userData.model) continue;
        part.traverse(object=>object.geometry?.dispose());
      }
      boat.userData.effects?.dispose();
      boat.removeFromParent();
      idoFleet.delete(key);
    }
  }
  return {
    update(seconds,player,now=new Date(),wind) {
      if(!demo&&Math.floor(now.getTime()/1000)!==lastClockSecond) {
        lastClockSecond=Math.floor(now.getTime()/1000);
        clock=serviceClock(now);
      }
      const time=clock;
      const second=time?time.second+now.getMilliseconds()/1000:0;
      if(time&&time.day!==serviceDay) {
        serviceDay=time.day;
        const yesterday=serviceClock(new Date(now.getTime()-daySeconds*1000));
        lines.forEach((entry,index)=>{
          entry.trips=[yesterday,time].flatMap((day,i)=>
            tripSchedule(index,entry.distances,day.weekend,day.holiday).map(trip=>({...trip,offset:i===0?daySeconds:0})));
        });
      }
      active.length=0;
      lines.forEach((entry,index)=>{
        for(const boat of entry.fleet) {boat.visible=false;boat.userData.effects?.hide();}
        if(demo==='baris' && index!==1) return;
        if(demo==='dentur' && index!==2) return;
        const positions=demo==='dock'?
          (index===0?[dockingPreview(entry,seconds)]:[]):demo?[{distance:([.03,.24,.31][index]*entry.length+seconds*cruiseSpeed)%entry.length,speed:cruiseSpeed}]:
          entry.trips.filter(({start,end,offset})=>second+offset>=start&&second+offset<end)
            .map(({legs,offset})=>ferryPosition(legs,second+offset));
        const berths=new Set();
        positions.forEach((state,slot)=>{
          const {speed,quay}=state;
          if(quay&&berths.has(quay)) return;
          if(quay) berths.add(quay);
          const boat=plot(entry,slot,state);
          show(entry.line,boat,speed,quay,seconds,player,wind,slot);
        });
      });
      if(!demo) updateIdo(seconds,player,now,wind);
    },
    stats() {
      return active.map(({line,boat,speed,docked})=>({
        name:line.name,operator:line.operator,vessel:line.vessel,speed,docked,heading:boat.rotation.y,
        position:boat.position.toArray(),visible:boat.visible,model:boat.userData.model,
        motion:{heave:boat.position.y-.08,pitch:boat.rotation.x,roll:boat.rotation.z}
      }));
    }
  };
}
