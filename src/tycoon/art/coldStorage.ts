import {capOf, freezerCapacity, gearList, gearOn, type Game, type Room} from "@/tycoon/model";

type Power = "missing" | "offline" | "online";
export type ColdStorageStatus = {
  stock:number;
  capacity:number;
  localCapacity:number;
  freezer:Power;
  alarm:Power;
  segments:number;
};

/** The simulation pools stock and applies mastery once, after summing active cabinets.
 * Its loss event tests alarm ownership across the campus, independently of power. */
export function coldStorageStatus(game:Game, room:Room):ColdStorageStatus {
  const cabinets = gearList(game,"freezer").filter(hit => hit.room.id === room.id);
  const localCapacity = cabinets.reduce((total,hit) =>
    total+(gearOn(game,room.id,hit.index) ? freezerCapacity(hit.room,hit.item) : 0),0);
  const alarms = gearList(game,"allarme");
  const capacity = capOf(game,"vials");
  const stock = game.vials;
  // Keep the last bar for a full store. Any positive stock lights at least one.
  return {
    stock,capacity,localCapacity,
    freezer:localCapacity ? "online" : cabinets.length ? "offline" : "missing",
    alarm:alarms.some(hit => gearOn(game,hit.room.id,hit.index)) ? "online" : alarms.length ? "offline" : "missing",
    segments:capacity<=0 || stock<=0 ? 0 : stock>=capacity ? 6 : Math.max(1,Math.floor(6*stock/capacity)),
  };
}
