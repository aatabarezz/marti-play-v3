import {CatmullRomCurve3, Vector3} from 'three';
import {idoRoutes,idoTimetable} from './ido-times.mjs';

export const idoModels=[
  {vessel:'Austal 40 m',model:'ido-austal-40',dimensions:[40,10.5]},
  {vessel:'Damen Fast Ferry 4212',model:'ido-damen-4212',dimensions:[42.9,12.4]}
];

// Metres in MARTI's Istanbul frame. Each quay is on the OSM pier edge;
// each berth is offset to keep the catamaran alongside in navigable water.
const ports={
  'Yenikapı':{quay:[-2163,1519],inbound:[
    [-1760,2010],[-1795,1780],[-1870,1690],[-2055,1620],[-2200,1588],[-2185,1548],[-2182,1519]
  ]},
  'Kadıköy':{quay:[2828,2625],inbound:[
    [2330,2810],[2355,2540],[2500,2400],[2630,2430],[2750,2496],[2800,2594],[2830,2615]
  ]}
};
const offshore=[[-4070,6610],[-3100,5450],[-2420,3650],[-1760,2270]];
const crossing=[[-1350,2180],[-540,2440],[380,2540],[1250,2650],[2050,2760]];
const knots=value=>value*1852/3600;
const cruise=knots(29);
const dwell=600;
const vector=([x,z])=>new Vector3(x,0,z);
const reversed=points=>[...points].reverse();

function makeLeg(points,from,to) {
  // Centripetal splines round the bends through the sea-side entrances.
  const curve=new CatmullRomCurve3(points.map(vector));
  const samplesPerSpan=140;
  curve.arcLengthDivisions=(points.length-1)*samplesPerSpan;
  const lengths=curve.getLengths();
  const length=curve.getLength();
  const stops=[[0,0],[cruise*75/2,cruise]];
  if(to) {
    const entrance=lengths[(points.length-ports[to].inbound.length)*samplesPerSpan];
    // Slow on the seaward approach, then hold manoeuvring speed through the final bend.
    stops.push([entrance-480,cruise],[entrance,knots(8)],[length-400,knots(8)],
      [length-240,knots(5)],[length-25,knots(5)]);
  } else {
    stops.push([length-cruise*75/2,cruise]);
  }
  stops.push([length,0]);

  let duration=0;
  const phases=stops.slice(1).map(([end,targetSpeed],index)=>{
    const [distance,speed]=stops[index];
    const time=2*(end-distance)/(speed+targetSpeed);
    const phase={distance,speed,start:duration,end:duration+time,acceleration:(targetSpeed-speed)/time};
    duration+=time;
    return phase;
  });
  return {curve,length,phases,duration,from,to};
}

export const idoWaterLegs={
  entering:makeLeg([...offshore,...ports.Yenikapı.inbound],null,'Yenikapı'),
  crossing:makeLeg([...reversed(ports.Yenikapı.inbound),...crossing,...ports.Kadıköy.inbound],'Yenikapı','Kadıköy'),
  returning:makeLeg([...reversed(ports.Kadıköy.inbound),...reversed(crossing),...ports.Yenikapı.inbound],'Kadıköy','Yenikapı'),
  leaving:makeLeg([...reversed(ports.Yenikapı.inbound),...reversed(offshore)],'Yenikapı',null)
};

const officialEndpoint='https://api.ido.com.tr/idows/v2/ido/voyages';
const istanbulOffset=3*60*60*1000;
const dateKey=timestamp=>new Date(timestamp+istanbulOffset).toISOString().slice(0,10);
const fallbackRows=idoTimetable.flatMap(([day,departure,arrival,operating,route],index)=>operating?[{
  id:`offline-${index}`,date:`2026-12-${day}`,departure,arrival,stops:idoRoutes[route],
  model:idoModels[index%idoModels.length]
}]:[]);

function compileTrips(rows) {
  return rows.flatMap(({id,date,departure,arrival,stops,model,vesselName})=>{
    const cityStops=stops.filter(port=>Object.hasOwn(ports,port)).join('/');
    const remote=new Set(['Bursa','Bandırma']);
    const eastbound=cityStops==='Yenikapı/Kadıköy' && remote.has(stops[0]) && stops.at(-1)==='Kadıköy';
    const westbound=cityStops==='Kadıköy/Yenikapı' && stops[0]==='Kadıköy' && remote.has(stops.at(-1));
    if(!eastbound&&!westbound) return [];
    const stamp=time=>Date.parse(`${date}T${time}:00+03:00`)/1000;
    const start=stamp(departure),end=stamp(arrival)+(arrival<departure?86400:0);
    const first=eastbound?idoWaterLegs.entering:idoWaterLegs.returning;
    const second=eastbound?idoWaterLegs.crossing:idoWaterLegs.leaving;
    const duration=first.duration+dwell+second.duration;
    if(!Number.isFinite(end-start)||end-start<duration) return [];
    const firstTime=eastbound?end-duration:start;
    const secondTime=firstTime+first.duration+dwell;
    return [{
      id,line:{...model,vessel:vesselName || model.vessel,name:stops.join(' – '),operator:'İDO'},
      first,second,firstTime,secondTime,endTime:eastbound?end:firstTime+duration
    }];
  });
}
const fallbackTrips=compileTrips(fallbackRows);

export function parseOfficialIdo(payload) {
  if(!Array.isArray(payload?.voyages)) throw new Error('Invalid İDO timetable');
  const rows=new Map();
  for(const voyage of payload.voyages) {
    if(voyage?.statusForWeb!=='Normal'||voyage.vessel?.vesselTypeCode!=='SB'||
       typeof voyage.id!=='string'||typeof voyage.name!=='string' ||
       !/^\d{4}-\d{2}-\d{2}$/.test(voyage.date) ||
       ![voyage.departureTime,voyage.arrivalTime].every(time=>/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) continue;
    const stops=voyage.name.split('-').map(port=>port.trim()==='Kadikoy'?'Kadıköy':port.trim());
    const vesselName=voyage.vesselName?.trim();
    const model=/REIS|REİS/i.test(vesselName || '') && /BURAK|SAL[Iİ]H|KEMAL|MURAT|MEHMET/i.test(vesselName)?
      idoModels[1]:idoModels[0];
    rows.set(voyage.id,{id:voyage.id,date:voyage.date,departure:voyage.departureTime,
      arrival:voyage.arrivalTime,stops,model,vesselName});
  }
  return compileTrips([...rows.values()]);
}

export function refreshableIdo(fetchSchedule=fetch) {
  let nextRefresh=0,requestedDay='',inflight=false,live;
  return now=>{
    const time=now.getTime();
    const day=dateKey(time);
    if(!inflight&&(day!==requestedDay||time>=nextRefresh)) {
      inflight=true;
      requestedDay=day;
      nextRefresh=time+15*60*1000;
      const previous=dateKey(time-86400000);
      const url=new URL(officialEndpoint);
      url.search=new URLSearchParams({fromDate:previous,toDate:day});
      void fetchSchedule(url,{credentials:'omit',signal:AbortSignal.timeout(7500)})
        .then(response=>{
          if(!response.ok) throw new Error('İDO timetable unavailable');
          return response.json();
        })
        .then(payload=>{ live={day,trips:parseOfficialIdo(payload)}; })
        .catch(()=>{ nextRefresh=time+2*60*1000; })
        .finally(()=>{ inflight=false; });
    }
    return scheduledIdo(now,live?.day===day?live.trips:fallbackTrips);
  };
}

const heading=tangent=>Math.atan2(-tangent.x,-tangent.z);
const turnAngle=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

export function idoState(leg,elapsed,arrivalHeading) {
  const {curve,length,duration,phases}=leg;
  if(duration-elapsed<=1e-6) return {position:curve.getPointAt(1),rotation:heading(curve.getTangentAt(1)),speed:0,quay:ports[leg.to]?.quay};
  const time=Math.max(0,elapsed);
  const phase=phases.find(phase=>time<phase.end);
  const delta=time-phase.start;
  const distance=phase.distance+phase.speed*delta+phase.acceleration*delta**2/2;
  const progress=Math.max(0,Math.min(1,distance/length));
  const position=curve.getPointAt(progress);
  let rotation=heading(curve.getTangentAt(progress));
  if(leg.from && distance<220) {
    // Back away along the berth before turning the bow toward open water.
    const backingHeading=arrivalHeading??heading(curve.getTangentAt(0))+Math.PI;
    const fraction=Math.max(0,Math.min(1,(distance-100)/120));
    rotation=backingHeading+turnAngle(backingHeading,rotation)*fraction*fraction*(3-2*fraction);
  }
  return {position,rotation,speed:phase.speed+phase.acceleration*delta};
}

export function scheduledIdo(now,trips=fallbackTrips) {
  const time=now.getTime()/1000;
  return trips.flatMap(trip=>{
    if(time<trip.firstTime || time>=trip.endTime+(trip.second.to?dwell:0)) return [];
    const {first,second,firstTime,secondTime}=trip;
    const state=time<secondTime?idoState(first,time-firstTime):
      idoState(second,time-secondTime,heading(first.curve.getTangentAt(1)));
    return [{...state,id:trip.id,line:trip.line}];
  });
}
