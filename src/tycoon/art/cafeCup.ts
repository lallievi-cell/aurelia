import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, Mesh,
  MeshStandardMaterial, TorusGeometry,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export const CUP_BASE=.066;
export const CUP_RIM=.067;
export const CUP_RADIUS=.072;

/** One world-space prop for the whole order. Origin in the centre of the
 * bowl, handle on +X. The scene owns the geometry and material. */
export function createCafeCup(){
  const pieces:BufferGeometry[]=[];
  const porcelain=0xfff5dc,rouge=0xd33c39,gold=0xffbd4d,crema=0xe89948;
  function paint(source:BufferGeometry,colour:number){
    const g=source.index?source.toNonIndexed():source;
    if(g!==source)source.dispose();
    const rgb=new Color(colour),array=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<array.length;i+=3)rgb.toArray(array,i);
    g.deleteAttribute("uv");
    g.setAttribute("color",new BufferAttribute(array,3));
    pieces.push(g);
  }
  function band(low:number,high:number,a:number,b:number,colour:number,open=true){
    paint(new CylinderGeometry(b,a,high-low,20,1,open).translate(0,(high+low)*.5,0),colour);
  }
  band(-CUP_BASE,-.054,.043,.045,gold,false);
  band(-.054,-.032,.045,.063,porcelain);
  band(-.032,.018,.063,.071,rouge);
  band(.018,.026,.071,.072,gold);
  band(.026,.06,.072,CUP_RADIUS,porcelain);
  paint(new TorusGeometry(CUP_RADIUS,.007,6,20).rotateX(Math.PI/2).translate(0,.06,0),porcelain);
  paint(new TorusGeometry(.038,.011,7,16).scale(.92,1,1).translate(.073,.004,0),porcelain);
  // A dark centre, pale ring and two small foam streaks read from above.
  band(.056,.06,.071,CUP_RADIUS,crema,false);
  band(.06,.061,.057,.055,0x79301d,false);
  for(const s of [-1,1]){
    paint(new CylinderGeometry(.011,.011,.002,10).scale(.78,1,2.4)
      .rotateY(s*.33).translate(.013*s,.062,.007),0xffcf84);
  }
  const combined=mergeGeometries(pieces,false)!;
  const geometry=mergeVertices(combined);
  for(const g of pieces)g.dispose();
  combined.dispose();
  const cup=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.36}));
  cup.name="aurelia-cafe-cup";
  cup.castShadow=cup.receiveShadow=true;
  cup.visible=false;
  return cup;
}
