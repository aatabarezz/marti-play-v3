const degrees=Math.PI/180;

// Effective stiffness and travel limits for the three hull types.
const profiles={
  displacement:{heave:2.8,pitch:2.2,roll:2.45,travel:1.35,maxPitch:4*degrees,maxRoll:7*degrees,rollGain:.84},
  motor:{heave:4.0,pitch:3.25,roll:3.1,travel:1.55,maxPitch:6*degrees,maxRoll:11*degrees,rollGain:1.0},
  catamaran:{heave:3.45,pitch:2.8,roll:2.58,travel:1.2,maxPitch:5*degrees,maxRoll:5*degrees,rollGain:.56}
};

const limit=(value,max)=>Math.min(max,Math.max(-max,value));

// Closed-form critically damped response to avoid an unstable force step when FPS drops.
function follow(axis,target,rate,dt) {
  const difference=axis.value-target;
  const momentum=axis.velocity+rate*difference;
  const decay=Math.exp(-rate*dt);
  axis.value=target+(difference+momentum*dt)*decay;
  axis.velocity=(axis.velocity-rate*momentum*dt)*decay;
}

export function boatMotion(line,sampleSurface) {
  const profile=line.operator==='İDO'?profiles.catamaran:
    line.operator==='Dentur Avrasya'?profiles.motor:profiles.displacement;
  const [length,beam]=line.dimensions;
  // The hull sees the average across its waterplane, not a single local ripple.
  const fore=length*.35, side=beam*.45;
  const heave={value:0,velocity:0}, pitch={value:0,velocity:0}, roll={value:0,velocity:0};
  const pose={heave:0,pitch:0,roll:0};
  let last=null,lastX=0,lastZ=0;
  return (x,z,yaw,seconds,docked)=>{
    let rise=0, trim=0, heel=0;
    if(!docked) {
      const sin=Math.sin(yaw),cos=Math.cos(yaw);
      // In model space the bow is -Z and starboard is +X.
      const bow=sampleSurface(x-sin*fore,z-cos*fore);
      const stern=sampleSurface(x+sin*fore,z+cos*fore);
      const starboard=sampleSurface(x+cos*side,z-sin*side);
      const port=sampleSurface(x-cos*side,z+sin*side);
      rise=limit((2*sampleSurface(x,z)+bow+stern+starboard+port)/6,profile.travel);
      trim=limit(Math.atan2(bow-stern,2*fore),profile.maxPitch);
      heel=limit(Math.atan2(starboard-port,2*side)*profile.rollGain,profile.maxRoll);
    }
    const elapsed=last===null?0:seconds-last;
    // Skipped traffic slots and time resets must not carry velocity to a new pose.
    if(last===null || elapsed<0 || elapsed>.5 || (x-lastX)**2+(z-lastZ)**2>55**2) {
      heave.value=rise; pitch.value=trim; roll.value=heel;
      heave.velocity=pitch.velocity=roll.velocity=0;
    } else {
      const dt=Math.min(.1,elapsed);
      follow(heave,rise,profile.heave,dt);
      follow(pitch,trim,profile.pitch,dt);
      follow(roll,heel,profile.roll,dt);
    }
    last=seconds;lastX=x;lastZ=z;
    pose.heave=heave.value;pose.pitch=pitch.value;pose.roll=roll.value;
    return pose;
  };
}
