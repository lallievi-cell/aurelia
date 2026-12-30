import * as THREE from "three";

type Point=[number,number,number];
type Section=[height:number,halfWidth:number,back:number,front:number,radius:number,paint:number];
const cream=0xfff0cc,teal=0x008987,navy=0x113849,amber=0xffac20;
const tyre=0x202534,steel=0x9abdc5,glass=0x23718d;
const radius=.216,axles=[-.78,.78];

/** Plan-view contour, starting at the front. Sections with the same vertex
 * count let the body taper towards the roof and the windshield lean back. */
function contour([y,x,back,front,r]:Section):Point[]{
  const points:Point[]=[];
  for(let corner=0;corner<4;corner++){
    const cx=corner<2?x-r:r-x,cz=corner===0||corner===3?front-r:back+r;
    for(let i=0;i<4;i++){
      const a=(corner+i/3)*Math.PI/2;
      points.push([cx+r*Math.sin(a),y,cz+r*Math.cos(a)]);
    }
  }
  return points;
}

/** One painted mesh per moving assembly. Winding is outward, including
 * both sides of the vehicle, so we don't need a second material pass. */
class Paint {
  private xyz:number[]=[];
  private rgb:number[]=[];
  private tint=new THREE.Color();

  face(color:number,a:Point,b:Point,c:Point,d?:Point){
    const {r,g,b:blue}=this.tint.setHex(color);
    for(const v of d?[a,b,c,a,c,d]:[a,b,c]){
      this.xyz.push(...v);
      this.rgb.push(r,g,blue);
    }
  }
  loft(...sections:Section[]){
    let lower=contour(sections[0]);
    for(const section of sections.slice(1)){
      const upper=contour(section);
      for(let i=0;i<lower.length;i++){
        const next=(i+1)%lower.length;
        this.face(section[5],lower[i],lower[next],upper[next],upper[i]);
      }
      lower=upper;
    }
    const last=sections[sections.length-1];
    for(let i=1;i<lower.length-1;i++)this.face(last[5],lower[0],lower[i],lower[i+1]);
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    const a=w/2,b=h/2,c=d/2;
    const ring=(v:number):Point[]=>[[x+a,v,z+c],[x+a,v,z-c],[x-a,v,z-c],[x-a,v,z+c]];
    const low=ring(y-b),high=ring(y+b);
    for(let i=0;i<4;i++)this.face(color,low[i],low[(i+1)%4],high[(i+1)%4],high[i]);
    this.face(color,high[0],high[1],high[2],high[3]);
    this.face(color,low[3],low[2],low[1],low[0]);
  }
  headlamp(x:number,y:number,z:number){
    const point=(a:number,r:number,d:number):Point=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z+d];
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
      this.face(navy,point(a,.124,0),point(b,.124,0),point(b,.113,.039),point(a,.113,.039));
      this.face(steel,point(a,.113,.039),point(b,.113,.039),point(b,.09,.052),point(a,.09,.052));
      this.face(0xfff1b6,point(a,.09,.052),point(b,.09,.052),[x,y,z+.077]);
    }
  }
  // Two halves with a narrow strip of exposed enamel between them.
  badge(project:(u:number,v:number)=>Point){
    for(const end of [-1,1]){
      const tip:Point[]=[];
      for(let i=0;i<=10;i++){
        const a=i*Math.PI/10;
        tip.push(project(end*(.198+.178*Math.sin(a)),end*.178*Math.cos(a)));
      }
      tip.push(project(end*.012,-end*.178),project(end*.012,end*.178));
      for(let i=1;i<tip.length-1;i++)this.face(end===1?amber:teal,tip[0],tip[i+1],tip[i]);
    }
  }
  geometry(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(this.rgb,3));
    geo.computeVertexNormals();
    return geo;
  }
}

function wheelArch(body:Paint,side:number,z:number,scale=1,tint=teal){
  const arch=(i:number,r:number,x:number):Point=>[
    side*(x-(1-scale)*.14),scale*(radius+r*Math.sin(i*Math.PI/12)),scale*(z+side*r*Math.cos(i*Math.PI/12))
  ];
  for(let i=0;i<12;i++){
    const a=arch(i,.235,.54),b=arch(i+1,.235,.54);
    const c=arch(i,.282,.543),d=arch(i+1,.282,.543);
    body.face(navy,a,b,d,c);
    body.face(tyre,a,arch(i,.235,.285),arch(i+1,.235,.285),b);
    // Close the gap above the wheel when viewed at a low angle.
    body.face(tint,c,d,[d[0],.512*scale,d[2]],[c[0],.512*scale,c[2]]);
  }
}

function wheelGeometry(){
  const paint=new Paint();
  // The detailed rim is on +X. Rotate the left pair half a turn around Y
  // so all four wheels share one GPU surface and the inner disc stays dark.
  const point=(x:number,r:number,a:number):Point=>[x,r*Math.sin(a),r*Math.cos(a)];
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    const band=(x:number,r:number,x2:number,r2:number,color:number)=>
      paint.face(color,point(x,r,a),point(x2,r2,a),point(x2,r2,b),point(x,r,b));
    band(-.064,radius,.064,radius,tyre);
    band(.064,radius,.089,.147,tyre);
    band(.089,.147,.094,.12,steel);
    band(.094,.12,.094,.06,i%3===0?cream:navy);
    paint.face(amber,point(.094,.06,a),[.094,0,0],point(.094,.06,b));
    paint.face(tyre,point(-.064,radius,b),[-.064,0,0],point(-.064,radius,a));
  }
  return paint.geometry();
}

function contactShade(scale:number){
  const points:number[]=[],colors:number[]=[],indices:number[]=[];
  for(const [w,d,opacity] of [[.45,1.10,.6],[.56,1.22,.42],[.657,1.35,0]]){
    const rim=contour([.023,w-(1-scale)*.20,-d*scale,d*scale,.25,0]);
    const start=points.length/3;
    for(const p of rim){points.push(...p);colors.push(.005,.017,.024,opacity);}
    for(let i=0;i<rim.length;i++){
      const next=start+(i+1)%rim.length;
      if(start){
        const prev=start+i-rim.length;
        indices.push(prev,start+i,next,prev,next,next-rim.length);
      }else if(i>0&&i<rim.length-1)indices.push(0,i,i+1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,4));
  geo.setIndex(indices);
  return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
}

/** Origin on the asphalt between the axles, +Z forward. Distance is cumulative
 * in world units. A positive steering angle points the front wheels toward +X. */
function vehicle(name:string,scale:number,body:Paint,brakes:Paint,signal?:Paint){
  const root=new THREE.Group();
  root.name=name;
  const enamel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62});
  const stopLamp=new THREE.MeshBasicMaterial({toneMapped:false});
  root.add(contactShade(scale),new THREE.Mesh(body.geometry(),enamel),
    new THREE.Mesh(brakes.geometry(),stopLamp));
  const roofLamp=signal?new THREE.MeshBasicMaterial({toneMapped:false}):null;
  if(signal&&roofLamp)root.add(new THREE.Mesh(signal.geometry(),roofLamp));
  const wheels=new THREE.InstancedMesh(wheelGeometry(),enamel,4);
  wheels.name="aurelia-wheels";
  wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wheels.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,radius*scale,0),1.2);
  root.add(wheels);
  const pivot=new THREE.Object3D();
  pivot.scale.setScalar(scale);
  let previousDistance=-1,previousSteering=0;
  function pose(distance:number,steering:number,brake:boolean,service=false){
    if(previousDistance!==distance||previousSteering!==steering){
      previousDistance=distance;previousSteering=steering;
      let i=0;
      for(const side of [-1,1])for(const z of axles){
        pivot.position.set(.421*side,radius*scale,z*scale);
        pivot.rotation.set(side*distance/(radius*scale),(z>0?steering:0)+(side<0?Math.PI:0),0,"YXZ");
        pivot.updateMatrix();
        wheels.setMatrixAt(i++,pivot.matrix);
      }
      wheels.instanceMatrix.needsUpdate=true;
    }
    stopLamp.color.setHex(brake?0xff5843:0x9d2933);
    roofLamp?.color.setHex(service?0xffd24f:0x247676);
  }
  pose(0,0,false);
  return {root,pose};
}

export function createCampusVan(){
  const body=new Paint(),brakes=new Paint(),signal=new Paint();
  // Dark chassis, lower sills between wheel wells, wraparound bumpers.
  body.box(0,.35,0,.62,.29,2.38,tyre);
  for(const [z,d] of [[-1.157,.292],[0,1.035],[1.157,.292]]){
    body.loft([.205,.46,z-d/2+.03,z+d/2-.03,.068,navy],[.25,.529,z-d/2,z+d/2,.095,navy],
      [.345,.54,z-d/2,z+d/2,.09,teal],[.488,.535,z-d/2+.02,z+d/2-.02,.088,teal]);
  }
  body.loft([.459,.526,-1.265,1.276,.116,teal],[.55,.554,-1.281,1.287,.127,teal],
    [.664,.554,-1.281,1.287,.127,teal],[.688,.554,-1.281,1.287,.127,amber],
    [.748,.55,-1.277,1.266,.128,cream],[.80,.517,-1.258,1.181,.14,cream]);
  // One-piece wraparound windshield with a deep blue lower edge and a sun strip.
  body.loft([.77,.509,.008,1.174,.116,navy],[.815,.508,.008,1.152,.117,navy],
    [1.124,.468,.008,.947,.137,glass],[1.186,.46,.008,.903,.142,0x71bfd0],
    [1.21,.457,.008,.89,.142,navy]);
  body.loft([1.197,.48,-.01,.961,.13,teal],[1.235,.492,-.01,.954,.137,teal],
    [1.282,.443,-.01,.905,.124,cream]);
  // Rounded high roof with a large crest legible from the playing camera.
  body.loft([.73,.541,-1.261,.139,.11,cream],[1.32,.541,-1.261,.139,.11,cream],
    [1.375,.523,-1.242,.119,.105,cream],[1.421,.462,-1.184,.061,.092,cream]);
  body.badge((u,v)=>[u*.85+v*.54,1.425,-.57+u*.54-v*.85]);
  // Two stripes reflected across the sloping windshield.
  const windshield=(x:number,t:number):Point=>[x,.815+.309*t,1.156-.205*t];
  for(const [x,w] of [[-.31,.091],[-.186,.026]]){
    body.face(0x3989a5,windshield(x,.06),windshield(x+w,.06),windshield(x+w+.12,.96),windshield(x+.12,.96));
  }
  for(const side of [-1,1]){
    for(const z of axles)wheelArch(body,side,z);
    body.badge((u,v)=>[side*.545,1.045+u*.53+v*.85,-.56+side*(-u*.85+v*.53)]);
    body.box(side*.539,.622,.263,.037,.27,.018,navy);
    body.box(side*.552,.574,.376,.025,.048,.155,navy);
    // The pillar tapers with the glass. Its top edge tucks under the visor.
    const post=(bottom:number,top:number,w:number,color:number)=>{
      body.face(color,[side*.519,.78,bottom+side*w],[side*.519,.78,bottom-side*w],
        [side*.465,1.204,top-side*w],[side*.465,1.204,top+side*w]);
    };
    post(.263,.263,.024,cream);
    post(.939,.691,.016,navy);
    body.box(side*.541,.345,0,.011,.036,.87,navy);
    body.box(side*.575,.856,.874,.155,.037,.057,navy);
    body.box(side*.61,.918,.871,.089,.145,.081,teal);
    body.box(side*.61,.918,.826,.07,.111,.017,steel);
    body.box(side*.61,.889,.915,.082,.026,.008,amber);
    body.box(side*.306,.54,1.293,.247,.165,.043,navy);
    body.box(side*.306,.54,1.318,.193,.109,.023,0xfffcde);
    body.box(side*.427,.545,1.297,.043,.105,.04,amber);
    body.box(side*.41,.624,-1.284,.127,.308,.038,navy);
    brakes.box(side*.41,.661,-1.311,.088,.173,.025,0xffffff);
    body.box(side*.41,.534,-1.307,.087,.043,.021,amber);
    body.box(side*.19,1.042,-1.269,.334,.291,.018,navy);
    body.box(side*.19,1.042,-1.282,.284,.24,.011,glass);
    body.box(side*.072,.805,-1.281,.084,.043,.029,navy);
  }
  body.box(0,.979,-1.266,.016,.649,.019,steel);
  body.box(0,.392,-1.304,.293,.091,.012,cream);
  body.box(0,.388,1.303,.412,.099,.022,navy);
  body.box(0,.554,1.297,.092,.091,.052,amber);
  brakes.box(0,1.283,-1.27,.303,.044,.025,0xffffff);
  body.loft([1.278,.311,.38,.536,.063,navy],[1.311,.328,.38,.536,.066,navy]);
  signal.loft([1.31,.316,.39,.526,.06,0xffffff],[1.367,.302,.39,.526,.059,0xffffff]);
  return vehicle("aurelia-campus-van",1,body,brakes,signal);
}

/** Two-tone runabout for the seafront, shorter wheelbase and a rolled ivory roof. */
export function createRivieraCar(){
  const body=new Paint(),brakes=new Paint();
  const red=0xe64430,ruby=0x932336,chrome=0xc4e4e6,scale=.85;
  body.box(0,.29,0,.62,.235,2.01,tyre);
  for(const [z,d] of [[-.988,.248],[0,.891],[.988,.248]]){
    body.loft([.17,.423,z-d/2+.033,z+d/2-.033,.054,ruby],[.235,.499,z-d/2,z+d/2,.095,ruby],
      [.308,.514,z-d/2,z+d/2,.094,red],[.428,.511,z-d/2+.01,z+d/2-.01,.099,red]);
  }
  body.loft([.386,.506,-1.071,1.083,.12,red],[.479,.532,-1.089,1.082,.141,red],
    [.565,.522,-1.066,1.034,.157,red],[.603,.512,-1.039,.987,.152,red],
    [.625,.5,-1.003,.929,.147,chrome],[.674,.476,-.876,.676,.141,red]);
  body.loft([.64,.473,-.876,.676,.13,navy],[.69,.47,-.826,.614,.14,navy],
    [.941,.42,-.656,.395,.116,0x29667e],[.985,.411,-.626,.356,.108,0x71bfd0],
    [1.01,.407,-.611,.34,.103,navy]);
  body.loft([.988,.418,-.658,.396,.127,ruby],[1.013,.435,-.668,.406,.132,chrome],
    [1.064,.412,-.645,.382,.142,cream],[1.105,.343,-.568,.301,.145,cream]);
  for(const side of [-1,1]){
    for(const z of axles)wheelArch(body,side,z,scale,red);
    body.headlamp(side*.314,.476,1.051);
    body.box(side*.372,.47,-1.078,.121,.189,.044,chrome);
    brakes.box(side*.372,.478,-1.104,.097,.153,.041,0xffffff);
    body.box(side*.372,.422,-1.131,.094,.035,.01,amber);
    body.box(side*.509,.525,-.257,.064,.03,.146,chrome);
    body.box(side*.534,.718,.449,.185,.032,.04,chrome);
    body.box(side*.58,.755,.443,.107,.094,.073,red);
    body.box(side*.58,.755,.40,.093,.069,.016,chrome);
    for(const [base,top,w] of [[-.675,-.479,.043],[-.278,-.201,.024],[.474,.234,.019]]){
      body.face(red,[side*.484,.655,base+side*w],[side*.484,.655,base-side*w],
        [side*.415,1.007,top-side*w],[side*.415,1.007,top+side*w]);
    }
    body.box(0,.313,side*1.107,.823,.077,.064,chrome);
    body.box(side*.30,.313,1.124,.043,.144,.069,navy);
  }
  body.box(0,.45,-1.089,.293,.084,.032,cream);
  body.box(0,.524,-1.084,.122,.034,.037,chrome);
  body.box(0,.449,1.083,.414,.139,.031,navy);
  for(const y of [.419,.46,.501])body.box(0,y,1.103,.409,.013,.012,chrome);
  body.box(0,.555,1.059,.088,.089,.085,amber);
  return vehicle("aurelia-riviera-car",scale,body,brakes);
}

/** A weekend minibus with a split windscreen, two longboards and a
 * contrasting luggage rack. The surfboards read even from above. */
export function createBeachShuttle(){
  const body=new Paint(),brakes=new Paint(),scale=.95;
  const mango=0xffac20,copper=0xc25a24,mint=0x13d5c1,coral=0xf05046;
  body.box(0,.29,0,.62,.27,2.32,tyre);
  for(const [z,d] of [[-.974,.36],[0,.97],[.974,.36]]){
    body.loft([.17,.476,z-d/2+.03,z+d/2-.03,.079,copper],
      [.25,.524,z-d/2,z+d/2,.081,copper],[.463,.528,z-d/2,z+d/2,.089,mango]);
  }
  body.loft([.435,.523,-1.15,1.15,.095,mango],[.617,.537,-1.16,1.166,.134,mango],
    [.647,.539,-1.16,1.163,.135,copper],[.721,.529,-1.154,1.15,.142,cream]);
  body.loft([.706,.514,-1.142,1.125,.145,navy],[.752,.514,-1.142,1.125,.145,navy],
    [1.102,.467,-1.083,1.002,.145,glass],[1.145,.46,-1.076,.986,.114,0x68b4c6]);
  body.loft([1.13,.478,-1.102,1.019,.10,cream],[1.166,.492,-1.119,1.022,.11,cream],
    [1.245,.386,-1.039,.952,.15,cream]);
  // The chevron is enamel over the nose. Keep it proud of the curved edge.
  body.face(cream,[-.39,.651,1.169],[0,.426,1.169],[.39,.651,1.169]);
  body.box(0,.499,1.175,.105,.093,.017,teal);
  body.box(0,.294,1.155,.963,.086,.057,cream);
  body.box(0,.291,-1.156,.955,.089,.059,cream);
  body.box(0,.416,-1.159,.27,.078,.023,navy);
  body.face(cream,[-.021,.705,1.15],[.021,.705,1.15],[.021,1.15,.999],[-.021,1.15,.999]);
  for(const side of [-1,1]){
    for(const z of axles)wheelArch(body,side,z,scale,mango);
    for(const z of [-.897,-.414,.056,.575,.892]){
      const pillar=(x:number,y:number,dz:number):Point=>[x*side,y,z+side*dz];
      body.face(cream,pillar(.525,.71,.023),pillar(.525,.71,-.023),pillar(.47,1.149,-.023),pillar(.47,1.149,.023));
    }
    body.box(side*.557,.858,.829,.155,.05,.064,copper);
    body.box(side*.606,.896,.85,.063,.149,.078,cream);
    body.box(side*.337,.487,1.164,.147,.142,.043,navy);
    body.box(side*.337,.487,1.187,.111,.109,.029,0xfff3c3);
    body.box(side*.386,.52,-1.157,.101,.207,.04,cream);
    brakes.box(side*.386,.54,-1.182,.074,.13,.024,0xffffff);
    body.box(0,1.256,.58*side,.924,.073,.064,navy);
    // Cambered decks taper at the tail and rise towards the nose.
    const sections=[[-.944,.102,.018],[-.68,.161,0],[.22,.188,0],[.72,.133,.024],[.945,.042,.087]];
    const at=(i:number,u:number,h:number):Point=>[side*.203+sections[i][1]*u,1.304+sections[i][2]+h,sections[i][0]];
    for(let i=0;i<sections.length-1;i++){
      const j=i+1;
      body.face(side>0?mint:coral,at(i,-1,.038),at(j,-1,.038),at(j,1,.038),at(i,1,.038));
      body.face(cream,at(i,-.079,.042),at(j,-.079,.042),at(j,.079,.042),at(i,.079,.042));
      for(const s of [-1,1]){
        const a=s<0?i:j,b=s<0?j:i;
        body.face(copper,at(a,s,0),at(b,s,0),at(b,s,.038),at(a,s,.038));
      }
    }
    body.face(copper,at(0,1,0),at(0,-1,0),at(0,-1,.038),at(0,1,.038));
    body.face(cream,at(4,-1,0),at(4,1,0),at(4,1,.038),at(4,-1,.038));
  }
  for(const z of [-.58,.58])body.box(0,1.33,z,.8,.064,.043,navy);
  return vehicle("aurelia-beach-shuttle",scale,body,brakes);
}
