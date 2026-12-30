import type { MeshStandardMaterial, MeshStandardMaterialParameters } from "three";

// Linear RGB ranges for Blender's three steel paints (91b2b7, 9bbbc2,
// 9ab6be) and brass (f7a530). Each exported face carries a constant colour.
// The four swatches retain their own response without splitting the enamel
// batch, adding attributes or sampling another environment texture.
export const enamelResponse=`
  #include <metalnessmap_fragment>
  #ifdef USE_COLOR
    bool steelFace=all(lessThan(abs(vColor.rgb-vec3(.305,.471,.505)),vec3(.025,.030,.037)));
    bool brassFace=all(lessThan(abs(vColor.rgb-vec3(.930,.376,.030)),vec3(.002)));
    if(steelFace || brassFace){
      // Keep diffuse bounce on tiers without reflections.
      roughnessFactor=steelFace ? .24 : .31;
      metalnessFactor=steelFace ? .34 : .22;
      diffuseColor.rgb*=steelFace ? vec3(1.34,1.30,1.32) : vec3(1.18,1.10,1.02);
      gearPaint=1.;
    }
  #endif
`;

// Both catalogues use the same polished hardware and safety glazing. Each
// kit owns its material as before, including its environment map binding.
export const steelFinish={
  color:"#D4E6F0",roughness:.245,metalness:.65,
} satisfies MeshStandardMaterialParameters;

export const clearFinish={
  color:"#92E6FA",roughness:.14,metalness:.035,transparent:true,opacity:.30,depthWrite:false,
} satisfies MeshStandardMaterialParameters;

export function glaze(material:MeshStandardMaterial){
  material.customProgramCacheKey=()=>"aurelia-equipment-glass-v1";
  material.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec2 paneUV;\n"+shader.vertexShader.replace(
      "#include <uv_vertex>","#include <uv_vertex>\npaneUV=uv;");
    shader.fragmentShader="varying vec2 paneUV;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      // Window and narrow second pane reflection across a pane. Camera-space
      // normals shift the reflected light as the station or camera turns.
      float paneLine=paneUV.x-.19*(paneUV.y-.5)-.28*normal.x;
      float blur=clamp(fwidth(paneLine),.012,.15);
      float band=1.-smoothstep(.052-blur,.052+blur,abs(paneLine-.58));
      float sliver=1.-smoothstep(.016-blur,.016+blur,abs(paneLine-.685));
      vec2 margin=min(paneUV,1.-paneUV);
      float border=1.-smoothstep(.015,.05,min(margin.x,margin.y));
      float silhouette=1.-abs(normal.z);
      float reflection=.64*band+.85*sliver;
      float rim=max(border*.42,silhouette*silhouette);
      outgoingLight+=vec3(.76,.97,1.02)*(reflection+rim*.62);
      diffuseColor.a=min(.63,diffuseColor.a+.25*reflection+.38*rim);
      #include <opaque_fragment>
    `);
  };
}
