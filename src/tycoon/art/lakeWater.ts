import * as THREE from "three";
import { LAKE_LEVEL, lakeReflections } from "./lakeReflections.ts";
import type { QualityTier } from "./renderBudget.ts";

/** One tile of broad colour, wind ripples, and thin caustic lines. Periodic
 * lattice coordinates keep the joins invisible. Mipmaps filter the glints at
 * map scale. No canvas, network requests or per-frame texture writes. */
export function lakeTile(){
  const n=128, bytes=new Uint8Array(n*n*4);
  const seeds=new Float32Array(2*16*16);
  let seed=87391;
  for(let i=0;i<seeds.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    seeds[i]=seed/4294967296;
  }
  const noise=(x:number,y:number,mask:number)=>{
    const i=Math.floor(x),j=Math.floor(y);
    let u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const f=(xx:number,yy:number)=>seeds[(xx&mask)+16*(yy&mask)];
    return (1-v)*((1-u)*f(i,j)+u*f(i+1,j))+v*((1-u)*f(i,j+1)+u*f(i+1,j+1));
  };
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n,v=(y+.5)/n;
    let first=9,second=9;
    for(let i=Math.floor(8*u)-1;i<=Math.floor(8*u)+1;i++){
      for(let j=Math.floor(8*v)-1;j<=Math.floor(8*v)+1;j++){
        const key=(i&7)+16*(j&7);
        const dx=8*u-i-.14-.72*seeds[key],dy=8*v-j-.14-.72*seeds[key+256];
        const d=dx*dx+dy*dy;
        if(d<first){second=first;first=d;}
        else if(d<second)second=d;
      }
    }
    const offset=4*(y*n+x);
    bytes[offset]=255*(.72*noise(u*4,v*4,3)+.28*noise(u*8,v*8,7));
    bytes[offset+1]=255*noise(u*16,v*16,15);
    bytes[offset+2]=255*Math.max(0,1-7*(Math.sqrt(second)-Math.sqrt(first)));
    bytes[offset+3]=255*noise(u*8,v*8,7);
  }
  const map=new THREE.DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const vertexShader=`
  varying vec2 world;
  void main(){
    world=position.xz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragmentShader=`
  varying vec2 world;
  uniform sampler2D waves;
  uniform float clock;
  uniform bool detail;
  uniform vec2 coast;
  uniform vec3 reefs[REEF_COUNT];

  void main(){
    vec2 p=world;
    // Same island profile and sand displacement as parkIsland (Z is flipped).
    vec2 q=max(abs(p)-coast,vec2(0.));
    float swell=sin(.23*p.x-.19*p.y)+.58*cos(.47*p.y+.31*p.x)+.21*sin(p.x-p.y);
    float edge=length(q)-22.65-.35*swell;
    vec2 drift=clock*vec2(.002,-.006);
    // Warp the long swells independently of the wind. No repeating
    // diagonal bands when the portrait overview spans several tiles.
    vec2 banks=sin(mat2(.019,.037,.048,-.022)*p);
    vec4 depth=texture2D(waves,p/107.+drift*.22+banks*.12);
    vec2 wind=mat2(.91,.42,-.42,.91)*p;
    vec4 chop=texture2D(waves,wind/vec2(46.,12.)+drift+depth.ra*.08);
    vec4 ripple=texture2D(waves,wind/vec2(23.,6.5)-drift.yx*1.65+chop.ra*.043);
    float grain=.53*chop.g+.47*ripple.g;
    float shoal=edge;
    for(int i=0;i<REEF_COUNT;i++){
      vec3 r=reefs[i];
      shoal=min(shoal,1.7*(length(p-r.xy)-r.z)+1.);
    }
    float shallows=1.-smoothstep(.2,17.,shoal+(depth.r-.5)*5.);
    float shift=depth.r*.73+depth.a*.27;
    vec3 basin=mix(vec3(.006,.078,.188),vec3(.014,.34,.45),shift);
    vec3 water=mix(basin,vec3(.015,.55,.49),shallows);
    water=mix(water,vec3(.28,.83,.62),1.-smoothstep(0.,5.,shoal));
    water*=.83+.24*grain+.13*chop.a;
    if(detail){
      vec4 sun=texture2D(waves,p/11.9+drift*1.5+vec2(ripple.r,chop.r)*.12);
      float rays=sun.b*(.09+.91*chop.a);
      water+=vec3(.15,.23,.14)*rays*shallows;
    }
    // A broken receding line and a wash over wet sand, kept close to shore.
    float tide=edge+.19*sin(1.7*clock+.53*swell+chop.r*4.)+.24*(chop.g-.5);
    float line=1.-smoothstep(.06,.38,abs(tide-.98-depth.a*.6));
    float surf=max(1.-smoothstep(.05,.65,tide),line*smoothstep(.35,.68,chop.a));
    // A second, slower breaker curls around the rocky coves. Reuse the
    // existing filtered depth and wind channels even in the low tier.
    float curl=shoal-2.9-.94*depth.g-.31*sin(1.11*clock+swell*1.6);
    float foamEdge=(1.-smoothstep(.04,.44,abs(curl)))*smoothstep(.44,.8,ripple.a);
    surf=max(surf,foamEdge*.64);
    water=mix(water,vec3(.89,1.,.91),.81*surf);
    float footprint=fwidth(wind.y);
    float distant=smoothstep(.1,.6,footprint);
    float crest=mix(grain,chop.g,.56*distant);
    float shine=smoothstep(.79-.125*distant,.918-.094*distant,crest)*smoothstep(.28,.65,depth.a);
    // Fine broken lines near the viewer, filtered into a single highlight
    // at a distance so that zooming out does not cause flicker.
    float split=.5+.5*sin(29.*wind.y+13.*ripple.r+clock*1.4);
    shine*=mix(.48+.52*split,1.,smoothstep(.03,.16,footprint));
    float foam=max(shine,surf);
    water+=vec3(.83,.82,.65)*shine;
    float cover=detail?mix(.48,.91,smoothstep(.34,.72,grain)):1.;
    gl_FragColor=vec4(water,mix(cover,1.,foam));
    #include <colorspace_fragment>
  }`;

/** The visible footprint of an orthographic camera is a convex quadrilateral.
 * If all four corners lie inland, neither water nor its reflections are drawn. */
export function createLake(w:number,d:number,riviera:THREE.Group,ship:THREE.Mesh,sails:readonly THREE.Mesh[]=[]){
  const clock={value:0}, detail={value:true};
  const reflection=lakeReflections(riviera,ship,clock,sails);
  const map=lakeTile();
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(4096,4096).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    uniforms:{clock,detail,waves:{value:map},coast:{value:new THREE.Vector2(w/2+3,d/2+3)},reefs:{value:reflection.reefs}},
    defines:{REEF_COUNT:reflection.reefs.length},
    vertexShader,fragmentShader,transparent:true,depthWrite:true,toneMapped:false,precision:"highp"
  }));
  surface.name="aurelia-superficie";
  surface.material.addEventListener("dispose",()=>map.dispose());
  surface.position.y=LAKE_LEVEL;
  surface.renderOrder=-2; // Blend over underwater silhouettes, before the translucent contact washes.
  const root=new THREE.Group();
  root.name="aurelia-lago";
  root.add(reflection.mesh,surface);
  const clip=new THREE.Matrix4(),last=new THREE.Matrix4().makeScale(0,0,0);
  const point=new THREE.Vector3(),dir=new THREE.Vector3();
  return {root,
    advance(delta:number,reduced:boolean){
      if(delta>0&&!reduced)clock.value+=delta;
    },
    prepare(camera:THREE.OrthographicCamera,tier:QualityTier){
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!last.equals(clip)){
        last.copy(clip);
        camera.getWorldDirection(dir);
        root.visible=false;
        for(let i=0;i<4;i++){
          point.set(i&1?1:-1,i&2?1:-1,-1).unproject(camera);
          point.addScaledVector(dir,(LAKE_LEVEL-point.y)/dir.y);
          const x=Math.max(0,Math.abs(point.x)-w/2-3),z=Math.max(0,Math.abs(point.z)-d/2-3);
          if(x*x+z*z>=21*21){root.visible=true;break;}
        }
      }
      detail.value=reflection.mesh.visible=tier!=="low";
      if(root.visible&&detail.value)reflection.sync();
    },
    evidence(){
      return {time:clock.value,visible:root.visible,reflections:root.visible&&detail.value};
    }
  };
}
