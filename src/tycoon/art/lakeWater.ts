import * as THREE from "three";
import { LAKE_LEVEL, lakeReflections } from "./lakeReflections.ts";
import { COAST_SHADER_GLSL } from "./coastProfile.ts";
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
  uniform vec2 campus;
  uniform vec2 coast;
  uniform vec3 reefs[REEF_COUNT];
  ${COAST_SHADER_GLSL}

  void main(){
    vec2 p=world;
    // Exact organic shoreline, rockiness and bank width mirrored from coastProfile.ts.
    vec2 q=max(abs(p)-coast,vec2(0.));
    vec3 cp=coastProfile(p,campus,coast);
    float rock=cp.y;
    float swell=sin(.23*p.x+.19*p.y)+.58*cos(.47*p.y-.31*p.x)+.21*sin(p.x+p.y);
    float edge=length(q)-(cp.x+cp.z-.15)-.22*swell;

    vec2 drift=clock*vec2(.0022,-.0052);
    // Broad non-repeating current warp eliminates visible tiling across portrait overviews.
    vec2 banks=sin(mat2(.017,.031,.043,-.019)*p)+.45*cos(mat2(.011,-.023,.014,.029)*p);
    vec4 depth=texture2D(waves,p/134.+drift*.20+banks*.13);
    vec4 swellBroad=texture2D(waves,p/211.-drift.yx*.11+vec2(depth.r,-depth.a)*.09);

    // Two non-collinear coprime wind layers break up repetitive horizontal white dashes.
    vec2 wind1=mat2(.91,.41,-.41,.91)*p;
    vec2 wind2=mat2(.62,.78,-.78,.62)*p;
    vec4 chop=texture2D(waves,wind1/vec2(58.,21.)+drift+depth.ra*.09);
    vec4 ripple=texture2D(waves,wind2/vec2(31.,12.7)-drift.yx*1.35+chop.ra*.055);
    float grain=.52*chop.g+.48*ripple.g;

    float shoal=edge;
    for(int i=0;i<REEF_COUNT;i++){
      vec3 r=reefs[i];
      shoal=min(shoal,1.7*(length(p-r.xy)-r.z)+1.);
    }
    // Wide crystal-turquoise shallows in sandy coves; brisker drop into deep petrol off cliffs.
    float coveSpan=mix(19.5,11.5,rock);
    float shallows=1.-smoothstep(.1,coveSpan,shoal+(depth.r-.5)*5.2);
    float shift=depth.r*.52+swellBroad.r*.30+depth.a*.18;
    vec3 basin=mix(vec3(.006,.082,.192),vec3(.018,.33,.46),shift);
    vec3 water=mix(basin,vec3(.018,.58,.52),shallows);
    float innerTurq=1.-smoothstep(0.,mix(6.2,3.4,rock),shoal);
    water=mix(water,vec3(.24,.84,.67),innerTurq*mix(1.,.72,rock));
    water*=.87+.19*grain+.09*chop.a;

    if(detail){
      vec4 sun=texture2D(waves,p/11.9+drift*1.4+vec2(ripple.r,chop.r)*.12);
      float rays=sun.b*(.09+.91*chop.a);
      water+=vec3(.14,.22,.14)*rays*shallows;
    }

    // Receding surf line plus lively white spray around rocky headlands.
    float tide=edge+.18*sin(1.65*clock+.53*swell+chop.r*3.8)+.24*(chop.g-.5);
    float line=1.-smoothstep(.06,.38,abs(tide-.98-depth.a*.62));
    float surfBoost=mix(.78,1.0,rock);
    float surf=max(1.-smoothstep(.05,.62+rock*.14,tide),line*smoothstep(.34,.68,chop.a)*surfBoost);

    float curl=shoal-2.8-.95*depth.g-.30*sin(1.11*clock+swell*1.6);
    float foamEdge=(1.-smoothstep(.04,.44,abs(curl)))*smoothstep(.43,.79,ripple.a);
    surf=max(surf,foamEdge*mix(.56,.78,rock));
    water=mix(water,vec3(.90,1.,.93),.82*surf);

    // Filtered sun sparkle: lively up close, softly blended into sun paths from overview.
    float footprint=fwidth(wind1.y);
    float distant=smoothstep(.08,.55,footprint);
    float broadMask=smoothstep(.36,.78,depth.a*.6+swellBroad.a*.4);
    float crest=mix(grain,chop.g*.55+ripple.g*.45,.52*distant);
    float shine=smoothstep(.81,.95,crest)*broadMask*mix(.76,.28,distant);
    float split=.5+.5*sin(23.*wind1.y+15.*ripple.r+clock*1.25);
    shine*=mix(.52+.48*split,1.,smoothstep(.03,.16,footprint));
    float foam=max(shine,surf);
    water+=vec3(.86,.86,.70)*shine;

    float cover=detail?mix(.50,.92,smoothstep(.34,.72,grain)):1.;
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
    uniforms:{
      clock,
      detail,
      waves:{value:map},
      campus:{value:new THREE.Vector2(w,d)},
      coast:{value:new THREE.Vector2(w/2+3,d/2+3)},
      reefs:{value:reflection.reefs},
    },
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
          if(x*x+z*z>=17.2*17.2){root.visible=true;break;}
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
