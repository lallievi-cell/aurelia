import * as THREE from "three";

/** The quay and terrace emit flat triangles, mostly as quads and fans.
 * Reuse exact vertices from the preceding triangle after normal generation.
 * This preserves intentional creases, two-sided signs, paint and alpha seams.
 * Only for these small static, non-indexed Float32 geometries, before upload. */
export function indexScenicFaces(geometry:THREE.BufferGeometry){
  const count=geometry.getAttribute("position").count;
  const attributes=Object.values(geometry.attributes);
  if(geometry.index||count>65535||attributes.some(a=>
    !(a instanceof THREE.BufferAttribute)||!(a.array instanceof Float32Array)||a.count!==count))return;
  const indices=new Uint16Array(count);
  let size=0;
  for(let i=0;i<count;i++){
    const start=i-i%3;
    let found=-1;
    candidate:for(let j=start-3;j<start&&j>=0;j++){
      const target=indices[j];
      for(const {array,itemSize} of attributes){
        for(let k=0;k<itemSize;k++){
          if(array[target*itemSize+k]!==array[i*itemSize+k])continue candidate;
        }
      }
      found=target;
      break;
    }
    if(found<0){
      found=size++;
      if(found!==i)for(const {array,itemSize} of attributes){
        for(let k=0;k<itemSize;k++)array[found*itemSize+k]=array[i*itemSize+k];
      }
    }
    indices[i]=found;
  }
  for(const [name,attribute] of Object.entries(geometry.attributes)){
    const {array,itemSize}=attribute;
    // Slice, rather than subarray, so the discarded tails can be released.
    geometry.setAttribute(name,new THREE.BufferAttribute(array.slice(0,size*itemSize),itemSize));
  }
  geometry.setIndex(new THREE.BufferAttribute(indices,1));
}
