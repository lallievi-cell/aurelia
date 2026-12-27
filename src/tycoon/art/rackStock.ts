import type { Game, Gear, MatKey } from "../model";

type Rack={item:Gear;key:MatKey;capacity:number};
export type RackLoad={units:number;capacity:number};

/** The simulation owns one stock per material, with no warehouse location.
 * Use active shelves first, excess stays in campus storage. Largest remainders
 * distribute whole units with stable room/slot order as the tie-breaker. */
export function rackStock(stock:Pick<Game,MatKey>,active:Iterable<Rack>){
  const loads=new Map<Gear,RackLoad>();
  const racks=Array.from(active);
  for(const key of ["api","solvent","eccipient"] as const){
    const same=racks.filter(r=>r.key===key);
    const total=same.reduce((sum,r)=>sum+r.capacity,0);
    if(!total)continue;
    const available=Math.min(total,Math.max(0,Math.floor(stock[key])));
    let left=available;
    const shares=same.map(({item,capacity})=>{
      const units=Math.floor(available*capacity/total);
      left-=units;
      const load={units,capacity};
      loads.set(item,load);
      return {load,remainder:available*capacity%total};
    });
    shares.sort((a,b)=>b.remainder-a.remainder);
    for(let i=0;i<left;i++)shares[i]!.load.units++;
  }
  return loads;
}
