import { EQUIPMENT_FOOTPRINTS } from "@/tycoon/engine/equipmentFootprints.generated";
export type EquipmentFootprint=Readonly<{width:number;depth:number;height:number;rotors:number}>;
const catalog:Readonly<Record<string,readonly EquipmentFootprint[]>>=EQUIPMENT_FOOTPRINTS;
/** No fallback sizes: unsupported gear or invalid upgrade levels cannot enter free placement. */
export function equipmentFootprint(id:string,level:number):EquipmentFootprint|null{
 if(!Number.isSafeInteger(level)||level<1||!Object.prototype.hasOwnProperty.call(catalog,id))return null;
 const f=catalog[id]?.[level-1];return f?{...f}:null;
}
