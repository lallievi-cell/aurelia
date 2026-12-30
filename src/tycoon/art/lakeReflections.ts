import * as THREE from "three";

export const LAKE_LEVEL=-2.30;

/**
 * Build a simplified, inverted silhouette once. The existing depth buffer
 * hides it under solid ground. The translucent lake breaks it up into short
 * strokes, so we don't need a second camera or a reflection render target.
 * Vessels retain local coordinates. Per-boat transforms follow the moving hulls.
 */
export function lakeReflections(root:THREE.Group,ship:THREE.Mesh,clock:THREE.IUniform<number>,sails:readonly THREE.Mesh[]=[]){
  const pos:number[]=[],rgb:number[]=[],aboard:number[]=[],indices:number[]=[];
  const reefs:THREE.Vector3[]=[];
  const v=new THREE.Vector3(),edge=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  root.updateMatrixWorld(true);
  function collect(mesh:THREE.Object3D){
    if(!(mesh instanceof THREE.Mesh))return;
    const boat=mesh===ship, pier=mesh.name==="aurelia-imbarcadero";
    const cliff=mesh.name==="aurelia-faro"||mesh.name==="aurelia-scoglio";
    const sail=sails.indexOf(mesh);
    if(!boat&&!pier&&!cliff&&sail<0)return;
    const {index,attributes:{position:p,color}}=mesh.geometry as THREE.BufferGeometry;
    if(cliff){
      const box=new THREE.Box3().setFromObject(mesh);
      reefs.push(new THREE.Vector3(mesh.position.x,mesh.position.z,(box.max.x-box.min.x)*.34));
    }
    const remap=new Map<number,number>();
    function vertex(i:number,point:THREE.Vector3){
      const used=remap.get(i);
      if(used!==undefined)return used;
      const key=aboard.length;
      v.copy(point);
      if(!boat&&sail<0)v.applyMatrix4(mesh.matrixWorld);
      pos.push(v.x,v.y,v.z);
      rgb.push(color.getX(i),color.getY(i),color.getZ(i));
      aboard.push(boat?1:sail<0?0:sail+2);
      remap.set(i,key);
      return key;
    }
    const rotor=mesh.geometry.userData.rotorStart??Infinity;
    const count=index?.count??p.count;
    for(let i=0;i<count;i+=3){
      const u=index?index.getX(i):i,j=index?index.getX(i+1):i+1,k=index?index.getX(i+2):i+2;
      if(u>=rotor)continue;
      a.fromBufferAttribute(p,u); b.fromBufferAttribute(p,j); c.fromBufferAttribute(p,k);
      // Skip the quay on dry land, spray, and sub-pixel fittings.
      if(pier&&Math.min(a.x,b.x,c.x)>-2.6)continue;
      if(!pier&&Math.max(a.y,b.y,c.y)<.2)continue;
      v.subVectors(b,a).cross(edge.subVectors(c,a));
      // Sails have two painted faces, while the reflection is double-sided.
      if(sail>=0&&(v.x<0||v.lengthSq()<.025))continue;
      if(v.lengthSq()<(cliff ? .16 : .0016))continue;
      indices.push(vertex(u,a),vertex(j,b),vertex(k,c));
    }
  }
  root.traverse(collect);
  sails.forEach(collect);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(rgb,3));
  geo.setAttribute("aboard",new THREE.Float32BufferAttribute(aboard,1));
  geo.setIndex(indices);
  const ferry=new THREE.Vector4();
  const sailMatrices=[new THREE.Matrix4(),new THREE.Matrix4()];
  const material=new THREE.ShaderMaterial({
    precision:"highp",toneMapped:false,vertexColors:true,side:THREE.DoubleSide,
    uniforms:{clock,sailMatrices:{value:sailMatrices},ferry:{value:ferry},level:{value:LAKE_LEVEL},ferryLevel:{value:ship.position.y}},
    vertexShader:`
      attribute float aboard;
      uniform float clock, level, ferryLevel;
      uniform vec4 ferry;
      uniform mat4 sailMatrices[2];
      varying vec3 tint;
      void main(){
        vec3 p=position;
        if(aboard>1.5){
          p=(sailMatrices[aboard>2.5?1:0]*vec4(p,1.)).xyz;
        }else if(aboard>0.5){
          p.xz=mat2(ferry.z,-ferry.w,ferry.w,ferry.z)*p.xz+ferry.xy;
          p.y+=ferryLevel;
        }
        float h=max(.04,p.y-level);
        p.y=level-.98*h;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        eye.x+=min(.25,.07*h)*sin(9.*eye.y+clock*2.);
        gl_Position=projectionMatrix*eye;
        vec3 reflected=color*vec3(.58,.68,.77)+vec3(.002,.024,.044);
        tint=mix(reflected,vec3(.0395,.212,.328),smoothstep(1.,18.,h));
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,material);
  mesh.name="aurelia-riflessi";
  mesh.frustumCulled=false; // Visibility is shared with the water, including the moving ship.
  function sync(){
    for(let i=0;i<sails.length;i++){
      sails[i].updateMatrix();
      sailMatrices[i].copy(sails[i].matrix);
    }
    const yaw=ship.rotation.y;
    ferry.set(ship.position.x,ship.position.z,Math.cos(yaw),Math.sin(yaw));
  }
  sync();
  return {mesh,sync,reefs};
}
