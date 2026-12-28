import type {ReactNode} from "react";
import {Landmark, Zap, DoorOpen, Wrench, Truck, BatteryCharging, Microscope,ShieldCheck,Award, CalendarClock, Coffee, Gamepad2, GraduationCap, HeartPulse, PackageOpen, UsersRound, type LucideIcon} from "lucide-react";

const symbols = {office:Landmark,energy:Zap,access:DoorOpen,repair:Wrench,truck:Truck,reserve:BatteryCharging,rapid:Microscope,check:ShieldCheck,award:Award,shift:CalendarClock,cafe:Coffee,play:Gamepad2,school:GraduationCap,health:HeartPulse,stock:PackageOpen,team:UsersRound} satisfies Record<string,LucideIcon>;

export function ServiceTitle({symbol,title,status}:{symbol:keyof typeof symbols;title:string;status:ReactNode}){
 const Icon=symbols[symbol];
 return <div className="service-title">
   <i aria-hidden="true"><Icon size={23} strokeWidth={2.5}/></i>
   <strong>{title}</strong>
   <span>{status}</span>
 </div>;
}
