import { DECOR_CATALOG } from "@/tycoon/engine/roomComfort";
import portraits from "./decor.webp";
import "./campusCollection.css";

export function DecorPortrait({id}:{id:string}) {
  const index=DECOR_CATALOG.findIndex(item=>item.id===id);
  if(index<0)return null;
  return <span aria-hidden="true" className="decor-portrait" data-decor={id}
    style={{backgroundImage:"url("+portraits+")",backgroundSize:(DECOR_CATALOG.length*100)+"% 100%",
      backgroundPositionX:(100*index/Math.max(1,DECOR_CATALOG.length-1))+"%"}}/>;
}
