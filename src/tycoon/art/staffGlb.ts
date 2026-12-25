import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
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

type LoadedTemplate = {
  scene: THREE.Group;
  clips: Map<StaffGlbClipName, THREE.AnimationClip>;
};

type Instance = {
  id: string;
  key: string;
  root: THREE.Group;
  clone: THREE.Group;
  marker: THREE.Mesh;
  eyesBone: THREE.Object3D | null;
  headBone: THREE.Object3D | null;
  headScaleX: number;
  headScaleZ: number;
  blinkTime: number;
  mixer: THREE.AnimationMixer;
  actions: Map<StaffGlbClipName, THREE.AnimationAction>;
  currentClip: StaffGlbClipName | null;
  material: THREE.MeshStandardMaterial;
  texture: THREE.DataTexture;
  pickMeshes: THREE.Mesh[];
  triangles: number;
};

const HEX_RE = /^#([0-9a-f]{6})$/i;

function makePaletteTexture(hexColors: readonly string[]): THREE.DataTexture {
  const data = new Uint8Array(16 * 4);
  for (let i = 0; i < 16; i++) {
    const raw = hexColors[i] ?? "#CCCCCC";
    const m = HEX_RE.exec(raw);
    const hex = m ? m[1]! : "CCCCCC";
    data[i * 4 + 0] = parseInt(hex.slice(0, 2), 16);
    data[i * 4 + 1] = parseInt(hex.slice(2, 4), 16);
    data[i * 4 + 2] = parseInt(hex.slice(4, 6), 16);
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 16, 1, THREE.RGBAFormat);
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
  const url = `${base}models/staff_character.glb`;
  const loader = new GLTFLoader();
  sharedLoading = loader
    .loadAsync(url)
    .then((gltf) => {
      const clips = new Map<StaffGlbClipName, THREE.AnimationClip>();
      for (const clip of gltf.animations) {
        clips.set(clip.name as StaffGlbClipName, clip);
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

  const clone = SkeletonUtils.clone(tpl.scene) as THREE.Group;
  clone.name = `staff-glb-portrait-${spec.id}`;
  clone.scale.set(props.bodyScaleX, 1, props.bodyScaleZ);
  clone.frustumCulled = false;

  clone.traverse((obj) => {
    const matchedKey = Object.keys(vis).find((k) => obj.name === k || obj.name.startsWith(k + "."));
    if (matchedKey !== undefined) {
      obj.visible = vis[matchedKey]!;
    }
    if (obj instanceof THREE.Mesh) {
      obj.material = material;
      obj.castShadow = true;
      obj.receiveShadow = false;
      obj.frustumCulled = false;
    }
  });

  const mixer = new THREE.AnimationMixer(clone);
  const idle = tpl.clips.get("Idle");
  if (idle) {
    const act = mixer.clipAction(idle);
    act.play();
    act.time = 0;
    mixer.update(0);
  }

  const headBone = clone.getObjectByName("Head");
  if (headBone) headBone.scale.set(props.headScaleX, 1, props.headScaleZ);
  const eyesBone = clone.getObjectByName("Eyes");
  if (eyesBone) eyesBone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);

  return {
    root: clone,
    pose: () => {},
    dispose: () => {
      mixer.stopAllAction();
      material.dispose();
      texture.dispose();
    },
  };
}

/**
 * Skinned GLB character renderer layered cleanly beside StaffBatch (instant fallback).
 * Uses a single 16x1 UV palette atlas material per character instance so each person
 * renders in ~5-6 draw calls instead of 28+ multi-material primitives.
 */
export class StaffGlbLayer {
  private parent: THREE.Object3D;
  private template: LoadedTemplate | null = null;
  private loading: Promise<boolean> | null = null;
  private disposed = false;
  private instances = new Map<string, Instance>();

  constructor(parent: THREE.Object3D) {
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

  private buildInstance(agent: StaffGlbAgentView, key: string): Instance {
    const tpl = this.template!;
    const attire = (agent.rig.root.userData.attire ?? "campus") as StaffAttire;
    const repairKit = Boolean(agent.rig.root.userData.repairKit);
    const badge = String(agent.rig.root.userData.qualification ?? "");

    const palette = staffGlbPalette(agent.role, agent.id, attire, agent.name ?? "", badge);
    const vis = staffGlbVisibility(agent.role, agent.id, attire, agent.name ?? "", repairKit, badge);
    const props = staffGlbProportions(agent.id, agent.name ?? "");
    const texture = makePaletteTexture(palette);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.72,
      metalness: 0.04,
    });

    const clone = SkeletonUtils.clone(tpl.scene) as THREE.Group;
    clone.name = `staff-glb-${agent.id}`;
    // Horizontal body silhouette variety without touching vertical Y grounding!
    clone.scale.set(props.bodyScaleX, 1, props.bodyScaleZ);
    clone.frustumCulled = false;

    const pickMeshes: THREE.Mesh[] = [];
    let triangles = 0;

    clone.traverse((obj) => {
      // Match Blender node name (handle sanitized suffixes like .001 if any)
      const matchedKey = Object.keys(vis).find((k) => obj.name === k || obj.name.startsWith(k + "."));
      if (matchedKey !== undefined) {
        obj.visible = vis[matchedKey]!;
      }
      if (obj instanceof THREE.Mesh) {
        obj.material = material;
        obj.castShadow = true;
        obj.receiveShadow = false;
        obj.frustumCulled = false;
        obj.userData.staffPickId = agent.id;
        if (obj.visible) {
          pickMeshes.push(obj);
          const count = obj.geometry.index?.count ?? obj.geometry.attributes.position.count;
          triangles += count / 3;
        }
      }
    });

    const eyesBone = clone.getObjectByName("Eyes") ?? null;
    const headBone = clone.getObjectByName("Head") ?? null;
    if (headBone) headBone.scale.set(props.headScaleX, 1, props.headScaleZ);

    // Floating role diamond marker matching StaffRig.marker
    const markerMat = new THREE.MeshBasicMaterial({
      color: palette[8]!,
      toneMapped: false,
    });
    const marker = new THREE.Mesh(MARKER_GEO, markerMat);
    marker.position.y = 1.28;
    marker.scale.setScalar(0.78);
    marker.userData.staffPickId = agent.id;

    const root = new THREE.Group();
    root.name = `staff-glb-root-${agent.id}`;
    root.add(clone, marker);
    this.parent.add(root);

    const mixer = new THREE.AnimationMixer(clone);
    const actions = new Map<StaffGlbClipName, THREE.AnimationAction>();
    for (const [clipName, clip] of tpl.clips) {
      actions.set(clipName, mixer.clipAction(clip));
    }

    const inst: Instance = {
      id: agent.id,
      key,
      root,
      clone,
      marker,
      eyesBone,
      headBone,
      headScaleX: props.headScaleX,
      headScaleZ: props.headScaleZ,
      blinkTime: agent.rig.seed * 4.5,
      mixer,
      actions,
      currentClip: null,
      material,
      texture,
      pickMeshes,
      triangles,
    };
    this.instances.set(agent.id, inst);
    return inst;
  }

  private removeInstance(id: string) {
    const inst = this.instances.get(id);
    if (!inst) return;
    inst.mixer.stopAllAction();
    inst.root.removeFromParent();
    inst.material.dispose();
    inst.texture.dispose();
    (inst.marker.material as THREE.Material).dispose();
    this.instances.delete(id);
  }

  update(agents: readonly StaffGlbAgentView[], deltaSec: number, reduced: boolean, playbackRate: number) {
    if (!this.template || this.disposed) return;

    const alive = new Set<string>();
    for (const agent of agents) {
      alive.add(agent.id);
      const data = agent.rig.root.userData;
      const key = `${agent.role}|${data.attire ?? "campus"}|${data.repairKit ? 1 : 0}|${data.qualification ?? ""}|${agent.name ?? ""}`;
      let inst = this.instances.get(agent.id);
      if (inst && inst.key !== key) {
        this.removeInstance(agent.id);
        inst = undefined;
      }
      if (!inst) inst = this.buildInstance(agent, key);

      // Sync exact floor position & yaw from authoritative agent group
      inst.root.position.copy(agent.group.position);
      inst.root.rotation.copy(agent.group.rotation);

      // Lower floating role diamond gently when seated
      const seatBlend = Number(data.seatBlend ?? 0);
      inst.marker.position.y = 1.28 - 0.184 * Math.max(0, Math.min(1, seatBlend));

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

      const nextAction = inst.actions.get(choice.clip) ?? inst.actions.get("Idle");
      if (nextAction) {
        if (inst.currentClip !== choice.clip) {
          const prevAction = inst.currentClip ? inst.actions.get(inst.currentClip) : undefined;
          nextAction.reset().setEffectiveWeight(1).setEffectiveTimeScale(choice.speed).play();
          if (prevAction && !reduced) {
            prevAction.crossFadeTo(nextAction, choice.fadeSec, true);
          } else if (prevAction) {
            prevAction.stop();
          } else {
            // Deterministic phase desync so staff never bob in lockstep
            nextAction.time = (agent.rig.seed * nextAction.getClip().duration) % Math.max(0.05, nextAction.getClip().duration);
          }
          inst.currentClip = choice.clip;
        } else {
          nextAction.setEffectiveTimeScale(choice.speed);
        }
      }

      const step = reduced ? 0 : Math.min(deltaSec, 0.08) * Math.max(0, playbackRate);
      inst.mixer.update(step);

      // Preserve face shape proportions & drive periodic eye blinking on the unkeyed Eyes bone.
      if (inst.headBone) inst.headBone.scale.set(inst.headScaleX, 1, inst.headScaleZ);
      if (inst.eyesBone) {
        if (reduced) {
          inst.eyesBone.scale.set(1, 1, 1);
        } else {
          inst.blinkTime += Math.min(deltaSec, 0.08);
          const period = 3.4 + agent.rig.seed * 1.8;
          const phase = inst.blinkTime % period;
          const tiredSquint = data.expression === "tired" ? 0.68 : 1.0;
          let blinkScale = tiredSquint;
          if (phase < 0.14) {
            const u = phase / 0.14;
            blinkScale = Math.min(tiredSquint, 1.0 - Math.sin(u * Math.PI) * 0.88);
          }
          inst.eyesBone.scale.set(1, Math.max(0.12, blinkScale), 1);
        }
      }
    }

    for (const id of [...this.instances.keys()]) {
      if (!alive.has(id)) this.removeInstance(id);
    }
  }

  pick(raycaster: THREE.Raycaster, maxDistance = Infinity): string | null {
    if (!this.isReady() || !this.instances.size) return null;
    const targets: THREE.Object3D[] = [];
    for (const inst of this.instances.values()) targets.push(...inst.pickMeshes, inst.marker);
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
    this.disposed = true;
    for (const id of [...this.instances.keys()]) this.removeInstance(id);
    this.instances.clear();
    this.template = null;
    this.parent.visible = false;
  }
}
