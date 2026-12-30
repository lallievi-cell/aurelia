import type { MeshStandardMaterial } from "three";
import type { AssetActivity, StarterAsset } from "./starterAssets.ts";
import { equipmentScreenTexture } from "./screenTexture.ts";

export type EquipmentState = "unpowered" | "ready" | "working" | "blocked";
export type StopReason = "unpowered" | "blocked";

/** Presentation only. Preserve the authoritative working list: another
 * service in the same room can be blocked while this one is running. */
export function equipmentStop(connected:boolean, shed:boolean, fault:boolean, halted:boolean,
  blocked:boolean, working:boolean):StopReason|undefined {
  if(!connected || shed)return "unpowered";
  if(fault || halted || (blocked && !working))return "blocked";
  return undefined;
}

// The baked enamel model, moving inserts and painted buttons all use the
// existing colour material. Keep the original painted buffers, draw groups
// and depth pass. One shader program serves all four states.
function enamel(material:MeshStandardMaterial){
  const mode={value:0};
  material.customProgramCacheKey=()=>"aurelia-equipment-enamel-v1";
  material.onBeforeCompile=shader=>{
    shader.uniforms.gearMode=mode;
    shader.vertexShader="varying vec3 gearPoint;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\ngearPoint=position;");
    shader.fragmentShader="uniform float gearMode; varying vec3 gearPoint;\n"+shader.fragmentShader
      .replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        // Satin panels, softer dark rubber and tighter glints on bright trim.
        float gearLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        float gearPaint=smoothstep(.04,.64,gearLuma);
        roughnessFactor=mix(.66,.34,gearPaint);
      `).replace("#include <opaque_fragment>",`
        // A broad softbox on upward-facing bevels, with a much darker toe
        // kick. Shader coordinates stay attached when the player turns a unit.
        float gearFoot=1.-smoothstep(.0,.32,gearPoint.y);
        float gearRim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        outgoingLight*=mix(vec3(1.02,1.02,1.0),vec3(.74,.80,.85),gearFoot);
        outgoingLight+=vec3(.105,.144,.158)*gearRim*gearRim*(.25+.75*gearPaint);
        if(gearMode<-.5){
          float grey=dot(outgoingLight,vec3(.2126,.7152,.0722));
          outgoingLight=mix(outgoingLight,grey*vec3(.64,.74,.83),.73);
        }else if(gearMode>1.5){
          // A striped skirt remains readable even without colour perception.
          float run=(gearPoint.x+gearPoint.z+gearPoint.y)*3.;
          float stripe=smoothstep(-.18,.18,sin(6.283185*run));
          float mask=smoothstep(.035,.06,gearPoint.y)*(1.-smoothstep(.165,.19,gearPoint.y));
          outgoingLight=mix(outgoingLight,mix(vec3(.023,.042,.058),vec3(1.12,.51,.055),stripe),.87*mask);
        }else if(gearMode>.5){
          outgoingLight+=vec3(.015,.102,.069)*gearRim;
        }
        #include <opaque_fragment>
      `);
  };
  return mode;
}

/** Passive seats/tables have a finish but no invented lamp or fault display. */
export function finishInstrument(asset:StarterAsset,id:string,body:MeshStandardMaterial|undefined,
  lamp?:MeshStandardMaterial,screen?:MeshStandardMaterial):StarterAsset {
  const mode=body&&enamel(body);
  const {root,pose}=asset;
  let previous:EquipmentState|undefined;
  let disposed=false;
  function show(activity:AssetActivity,t:number,reason?:StopReason){
    if(disposed)return;
    pose(activity,t);
    if(!lamp)return;
    const state=activity==="offline"?reason??"blocked":activity==="idle"?"ready":"working";
    // The base pose updates the lamp every call. Always extinguish it after
    // a disconnection, even if a reduced-motion redraw repeats the pose.
    if(state==="unpowered"){
      lamp.color.set("#42525c");
      lamp.emissive.set(0);
      lamp.emissiveIntensity=0;
    }
    // A legacy offline call only has an alarm lamp. Illuminate the warning
    // display when the campus explicitly confirms a powered stop.
    if(screen&&state==="blocked"&&reason==="blocked"){
      screen.color.set("#ffcd84");
      screen.emissive.set("#f39630");
      screen.emissiveIntensity=.19;
    }
    if(previous===state)return;
    previous=state;
    root.userData.equipmentState=state;
    if(mode)mode.value=state==="working"?1:state==="unpowered"?-1:state==="blocked"?2:0;
    if(screen){
      const texture=equipmentScreenTexture(id,state);
      if(texture)screen.map=screen.emissiveMap=texture;
    }
  }
  show("idle",0);
  return {root,pose:show,dispose(){if(!disposed){disposed=true;asset.dispose();}}};
}
