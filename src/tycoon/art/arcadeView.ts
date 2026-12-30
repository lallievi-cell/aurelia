import { Matrix4, Vector3 } from "three";
import type { BufferGeometry, Group, Object3D } from "three";
import { arcadeBody } from "./arcade.generated.ts";
import { welfareSeat } from "./staffSeat.ts";

const pad=welfareSeat("cabinato",1)!;

// Keep the deck and all its controls in both views. The Blender exporter
// preserves the disconnected solids, so classify whole parts, never individual
// faces of the sloped cabinet. Work once, only when a cabinet is first built.
function buildViews(){
  const {xyz,index,paint,palette}=arcadeBody;
  const parent=Int32Array.from({length:xyz.length/3},(_,i)=>i);
  function root(i:number){
    while(parent[i]!==i)i=parent[i]!;
    return i;
  }
  for(let i=0;i<index.length;i+=3){
    const a=root(index[i]!);
    parent[root(index[i+1]!)]=a;
    parent[root(index[i+2]!)]=a;
  }
  const height=new Int32Array(parent.length);
  for(let i=0;i<parent.length;i++){
    const p=root(i);
    height[p]=Math.max(height[p]!,xyz[3*i+1]!);
  }
  const upper:number[]=[],deck:number[]=[];
  for(let face=0;face<paint.length;face++){
    const i=index[face*3]!;
    // Auxiliary buttons top out at 1.059. The side stripes behind the controls
    // are attached to the upright monitor rather than the work surface.
    const top=height[root(i)]!;
    const onHead=top>1060||(top>1020&&xyz[3*i+2]!<0);
    (onHead?upper:deck).push(face);
  }
  // [upright head | common deck | folded monitor]. A single draw range
  // selects both the visible surface and the shadow caster; no glass overlay.
  const data={palette,xyz:xyz.slice(),index:[] as number[],paint:[] as number[]};
  for(const f of upper.concat(deck)){
    data.index.push(index[f*3]!,index[f*3+1]!,index[f*3+2]!);
    data.paint.push(paint[f]!);
  }
  // Fold a low, chamfered bezel into the back of the deck. Work in the same
  // millimetres and colours as the original Blender mesh.
  function rim(c:string,w:number,d:number,r:number,y:number,h:number){
    const x=w/2,z=d/2,base=data.xyz.length/3;
    const points=[[-x+r,-z],[-x,-z+r],[-x,z-r],[-x+r,z],[x-r,z],[x,z-r],[x,-z+r],[x-r,-z]];
    const color=palette.indexOf(c);
    for(const level of [y,y+h])for(const [u,v] of points)data.xyz.push(u!,level,v!-131);
    for(let i=0;i<8;i++){
      const a=base+i,b=base+(i+1)%8;
      data.index.push(a,b,b+8,a,b+8,a+8);
      data.paint.push(color,color);
      if(i>0&&i<7){
        data.index.push(base+8,a+8,b+8);
        data.paint.push(color);
      }
    }
  }
  rim("211b46",1440,670,52,950,79);
  rim("9868df",1376,608,41,1028,15);
  rim("211b46",1260,527,33,1042,12);
  // Reuse the two score bars and stars from the upright face, including
  // the dotted relay lane. All are in front of the glass, inside its bezel.
  const folded=new Map<number,number>();
  function flatten(i:number){
    let out=folded.get(i);
    if(out===undefined){
      const offset=3*i;
      out=data.xyz.length/3;
      data.xyz.push(xyz[offset]!,1056+xyz[offset+2]!-177,1260-xyz[offset+1]!);
      folded.set(i,out);
    }
    return out;
  }
  function onScreen(i:number){
    const x=xyz[i*3]!,y=xyz[i*3+1]!,z=xyz[i*3+2]!;
    return Math.abs(x)<600&&z>=175&&y>1350&&y<1630;
  }
  for(const face of upper){
    const offset=3*face;
    if(!onScreen(index[offset]!)||!onScreen(index[offset+1]!)||!onScreen(index[offset+2]!))continue;
    // The glass itself crosses this plane; its edge vertices lie on the bevel.
    if(palette[paint[face]!]==="211b46")continue;
    data.index.push(flatten(index[offset]!),flatten(index[offset+1]!),flatten(index[offset+2]!));
    data.paint.push(paint[face]!);
  }
  return {data,start:upper.length*3,full:index.length};
}

let views:ReturnType<typeof buildViews>|undefined;
export function arcadeGeometrySource(){
  return (views??=buildViews()).data;
}

type View={body:BufferGeometry;screen:Object3D[];low:boolean};
const cabinets=new WeakMap<Group,View>();
export function bindArcadeView(root:Group,body:BufferGeometry,screen:Group[]){
  body.setDrawRange(0,views!.full);
  cabinets.set(root,{body,screen,low:false});
}

const inverse=new Matrix4(),point=new Vector3();
/** Return true on a silhouette change so the light rig refreshes its shadow. */
export function updateArcadeView(root:Group,angle:number,targets:readonly Vector3[]){
  const view=cabinets.get(root);
  if(!view)return false;
  let low=false;
  if(targets.length){
    root.updateWorldMatrix(true,false);
    const m=root.matrixWorld.elements;
    const facing=(Math.sin(angle)*m[8]+Math.cos(angle)*m[10])/Math.hypot(m[8],m[10]);
    // Small dead bands prevent flicker during a camera turn or a step back.
    if(facing<(view.low?-.04:-.16)){
      inverse.copy(root.matrixWorld).invert();
      const tolerance=view.low ? .24 : .18;
      for(const target of targets){
        point.copy(target).applyMatrix4(inverse);
        if(Math.abs(point.y)<.36&&Math.abs(Math.abs(point.x)-pad.x)<tolerance&&Math.abs(point.z-pad.z)<tolerance){
          low=true;
          break;
        }
      }
    }
  }
  if(view.low===low)return false;
  view.low=low;
  const {data,start,full}=views!;
  view.body.setDrawRange(low?start:0,low?data.index.length-start:full);
  // Tilt only the three painted sprites. The underlying carriage tracks,
  // elapsed rally, sticks and hand anchors never change with the camera.
  for(const carriage of view.screen){
    const sprite=carriage.children[0]!;
    sprite.rotation.x=low?-Math.PI/2:0;
    sprite.position.set(0,low?1.106-carriage.position.y:0,low?-.131-carriage.position.z:0);
  }
  return true;
}
