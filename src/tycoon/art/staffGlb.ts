import * as THREE from "three";
import { StaffMarkers } from "./staffMarkers.ts";
import { trackShoes } from "./shoeContacts.ts";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { gesturePerformance,glance,checkCuff } from "./staffGestures.ts";
import { cafePerformance } from "./cafeGesture.ts";
import { servicePerformance } from "./staffServiceGesture.ts";
import { passingPerformance } from "./staffPassing.ts";
import { workActing } from "./staffWorkActing.ts";
import type { WorkSample } from "./staffWorkMotion.ts";
import { workContactPerformance } from "./staffWorkContact.ts";
import { SeatItems,seatPerformance,needsFreeHands } from "./seatPerformance.ts";
import { staffFace } from "./staffFace.ts";
import { balanceState, balancePerformance, updateBalance } from "./staffBalance.ts";
import { strideState, stridePerformance, updateStride, followPlant } from "./staffStride.ts";
import { carryPerformance, walkPerformance } from "./staffPerformance.ts";
import { staffWalkStyle, type WalkStyle } from "./staffIdentity.ts";
import { assembleStaffSkin, staffMotion } from "./staffSkin.ts";
import type { Role } from "../model.ts";
import type { StaffAttire } from "./staffAttire.ts";
import {
  staffGlbClipForState,
  staffGlbPalette,
  staffGlbProportions,
  staffGlbVisibility,
  type StaffGlbClipName,
} from "./staffGlbConfig.ts";
import type { StaffRig } from "./staffRig.ts";

export interface StaffGlbAgentView {
  id: string;
  role: Role;
  name?: string;
  group: THREE.Group;
  rig: StaffRig;
  gait?: number;
}

function clipWeight(inst:Instance,name:StaffGlbClipName){
  const action=inst.actions.get(name);
  // AnimationAction.stop retains its previous blend for the next play.
  return action?.isScheduled()?action.weight:0;
}

type LoadedTemplate = {
  scene: THREE.Group;
  clips: Map<StaffGlbClipName, THREE.AnimationClip>;
};

function freeHands(agent:StaffGlbAgentView){
  const data=agent.rig.root.userData;
  if(data.visitor||data.cafeGesture||data.workContact||needsFreeHands(data))return true;
  const cue=data.gestureCue;
  if(!cue||cue.activity==="nod"||cue.activity==="wave")return false;
  // The repair kit uses R (-X), the briefcase and clipboard use L (+X).
  // Keep the loaded hand and its grip when the other one points.
  if(agent.role==="operator"?!data.repairKit:data.attire==="gmp")return false;
  return cue.activity!=="point"||cue.side===(data.repairKit?-1:1);
}

type Instance = {
  soles: ReturnType<typeof trackShoes>;
  id: string;
  visitor?: boolean;
  key: string;
  root: THREE.Group;
  clone: THREE.Group;
  marker: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  eyesBone: THREE.Object3D | null;
  gaze?: THREE.Bone;
  tails?: [THREE.Bone, THREE.Bone];
  face?: ReturnType<typeof staffFace>;
  skeleton: THREE.Skeleton;
  walkStyle: WalkStyle;
  stepLength: number;
  walkPhase: number;
  stride: ReturnType<typeof strideState>;
  balance: ReturnType<typeof balanceState>;
  torso?: ReturnType<typeof balancePerformance>;
  travel?: ReturnType<typeof stridePerformance>;
  carry: "L" | "R" | null;
  loaded?: ReturnType<typeof carryPerformance>;
  occupiedHand: "L" | "R" | null;
  gesture?: ReturnType<typeof gesturePerformance>;
  passing?: ReturnType<typeof passingPerformance>;
  service?: ReturnType<typeof servicePerformance>;
  cafe?: ReturnType<typeof cafePerformance>;
  work?: ReturnType<typeof workContactPerformance>;
  acting?: ReturnType<typeof workActing>;
  seat?: ReturnType<typeof seatPerformance>;
  poseHands: (curl: number) => void;
  releaseSkin: () => void;
  blinkTime: number;
  mixer: THREE.AnimationMixer;
  actions: Map<StaffGlbClipName, THREE.AnimationAction>;
  currentClip: StaffGlbClipName | null;
  material: THREE.MeshStandardMaterial;
  texture: THREE.DataTexture;
  pickMeshes: THREE.Mesh[];
  triangles: number;
};

// See anim_walk in tools/blender/generate_staff_glb.py. The support
// ankle travels 0.024 model units per frame for ten frames on each foot.
const WALK_CYCLE = 0.48;
// Radians, relative to a relaxed palm. Blend using the exact same weights
// as the arms so quick interruptions never snap the fingers open.
const FINGER_CURL: Record<StaffGlbClipName, number> = {
  Wave: -.28, Talk: -.09, Work: -.12, Work_Inspect: .04,
  Celebrate: .85, Stretch: -.21, Walk: .36, Listen: .19,
  Idle: .23, Sit: .17, Sit_Work: -.08, Tired: .30,
};
const MARKER_HEIGHT = 1.39;

const HEX_RE = /^#([0-9a-f]{6})$/i;

function makePaletteTexture(hexColors: readonly string[]): THREE.DataTexture {
  // Blender bakes local shading into V. Use the same lookup for the card
  // and the live actor. The middle row also supports the previous flat atlas.
  const steps = 33;
  const data = new Uint8Array(16 * steps * 4);
  for (let i = 0; i < 16; i++) {
    const raw = hexColors[i] ?? "#CCCCCC";
    const m = HEX_RE.exec(raw);
    const hex = m ? m[1]! : "CCCCCC";
    const rgb = [0, 2, 4].map(j => parseInt(hex.slice(j, j + 2), 16));
    for (let row = 0; row < steps; row++) {
      const t = 2 * row / (steps - 1) - 1;
      const offset = (16 * row + i) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const c = rgb[channel]!;
        // Cool cloth folds and warm skin shadows. Reserve highlights for
        // the crown, so dark hair retains colour instead of clipping.
        const shade = i === 0 ? .29 + .06 * channel : .36 - .03 * channel;
        data[offset + channel] = Math.round(t < 0
          ? c * (1 + shade * t)
          : c + (255 - c) * t * (i === 2 ? .18 : .07));
      }
      data[offset + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, 16, steps, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const MARKER_GEO = new THREE.OctahedronGeometry(0.065, 0);

let sharedTemplate: LoadedTemplate | null = null;
let sharedLoading: Promise<LoadedTemplate | null> | null = null;

/**
 * Fetch and parse models/staff_character.glb at most once per browser session,
 * shared between the live 3D StaffGlbLayer and UI portrait previews.
 */
export function loadStaffGlbTemplate(): Promise<LoadedTemplate | null> {
  if (sharedTemplate) return Promise.resolve(sharedTemplate);
  if (sharedLoading) return sharedLoading;
  if (typeof window === "undefined") return Promise.resolve(null);
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "/";
  const url = `${base}models/staff_character.glb?v=g2-1`;
  const loader = new GLTFLoader();
  sharedLoading = loader
    .loadAsync(url)
    .then((gltf) => {
      const clips = new Map<StaffGlbClipName, THREE.AnimationClip>();
      for (const clip of gltf.animations) {
        // The rig is animated by rotations and hips translation. Keep scale
        // under the control of facial proportions and the eyelid driver.
        clip.tracks = clip.tracks.filter(t => !t.name.endsWith(".scale"));
        clips.set(clip.name as StaffGlbClipName, clip.optimize());
      }
      sharedTemplate = { scene: gltf.scene, clips };
      return sharedTemplate;
    })
    .catch((err) => {
      console.warn("[StaffGlb] fallback to procedural rigs:", err);
      sharedLoading = null;
      return null;
    });
  return sharedLoading;
}

/**
 * Build a standalone cloned GLB character posed on Idle frame 0 for offscreen
 * UI portrait rendering. Callers must NOT dispose geometries because they are
 * shared with the cached template scene.
 */
export async function createStaffGlbPortraitAsset(spec: {
  id: string;
  name?: string;
  role: Role;
  attire: StaffAttire;
  badge?: string;
}): Promise<{ root: THREE.Group; pose: () => void; dispose: () => void } | null> {
  const tpl = await loadStaffGlbTemplate();
  if (!tpl) return null;

  const palette = staffGlbPalette(spec.role, spec.id, spec.attire, spec.name ?? "", spec.badge ?? "");
  const vis = staffGlbVisibility(spec.role, spec.id, spec.attire, spec.name ?? "", false, spec.badge ?? "");
  const props = staffGlbProportions(spec.id, spec.name ?? "");
  const texture = makePaletteTexture(palette);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.72,
    metalness: 0.04,
  });

  const skin = assembleStaffSkin(tpl.scene, vis, props, material);
  if (vis.Staff_Head_Exposed) staffFace(skin.body.skeleton, props.face, !!vis.Acc_LabMask);
  const { clone } = skin;
  clone.name = `staff-glb-portrait-${spec.id}`;
  const mixer = new THREE.AnimationMixer(clone);
  const idle = tpl.clips.get("Idle");
  if (idle) {
    const act = mixer.clipAction(idle);
    act.play();
    act.time = 0;
    mixer.update(0);
  }

  clone.updateMatrixWorld(true);

  return {
    root: clone,
    pose: () => {},
    dispose: () => {
      mixer.stopAllAction();
      skin.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

/**
 * Skinned GLB character renderer layered cleanly beside StaffBatch (instant fallback).
 * One skinned draw per person and pass, plus the separate role marker.
 */
export class StaffGlbLayer {
  private parent: THREE.Object3D;
  private template: LoadedTemplate | null = null;
  private loading: Promise<boolean> | null = null;
  private disposed = false;
  private readonly markers?: StaffMarkers;
  private readonly seatItems = new SeatItems();
  private instances = new Map<string, Instance>();
  private readonly clip = new THREE.Matrix4();
  private readonly frustum = new THREE.Frustum();
  // About a tile of overscan covers the entire animated skin, the role
  // marker and the ground shadow thrown towards the edge of the screen.
  private readonly bounds = new THREE.Sphere(new THREE.Vector3(), 2.4);
  private posed = 0;
  private posedTriangles = 0;

  constructor(parent: THREE.Object3D, markerParent?: THREE.Object3D) {
    if (markerParent) this.markers = new StaffMarkers(markerParent, MARKER_GEO);
    this.parent = parent;
    this.parent.visible = false;
  }

  isReady(): boolean {
    return this.template !== null && !this.disposed;
  }

  load(): Promise<boolean> {
    if (this.template) return Promise.resolve(true);
    if (this.loading) return this.loading;
    this.loading = loadStaffGlbTemplate().then((tpl) => {
      if (this.disposed || !tpl) {
        this.loading = null;
        return false;
      }
      this.template = tpl;
      this.parent.visible = true;
      return true;
    });
    return this.loading;
  }

  private actionFor(inst: Instance, name: StaffGlbClipName) {
    const cached = inst.actions.get(name);
    if (cached) return cached;
    const clip = this.template!.clips.get(name) ?? this.template!.clips.get("Idle");
    if (!clip) return;
    const performance = name === "Walk"
      ? walkPerformance(clip, inst.skeleton, inst.walkStyle, inst.carry)
      : staffMotion(clip, inst.carry);
    const action = inst.mixer.clipAction(performance);
    inst.actions.set(name, action);
    return action;
  }

  private buildInstance(agent: StaffGlbAgentView, key: string, previous?: Instance): Instance {
    const tpl = this.template!;
    const attire = (agent.rig.root.userData.attire ?? "campus") as StaffAttire;
    const repairKit = Boolean(agent.rig.root.userData.repairKit);
    const badge = String(agent.rig.root.userData.qualification ?? "");

    // A candidate and their later employee instance share a face, even
    // though the visit has its own lifecycle, instance ID and picking rules.
    const person = agent.rig.root.userData.visitorIdentity ?? agent.id;
    const palette = staffGlbPalette(agent.role, person, attire, agent.name ?? "", badge);
    const vis = staffGlbVisibility(agent.role, person, attire, agent.name ?? "", repairKit, badge);
    if(freeHands(agent)){
      vis.Prop_Briefcase=vis.Prop_Clipboard=vis.Prop_RepairKit=false;
    }
    const props = staffGlbProportions(person, agent.name ?? "");
    const texture = makePaletteTexture(palette);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.72,
      metalness: 0.04,
    });

    const skin = assembleStaffSkin(tpl.scene, vis, props, material);
    const { clone, body } = skin;
    clone.name = `staff-glb-${agent.id}`;
    body.userData.staffPickId = agent.id;
    const pickMeshes = [body];
    const triangles = (body.geometry.index?.count ?? body.geometry.attributes.position.count) / 3;
    const eyesBone = body.skeleton.getBoneByName("Eyes") ?? null;

    // Floating role diamond marker matching StaffRig.marker
    const markerMat = new THREE.MeshBasicMaterial({
      color: palette[8]!,
      toneMapped: false,
    });
    // Three raycasts the individual proxy even with its material hidden.
    markerMat.visible = !this.markers;
    const marker = new THREE.Mesh(MARKER_GEO, markerMat);
    marker.position.y = MARKER_HEIGHT;
    marker.scale.setScalar(0.78);
    marker.userData.staffPickId = agent.id;

    const root = new THREE.Group();
    root.name = `staff-glb-root-${agent.id}`;
    root.add(clone, marker);
    this.parent.add(root);

    const mixer = new THREE.AnimationMixer(clone);
    const actions = new Map<StaffGlbClipName, THREE.AnimationAction>();
    const inst: Instance = {
      id: agent.id,
      key,
      root,
      clone,
      marker,
      eyesBone,
      gaze: vis.Staff_Head_Exposed ? body.skeleton.getBoneByName("Gaze") : undefined,
      tails: vis.Outfit_LabCoat
        ? [body.skeleton.getBoneByName("HemL")!, body.skeleton.getBoneByName("HemR")!]
        : undefined,
      face: vis.Staff_Head_Exposed ? staffFace(body.skeleton, props.face, !!vis.Acc_LabMask) : undefined,
      poseHands: skin.poseHands,
      releaseSkin: skin.dispose,
      skeleton: body.skeleton,
      soles: trackShoes(body.skeleton),
      walkStyle: staffWalkStyle(person),
      stepLength: WALK_CYCLE * props.bodyScaleZ,
      walkPhase: agent.rig.seed % 1,
      stride: previous?.stride ?? strideState(),
      balance: previous?.balance ?? balanceState(),
      carry: vis.Prop_Briefcase ? "L" : vis.Prop_RepairKit ? "R" : null,
      // The light clipboard keeps the normal stride but still occupies a palm.
      occupiedHand: vis.Prop_Briefcase || vis.Prop_Clipboard ? "L" : vis.Prop_RepairKit ? "R" : null,
      blinkTime: agent.rig.seed * 4.5,
      mixer,
      actions,
      currentClip: null,
      material,
      texture,
      pickMeshes,
      triangles,
    };
    if (previous) {
      // Changing into a coat at a doorway must not restart a step, a blink
      // or a partly blended gesture. Rebind the new props to their own clips.
      inst.root.position.copy(previous.root.position);
      inst.walkPhase = previous.walkPhase;
      inst.blinkTime = previous.blinkTime;
      inst.currentClip = previous.currentClip;
      if (previous.gaze) inst.gaze?.position.copy(previous.gaze.position);
      if (inst.face && previous.face && inst.face.masked === previous.face.masked) {
        inst.face.restore(previous.face);
      }
      for (const [name, old] of previous.actions) {
        if (!old.isScheduled()) continue;
        const action = this.actionFor(inst, name);
        if (!action) continue;
        action.time = old.time;
        action.setEffectiveTimeScale(old.timeScale).setEffectiveWeight(old.weight).play();
      }
      this.removeInstance(previous.id);
    }
    this.instances.set(agent.id, inst);
    return inst;
  }

  private removeInstance(id: string) {
    const inst = this.instances.get(id);
    if (!inst) return;
    inst.mixer.stopAllAction();
    inst.root.removeFromParent();
    inst.releaseSkin();
    inst.material.dispose();
    inst.texture.dispose();
    (inst.marker.material as THREE.Material).dispose();
    this.instances.delete(id);
  }

  /** Supply the current camera after updating its view and projection matrices.
   * A returning caster needs a shadow refresh even during a paused camera jump. */
  update(agents: readonly StaffGlbAgentView[], deltaSec: number, reduced: boolean, playbackRate: number, camera?: THREE.Camera) {
    if (!this.template || this.disposed) return false;
    this.posed = this.posedTriangles = 0;
    let restored = false;
    if (camera) {
      this.parent.updateWorldMatrix(true, false);
      this.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.parent.matrixWorld);
      this.frustum.setFromProjectionMatrix(this.clip);
    }

    const alive = new Set<string>();
    for (const agent of agents) {
      alive.add(agent.id);
      const data = agent.rig.root.userData;
      const cue=!data.cafeGesture&&!data.workContact&&!data.seatKind&&!data.counterKind?data.gestureCue:null;
      const key = `${data.visitorIdentity ?? ""}|${agent.role}|${data.attire ?? "campus"}|${data.repairKit ? 1 : 0}|${data.qualification ?? ""}|${agent.name ?? ""}|${freeHands(agent)?"free":"carry"}`;
      let inst = this.instances.get(agent.id);
      // Remove the previous glance before sampling, even offscreen or when
      // copying the gaze across a wardrobe change at the doorway.
      inst?.cafe?.reset();
      inst?.service?.reset();
      inst?.passing?.reset();
      inst?.acting?.reset();
      this.bounds.center.copy(agent.group.position).y += .66;
      const visible = !camera || this.frustum.intersectsSphere(this.bounds);
      if (visible && inst && !inst.root.parent) restored = true;
      if (!inst || inst.key !== key) inst = this.buildInstance(agent, key, inst);
      // Three traverses invisible children to update world matrices. Park the
      // entire skeleton outside the scene while retaining identity and clocks.
      if (!visible) inst.root.removeFromParent();
      else if (!inst.root.parent) this.parent.add(inst.root);

      const visitor=data.visitor===true;
      if(inst.visitor!==visitor){
        inst.visitor=visitor;
        inst.marker.visible=!visitor;
      }
      const dx = inst.currentClip ? agent.group.position.x - inst.root.position.x : 0;
      const dz = inst.currentClip ? agent.group.position.z - inst.root.position.z : 0;
      const distance = Math.hypot(dx, dz);
      inst.root.position.copy(agent.group.position);
      inst.root.rotation.copy(agent.group.rotation);

      // Lower floating role diamond gently when seated
      const seatBlend = Number(data.seatBlend ?? 0);
      inst.marker.position.y = MARKER_HEIGHT - (data.workContact ? .07 : .184) * Math.max(0, Math.min(1, seatBlend));

      const choice = staffGlbClipForState({
        pose: String(data.pose ?? "idle"),
        seatBlend,
        seatedActivity: data.seatedActivity ?? null,
        workMotion: data.workMotion ?? null,
        socialGesture: data.socialGesture ?? null,
        ambientActivity: data.ambientActivity ?? null,
        ambientGesture: data.ambientGesture ?? null,
        expression: data.expression ?? null,
        reaction: data.reaction ?? null,
        role: agent.role,
        gait: agent.gait ?? 1,
        cadence: agent.rig.motionStyle?.cadence ?? 1,
      });

      // Service, seated actions and measured contacts own the whole pose.
      // Use the same family sample as the fallback rig, including its clock.
      const acting: WorkSample | undefined = !reduced && !visitor && !cue && !data.workContact &&
        !data.serviceGesture && !data.cafeGesture && !data.seatKind && !data.counterKind &&
        (data.pose === "working" || data.pose === "support") && data.workSample?.kind === data.workMotion
        ? data.workSample : undefined;
      const dt = reduced || playbackRate <= 0 ? 0 : Math.min(Math.max(0, deltaSec), .08);
      inst.work?.reset();
      inst.gesture?.reset();
      inst.seat?.reset();
      inst.loaded?.reset();
      inst.torso?.reset();
      inst.travel?.reset();
      const next = this.actionFor(inst, choice.clip);
      if (!next) continue;
      const changed = inst.currentClip !== choice.clip;
      if (changed && !next.isScheduled()) {
        next.reset().setEffectiveWeight(0).play();
        // Keep repeated gestures in sync with their cues. Desynchronise the
        // sustained poses so adjacent staff don't all glance up together.
        if (!reduced && ["Idle", "Work", "Work_Inspect", "Sit", "Sit_Work"].includes(choice.clip)) {
          next.time = agent.rig.seed % 1 * next.getClip().duration;
        }
      }

      let advance = 0;
      if (choice.clip === "Walk") {
        // Use exact distance for local steps. A compressed week moves a
        // commuter 24 tiles in 10 seconds (12 cycles/s even at 1x). Limit
        // those long transfers to a readable cadence without retiming routes.
        const cadence = THREE.MathUtils.clamp(agent.rig.motionStyle?.cadence ?? 1, .82, 1.12);
        const limit = Math.min(.23, dt * 2.15 * cadence * Math.min(2, Math.max(0, playbackRate)));
        advance = Math.min(distance / inst.stepLength, limit);
        inst.walkPhase = (inst.walkPhase + advance) % 1;
        next.time = (reduced ? .25 : inst.walkPhase) * next.getClip().duration;
        next.setEffectiveTimeScale(0);
      } else {
        next.setEffectiveTimeScale(choice.speed * (acting?.speed ?? 1) * Math.max(0, playbackRate));
      }

      // The guide is an angle, never a change to distance, timing or the
      // authoritative path. Keep measuring speed on the actual displacement.
      const walking=choice.clip==="Walk",snap=reduced||(changed&&!dt);
      updateStride(inst.stride,dt,dx,dz,agent.group.rotation.y,advance,inst.stepLength,walking,snap,agent.rig.walkFocus);
      followPlant(inst.stride,inst.walkPhase,advance,dx,dz,agent.group.rotation.y,inst.clone.scale,snap);
      const independent=!visitor&&!cue&&!data.workContact&&!data.cafeGesture&&!data.serviceGesture&&
        !data.seatKind&&!data.counterKind&&!data.socialGesture&&(walking||choice.clip==="Idle");
      updateBalance(inst.balance,dt,dt?distance/dt:0,walking,snap||!independent);

      // Fade from the *current* weights so an interrupted turn or short
      // stop never exposes a frame of the rest pose. Preserve weights on
      // paused camera redraws, snap on an explicit paused state change.
      const fade = reduced || !inst.currentClip || (changed && !dt) ? 1 : dt / choice.fadeSec;
      let outgoing = 0, curl = 0;
      for (const action of inst.actions.values()) {
        if (action === next || !action.isScheduled()) continue;
        const weight = Math.max(0, action.weight - fade);
        if (!weight) action.stop();
        else {
          action.setEffectiveWeight(weight);
          outgoing += weight;
          curl += weight * FINGER_CURL[action.getClip().name as StaffGlbClipName];
        }
      }
      next.setEffectiveWeight(Math.max(0, 1 - outgoing));
      inst.currentClip = choice.clip;
      const walkWeight = reduced?0:clipWeight(inst,"Walk");
      if (!walkWeight) inst.stride.drive = 0;
      if (!visible) {
        // All clips loop, with explicit blend weights and playback speeds.
        // Advance the same clocks without interpolating any bone tracks.
        // Walk already has a distance-driven clock with timeScale zero.
        for (const action of inst.actions.values()) {
          if (action.isScheduled() && action.timeScale && dt) {
            action.time = (action.time + dt * action.timeScale) % action.getClip().duration;
          }
        }
      } else {
        this.posed++;
        this.posedTriangles += inst.triangles;
        inst.mixer.update(dt);
        if (walkWeight) {
          inst.travel ??= stridePerformance(inst.skeleton);
          inst.travel.pose(inst.stride, inst.walkPhase, walkWeight);
        }
        if(independent&&!reduced&&(walkWeight||inst.balance.flex)){
          inst.torso??=balancePerformance(inst.skeleton);
          inst.torso.pose(inst.balance,walkWeight*inst.stride.lean);
        }
        if(inst.occupiedHand){
          inst.loaded??=carryPerformance(inst.clone,inst.skeleton,inst.occupiedHand,!inst.carry);
          const freeToRead=clipWeight(inst,"Work")+clipWeight(inst,"Work_Inspect")+
            clipWeight(inst,"Stretch")+clipWeight(inst,"Celebrate");
          inst.loaded.pose(inst.carry?1:1-freeToRead);
        }
        inst.poseHands(curl + next.weight * (FINGER_CURL[choice.clip] + .24 * (acting?.press ?? 0)));

        if(!data.workContact&&needsFreeHands(data)&&!(data.cafeGesture&&data.counterKind==="banco-rapido")){
          inst.seat??=seatPerformance(inst.clone,inst.skeleton,this.seatItems);
          // The interview uses the desk stance, without a classroom pencil.
          const seatData=(visitor&&data.seatKind==="lesson")||data.cafeGesture?{...data,seatedActivity:undefined}:data;
          inst.seat.pose(seatData,data.counterKind?data.counterBlend:Math.min(seatBlend,clipWeight(inst,"Sit")+clipWeight(inst,"Sit_Work")),reduced);
        }else if(inst.seat)inst.seat.pose({},0,reduced);
        if(cue)inst.gesture??=gesturePerformance(inst.clone,inst.skeleton,this.seatItems);
        inst.gesture?.pose(cue&&reduced?{...cue,phase:0,delivery:undefined}:cue);
        if (inst.tails) {
          // The loose panel under each pocket lags its supporting thigh.
          // Use the walk blend, including a stop midway through a step.
          const weight = walkWeight;
          const lag = weight * Math.cos(inst.walkPhase * Math.PI*2 - .72);
          inst.tails[0].rotation.set(-.19*lag, -.05*lag, .09*weight);
          inst.tails[1].rotation.set(.19*lag, -.05*lag, -.09*weight);
        }
      }
      if (visible && acting) {
        inst.acting ??= workActing(inst.skeleton);
        inst.acting.pose(acting, next.weight, inst.occupiedHand);
      }
      if (inst.gaze && (dt > 0 || changed || reduced)) {
        // Eye darts lead the head at rest. Look down at the clipboard and
        // back towards the speaker during a conversation. Local to the blink.
        const reading = choice.clip === "Work_Inspect" || choice.clip === "Sit_Work";
        const looking = choice.clip === "Idle" || choice.clip === "Listen";
        const turn = Math.sin(inst.blinkTime * 1.65 + agent.rig.seed * 5);
        let x=reading ? .003 : looking ? .004*Math.tanh(3*turn) : 0;
        let y=reading ? -.004 : choice.clip==="Work" ? -.0025 : 0;
        if (acting) {
          x += (.004 * acting.gaze - .0015) * next.weight;
          y += (.002 * acting.gaze - .001 * acting.press) * next.weight;
        }
        if (choice.clip === "Walk") x = .006 * inst.stride.look;
        if(cue?.activity==="seek")x=cue.side*.005*glance(cue.phase+.24)*cue.strength;
        if(cue?.activity==="point")x=cue.side*.004*cue.strength;
        if(cue?.activity==="wrist")y=-.005*cue.strength*checkCuff(cue.phase);
        if(cue?.activity==="jot"||cue?.activity==="sleeves")y=-.005*cue.strength;
        const k = dt ? 1 - Math.exp(-dt*18) : 1;
        const p = inst.gaze.position;
        p.x += ((reduced ? 0 : x) - p.x)*k;
        p.y += ((reduced ? 0 : y) - p.y)*k;
      }
      if(visible && data.workContact){
        inst.work??=workContactPerformance(inst.clone,inst.skeleton);
        inst.work.pose(data.workContact);
      }
      if (visible && !reduced && data.passing && !data.cafeGesture && !cue && !data.workContact && !data.seatKind &&
          !data.counterKind && !data.socialGesture && !visitor &&
          (data.pose === "walking" || data.pose === "idle" || data.pose === "waiting" || data.pose === "blocked")) {
        inst.passing ??= passingPerformance(inst.skeleton, inst.gaze);
        inst.passing.pose(data.passing,inst.occupiedHand);
      }
      const service=!reduced&&!data.passing&&!data.cafeGesture&&!cue?data.serviceGesture:null;
      if (visible && (service || (visitor && data.seatKind==="lesson" && seatBlend>.25))) {
        inst.service ??= servicePerformance(inst.clone,inst.skeleton,inst.gaze);
        inst.service.pose(service,data,inst.occupiedHand);
      }
      if (visible && data.cafeGesture && !reduced) {
        inst.cafe ??= cafePerformance(inst.skeleton,inst.gaze);
        inst.cafe.pose(agent.rig);
      }
      if (inst.face && (dt > 0 || reduced || changed)) {
        let mood=choice.clip;
        if ((acting?.kind === "consult" || acting?.kind === "support") && acting.gaze > .45) mood="Listen";
        switch(cue?.activity){
          case "seek": mood=data.socialSpeech?"Talk":"Listen"; break;
          case "nod": mood="Listen"; break;
          case "point": if(data.socialSpeech)mood="Talk"; break;
          case "jot": case "sleeves": case "wrist": mood="Work_Inspect"; break;
        }
        const speech = !reduced && mood === "Talk"
          ? data.socialSpeech ?? Math.abs(Math.sin(next.time * 12)) : 0;
        inst.face.pose(reduced ? "Idle" : mood, next.time, speech, dt, inst.stride.look * walkWeight);
      }
      if (inst.eyesBone) {
        if (reduced) {
          inst.eyesBone.scale.set(1, 1, 1);
        } else {
          inst.blinkTime += dt;
          const period = 3.4 + agent.rig.seed * 1.8;
          const phase = inst.blinkTime % period;
          const tiredSquint = data.expression === "tired" || choice.clip === "Tired" ? .68 :
            choice.clip === "Celebrate" ? .78 : 1;
          let blinkScale = tiredSquint;
          if (phase < 0.14) {
            const u = phase / 0.14;
            blinkScale = Math.min(tiredSquint, 1.0 - Math.sin(u * Math.PI) * 0.88);
          }
          inst.eyesBone.scale.set(1, Math.max(0.12, blinkScale), 1);
        }
      }
    }

    for (const id of this.instances.keys()) {
      if (!alive.has(id)) this.removeInstance(id);
    }
    this.markers?.update(this.instances, this.parent);
    return restored;
  }

  // A parked skeleton keeps its pose for re-entry, but has no live world
  // transform. Skip its bone chains until it is attached again.
  soleContact(id: string, floor: number) {
    const inst = this.instances.get(id);
    return inst?.root.parent ? inst.soles?.(inst.root.position, floor) : undefined;
  }

  /** Skin work for the last frame, including the overscan for nearby shadows.
   * stats() still reports all allocated meshes, independent of the camera. */
  frameStats() {
    return { posed: this.posed, culled: this.instances.size - this.posed, posedTriangles: this.posedTriangles };
  }

  /** Tap tolerance must be centred on the rendered diamond, including seated poses. */
  markerPosition(id: string) {
    const inst = this.instances.get(id);
    return inst?.root.parent && inst.marker.visible
      ? inst.marker.getWorldPosition(new THREE.Vector3()) : undefined;
  }

  pick(raycaster: THREE.Raycaster, maxDistance = Infinity): string | null {
    if (!this.isReady() || !this.instances.size) return null;
    const targets: THREE.Object3D[] = [];
    for (const inst of this.instances.values()) if(inst.root.parent && !inst.visitor)targets.push(...inst.pickMeshes, inst.marker);
    const hits = raycaster.intersectObjects(targets, false);
    for (const hit of hits) {
      if (hit.distance > maxDistance + 0.02) break;
      const pickId = hit.object.userData.staffPickId;
      if (typeof pickId === "string") return pickId;
    }
    return null;
  }

  stats() {
    let triangles = 0;
    let activeMeshes = 0;
    for (const inst of this.instances.values()) {
      triangles += inst.triangles;
      activeMeshes += inst.pickMeshes.length;
    }
    return {
      loaded: this.isReady(),
      instances: this.instances.size,
      activeMeshes,
      triangles: Math.round(triangles),
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.markers?.dispose();
    this.seatItems.dispose();
    for (const id of this.instances.keys()) this.removeInstance(id);
    this.instances.clear();
    this.posed = this.posedTriangles = 0;
    this.template = null;
    this.parent.visible = false;
  }
}
