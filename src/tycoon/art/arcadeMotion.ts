// The cabinet, board and hand targets all use the same unshifted campus work clock.
const ease=(t:number)=>{
  const u=Math.min(1,Math.max(0,t));
  return u*u*(3-2*u);
};

/** A four-beat rally. Only one player moves a piece on each beat. */
export function boardMove(t:number,player:number){
  const beat=((t%4)+4)%4-player;
  return ease(beat)-ease(beat-2);
}

/** Two analogue sticks steer the two pilots independently. */
export function arcadeSteer(t:number,player:number){
  return player===0?Math.sin(2.4*t):-Math.sin(3.2*t);
}

/** The illuminated parcel travels between the two pilots. */
export function arcadePass(t:number){
  return .5+.5*Math.sin(2.85*t);
}

export function arcadePress(t:number,player:number){
  const u=arcadePass(t);
  return ease(1-6*(player===0?u:1-u));
}
