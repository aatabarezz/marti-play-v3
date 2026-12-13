import {Body, Equator, Horizon, Observer, SearchRiseSet} from 'astronomy-engine';

const radians=Math.PI/180;
const fields=['cloud_cover','visibility','weather_code','wind_speed_10m','wind_direction_10m','wind_gusts_10m'];
export const offline={cloud:0.26,visibility:18000,wind:4,gust:6,bearing:35,fog:false};
export const previews={
  day:{...offline,cloud:.36},
  sunset:{...offline,cloud:.25},
  night:{...offline,cloud:.12},
  fog:{...offline,cloud:.82,visibility:480,wind:2,gust:3,fog:true},
  storm:{...offline,cloud:.51,visibility:12000,wind:16,gust:24,bearing:42}
};
export const istanbulTime=new Intl.DateTimeFormat('tr-TR',{
  timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'
});

export function previewDate(mode,[lon,lat],now=new Date()) {
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(now);
  const localNoon=new Date(day+'T12:00:00+03:00');
  if(mode==='sunset') {
    const set=SearchRiseSet(Body.Sun,new Observer(lat,lon,0),-1,localNoon,1);
    return set ? new Date(set.date.getTime()-5*60000) : localNoon;
  }
  if(mode==='night') return new Date(day+'T23:30:00+03:00');
  return localNoon;
}

export function skyPositions(date,[lon,lat]) {
  const observer=new Observer(lat,lon,0);
  function direction(body) {
    const eq=Equator(body,date,observer,true,true);
    const {altitude,azimuth}=Horizon(date,observer,eq.ra,eq.dec,'normal');
    const elevation=altitude*radians,bearing=azimuth*radians;
    return {altitude,azimuth,vector:[
      Math.cos(elevation)*Math.sin(bearing),Math.sin(elevation),-Math.cos(elevation)*Math.cos(bearing)
    ]};
  }
  return {sun:direction(Body.Sun),moon:direction(Body.Moon)};
}

export async function fetchWeather([lon,lat]) {
  const query=new URLSearchParams({latitude:lat,longitude:lon,current:fields.join(','),
    wind_speed_unit:'ms',timeformat:'unixtime'});
  const response=await fetch('https://api.open-meteo.com/v1/forecast?'+query,{
    signal:AbortSignal.timeout(6500),credentials:'omit',cache:'no-store'
  });
  if(!response.ok) throw Error('Weather HTTP '+response.status);
  const {current}=await response.json();
  if(!current || ![current.time,...fields.map(key=>current[key])].every(Number.isFinite) ||
    Math.abs(Date.now()/1000-current.time)>3600 || current.visibility<=0 ||
    current.cloud_cover<0 || current.cloud_cover>100 || current.wind_speed_10m<0 || current.wind_gusts_10m<0) {
    throw Error('Missing or stale weather');
  }
  return {cloud:current.cloud_cover/100,visibility:current.visibility,wind:current.wind_speed_10m,
    gust:Math.max(current.wind_gusts_10m,current.wind_speed_10m),bearing:current.wind_direction_10m,fog:[45,48].includes(current.weather_code),sampledAt:current.time};
}

export function downwind(bearing) {
  // Meteorological bearings describe where the wind comes from. +Z is south.
  const angle=bearing*radians;
  return [-Math.sin(angle),Math.cos(angle)];
}
