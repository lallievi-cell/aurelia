import type { StaffTrace } from "@/tycoon/engine/staffJourney";
import { roomExampleAsset, placeRoomExample } from "@/tycoon/art/roomExampleAsset";
import { networkSignals } from "@/tycoon/art/networkSignals";
import { lineRouteMarkers } from "@/tycoon/art/lineRouteMarkers";
import type { LineRoute } from "@/tycoon/engine/lineRoutes";
import * as THREE from "three";
import { idleSegmentClear,sampleIdleRoute,idleRouteLength,type IdleRoute } from "@/tycoon/art/staffIdleRoutes";
import { idleActivity } from "@/tycoon/art/staffIdleActivities";
import { staffWorkMotion } from "@/tycoon/art/staffWorkMotion";
import { staffAttireAt,type StaffAttire } from "@/tycoon/art/staffAttire";
import { staffExpression,staffPersonality,staffReaction } from "@/tycoon/art/staffPersonality";
import { turnStaff,gaitEnvelope,localApproachDistance,staffMotionStyle,staffWalkPhase } from "@/tycoon/art/staffLocomotion";
import { assignedPath,playAssignedSeat,type AssignedSeat } from "@/tycoon/art/assignedSeat";
import { welfareSeat,seatPhase,planSeatApproach } from "@/tycoon/art/staffSeat";
import { socialActing } from "./art/staffGestures.ts";
import { WardAccess } from "./art/wardAccess.ts";
import { DINING_SECONDS, diningTravel, fitDiningChairs, finishDiningFrame } from "./art/diningChair.ts";
import { leisureSpots,poseLeisure,rebindLeisure,positionLeisureChair,type LeisureSpot } from "./art/staffLeisure.ts";
import { planSocialGroups,socialTurn,type SocialGroup } from "@/tycoon/art/staffSocial";
import { isCommonIdle,mayVisitRefreshment } from "@/tycoon/art/staffBreak";
import { planRoutine,roomInterests,sampleRoutine,pairedCue,workCue,waitCue,WAIT_INTRO,type Interest,type Visit } from "@/tycoon/art/staffRoutine";
import { acceptsContact, stationFront, stationTravelSeconds, reachWeight, releaseWeight, REACH_SECONDS, RELEASE_SECONDS } from "@/tycoon/art/staffStationAccess";
import { DESK_SECONDS, deskAccessClear, deskPose, positionDeskChair } from "@/tycoon/art/deskSeating";
import { poseWorkContact,workContactApproach } from "@/tycoon/art/staffWorkContact";
import { updateArcadeView } from "./art/arcadeAssets.ts";
import { equipmentEvents,type EquipmentEvent } from "@/tycoon/art/equipmentEvents";
import { createEquipmentPreview,type EquipmentPreview } from "@/tycoon/art/equipmentPreview";
import { createSampleTrolley,sampleTransfer,productionEffectKey } from "@/tycoon/art/productionEffects";
import { batchEquipment, type EquipmentBatchStats } from "@/tycoon/art/equipmentBatch";
import { StaffBatch } from "@/tycoon/art/staffBatch";
import { exteriorVisibility } from "@/tycoon/art/exteriorVisibility";
import { StaffGlbLayer } from "@/tycoon/art/staffGlb";
import { staffDetail } from "@/tycoon/art/staffDetail";
import { planInterviewRoute } from "@/tycoon/art/interviewRoute";
import { createInterviewSeat } from "@/tycoon/art/interviewSeat";
import { planGuestRoute } from "@/tycoon/art/guestRoute";
import { cafeOrders, type CafeOrder } from "./art/cafeOrders.ts";
import { planCafeRoute } from "./art/cafeRoute.ts";
import { createCafeTable } from "./art/cafeTable.ts";
import { CafeVisit } from "./art/cafeVisit.ts";
import { poseCafe } from "./art/cafeGesture.ts";
import { GuestVisit } from "@/tycoon/art/guestVisit";
import { poseServiceGesture } from "@/tycoon/art/staffServiceGesture";
import { receiptVisitor } from "@/tycoon/art/receiptVisitor";
import { createOfficeGuest } from "@/tycoon/art/officeGuest";
import { createStaffRig,poseStaffRig,poseCounterStaff,applyStaffExpression,applyStaffReaction,captureStaffPose,blendStaffPose,staffSeed,type StaffRig,type StaffPoseSnapshot } from "@/tycoon/art/staffRig";
import { createRoomSelection, serviceBadge, doorwayLabelBounds, placeRoomLabels, roomLabelAnchors, type LabelRect, visibleRoomHit } from "@/tycoon/art/roomReadability";
import { packActivity } from "./art/packActivity";
import { finishingBorder, hasPrintedBorder } from "./art/finishingBorder";
import { wardBorder, wardEntry, wardWorking } from "./art/ward";
import { logisticsActive, logisticsBorder } from "./art/logistics";
import { pilotStripe } from "./art/pilotStripe";
import { foundingFloor, isFoundingRoom } from "./art/foundingFloor";
import { allowsBenchConsole, benchConsole } from "./art/benchConsole";
import { floorSight, WALL_THICKNESS, type FloorSight, type RoomEnvelope } from "@/tycoon/art/roomEnvelope";
import { corridorModules, createCorridorArchitecture } from "@/tycoon/art/corridorArchitecture";
import { exteriorSitePlan, createEntrance, createParking, createUtilityYard } from "@/tycoon/art/exteriorArchitecture";
import { parkIsland, WATER } from "./art/park";
import type { AvenueSession } from "./art/avenueMotion";
import { createCampusPromenade } from "./art/campusPromenade";
import { createAvenue } from "./art/avenue";
import { createRoadDetails } from "./art/roadDetails";
import { roadLayout } from "./art/roadNetwork";
import { createLake } from "./art/lakeWater";
import { createShoreLife } from "./art/shoreLife";
import { createRiviera } from "./art/riviera";
import { createLandscape, gardenLayout, fieldLayout, landscapeVisibility, perimeterLayout, type Field, type GardenPoint } from "@/tycoon/art/landscape";
import { parcelLandscapeTint,createLandPlaque,createLandBoundary } from "@/tycoon/art/parcelLandscape";
import { CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM, CAMERA_MOTION_MS, easeCamera, cameraOffset, lakeCameraDepth, shoreView, fitCameraSpan, anchoredPan, decayPan, panTravel, frameRoom, composeView, orbitFrame, roomSafeRect, type CameraSubject, type CameraRect } from "@/tycoon/art/cameraMath";
import { pinchPair, pinchSpan, wheelFactor, releaseVelocity, trackingStep } from "@/tycoon/art/cameraDirection";
import { SHOE_SPAN } from "./art/shoeContacts";
import { createCampusLighting, ContactShadows, floorContact, type ContactFootprint } from "@/tycoon/art/campusLighting";
import { CampusTiles, campusTiles, tileAt } from "./art/campusTiles.ts";
import { RenderBudget, campusAntialias, renderPixelRatio, terrainSignature } from "@/tycoon/art/renderBudget";
import { equipmentStop, type StopReason } from "./art/equipmentFinish";
import { createStarterAsset, hasStarterAsset, type StarterAsset, type AssetActivity } from "@/tycoon/art/starterAssets";
import { createProductionAsset, hasProductionAsset } from "@/tycoon/art/productionAssets";
import { ROOM_ART } from "@/tycoon/art/direction";
import { CampusWalls } from "@/tycoon/art/campusWalls";
import { applyRoomInlay } from "./art/roomInlay";
import { finishDetail, roomFloorFinish } from "@/tycoon/art/floorCharacter";
import { addInteriorDaylight } from "@/tycoon/art/interiorDaylight";
import { serviceCounter } from "@/tycoon/art/serviceCounter";
import { createStarterInterior } from "@/tycoon/art/starterInteriors";
import { createRoomDecor, fitCabinetBehindDecor, createFloorDecorPreview, createWallDecorPreview, decorWallKind, floorDecorSize, isFloorDecorPose, isWallDecorPose, wallDecorCandidates, wallDecorDim } from "@/tycoon/art/roomDecor";
import { campusNavigation, doorRoute } from "@/tycoon/engine/navigation";
import { equipmentPose,checkedEquipmentLayout,equipmentDraftBlock,type EquipmentMoveDraft } from "@/tycoon/engine/equipmentPlacement";
import { decorDraftBlock, type DecorMoveDraft } from "@/tycoon/engine/decorPlacement";
import { interiorWalkGraph,stationApproaches,walkSegmentClear,type WalkPoint } from "@/tycoon/engine/interiorCirculation";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import { entranceAudit, ROOM_TILE_SIZE, EQUIPMENT_WORLD_SCALE } from "@/tycoon/engine/interiorGeometry";
import { staffPresentation, type StaffPresentation } from "@/tycoon/engine/staffPresentation";
import { planStaffStance,isStaffStanceClear,type BoundsXZ,type PointXZ } from "@/tycoon/art/staffStance";
import { walkBend } from "./art/staffBalance.ts";
import { bookTransfer,planTraffic,sampleTraffic,type TrafficPlan,type TrafficTrip,type LiveCrossing } from "@/tycoon/art/staffTraffic";
import { posePassing,type PassingCue } from "@/tycoon/art/staffPassing";
import { STEPS_PER_WEEK } from "@/tycoon/engine/staffMotion";
import { weekDurationMs } from "@/tycoon/engine/session";
import { syncStaffPlayback, advanceStaffPlayback, displayedStaffPose, activeRestStop, type StaffPlayback } from "@/tycoon/engine/staffPlayback";
import type { ReserveDisplay } from "./art/powerAssets";
import { roomActivity, corridorRoute } from "@/tycoon/engine/activity";
import {
  grassTexture,
  paverTexture,
  asphaltTexture,
  roomFinishTexture,
  pilotResinTexture,
  roomPerimeterAoTexture,
  concreteTexture,
  withRepeat,
} from "@/tycoon/textures3d";
import {coldStorageStatus,type ColdStorageStatus} from "@/tycoon/art/coldStorage";
import {rackStock,type RackLoad} from "@/tycoon/art/rackStock";
import {planRackDelivery} from "@/tycoon/engine/rackDelivery";
import {createUnloading} from "@/tycoon/art/unloading";
import {
  activeRacks, MAT_LABEL, type Gear,
  COLS,
  ROWS,
  campusDimensions,
  campusParcels,
  anchorTiles,
  canMoveRoom,
  canInstall,
  canPlace,
  roomSizeAllowed, roomBuildQuote, roomResizeQuote, adjustRoomResize, type RoomResizeDraft, type RoomResizeTarget, type RoomResizeEdge,
  type RoomSize,
  euro,
  hasTech,
  parcelAt,
  powerReport, workshopPlan, automationStatus,
  roomDef,
  roomOnline, roomDecorLayout, decorDef,
  roomTiles,
  type Game,
  type Room,
  type RoomType,
  type Role,
  type MatKey,
} from "@/tycoon/model";

export const TILE_SIZE = ROOM_TILE_SIZE;

export interface ThreeCampusOptions {
  avenueSession:AvenueSession;
  onCameraFocusChange?:(target:'staff'|'room'|null)=>void;
  onSelectTile: (cell: { c: number; r: number }) => void;
  onSelectRoom: (roomId: string) => void;
  onSelectSlot?: (roomId:string,index:number)=>void;
  onEquipmentMovePoint?:(x:number,z:number)=>void;
  onDecorMovePoint?:(x:number,z:number)=>void;
  onBuildTarget?:(target:RoomResizeTarget)=>void;
  onResizeTarget?:(target:RoomResizeTarget)=>void;
  onSelectStaff?: (staffId:string)=>void;
  onSelectedAttire?:(value:{id:string;attire:StaffAttire}|null)=>void;
  onSelectParcel: (parcelId: string) => void;
  onMoveRoom?: (roomId: string, targetCell: { c: number; r: number }) => void;
  onDemolishTile?: (cell: { c: number; r: number }) => void;
  onHoverTile?: (cell: { c: number; r: number } | null) => void;
}

const ROOM_THEMES: Record<
  RoomType,
  {
    floor: number;
    wall: number;
    accent: number;
    trim: number;
    name: string;
    grade: string;
    motif: "hazard" | "sterile" | "dock" | "clinical" | "office" | "water" | "power";
  }
> = {
  lounge: {floor:0xe7d8bf,wall:0x688675,accent:0xb28a58,trim:0x466c42,name:"Sala relax",grade:"AREA PERSONALE",motif:"office"},
  classroom: {floor:0xe7cfa9,wall:0x52788f,accent:0xe5ae56,trim:0x2f516c,name:"Aula di formazione",grade:"SCUOLA INTERNA",motif:"office"},
  canteen: {floor:0xe8dbb6,wall:0xc28953,accent:0xa46a37,trim:0x785134,name:"Mensa",grade:"AREA PERSONALE",motif:"office"},
  hq: { floor: 0xf8fafc, wall: 0x1b7a64, accent: 0xc88812, trim: 0x8a5a34, name: "Direzione Generale", grade: "EXECUTIVE HQ", motif: "office" },
  gown: { floor: 0xf1f5f9, wall: 0x4a6b63, accent: 0x0284c7, trim: 0x38bdf8, name: "Spogliatoio Airlock", grade: "ISO 7 / CNC", motif: "sterile" },
  warehouse: { floor: 0xe2e8f0, wall: 0x6e4a28, accent: 0xd97706, trim: 0xf59e0b, name: "Magazzino GMP", grade: "MAG / CNC", motif: "dock" },
  quarantine: { floor: 0xfef08a, wall: 0x8a5818, accent: 0xb45309, trim: 0x1e293b, name: "Area Quarantena", grade: "QC HOLD", motif: "hazard" },
  cold: { floor: 0xdbeafe, wall: 0x366885, accent: 0x0284c7, trim: 0x60a5fa, name: "Cella Frigo 2-8°C", grade: "COLD CHAIN", motif: "sterile" },
  shipping: { floor: 0xe2e8f0, wall: 0x6b4f35, accent: 0x92400e, trim: 0xf59e0b, name: "Baia Spedizioni", grade: "DOCK / LOG", motif: "dock" },
  pilot: { floor: 0xfef3c7, wall: 0xb5780a, accent: 0xd97706, trim: 0xf59e0b, name: "Locale Pilota", grade: "GRADE D", motif: "hazard" },
  plant: { floor: 0xe0f2fe, wall: 0x143b42, accent: 0x0284c7, trim: 0xf59e0b, name: "Impianto GMP Bulk", grade: "GRADE C", motif: "hazard" },
  pack: { floor: 0xf1f5f9, wall: 0x7a4d29, accent: 0xb45309, trim: 0xc88812, name: "Confezionamento", grade: "GRADE D", motif: "dock" },
  sterile: { floor: 0xf8fafc, wall: 0x0d5c52, accent: 0x059669, trim: 0x10b981, name: "Suite Sterile Aseptic", grade: "GRADE A / B", motif: "sterile" },
  verification: { floor: 0xace1d5, wall: 0x124859, accent: 0xffb63d, trim: 0x197d83, name: "Sala verifiche", grade: "VERIFICHE", motif: "sterile" },
  qc: { floor: 0xecfdf5, wall: 0x315c34, accent: 0x059669, trim: 0x34d399, name: "Laboratorio QC", grade: "GLP / ANALYTICAL", motif: "sterile" },
  stability: { floor: 0xf0fdf4, wall: 0x3d5c36, accent: 0x16a34a, trim: 0x4ade80, name: "Camere Stabilità ICH", grade: "ICH STABILITY", motif: "sterile" },
  discovery: { floor: 0xecfeff, wall: 0x10594b, accent: 0x0891b2, trim: 0x06b6d4, name: "Lab Drug Discovery", grade: "R&D DISCOVERY", motif: "sterile" },
  proto: { floor: 0xe6f4f1, wall: 0x1d5d5a, accent: 0x2e8f84, trim: 0x5cc4b4, name: "Laboratorio di prototipazione", grade: "R&D PROTOTYPES", motif: "sterile" },
  devstudio: { floor: 0xe9f1f7, wall: 0x244e6b, accent: 0x3b7ca6, trim: 0x6bb2dc, name: "Studio sviluppo prodotti", grade: "PRODUCT STUDIO", motif: "sterile" },
  preclinical: { floor: 0xf0fdfa, wall: 0x0d4c40, accent: 0x0d9488, trim: 0x14b8a6, name: "Lab Preclinico GLP", grade: "PRECLINICAL", motif: "sterile" },
  phase1: { floor: 0xcbeee7, wall: 0x165468, accent: 0x16898c, trim: 0xffc45a, name: "Unità Clinica Fase I", grade: "GCP CLINICAL", motif: "clinical" },
  phase23: { floor: 0xdddff5, wall: 0x3b387a, accent: 0x635bbc, trim: 0x52decc, name: "Unità Clinica Fase II/III", grade: "GCP ADVANCED", motif: "clinical" },
  regulatory: { floor: 0xfef9c3, wall: 0x1a2f35, accent: 0xca8a04, trim: 0x854d0e, name: "Uffici Direzione & Regolatorio", grade: "EXECUTIVE SUITE", motif: "office" },
  hr: {floor:0xe9d6bb,wall:0x406879,accent:0xb2d9d4,trim:0x935e37,name:"Ufficio personale",grade:"AREA PERSONALE",motif:"office"},
  cafe: {floor:0xf7dfb4,wall:0xa55239,accent:0xf3b754,trim:0x743c26,name:"Caffetteria",grade:"AREA PERSONALE",motif:"office"},
  wellness: {floor:0xe5efea,wall:0x4f8b7e,accent:0x7cc4b5,trim:0x2a5e58,name:"Centro benessere",grade:"AREA PERSONALE",motif:"office"},
  meeting: {floor:0xebe1cf,wall:0x2d5b54,accent:0xc89a3b,trim:0x6d4a2f,name:"Sala incontri",grade:"PARTNERSHIP",motif:"office"},
  arcade: {floor:0xf2e4ce,wall:0x3b7a8c,accent:0xe69c5d,trim:0x2d4b5e,name:"Sala giochi",grade:"AREA PERSONALE",motif:"office"},
  automation: { floor: 0xc6c4e7, wall: 0x402d67, accent: 0x8df4d4, trim: 0x634492, name: "Centro di automazione", grade: "AUTOMAZIONE", motif: "power" },
  energycenter: { floor: 0xb1d7df, wall: 0x203d64, accent: 0xffc14a, trim: 0x147c94, name: "Centro gestione energetica", grade: "RETE CAMPUS", motif: "power" },
  workshop: { floor: 0x909795, wall: 0x245359, accent: 0xe7a446, trim: 0xe57938, name: "Officina manutenzione", grade: "SERVIZI", motif: "hazard" },
  power: { floor: 0x334155, wall: 0x1f3035, accent: 0xf59e0b, trim: 0xef4444, name: "Centrale Elettrica & UPS", grade: "UTILITIES 400V", motif: "power" },
  water: { floor: 0xe0f2fe, wall: 0x164c58, accent: 0x0284c7, trim: 0x38bdf8, name: "Impianto Acqua PW / WFI", grade: "USP / EP WATER", motif: "water" },
};

interface StaffAgent {
  id: string;
  role: Role;
  roomId: string;
  group: THREE.Group;
  rig:StaffRig;
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  homePos: THREE.Vector3;
  patrolPoints: THREE.Vector3[];
  patrolIndex:number;
  state: "working" | "walking" | "idle";
  fixedStation?:boolean;
  stateTimer: number;
  walkCycle: number;
  gait?:number;
  seed: number;
  routePlayback?:StaffPlayback;
  traffic?:{plan:TrafficPlan;clock:number;travel:number;departure:PointXZ[];cue?:PassingCue|null};
  assignedSeat?:AssignedSeat;
  seatApproach?:{key:string;route:IdleRoute|null;spot?:LeisureSpot};
  localWalk?:{key:string;route:WalkPoint[]|null;index:number};
  presentation?:StaffPresentation;
  lastIdleStop?:THREE.Vector3;
  contactKey?:string;
  reachAge?:number;
  leisure?:{key:string;seat:LeisureSpot;weight:number};
  withdraw?:{key:string;id:string;weight:number;seat?:LeisureSpot;elapsed?:number;sampleTime?:number};
  leavingRoutine?:boolean;
  workingTime?:number;
  waitAge?:number;
}

interface AnimatedSpinner {
  mesh: THREE.Object3D;
  speed: number;
}

interface AnimatedEmissive {
  mat: THREE.MeshStandardMaterial;
  baseColor: number;
  speed: number;
}

export class ThreeCampus {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private animFrameId: number | null = null;
  private options: ThreeCampusOptions;
  private lastTime = performance.now();
  private expressionTime=0;
  private workTime=0;
  private readonly couriers:GuestVisit[]=[];
  private readonly visitors:GuestVisit[]=[];
  private idleRoutes=new Map<string,IdleRoute>();
  private visits=new Map<string,Visit[]>();
  private workPairs=new Map<string,{lead:boolean;peer:string;seed:number}>();
  private readonly wardAccess=new WardAccess();
  private stationModels=new Map<string,THREE.Object3D>();
  private officeDesks:THREE.Object3D[]=[];
  private diningTables:THREE.Object3D[]=[];
  private idleRoutines=new Map<string,{key:string;age:number;energy:number}>();
  private breakVisitors=new Set<string>();
  private socialGroups=new Map<string,SocialGroup>();
  private waitTargets=new Map<string,THREE.Vector3>();
  private waitPartners=new Map<string,string>();
  private socialAges=new Map<string,number>();
  private playbackRate=0;
  private staffSpeed:1|2|4=1;

  // Camera & 4-Quadrant 360 Rotation
  private camTarget = new THREE.Vector3(0, 0, 0);
  private camOffset = new THREE.Vector3(26, 32, 26);
  private cameraAngle=Math.PI/4;
  private roomEnvelopes:RoomEnvelope[]=[];
  private readonly walls=new CampusWalls(root=>this.disposeHierarchy(root));
  private sightTargets:THREE.Vector3[]=[];
  private moveSight?:FloorSight;
  private previewSight?:FloorSight;
  private slotSight?:FloorSight;
  private cameraMotion:{start:number;fromAngle:number;toAngle:number;fromTarget:THREE.Vector3;toTarget:THREE.Vector3;fromZoom:number;toZoom:number;subject?:CameraSubject}|null=null;
  private currentZoom = 26;
  private lineRouteGroup=new THREE.Group();
  private networkGroup=new THREE.Group();
  private signalRooms=new Set<string>();
  private lineRoute:LineRoute|null=null;
  private staffTrace:StaffTrace|null=null;
  private focusedRoomId:string|null=null;
  private focusedStaffId:string|null=null;
  private focusRect:CameraRect|null=null;
  private cameraEvents=new AbortController();
  private gestureWasPinch=false;

  // Interaction, Pixel-Perfect Ground Lock & Touch Pinch
  private isDragging = false;
  private pointerDownPos = { x: 0, y: 0 };
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastGroundPos: THREE.Vector3 | null = null;
  private pinch:{span:number;distance:number;anchor:THREE.Vector3}|null=null;
  private panStarted=false;
  private trackedPosition:THREE.Vector3|null=null;
  private draftFramed=false;
  private panorama:"campus"|"land"|null=null;
  private viewport={width:0,height:0};
  private readonly reduceCamera=window.matchMedia("(prefers-reduced-motion: reduce)");
  private panVelocity = { x: 0, z: 0 };
  private lastMoveTime = performance.now();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();

  // Scene object groups
  private avenue?:ReturnType<typeof createAvenue>;
  private lake?:ReturnType<typeof createLake>;
  private shoreLife?:ReturnType<typeof createShoreLife>;
  private riviera?:ReturnType<typeof createRiviera>;
  private cullExterior?:ReturnType<typeof exteriorVisibility>;
  private cullPerimeter?:ReturnType<typeof landscapeVisibility>;
  private cullMeadows?:ReturnType<typeof landscapeVisibility>;
  private environmentGroup = new THREE.Group();
  private groundGroup = new THREE.Group();
  private buildingsGroup = new THREE.Group();
  private corridorsGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private staffGroup = new THREE.Group();
  private staffBatchGroup=new THREE.Group();
  private staffBatch=new StaffBatch(this.staffBatchGroup);
  private staffGlbGroup=new THREE.Group();
  private staffMarkerGroup=new THREE.Group();
  private staffGlb=new StaffGlbLayer(this.staffGlbGroup,this.staffMarkerGroup);
  private selectedStaffId:string|null=null;
  private reportedSelectedAttire="";
  private staffSelectionRing:THREE.Mesh|null=null;
  private staffStatusBadges:{key:StaffPresentation["pose"];sprite:THREE.Sprite}[]=[];
  private lastStaffEvidenceMs=-Infinity;
  private staffEvidenceDirty=true;
  private effectsGroup = new THREE.Group();
  private phantomGroup = new THREE.Group();
  private activityEffects = new THREE.Group();
  private selectionGroup = new THREE.Group();
  private buildPreviewGroup = new THREE.Group();
  private resizeGroup=new THREE.Group();
  private resizeDraft:RoomResizeDraft|null=null;
  private resizeKey="";
  private resizeDrag:{pointer:number;edge:RoomResizeEdge;start:THREE.Vector3;target:RoomResizeTarget;last:RoomResizeTarget;roomId:string}|null=null;
  private guideSiteGroup=new THREE.Group();
  private guideSiteKey="";
  private equipmentPreviewGroup=new THREE.Group();
  private equipmentPreviewAsset:ReturnType<typeof createEquipmentPreview>|null=null;
  private equipmentPreviewKey="";
  private equipmentMoveDraft:EquipmentMoveDraft|null=null;
  private equipmentMovePointer:number|null=null;
  private equipmentMoveGhost:ReturnType<typeof createEquipmentPreview>|null=null;
  private equipmentMoveFootprint:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>|null=null;
  private equipmentMoveArrow:THREE.Mesh<THREE.ShapeGeometry,THREE.MeshBasicMaterial>|null=null;
  private equipmentMoveGhostKey="";
  private equipmentMoveGroup=new THREE.Group();
  private decorMoveDraft:DecorMoveDraft|null=null;
  private decorMovePointer:number|null=null;
  private decorMoveGhost:{root:THREE.Group;dispose():void}|null=null;
  private decorMoveGhostKey="";
  private decorMoveGroup=new THREE.Group();
  private maskedDecor:THREE.Object3D[]=[];
  private equipmentMotionGroup=new THREE.Group();
  private equipmentMotion:{event:EquipmentEvent;age:number;duration:number;reduced:boolean;ring:THREE.Mesh<THREE.RingGeometry,THREE.MeshBasicMaterial>;sparks:THREE.Mesh[];parts:{object:THREE.Object3D;y:number}[]}|null=null;
  private constructionGroup = new THREE.Group();
  private construction: {roomId:string;age:number;duration:number;reduced:boolean;trace:THREE.LineLoop;particles:THREE.Mesh[];phase:string}|null=null;
  private buildPreviewKey = "";
  private buildDraft:{type:RoomType;flexible:boolean;target:RoomResizeTarget}|null=null;
  private buildDrag:{pointer:number;start:THREE.Vector3;edge?:RoomResizeEdge;origin:RoomResizeTarget;last:RoomResizeTarget}|null=null;
  private buildExample?:ReturnType<typeof roomExampleAsset> & {type:RoomType};
  private terrainKey:string|null=null;
  private terrainPickables:THREE.Object3D[]=[];
  private selectedSlab:THREE.Mesh|null=null;
  private selectionMaterial=new THREE.MeshStandardMaterial({color:0xf59e0b,roughness:.35,emissive:0xd97706,emissiveIntensity:.45});
  private renderBudget=new RenderBudget();
  private reliefFloors=new Set<THREE.MeshStandardMaterial>();
  private lightRig:ReturnType<typeof createCampusLighting>|null=null;
  private contactShadows:ContactShadows|null=null;
  private staffContactShadows:ContactShadows|null=null;
  private contactFootprints:ContactFootprint[]=[];
  private furnitureFootprints:ContactFootprint[]=[];
  private meter?:ReturnType<typeof import("./art/campusMeter").campusMeter>;
  private frameDirty=true;
  private sleeping=false;

  /** Coalesce wakeups. The renderer is parked only after the last dirty frame.
   * Keep the elapsed animation clock independent of an idle or hidden interval. */
  private invalidate(){
    this.frameDirty=true;
    if(!this.sleeping||!this.visible||this.destroyed||this.isContextLost)return;
    this.sleeping=false;
    this.lastTime=performance.now();
    this.animFrameId=requestAnimationFrame(this.renderLoop);
  }
  private wasContinuous=false;
  private sceneBuilds=0;
  private terrainBuilds=0;
  private selectionUpdates=0;
  private renderedFrames=0;
  private lastRebuildMs=0;
  private lastEvidenceMs=0;
  private lastEvidenceSceneBuilds=-1;
  private activityMotions:{object:THREE.Object3D;points:THREE.Vector3[];age:number;duration:number;kind:"transfer"|"reward"|"unload";crossing?:LiveCrossing;pose?:(fraction:number)=>void;interrupt?:()=>boolean}[]=[];
  private eventKeys=new Set<string>();
  private eventWeek=-1;
  private eventCounts={transfers:0,deliveries:0,fallbacks:0};

  // Gameplay Modes
  private movingRoomId: string | null = null;
  private bulldozerMode = false;
  private overlayMode: "normal" | "power" | "quality" | "staff" = "normal";

  // Dynamic animations & staff agents
  private staffAgents: StaffAgent[] = [];
  private staffObstacles=new Map<string,BoundsXZ[]>();
  private staffStationBounds=new Map<string,BoundsXZ>();
  private cafeVisits:CafeVisit[]=[];
  private staffStances=new Map<string,{roomId:string;point:THREE.Vector3;station?:BoundsXZ;clear:boolean}>();
  private animatedSpinners: AnimatedSpinner[] = [];
  private animatedEmissives: AnimatedEmissive[] = [];
  // Detach owned prototype resources before legacy hierarchy disposal.
  private starterArt: {asset:StarterAsset;id:string;level:number;activity:AssetActivity;batch:EquipmentBatchStats}[]=[];
  private disposeStarterArt(){this.couriers.length=0;this.visitors.length=0;for(const entry of this.starterArt)entry.asset.dispose();this.starterArt=[];}
  private publishStarterArtEvidence(){this.renderer.domElement.dataset.starterAssets=JSON.stringify(this.starterArt.filter(e=>e.asset.root.parent).map(({id,level,activity})=>({id,level,activity})));}

  // Game state cache
  private destroyed=false;
  private visible=true;
  private currentGame: Game | null = null;
  private cols:number=COLS;
  private rows:number=ROWS;
  private selectedRoomId: string | null = null;
  private selectedSlotIndex:number|null=null;
  private selectedCell: { c: number; r: number } | null = null;

  // Interactive meshes map
  private interactiveMeshes: THREE.Object3D[] = [];
  private labelObstacles:THREE.Box3[]=[];
  private roomLabels:{id:string;sprite:THREE.Sprite;priority:number;roomBox:THREE.Box3}[]=[];
  private placedRoomLabels:string[]=[];

  private environmentBuilt = false;
  private isContextLost = false;

  constructor(container: HTMLElement, options: ThreeCampusOptions) {
    this.container = container;
    this.options = options;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const aspect = width / height;

    const isMobile =
      typeof window !== "undefined" &&
      (window.innerWidth < 768 ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));

    // 1. Water beyond the model shoreline (no fog: orthographic 2x pullback on 32x24 washed out colors)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(WATER);

    // 2. Camera (True Isometric Orthographic)
    const frustumSize = this.currentZoom;
    this.camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      500
    );
    this.updateCameraPosition();

    // 3. Renderer with antialiasing and shadow maps (optimized for mobile VRAM & GPU limits)
    this.renderer = new THREE.WebGLRenderer({
      antialias: campusAntialias(width,height,window.devicePixelRatio,isMobile,
        (navigator as Navigator & {deviceMemory?:number}).deviceMemory),
      powerPreference: "default",
      precision: isMobile ? "mediump" : "highp",
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(renderPixelRatio(width,height,window.devicePixelRatio,this.renderBudget.tier));
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.container.appendChild(this.renderer.domElement);
    if(new URLSearchParams(location.search).get("prestazioni")==="1"){
      void import("./art/campusMeter").then(({campusMeter})=>{
        if(!this.destroyed)this.meter=campusMeter(container,this.renderer);
      }).catch(()=>{ /* The optional panel must never prevent play. */ });
    }

    // Context loss handlers for mobile stability
    const dom = this.renderer.domElement;
    // A mobile browser can suspend requestAnimationFrame while away.
    // The first new frame must not replay the time spent in another app.
    document.addEventListener("visibilitychange",()=>{
      this.lastTime=performance.now();
      this.renderBudget.resetSamples();
    },{signal:this.cameraEvents.signal});
    dom.addEventListener("webglcontextlost", (e) => {
      if(this.destroyed)return;
      e.preventDefault();
      this.isContextLost = true;this.meter?.pause();
      if (this.animFrameId!==null) {
        cancelAnimationFrame(this.animFrameId);
        this.animFrameId = null;
      }
    },{signal:this.cameraEvents.signal});
    dom.addEventListener("webglcontextrestored", () => {
      if(this.destroyed)return;
      this.isContextLost = false;
      this.lastTime=performance.now();
      this.environmentBuilt = false;
      this.terrainKey=null;this.invalidate();this.renderBudget.resetSamples();
      this.lightRig?.configure(this.renderer,this.renderBudget.tier,true);
      this.lightRig?.invalidate();
      if (this.currentGame) {
        this.rebuildScene();
      }
      if(this.animFrameId===null)this.renderLoop();
    },{signal:this.cameraEvents.signal});

    // 4. Lighting
    this.lightRig=createCampusLighting(this.scene);
    this.lightRig.configure(this.renderer,this.renderBudget.tier);
    this.contactShadows=new ContactShadows(this.scene,{base:true,opacity:.55,color:"#25374B"});
    this.staffContactShadows=new ContactShadows(this.scene,{name:"aurelia-staff-contact-shadows",shoes:true,opacity:.72,falloff:1.3,color:"#243148"});

    // 5. Add Groups to Scene (Environment first as background foundation)
    this.scene.add(this.environmentGroup);
    this.scene.add(this.groundGroup);
    this.scene.add(this.corridorsGroup);
    this.scene.add(this.buildingsGroup);
    this.scene.add(this.propsGroup);
    // The logical rigs drive both renderers. They are never a third visible cast.
    this.scene.add(this.staffBatchGroup,this.staffGlbGroup,this.staffMarkerGroup);
    this.scene.add(this.effectsGroup);
    this.scene.add(this.phantomGroup);
    this.scene.add(this.activityEffects,this.lineRouteGroup,this.networkGroup);
    this.scene.add(this.selectionGroup,this.buildPreviewGroup,this.resizeGroup,this.constructionGroup,this.equipmentPreviewGroup,this.equipmentMoveGroup,this.decorMoveGroup,this.equipmentMotionGroup,this.guideSiteGroup);

    // 6. Listeners (with touch pinch support)
    this.setupEventListeners();

    // Load skinned Blender GLB characters asynchronously; StaffBatch renders immediately as fallback.
    void this.staffGlb.load().then((ok)=>{
      if(ok&&!this.destroyed){
        this.staffBatchGroup.visible=false;
        this.staffGlbGroup.visible=true;
        this.staffEvidenceDirty=true;
        this.invalidate();
      }
    });

    // 7. Start Render Loop
    this.renderLoop = this.renderLoop.bind(this);
    this.renderLoop();
  }

  private updateCameraPosition() {
    // Orthographic dolly: leave room for the foreground shore even when the
    // target is panned to the opposite corner. No change to world/screen scale.
    this.camera.position.copy(this.camTarget).addScaledVector(this.camOffset,this.cameraDolly);
    this.camera.lookAt(this.camTarget);
    this.camera.updateMatrixWorld(true);
    this.invalidate();
  }

  private cameraDolly=3;
  private maxZoom(){
    // Allow both coastlines to fit in portrait, including classic 20×16 saves.
    return Math.max(CAMERA_MAX_ZOOM,fitCameraSpan(this.cols*TILE_SIZE+48,this.rows*TILE_SIZE+48,5,(this.container.clientWidth||800)/(this.container.clientHeight||600),Math.PI/4,1.3,1000));
  }
  private setZoomSpan(span:number){
    this.currentZoom=Math.max(CAMERA_MIN_ZOOM,Math.min(this.maxZoom(),span));
    const depth=lakeCameraDepth(this.currentZoom);
    this.camera.far=depth.far;
    if(depth.dolly!==this.cameraDolly){this.cameraDolly=depth.dolly;this.updateCameraPosition();}
    const aspect=(this.container.clientWidth||800)/(this.container.clientHeight||600);
    this.camera.left=-this.currentZoom*aspect/2;this.camera.right=-this.camera.left;
    this.camera.top=this.currentZoom/2;this.camera.bottom=-this.camera.top;
    this.camera.updateProjectionMatrix();this.invalidate();
  }
  private setFocus(room:string|null,staff:string|null){
    const changed=this.focusedRoomId!==room||this.focusedStaffId!==staff;
    this.focusedRoomId=room;this.focusedStaffId=staff;
    this.focusRect=null;this.trackedPosition=null;
    this.panorama=null;this.draftFramed=false;
    if(changed)this.options.onCameraFocusChange?.(staff?"staff":room?"room":null);
  }
  private stopCameraMotion(){
    this.cameraMotion=null;this.panVelocity={x:0,z:0};
    this.setFocus(null,null);
  }
  private editingMap(){
    return !!(this.buildDraft||this.resizeDraft||this.movingRoomId||this.bulldozerMode||
      this.equipmentMoveDraft||this.decorMoveDraft||this.equipmentPreviewKey);
  }
  private frameSubject(angle:number,subject:CameraSubject){
    const {target,span}=composeView(subject,angle);
    this.focusRect=subject.rect;
    this.beginCameraMotion(angle,new THREE.Vector3(target.x,target.y,target.z),span,subject);
  }
  public setZoom(factor:number,screenX?:number,screenY?:number){
    if(this.activePointers.size||!Number.isFinite(factor)||factor<=0||factor===1)return;
    // Centre free zoom on the map. With an editor or inspector, anchor inside the visible part.
    if(screenX===undefined||screenY===undefined){
      if(!this.editingMap()&&!this.selectedStaffId&&!this.selectedRoomId){
        this.stopCameraMotion();
        this.setZoomSpan(this.currentZoom*factor);
        return;
      }
      const view=this.visibleRoomRect(),box=this.renderer.domElement.getBoundingClientRect();
      screenX=box.left+box.width*(view.left+view.right)/2;
      screenY=box.top+box.height*(view.top+view.bottom)/2;
    }
    this.stopCameraMotion();
    const before=this.getGroundIntersection(screenX,screenY);
    this.setZoomSpan(this.currentZoom*factor);
    if(before){
      const after=this.getGroundIntersection(screenX,screenY);
      if(after){const shift=anchoredPan(before,after);this.camTarget.x+=shift.x;this.camTarget.z+=shift.z;this.clampCameraTarget();this.updateCameraPosition();}
    }
  }
  private beginCameraMotion(angle:number,target:THREE.Vector3,span:number,subject?:CameraSubject){
    this.panVelocity={x:0,z:0};
    // The last frozen set of screen targets no longer represents this view.
    if(this.equipmentMoveDraft)delete this.renderer.domElement.dataset.equipmentMoveTargets;
    this.cameraMotion={start:performance.now(),fromAngle:this.cameraAngle,toAngle:angle,fromTarget:this.camTarget.clone(),toTarget:target.clone(),fromZoom:this.currentZoom,toZoom:span,subject};
    this.invalidate();
    if(this.reduceCamera.matches)this.advanceCameraMotion(performance.now()+CAMERA_MOTION_MS);
  }
  private advanceCameraMotion(now:number){
    const m=this.cameraMotion;if(!m)return;
    const t=Math.min(1,(now-m.start)/CAMERA_MOTION_MS),u=easeCamera(t);
    this.cameraAngle=THREE.MathUtils.lerp(m.fromAngle,m.toAngle,u);
    const offset=cameraOffset(this.cameraAngle);this.camOffset.set(offset.x,offset.y,offset.z);
    if(m.subject&&m.fromAngle!==m.toAngle){
      const {target,span}=orbitFrame(m.subject,m.fromAngle,this.cameraAngle,m.fromTarget,m.fromZoom,u);
      this.camTarget.set(target.x,target.y,target.z);
      this.setZoomSpan(span);
    }else{
      this.camTarget.copy(m.fromTarget).lerp(m.toTarget,u);
      this.setZoomSpan(THREE.MathUtils.lerp(m.fromZoom,m.toZoom,u));
    }
    this.clampCameraTarget();this.updateCameraPosition();
    if(t>=1){this.cameraMotion=null;this.cameraAngle=Math.atan2(this.camOffset.x,this.camOffset.z);}
  }

  /** Park the same scene between workspaces. Hidden wall time must never advance a pose. */
  public setVisible(visible:boolean){
    if(this.visible===visible)return;
    this.visible=visible;this.meter?.pause();
    this.stopCameraMotion();
    this.clearGesture();
    this.renderBudget.resetSamples();this.wasContinuous=false;
    this.lastTime=performance.now();
    this.renderer.domElement.dataset.suspended=String(!visible);
    if(!visible){
      if(this.animFrameId!==null)cancelAnimationFrame(this.animFrameId);
      this.animFrameId=null;
      return;
    }
    this.resize();
    this.invalidate();
    if(!this.isContextLost&&!this.destroyed&&this.animFrameId===null){
      this.animFrameId=requestAnimationFrame(this.renderLoop);
    }
  }
  public setPlayback(playing:boolean,speed:1|2|4){
    const changed=this.staffSpeed!==speed;
    this.staffSpeed=speed;
    const rate=playing?Math.min(speed,2):0;
    if(rate!==this.playbackRate){this.playbackRate=rate;this.invalidate();}
    // Leaving an instrument or a seat takes wall time. If speed changes
    // mid-release, recompute its remaining cost in the new walking clock.
    if(changed&&this.currentGame&&this.staffAgents.some(a=>(a.withdraw||a.assignedSeat)&&a.traffic))this.planTraffic(this.currentGame);
  }

  public setOptions(options: Partial<ThreeCampusOptions>) {
    this.options = { ...this.options, ...options };
  }

  public rotateView(direction:1|-1){
    if(this.activePointers.size)return;
    const m=this.cameraMotion,angle=(m?.toAngle??this.cameraAngle)-direction*Math.PI/2;
    if(this.buildDraft||this.resizeDraft){this.frameDraft(angle);return;}
    if(this.panorama){this.framePanorama(this.panorama,angle);return;}
    if(this.focusedRoomId&&this.frameFocusedRoom(angle))return;
    if(this.focusedStaffId&&this.frameFocusedStaff(angle))return;
    this.beginCameraMotion(angle,m?.toTarget??this.camTarget,m?.toZoom??this.currentZoom);
  }

  public setMovingRoom(roomId: string | null) {
    if(roomId&&roomId!==this.movingRoomId)this.stopCameraMotion();
    if(roomId!==this.movingRoomId)this.invalidate();
    this.movingRoomId = roomId;
    if (!roomId) {
      this.clearGroup(this.phantomGroup);
    }
  }

  public setBulldozerMode(enabled: boolean) {
    if(enabled&&!this.bulldozerMode)this.stopCameraMotion();
    this.bulldozerMode = enabled;
    if (!enabled) {
      this.clearGroup(this.phantomGroup);
    }
  }

  public setOverlayMode(mode: "normal" | "power" | "quality" | "staff") {
    if(this.overlayMode===mode)return;
    this.overlayMode = mode;
    this.rebuildScene();
  }

  public resetView(){
    if(this.activePointers.size)return;
    this.framePanorama("campus",this.cameraAngle);
  }
  public overviewLand(){
    if(this.activePointers.size)return;
    this.framePanorama("land",this.cameraAngle);
  }
  private framePanorama(mode:"campus"|"land",angle:number){
    const game=this.currentGame;if(!game)return;
    this.setFocus(null,null);
    this.panorama=mode;
    const aspect=(this.container.clientWidth||800)/(this.container.clientHeight||600);
    if(mode==="land"){
      const extra=aspect<1.38?56:40;
      const span=fitCameraSpan(this.cols*TILE_SIZE+extra,this.rows*TILE_SIZE+extra,5,aspect,angle,1.09,this.maxZoom());
      this.beginCameraMotion(angle,new THREE.Vector3(),span);return;
    }
    const rooms=game.rooms;
    if(!rooms.length){this.beginCameraMotion(angle,new THREE.Vector3(),26);return;}
    const minC=Math.min(...rooms.map(r=>r.c)),maxC=Math.max(...rooms.map(r=>r.c+r.w));
    const minR=Math.min(...rooms.map(r=>r.r)),maxR=Math.max(...rooms.map(r=>r.r+r.h));
    const span=fitCameraSpan((maxC-minC)*TILE_SIZE+5,(maxR-minR)*TILE_SIZE+5,3,aspect,angle,1.28,this.maxZoom());
    this.beginCameraMotion(angle,new THREE.Vector3(((minC+maxC)/2-this.cols/2)*TILE_SIZE,.5,((minR+maxR)/2-this.rows/2)*TILE_SIZE),Math.max(20,span));
  }
  public setMapRoute(route:LineRoute|StaffTrace|null){
    if(!this.lineRoute&&!this.staffTrace&&!route)return;
    const canvas=this.renderer.domElement,wasStaff=!!this.staffTrace;
    const trace=route&&"id" in route?route:null;
    const line=route&&"otherId" in route?route:null;
    const sameRoute=!!(trace&&trace.id===this.staffTrace?.id||line&&line.otherId===this.lineRoute?.otherId&&line.kind===this.lineRoute.kind);
    const key=route?JSON.stringify([route.kind,trace?.id??line?.otherId,route.cells]):"";
    if(key===(canvas.dataset.lineRoute??canvas.dataset.staffRoute))return;
    this.clearGroup(this.lineRouteGroup);
    this.lineRoute=line;this.staffTrace=trace;
    delete canvas.dataset.staffRoute;delete canvas.dataset.lineRoute;
    if(route){
      this.lineRouteGroup.add(lineRouteMarkers(route,this.cols,this.rows));
      if(trace)canvas.dataset.staffRoute=key;
      else canvas.dataset.lineRoute=key;
    }
    if(this.currentGame)this.updateNetworkSignals(this.currentGame);
    // A route refresh or its completion cannot reclaim a manually interrupted view.
    if(!this.editingMap()&&!this.activePointers.size&&this.visible){
      if(route&&!sameRoute||this.focusedStaffId||this.focusedRoomId){
        if(trace||(!line&&wasStaff&&this.selectedStaffId))this.focusSelectedStaff();
        else this.focusSelectedRoom();
      }
    }
    this.invalidate();
  }

  private framePath(cells:StaffTrace["cells"],angle:number,rect:CameraRect,aspect:number){
    if(!cells.length)return false;
    const cols=cells.map(p=>p.c),rows=cells.map(p=>p.r);
    const padding=this.staffTrace?.id ? .05 : .45;
    const c=Math.min(...cols)-padding,r=Math.min(...rows)-padding;
    const w=Math.max(...cols)+1+padding-c,h=Math.max(...rows)+1+padding-r;
    const center={x:(c+w/2-this.cols/2)*TILE_SIZE,y:.35,z:(r+h/2-this.rows/2)*TILE_SIZE};
    this.frameSubject(angle,{width:w*TILE_SIZE,depth:h*TILE_SIZE,height:1,aspect,rect,center,margin:1.16,limit:this.maxZoom()});
    return true;
  }

  private visibleRoomRect():CameraRect{
    const box=this.container.getBoundingClientRect();
    const stage=this.container.closest('[data-testid="game-stage"]');
    const normalized=(r:DOMRect)=>({left:(r.left-box.left)/Math.max(1,box.width),right:(r.right-box.left)/Math.max(1,box.width),top:(r.top-box.top)/Math.max(1,box.height),bottom:(r.bottom-box.top)/Math.max(1,box.height)});
    const toolbar=stage?.querySelector('[data-testid="campus-tools"]')?.getBoundingClientRect();
    const routeCard=stage?.querySelector('[data-testid="line-routes"]')?.getBoundingClientRect();
    const inspector=stage?.querySelector('[data-testid="campus-inspector"]')?.getBoundingClientRect();
    // Opening the transient phone controls must not move the subject underneath them.
    const toggle=stage?.querySelector('[data-testid="camera-toggle"]')?.getBoundingClientRect();
    const controls=toggle?.width?toggle:stage?.querySelector('[data-testid="campus-camera-controls"]')?.getBoundingClientRect();
    let view:CameraRect={left:.035,right:.965,top:Math.min(.32,Math.max(.05,toolbar?normalized(toolbar).bottom+.025:.05)),bottom:.965};
    if(routeCard)view=roomSafeRect(view,normalized(routeCard));
    if(inspector&&inspector.width>0&&inspector.height>0)view=roomSafeRect(view,normalized(inspector));
    if(controls&&controls.width>0&&controls.height>0)view=roomSafeRect(view,normalized(controls));
    return view.right-view.left>=.08&&view.bottom-view.top>=.08?view:{left:.04,right:.96,top:.12,bottom:.90};
  }
  private frameFocusedRoom(angle:number){
    const room=this.currentGame?.rooms.find(r=>r.id===this.focusedRoomId);
    if(!room)return false;
    const aspect=(this.container.clientWidth||800)/(this.container.clientHeight||600);
    const rect=this.visibleRoomRect();this.focusRect=rect;
    const height=3.1;
    if(this.lineRoute&&!this.editingMap())return this.framePath(this.lineRoute.cells,angle,rect,aspect);
    const {c,r,w,h}=room;
    const center={x:(c+w/2-this.cols/2)*TILE_SIZE,y:height/2,z:(r+h/2-this.rows/2)*TILE_SIZE};
    this.frameSubject(angle,{width:w*TILE_SIZE,depth:h*TILE_SIZE,height,aspect,rect,center,margin:1.16,limit:this.maxZoom()});
    return true;
  }
  public focusSelectedRoom(){
    if(this.activePointers.size)return;
    if(this.buildDraft||this.resizeDraft){this.frameDraft();return;}
    if(!this.selectedRoomId)return;
    this.setFocus(this.selectedRoomId,null);
    if(!this.frameFocusedRoom(this.cameraMotion?.toAngle??this.cameraAngle))this.stopCameraMotion();
  }
  public refreshFocusLayout(){
    if(this.activePointers.size||(!this.focusedRoomId&&!this.focusedStaffId&&!this.draftFramed))return;
    const rect=this.visibleRoomRect(),old=this.focusRect;
    if(!old||Math.max(Math.abs(rect.left-old.left),Math.abs(rect.right-old.right),Math.abs(rect.top-old.top),Math.abs(rect.bottom-old.bottom))>.012){
      const angle=this.cameraMotion?.toAngle??this.cameraAngle;
      if(this.draftFramed)this.frameDraft(angle);
      else if(this.focusedRoomId)this.frameFocusedRoom(angle);
      else this.frameFocusedStaff(angle);
    }
  }

  private centerOnCampus(game: Game) {
    let sumX = 0;
    let sumZ = 0;
    let count = 0;
    for (const r of game.rooms) {
      sumX += (r.c + r.w / 2 - this.cols / 2) * TILE_SIZE;
      sumZ += (r.r + r.h / 2 - this.rows / 2) * TILE_SIZE;
      count += 1;
    }
    if (count > 0) {
      this.camTarget.set(sumX / count, 0, sumZ / count);
    } else {
      this.camTarget.set(0, 0, 0);
    }
    this.updateCameraPosition();
  }

  private getGroundIntersection(screenX: number, screenY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const ndcX = ((screenX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((screenY - rect.top) / rect.height) * 2 + 1;

    this.mouse.set(ndcX, ndcY);
    // Ground-plane rays for a pan, pinch or draft need no skeleton traversal.
    this.camera.updateMatrixWorld(true);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const target = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, target);
  }

  private clampCameraTarget() {
    const hx=this.cols*TILE_SIZE/2,hz=this.rows*TILE_SIZE/2;
    // Keep landmarks within reach without allowing a pan into empty water.
    this.camTarget.x = Math.max(-hx-27,Math.min(hx+28,this.camTarget.x));
    const south=Math.max(45,hz+12,Math.min(hz+30,-this.camTarget.x+2));
    const north=Math.max(45,hz+16,Math.min(hz+25,this.camTarget.x+2));
    this.camTarget.z = Math.max(-north,Math.min(south,this.camTarget.z));
  }

  private clearGesture(){
    const el=this.renderer.domElement;
    const ids=[...this.activePointers.keys()];
    this.activePointers.clear();this.isDragging=false;this.panStarted=false;
    this.equipmentMovePointer=null;this.decorMovePointer=null;this.resizeDrag=null;this.buildDrag=null;
    this.gestureWasPinch=false;this.pinch=null;this.lastGroundPos=null;
    this.panVelocity={x:0,z:0};
    for(const id of ids)if(el.hasPointerCapture(id))el.releasePointerCapture(id);
  }

  private rebasePinch(){
    const [a,b]=this.activePointers.values();
    this.pinch=null;
    if(!a||!b)return;
    const pair=pinchPair(a,b);
    const anchor=this.getGroundIntersection(pair.x,pair.y);
    if(anchor)this.pinch={anchor,span:this.currentZoom,distance:pair.distance};
  }

  private setupEventListeners() {
    const el = this.renderer.domElement;
    el.style.touchAction = "none";
    // The map already handles the gesture on pointerup. A synthetic mouse
    // click on touchend can otherwise land on a newly opened sheet.
    el.addEventListener("touchend",event=>{
      if(event.cancelable)event.preventDefault();
    },{passive:false,signal:this.cameraEvents.signal});
    el.style.userSelect = "none";

    const signal=this.cameraEvents.signal;
    this.reduceCamera.addEventListener("change",()=>{
      if(!this.reduceCamera.matches)return;
      this.panVelocity={x:0,z:0};
      this.advanceCameraMotion(performance.now()+CAMERA_MOTION_MS);
    },{signal});
    window.addEventListener("blur",()=>this.clearGesture(),{signal});
    el.addEventListener("pointerdown", (e) => {
      if(e.button!==0||this.activePointers.has(e.pointerId))return;
      try {
        el.setPointerCapture(e.pointerId);
      } catch { /* A cancelled touch may already have lost its pointer. */ }

      if (!this.activePointers.size){this.gestureWasPinch=false;this.panStarted=false;}
      this.pointerDownPos={x:e.clientX,y:e.clientY};
      this.stopCameraMotion();
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.invalidate();

      if (this.activePointers.size >= 2) {
        // Two-finger pinch-to-zoom & pan always wins, even during move/place/resize.
        // Cancel only the active pointer drag — never discard the placement draft itself.
        this.gestureWasPinch = true;
        this.isDragging = false;
        this.equipmentMovePointer = null;
        this.decorMovePointer = null;
        this.resizeDrag = null;
        this.buildDrag = null;
        if(this.activePointers.size===2)this.rebasePinch();
        return;
      }

      if (this.activePointers.size === 1 && !this.gestureWasPinch && e.button === 0) {
        if (this.buildDraft && this.startBuildDrag(e))return;
        if (this.resizeDraft && this.startResizeDrag(e)) return;
        if (this.equipmentMoveDraft) {
          this.equipmentMovePointer = e.pointerId;
          return;
        }
        if (this.decorMoveDraft) {
          this.decorMovePointer = e.pointerId;
          return;
        }
      }

      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.lastGroundPos = this.getGroundIntersection(e.clientX, e.clientY);
        this.lastMoveTime = performance.now();
      }
    },{signal:this.cameraEvents.signal});

    window.addEventListener("pointermove", (e) => {
      if(!this.activePointers.has(e.pointerId)){
        if(!this.activePointers.size&&e.pointerType==="mouse"&&this.movingRoomId&&this.currentGame)this.updatePhantomRoomPreview(e);
        return;
      }
      this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.activePointers.size>=2){
        const [a,b]=this.activePointers.values(),start=this.pinch;
        if(!a||!b||!start){this.rebasePinch();return;}
        const pair=pinchPair(a,b);
        const span=pinchSpan(start.span,start.distance,pair.distance);
        if(start.distance>5&&pair.distance>5)this.setZoomSpan(span);
        const ground=this.getGroundIntersection(pair.x,pair.y);
        if(!ground)return;
        const shift=anchoredPan(start.anchor,ground);
        const x=this.camTarget.x+shift.x,z=this.camTarget.z+shift.z;
        this.camTarget.x=x;this.camTarget.z=z;
        this.clampCameraTarget();this.updateCameraPosition();
        // Reversing direction at a map edge or zoom limit must respond immediately.
        if(this.camTarget.x!==x||this.camTarget.z!==z||this.currentZoom!==span||start.distance<=5||pair.distance<=5)this.rebasePinch();
        return;
      }

      if(!this.panStarted){
        const travel=Math.hypot(e.clientX-this.pointerDownPos.x,e.clientY-this.pointerDownPos.y);
        if(travel<(e.pointerType==="touch"?8:4))return;
        this.panStarted=true;
      }
      if(this.buildDrag){
        if(this.buildDrag.pointer===e.pointerId&&!this.gestureWasPinch)this.updateBuildDrag(e);
        return;
      }
      if (this.resizeDrag) {
        if (this.resizeDrag.pointer === e.pointerId && !this.gestureWasPinch) this.updateResizeDrag(e);
        return;
      }
      if (this.equipmentMovePointer !== null) {
        if (this.equipmentMovePointer === e.pointerId && !this.gestureWasPinch && this.equipmentMoveDraft) this.updateEquipmentMovePoint(e);
        return;
      }
      if (this.decorMovePointer !== null) {
        if (this.decorMovePointer === e.pointerId && !this.gestureWasPinch && this.decorMoveDraft) this.updateDecorMovePoint(e);
        return;
      }

      // 2. Room movement phantom preview
      if (this.movingRoomId && this.currentGame) {
        this.updatePhantomRoomPreview(e);
      }

      // 3. Single-finger / Mouse 1:1 Pixel-Perfect Ground-Locked Panning
      if (!this.isDragging) return;

      const now = performance.now();
      const dt = Math.max(0.001, (now - this.lastMoveTime) / 1000);
      this.lastMoveTime = now;

      const currentGround = this.getGroundIntersection(e.clientX, e.clientY);
      if (currentGround && this.lastGroundPos) {
        const deltaX = this.lastGroundPos.x - currentGround.x;
        const deltaZ = this.lastGroundPos.z - currentGround.z;

        const {x,z}=this.camTarget;
        this.camTarget.x += deltaX;
        this.camTarget.z += deltaZ;
        this.clampCameraTarget();
        this.updateCameraPosition();

        // Calculate velocity for smooth fling momentum
        const vx = (this.camTarget.x-x)/dt;
        const vz = (this.camTarget.z-z)/dt;
        this.panVelocity = {
          x: this.panVelocity.x * 0.35 + vx * 0.65,
          z: this.panVelocity.z * 0.35 + vz * 0.65,
        };

        // Re-read ground position after moving camera so subsequent movement remains locked
        const newGround = this.getGroundIntersection(e.clientX, e.clientY);
        if (newGround) {
          this.lastGroundPos.copy(newGround);
        }
      } else if (currentGround) {
        this.lastGroundPos = currentGround.clone();
      }
    },{signal:this.cameraEvents.signal});

    const onPointerEnd = (e: PointerEvent) => {
      if(!this.activePointers.has(e.pointerId))return;
      const cancelled=e.type!=="pointerup";
      if (cancelled) this.gestureWasPinch = true;
      const inPlacement=this.editingMap();

      if(this.buildDrag?.pointer===e.pointerId){
        if(cancelled)this.options.onBuildTarget?.(this.buildDrag.origin);
        else if(!this.gestureWasPinch)this.updateBuildDrag(e);
        this.buildDrag=null;
      }else if (this.resizeDrag?.pointer === e.pointerId) {
        const drag = this.resizeDrag;
        if (cancelled || this.gestureWasPinch) this.options.onResizeTarget?.(drag.target);
        else this.updateResizeDrag(e);
        this.resizeDrag = null;
      } else if (this.equipmentMovePointer === e.pointerId) {
        if (!cancelled && !this.gestureWasPinch && this.equipmentMoveDraft) this.updateEquipmentMovePoint(e);
        this.equipmentMovePointer = null;
      } else if (this.decorMovePointer === e.pointerId) {
        if (!cancelled && !this.gestureWasPinch && this.decorMoveDraft) this.updateDecorMovePoint(e);
        this.decorMovePointer = null;
      }

      this.activePointers.delete(e.pointerId);
      if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);
      if(this.activePointers.size>=2){this.rebasePinch();return;}
      this.pinch=null;
      if (this.activePointers.size === 1) {
        if (inPlacement) {
          // Wait until all fingers lift after a pinch before resuming item placement.
          this.isDragging = false;
          return;
        }
        // Seamlessly continue 1-finger drag when lifting one finger from pinch
        const remaining = Array.from(this.activePointers.values())[0]!;
        this.lastGroundPos = this.getGroundIntersection(remaining.x, remaining.y);
        this.pointerDownPos = { x: remaining.x, y: remaining.y };
        this.isDragging = true;
        this.panStarted=true;
        this.lastMoveTime = performance.now();
        return;
      }

      if (this.activePointers.size === 0) {
        if (this.isDragging) {
          this.isDragging = false;
          const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
          // High-DPI touch devices have fingertip jitter; allow 16px tap threshold vs 7px on mouse
          const isTouch = e.pointerType === "touch";
          const tapThreshold = isTouch ? 16 : 7;

          if (cancelled || this.gestureWasPinch) {
            this.panVelocity = { x: 0, z: 0 };
          } else if (!this.panStarted&&dist < tapThreshold) {
            this.panVelocity = { x: 0, z: 0 };
            if (!this.resizeDraft) this.handleClick(e);
          } else {
            this.panVelocity=releaseVelocity(this.panVelocity.x,this.panVelocity.z,performance.now()-this.lastMoveTime,
              this.currentZoom,this.reduceCamera.matches||inPlacement);
          }
        }
        this.gestureWasPinch = false;
      }
    };

    el.addEventListener("lostpointercapture",onPointerEnd,{signal});
    el.addEventListener("pointerup", onPointerEnd,{signal:this.cameraEvents.signal});
    el.addEventListener("pointercancel", onPointerEnd,{signal:this.cameraEvents.signal});
    window.addEventListener("pointerup", onPointerEnd,{signal:this.cameraEvents.signal});
    window.addEventListener("pointercancel", onPointerEnd,{signal:this.cameraEvents.signal});

    el.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor=wheelFactor(e.deltaY,e.deltaMode,el.clientHeight);
        this.setZoom(factor,e.clientX,e.clientY);
      },
      { passive: false,signal:this.cameraEvents.signal }
    );

    window.addEventListener("resize", () => {
      this.resize();
    },{signal:this.cameraEvents.signal});
  }

  private updatePhantomRoomPreview(e: MouseEvent) {
    if (!this.movingRoomId || !this.currentGame) return;
    const game = this.currentGame;
    const room = game.rooms.find((r) => r.id === this.movingRoomId);
    if (!room) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.groundGroup.children, true);

    if (intersects.length > 0) {
      const cell=tileAt(intersects[0]!);
      if (cell) {
        const {c,r}=cell;
        const err = canMoveRoom(game, this.movingRoomId, c, r);

        this.clearGroup(this.phantomGroup);

        const roomW = room.w * TILE_SIZE;
        const roomD = room.h * TILE_SIZE;
        const posX = (c + room.w / 2 - this.cols / 2) * TILE_SIZE;
        const posZ = (r + room.h / 2 - this.rows / 2) * TILE_SIZE;

        const phantomGeo = new THREE.BoxGeometry(roomW * 0.98, 0.8, roomD * 0.98);
        const phantomMat = new THREE.MeshBasicMaterial({
          color: err ? 0xef4444 : 0x10b981,
          transparent: true,
          opacity: 0.55,
          wireframe: false,
        });

        const phantom = new THREE.Mesh(phantomGeo, phantomMat);
        phantom.position.set(posX, 0.45, posZ);
        this.phantomGroup.add(phantom);

        const wire = new THREE.BoxHelper(phantom, err ? 0xff0000 : 0x00ff88);
        this.phantomGroup.add(wire);
      }
    }
  }

  public resize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    const previous=this.viewport;
    const changed=previous.width!==width||previous.height!==height;
    const flipped=previous.width>0&&(previous.width<previous.height)!==(width<height);
    this.viewport={width,height};
    if(changed)this.clearGesture();
    this.setZoomSpan(this.currentZoom);
    this.applyPixelRatio(width,height);
    this.renderer.setSize(width, height);
    this.invalidate();
    if(!changed)return;
    const angle=this.cameraMotion?.toAngle??this.cameraAngle;
    if((this.buildDraft||this.resizeDraft)&&(flipped||this.draftFramed))this.frameDraft(angle);
    else if(flipped&&(this.equipmentMoveDraft||this.decorMoveDraft))this.focusSelectedRoom();
    else if(this.focusedRoomId)this.frameFocusedRoom(angle);
    else if(this.focusedStaffId)this.frameFocusedStaff(angle);
    else if(this.panorama)this.framePanorama(this.panorama,angle);
  }

  private applyPixelRatio(width=this.container.clientWidth,height=this.container.clientHeight){
    if(!width||!height)return;
    this.lightRig?.configure(this.renderer,this.renderBudget.tier);
    for(const material of this.reliefFloors){
      const heightMap=this.renderBudget.tier==="low"?null:material.map;
      if(material.bumpMap===heightMap)continue;
      material.bumpMap=heightMap;
      material.needsUpdate=true;
      this.invalidate();
    }
    const ratio=renderPixelRatio(width,height,window.devicePixelRatio,this.renderBudget.tier);
    if(Math.abs(this.renderer.getPixelRatio()-ratio)>.005){this.renderer.setPixelRatio(ratio);this.invalidate();}
  }

  private handleClick(e: MouseEvent) {
    // During construction the ground grid owns the tap, even under furniture or existing rooms.
    if(this.buildDraft){
      const point=this.getGroundIntersection(e.clientX,e.clientY);
      if(point){
        const c=Math.floor(point.x/TILE_SIZE+this.cols/2),r=Math.floor(point.z/TILE_SIZE+this.rows/2);
        if(c>=0&&r>=0&&c<this.cols&&r<this.rows)this.options.onSelectTile({c,r});
      }
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.camera.updateMatrixWorld(true);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.interactiveMeshes, true);

    const surface=intersects.find(hit=>visibleRoomHit(hit.object)!==null);
    const topHit=surface&&visibleRoomHit(surface.object);
    if(!this.movingRoomId&&!this.bulldozerMode&&!this.buildPreviewGroup.children.length&&!this.equipmentPreviewGroup.children.length&&this.options.onSelectStaff){
      // Only a staff pick needs world transforms for the animated rigs.
      this.staffBatchGroup.updateWorldMatrix(true,true);
      this.staffGlbGroup.updateWorldMatrix(true,true);
      const maxPickDist=surface?.distance??Infinity;
      const glbPick=this.staffGlb.isReady()?this.staffGlb.pick(this.raycaster,maxPickDist):null;
      const id=glbPick??this.staffBatch.pick(this.raycaster,maxPickDist);
      this.renderer.domElement.dataset.lastStaffPick=JSON.stringify({direct:id,unoccluded:this.staffGlb.isReady()?this.staffGlb.pick(this.raycaster)??this.staffBatch.pick(this.raycaster):this.staffBatch.pick(this.raycaster),occluder:surface?.object.name??null,occluderRoom:surface?visibleRoomHit(surface.object)?.userData.roomId??null:null,distance:surface?.distance??null,mouse:{x:this.mouse.x,y:this.mouse.y}});
      if(id){this.options.onSelectStaff(id);return;}
      // Probe actual articulated marker/head/chest positions, including seated
      // characters; a fixed standing-height point can be hidden by equipment.
      const probe=new THREE.Raycaster(),ndc=new THREE.Vector3();
      const near=this.staffAgents.flatMap(a=>[this.staffGlb.markerPosition(a.id)??a.rig.marker.getWorldPosition(new THREE.Vector3()),a.rig.head.getWorldPosition(new THREE.Vector3()),a.rig.body.localToWorld(new THREE.Vector3(0,.68,0))].map(point=>{
        ndc.copy(point).project(this.camera);
        return {id:a.id,x:ndc.x,y:ndc.y,z:ndc.z,d:Math.hypot((ndc.x-this.mouse.x)*rect.width/2,(ndc.y-this.mouse.y)*rect.height/2)};
      })).filter(p=>p.d<=12&&Math.abs(p.z)<=1).sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id));
      for(const p of near){
        probe.setFromCamera(new THREE.Vector2(p.x,p.y),this.camera);
        const obstacle=probe.intersectObjects(this.interactiveMeshes,true).find(hit=>visibleRoomHit(hit.object)!==null);
        const probeMax=obstacle?.distance??Infinity;
        const hitId=(this.staffGlb.isReady()?this.staffGlb.pick(probe,probeMax):null)??this.staffBatch.pick(probe,probeMax);
        if(hitId===p.id){this.renderer.domElement.dataset.lastStaffPick=JSON.stringify({tolerance:p.id});this.options.onSelectStaff(p.id);return;}
      }
    }
    // A landmark shortcut on the wide view. Never compete with a lot, a
    // person, or an active editing tool. No decorative mesh is a pick target.
    if(!topHit && this.avenue && this.currentZoom>35 && !this.movingRoomId &&
       !this.bulldozerMode && !this.equipmentMoveDraft && !this.decorMoveDraft && !this.resizeDraft){
      const point=this.getGroundIntersection(e.clientX,e.clientY);
      if(point && this.currentZoom>=65 && !this.equipmentPreviewGroup.children.length){
        const view=shoreView(this.cols*TILE_SIZE,this.rows*TILE_SIZE,point.x,point.z,rect.width/rect.height,this.cameraAngle);
        if(view){
          this.stopCameraMotion();
          this.beginCameraMotion(this.cameraAngle,new THREE.Vector3(view.x,view.y,view.z),view.span);
          return;
        }
      }
      const z=this.avenue.roadZ;
      if(point && point.x>=-11 && point.x<=3.5 && point.z>=z-4.2 && point.z<=z+4.4){
        this.stopCameraMotion();
        const span=fitCameraSpan(19,9,2.4,rect.width/rect.height,this.cameraAngle,1.05);
        this.beginCameraMotion(this.cameraAngle,new THREE.Vector3(-1.85,.6,z-.45),span);
        return;
      }
    }
    if(topHit&&surface){
      const cell=tileAt(surface);
      if(topHit instanceof CampusTiles&&!cell)return;
      const data=cell?{...topHit.userData,...cell}:topHit.userData;
      // Respect the first visible surface: a wall must not select a slot behind it.
      if(!this.movingRoomId&&!this.bulldozerMode&&!this.buildPreviewGroup.children.length){
        for(let node:THREE.Object3D|null=surface?.object??null;node;node=node.parent){
          const slot=node.userData.emptySlot??(typeof node.userData.equipmentSlot==="number"?{roomId:data.roomId,index:node.userData.equipmentSlot}:null);
          if(slot&&this.currentGame?.rooms.find(r=>r.id===slot.roomId)?.slots[slot.index]&&this.options.onSelectSlot){this.options.onSelectSlot(slot.roomId,slot.index);return;}
          if(node===topHit)break;
        }
      }

      // React owns the move until confirmation. A dismissed quote must allow
      // another tap with the same room ID, and invalid tiles need UI feedback.
      if (this.movingRoomId && this.currentGame) {
        if (data.type === "tile") {
          this.options.onMoveRoom?.(this.movingRoomId, { c: data.c, r: data.r });
        }
        return;
      }

      // Handle Bulldozer Mode
      if (this.bulldozerMode) {
        if (data.type === "tile") {
          this.options.onDemolishTile?.({ c: data.c, r: data.r });
          return;
        } else if (data.type === "room") {
          const room = this.currentGame?.rooms.find((r) => r.id === data.roomId);
          if (room) {
            this.options.onDemolishTile?.({ c: room.c, r: room.r });
            return;
          }
        }
      }

      if (data.type === "room") {
        this.options.onSelectRoom(data.roomId);
      } else if (data.type === "tile") {
        this.options.onSelectTile({ c: data.c, r: data.r });
      } else if (data.type === "parcel") {
        this.options.onSelectParcel(data.parcelId);
      }
    }
  }

  // ==========================================
  // SYNC & BUILD 3D SCENE
  // ==========================================
  public update(game: Game, selectedRoomId: string | null, selectedCell: { c: number; r: number } | null) {
    const previous=this.currentGame;
    const isFirstLoad = !previous;
    const dimensions=campusDimensions(game);
    const layoutChanged=dimensions.cols!==this.cols||dimensions.rows!==this.rows;
    this.cols=dimensions.cols;this.rows=dimensions.rows;
    if(layoutChanged){this.environmentBuilt=false;this.terrainKey=null;}
    const gearEvent=previous?equipmentEvents(previous,game)[0]:undefined;
    const sameCompany=!layoutChanged&&!!previous&&game.week>=previous.week&&game.name===previous.name&&game.focus===previous.focus;
    const constructed=sameCompany&&previous&&game.week===previous.week&&this.selectedCell?game.rooms.find(r=>!previous.rooms.some(p=>p.id===r.id)):undefined;
    if(previous===game&&this.selectedRoomId===selectedRoomId&&this.selectedCell?.c===selectedCell?.c&&this.selectedCell?.r===selectedCell?.r)return;
    if(previous&&!sameCompany){
      this.clearGesture();this.stopCameraMotion();
      this.options.avenueSession.reset();
      this.environmentBuilt=false;
      this.finishEquipmentMotion();delete this.renderer.domElement.dataset.equipmentEvent;
      this.finishConstruction();this.setEquipmentPreview(null);delete this.renderer.domElement.dataset.constructionEvent;
      this.staffBatch.setRigs([]);this.clearGroup(this.staffGroup);this.staffAgents=[];this.visitors.length=0;this.couriers.length=0;this.idleRoutines.clear();this.idleRoutes.clear();this.breakVisitors.clear();this.socialGroups.clear();this.socialAges.clear();this.waitTargets.clear();
      this.clearGroup(this.activityEffects);this.activityMotions=[];this.eventKeys.clear();this.eventWeek=-1;this.eventCounts={transfers:0,deliveries:0,fallbacks:0};
    }
    this.currentGame = game;
    if(this.focusedRoomId&&this.focusedRoomId!==selectedRoomId)this.stopCameraMotion();
    const changedRoom=this.selectedRoomId!==selectedRoomId;
    this.selectedRoomId = selectedRoomId;
    this.selectedCell = selectedCell;
    if(previous===game){
      if(changedRoom && this.overlayMode==="normal")this.updateNetworkSignals(game);
      this.updateSelection();
      return;
    }

    if (isFirstLoad||layoutChanged) {
      this.centerOnCampus(game);
    }

    this.rebuildScene(sameCompany&&previous?.week===game.week);
    if(constructed)this.startConstruction(constructed);
    if(gearEvent)this.startEquipmentMotion(gearEvent);
    if(sameCompany&&previous&&game.week>previous.week&&game.productionReport?.week===game.week)this.playProductionEvents(game);
  }

  private publishEquipmentMotion(active:boolean){
    const m=this.equipmentMotion;if(m)this.renderer.domElement.dataset.equipmentEvent=JSON.stringify({...m.event,active,reduced:m.reduced});
  }
  private finishEquipmentMotion(){
    const m=this.equipmentMotion;if(!m)return;
    for(const part of m.parts)part.object.position.y=part.y;
    this.publishEquipmentMotion(false);this.equipmentMotion=null;
    this.clearGroup(this.equipmentMotionGroup);this.lightRig?.invalidate();this.invalidate();
  }
  private startEquipmentMotion(event:EquipmentEvent){
    this.finishEquipmentMotion();
    const room=this.currentGame?.rooms.find(r=>r.id===event.roomId),pose=room&&(event.floorPose??equipmentPose(room,event.index,this.currentGame?campusNavigation(this.currentGame).doors.get(room.id):undefined));if(!room||!pose)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const color=event.kind==="install"?0x48bca2:event.kind==="upgrade"?0xe7bf77:0x9eb5bf;
    const ring=new THREE.Mesh(new THREE.RingGeometry(.70,.80,40),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.045;
    this.equipmentMotionGroup.position.set((room.c-this.cols/2)*TILE_SIZE+pose.x,.16,(room.r-this.rows/2)*TILE_SIZE+pose.z);
    this.equipmentMotionGroup.add(ring);
    const sparks:THREE.Mesh[]=[];
    if(!reduced){
      const geo=new THREE.BoxGeometry(.07,.07,.07),mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false});
      for(let i=0;i<8;i++){const spark=new THREE.Mesh(geo,mat);spark.visible=false;this.equipmentMotionGroup.add(spark);sparks.push(spark);}
    }
    const root=this.buildingsGroup.children.find(r=>r.userData.roomId===event.roomId);
    const parts=event.kind==="install"&&!reduced?(root?.children.filter(o=>o.userData.equipmentSlot===event.index).map(object=>({object,y:object.position.y}))??[]):[];
    for(const part of parts)part.object.position.y+=.36;
    this.equipmentMotion={event,age:0,duration:reduced?.4:event.kind==="install"?.9:.7,reduced,ring,sparks,parts};
    this.publishEquipmentMotion(true);this.lightRig?.invalidate();this.invalidate();
  }
  private advanceEquipmentMotion(delta:number){
    const m=this.equipmentMotion;if(!m)return;
    m.age+=delta;const t=Math.min(1,m.age/m.duration),settle=THREE.MathUtils.smoothstep(t,0,.5);
    for(const part of m.parts)part.object.position.y=part.y+.36*(1-settle);
    const scale=m.reduced?1:m.event.kind==="remove"?1-.4*t:1+.45*t;
    m.ring.scale.setScalar(scale);m.ring.material.opacity=.95*(1-THREE.MathUtils.smoothstep(t,.4,1));
    for(let i=0;i<m.sparks.length;i++){
      const p=m.sparks[i]!,a=i/m.sparks.length*Math.PI*2,u=THREE.MathUtils.clamp((t-.3)/.7,0,1);
      const radius=m.event.kind==="remove"?.8*(1-u):.58+.45*u;
      p.visible=t>.3&&t<1;p.position.set(Math.cos(a)*radius,.12+Math.sin(u*Math.PI)*.52,Math.sin(a)*radius);
      p.scale.setScalar(1-.8*u);p.rotation.set(u*2,a,u);
    }
    if(t>=1)this.finishEquipmentMotion();
  }
  private constructionEnvelope(roomId:string){
    return this.buildingsGroup.children.find(o=>o.userData.roomId===roomId)?.getObjectByName("aurelia-room-envelope");
  }
  private publishConstruction(phase:string,active:boolean){
    const e=this.construction;if(!e)return;
    this.renderer.domElement.dataset.constructionEvent=JSON.stringify({roomId:e.roomId,phase,active,reduced:e.reduced});
  }
  private finishConstruction(){
    const e=this.construction;if(!e)return;
    const envelope=this.constructionEnvelope(e.roomId);if(envelope)envelope.scale.y=1;
    this.publishConstruction("complete",false);this.construction=null;
    this.clearGroup(this.constructionGroup);this.lightRig?.invalidate();this.invalidate();
  }
  private startConstruction(room:Room){
    this.finishConstruction();
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const w=room.w*TILE_SIZE,d=room.h*TILE_SIZE;
    const x=(room.c+room.w/2-this.cols/2)*TILE_SIZE,z=(room.r+room.h/2-this.rows/2)*TILE_SIZE;
    const trace=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-w*.49,.22,-d*.49),new THREE.Vector3(w*.49,.22,-d*.49),
      new THREE.Vector3(w*.49,.22,d*.49),new THREE.Vector3(-w*.49,.22,d*.49)
    ]),new THREE.LineBasicMaterial({color:0xf5c879,transparent:true,opacity:.95,depthWrite:false,depthTest:false}));
    trace.renderOrder=8;this.constructionGroup.position.set(x,0,z);this.constructionGroup.add(trace);
    const particles:THREE.Mesh[]=[];
    if(!reduced){
      const geo=new THREE.BoxGeometry(.115,.115,.115),mat=new THREE.MeshBasicMaterial({color:0xffdfa0,transparent:true,opacity:.85,depthWrite:false});
      for(let i=0;i<12;i++){
        const p=new THREE.Mesh(geo,mat),a=i/12*Math.PI*2;
        p.userData={angle:a,x:Math.cos(a)*w*.45,z:Math.sin(a)*d*.45};
        p.position.set(p.userData.x,.22,p.userData.z);p.visible=false;this.constructionGroup.add(p);particles.push(p);
      }
    }
    this.construction={roomId:room.id,age:0,duration:reduced?.5:1.15,reduced,trace,particles,phase:reduced?"complete-marker":"foundation"};
    const envelope=this.constructionEnvelope(room.id);if(envelope&&!reduced)envelope.scale.y=.035;
    this.publishConstruction(this.construction.phase,true);this.lightRig?.invalidate();this.invalidate();
    // Keep the player's existing camera if the building is already visible.
    // Reframe only off-screen construction, never rotate or hijack an active gesture.
    if(!reduced&&!this.editingMap()&&!this.focusedStaffId&&!this.focusedRoomId&&!this.cameraMotion&&!this.panorama&&
      !this.activePointers.size&&Math.hypot(this.panVelocity.x,this.panVelocity.z)<.03){
      const rect=this.visibleRoomRect(),height=2.1;
      const center=new THREE.Vector3(x,height/2,z),projected=center.clone().project(this.camera);
      const u=(projected.x+1)/2,v=(1-projected.y)/2;
      if(u<rect.left||u>rect.right||v<rect.top||v>rect.bottom){
        const angle=this.cameraAngle;
        const frame=frameRoom(w,d,height,(this.container.clientWidth||800)/(this.container.clientHeight||600),angle,rect,center);
        this.beginCameraMotion(angle,new THREE.Vector3(frame.target.x,frame.target.y,frame.target.z),frame.span);
      }
    }
  }
  private advanceConstruction(delta:number){
    const e=this.construction;if(!e)return;
    const envelope=this.constructionEnvelope(e.roomId);
    if(!envelope){this.finishConstruction();return;}
    e.age+=delta;
    const t=Math.min(1,e.age/e.duration);
    const lift=THREE.MathUtils.smoothstep(t,.12,.65);
    envelope.scale.y=e.reduced?1:Math.max(.035,lift);
    const phase=e.reduced?"complete-marker":t<.12?"foundation":t<.65?"walls":"finish";
    if(phase!==e.phase){e.phase=phase;this.publishConstruction(phase,true);}
    (e.trace.material as THREE.LineBasicMaterial).opacity=.95*(1-THREE.MathUtils.smoothstep(t,.6,1));
    const burst=THREE.MathUtils.clamp((t-.58)/.42,0,1);
    for(const p of e.particles){
      p.visible=t>.58&&t<1;
      p.position.set(p.userData.x+Math.cos(p.userData.angle)*burst*.4,.22+Math.sin(burst*Math.PI)*.85,p.userData.z+Math.sin(p.userData.angle)*burst*.4);
      p.rotation.set(burst*2,p.userData.angle,burst*3);p.scale.setScalar(1-burst*.85);
    }
    if(t>=1)this.finishConstruction();
  }

  /** Survey markers occupy the actual legal footprint, not an extra pick target. */
  public setGuideSite(site:{c:number;r:number;type:"pilot"|"qc"}|null,frameInitial=false){
    const game=this.currentGame;
    const valid=!!(game&&site&&!canPlace(game,site.type,site.c,site.r));
    const key=valid&&site?site.type+":"+site.c+":"+site.r:"";
    if(key===this.guideSiteKey)return;
    this.guideSiteKey=key;this.clearGroup(this.guideSiteGroup);
    delete this.renderer.domElement.dataset.guideSite;
    this.invalidate();
    if(!valid||!site||!game)return;
    const def=roomDef(site.type),w=def.w*TILE_SIZE,d=def.h*TILE_SIZE;
    const x=(site.c+def.w/2-this.cols/2)*TILE_SIZE,z=(site.r+def.h/2-this.rows/2)*TILE_SIZE;
    const color=0xe6be70;
    const fill=new THREE.Mesh(new THREE.PlaneGeometry(w*.96,d*.96),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    fill.rotation.x=-Math.PI/2;fill.position.y=.045;
    this.guideSiteGroup.position.set(x,0,z);this.guideSiteGroup.add(fill);
    const points:number[]=[],inset=.11,length=.60;
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const cx=sx*(w/2-inset),cz=sz*(d/2-inset);
      points.push(cx-sx*length,.09,cz,cx,.09,cz,cx,.09,cz,cx,.09,cz-sz*length);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
    const corners=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color,depthWrite:false,toneMapped:false}));
    this.guideSiteGroup.add(corners);
    // The north-west tile is the real anchor used by the build catalogue.
    const anchor=new THREE.Mesh(new THREE.RingGeometry(.40,.57,32),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
    anchor.rotation.x=-Math.PI/2;anchor.position.set(-w/2+TILE_SIZE/2,.095,-d/2+TILE_SIZE/2);
    this.guideSiteGroup.add(anchor);
    this.renderer.domElement.dataset.guideSite=JSON.stringify({...site,w:def.w,h:def.h,valid:true});
    // Only the first unselected founding view gets a new composition.
    // Later hints never override player camera input.
    if(frameInitial&&site.type==="pilot"&&game.week===1&&game.stats.batches===0&&game.rooms.length===1){
      const hq=game.rooms[0]!;
      const hx=(hq.c+hq.w/2-this.cols/2)*TILE_SIZE,hz=(hq.r+hq.h/2-this.rows/2)*TILE_SIZE;
      this.camTarget.set((x+hx)/2,0,(z+hz)/2);
      this.updateCameraPosition();
    }
  }

  /** Purchase preview is presentation only; never edits Game or adds pickable meshes. */
  private frameDraft(angle=this.cameraMotion?.toAngle??this.cameraAngle){
    const target=this.buildDraft?.target??this.resizeDraft?.target;
    if(!target||this.activePointers.size)return;
    this.setFocus(this.resizeDraft?.roomId??null,null);
    this.draftFramed=true;
    const {c,r,w,h}=target;
    const center={x:(c+w/2-this.cols/2)*TILE_SIZE,y:1,z:(r+h/2-this.rows/2)*TILE_SIZE};
    const aspect=(this.container.clientWidth||800)/(this.container.clientHeight||600);
    this.frameSubject(angle,{width:w*TILE_SIZE,depth:h*TILE_SIZE,height:2.7,aspect,
      rect:this.visibleRoomRect(),center,margin:1.35,limit:this.maxZoom()});
  }

  public setBuildPreview(type:RoomType|null,cell:{c:number;r:number}|null,size?:RoomSize,showExample=true){
    const game=this.currentGame;
    const quote=game&&type&&cell?roomBuildQuote(game,type,cell.c,cell.r,size):null;
    const block=quote?.block??null;
    const key=quote?`${showExample}:${type}:${quote.c}:${quote.r}:${quote.w}:${quote.h}:${block??""}`:"";
    if(key===this.buildPreviewKey)return;
    const entering=!this.buildPreviewKey;
    this.buildPreviewKey=key;
    this.buildDraft=quote?{type:quote.type,flexible:quote.flexible,target:{c:quote.c,r:quote.r,w:quote.w,h:quote.h}}:null;
    if(!this.buildDraft){
      this.buildDrag=null;
      if(this.draftFramed&&!this.resizeDraft)this.stopCameraMotion();
    }
    // Keep the batched props while nudging. They never join interactive meshes.
    this.buildExample?.root.removeFromParent();
    if(!showExample||!quote||this.buildExample?.type!==type){
      this.buildExample?.dispose();this.buildExample=undefined;
    }
    this.clearGroup(this.buildPreviewGroup);
    delete this.renderer.domElement.dataset.buildPreview;
    if(!game||!type||!cell||!quote)return;
    const def=quote,color=block?0xe65a55:0x28c6a0;
    const w=def.w*TILE_SIZE,d=def.h*TILE_SIZE;
    const slab=new THREE.Mesh(new THREE.BoxGeometry(w*.98,.28,d*.98),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.32,depthWrite:false}));
    slab.position.set((cell.c+def.w/2-this.cols/2)*TILE_SIZE,.32,(cell.r+def.h/2-this.rows/2)*TILE_SIZE);
    this.buildPreviewGroup.add(slab,new THREE.BoxHelper(slab,color));
    if(entering){this.clearGesture();this.stopCameraMotion();}
    if(entering||this.draftFramed&&!this.buildDrag)this.frameDraft();
    if(showExample&&!block){
      const base=roomDef(type);
      const display=this.buildExample??={type,...roomExampleAsset(base)};
      placeRoomExample(display.root,base,def);
      display.root.position.copy(slab.position);display.root.position.y=.47;
      this.buildPreviewGroup.add(display.root);
    }
    if(quote.flexible)this.addResizeHandles(this.buildPreviewGroup,quote,0xffbb27);
    this.renderer.domElement.dataset.buildPreview=JSON.stringify({type,c:cell.c,r:cell.r,w:def.w,h:def.h,valid:!block,example:showExample&&!block});
    this.invalidate();
  }

  private resizeHandlePositions(target:RoomResizeTarget):{edge:RoomResizeEdge;point:THREE.Vector3}[]{
    const x=(target.c-this.cols/2)*TILE_SIZE,z=(target.r-this.rows/2)*TILE_SIZE,w=target.w*TILE_SIZE,h=target.h*TILE_SIZE;
    return [{edge:"N",point:new THREE.Vector3(x+w/2,.55,z)},{edge:"E",point:new THREE.Vector3(x+w,.55,z+h/2)},{edge:"S",point:new THREE.Vector3(x+w/2,.55,z+h)},{edge:"W",point:new THREE.Vector3(x,.55,z+h/2)}];
  }
  private resizePlanePoint(e:PointerEvent){
    if(!this.getGroundIntersection(e.clientX,e.clientY))return null;
    return this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.55),new THREE.Vector3());
  }
  private addResizeHandles(group:THREE.Group,t:RoomResizeTarget,color:number){
    for(const {edge,point} of this.resizeHandlePositions(t)){
      const handle=new THREE.Mesh(new THREE.BoxGeometry(edge==="N"||edge==="S"?1.2:.38,.34,edge==="N"||edge==="S"?.38:1.2),new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false,toneMapped:false}));
      handle.position.copy(point);handle.renderOrder=100;group.add(handle);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false,toneMapped:false}));
      cap.position.copy(point);cap.position.y+=.20;cap.renderOrder=101;group.add(cap);
    }
  }
  private startBuildDrag(e:PointerEvent){
    const draft=this.buildDraft,start=this.resizePlanePoint(e);
    if(!draft||!start)return false;
    const rect=this.renderer.domElement.getBoundingClientRect();
    const t=draft.target;
    const x=start.x/TILE_SIZE+this.cols/2-t.c,z=start.z/TILE_SIZE+this.rows/2-t.r;
    const hits=draft.flexible?this.resizeHandlePositions(t).map(({edge,point})=>{
      const p=point.project(this.camera);
      return {edge,d:Math.hypot(rect.left+(p.x+1)*rect.width/2-e.clientX,rect.top+(1-p.y)*rect.height/2-e.clientY)};
    }).sort((a,b)=>a.d-b.d):[];
    const nearest=hits[0],edge=nearest&&nearest.d<(e.pointerType==="touch"?22:15)?nearest.edge:undefined;
    if(!edge&&(x<0||x>t.w||z<0||z>t.h))return false;
    this.panVelocity={x:0,z:0};
    this.buildDrag={pointer:e.pointerId,start,edge,origin:t,last:t};
    return true;
  }
  private updateBuildDrag(e:PointerEvent){
    const drag=this.buildDrag,draft=this.buildDraft,point=this.resizePlanePoint(e);
    if(!drag||!draft||!point)return;
    const dx=Math.round((point.x-drag.start.x)/TILE_SIZE),dz=Math.round((point.z-drag.start.z)/TILE_SIZE);
    const next={...drag.origin};
    switch(drag.edge){
      case "E":next.w+=dx;break;
      case "S":next.h+=dz;break;
      case "W":next.w-=dx;next.c+=dx;break;
      case "N":next.h-=dz;next.r+=dz;break;
      default:next.c+=dx;next.r+=dz;
    }
    if(next.c<0||next.r<0||next.c>=this.cols||next.r>=this.rows||(drag.edge&&!roomSizeAllowed(draft.type,next)))return;
    const last=drag.last;
    if(next.c===last.c&&next.r===last.r&&next.w===last.w&&next.h===last.h)return;
    drag.last=next;
    this.options.onBuildTarget?.(next);
  }
  private startResizeDrag(e:PointerEvent){
    const draft=this.resizeDraft;if(!draft)return false;
    const rect=this.renderer.domElement.getBoundingClientRect();
    this.camera.updateMatrixWorld(true);
    const hits=this.resizeHandlePositions(draft.target).map(h=>{const p=h.point.clone().project(this.camera);return {edge:h.edge,d:Math.hypot(rect.left+(p.x+1)*rect.width/2-e.clientX,rect.top+(1-p.y)*rect.height/2-e.clientY)};}).sort((a,b)=>a.d-b.d);
    const hit=hits[0],start=this.resizePlanePoint(e);
    if(!hit||!start||hit.d>(e.pointerType==="touch"?32:23))return false;
    this.stopCameraMotion();this.panVelocity={x:0,z:0};
    this.resizeDrag={pointer:e.pointerId,edge:hit.edge,start,target:{...draft.target},last:{...draft.target},roomId:draft.roomId};
    return true;
  }
  private updateResizeDrag(e:PointerEvent){
    const drag=this.resizeDrag,game=this.currentGame,point=this.resizePlanePoint(e);
    const room=game?.rooms.find(r=>r.id===drag?.roomId);
    if(!drag||!game||!room||!point||this.resizeDraft?.roomId!==drag.roomId)return;
    const d=drag.edge==="E"?point.x-drag.start.x:drag.edge==="W"?drag.start.x-point.x:drag.edge==="S"?point.z-drag.start.z:drag.start.z-point.z;
    const target=adjustRoomResize(game,room,drag.target,drag.edge,Math.round(d/TILE_SIZE));
    const previous=drag.last;
    if(target.c!==previous.c||target.r!==previous.r||target.w!==previous.w||target.h!==previous.h){drag.last=target;this.options.onResizeTarget?.(target);}
  }
  public setRoomResizePreview(draft:RoomResizeDraft|null){
    const game=this.currentGame,room=game?.rooms.find(r=>r.id===draft?.roomId);
    if(!draft||!game||!room){
      if(this.resizeDrag){try{this.renderer.domElement.releasePointerCapture(this.resizeDrag.pointer);}catch{ /* Capture may already have ended. */ }}
      if(this.resizeDraft&&this.draftFramed&&!this.buildDraft)this.stopCameraMotion();
      this.resizeDrag=null;this.resizeDraft=null;this.resizeKey="";this.clearGroup(this.resizeGroup);
      delete this.renderer.domElement.dataset.roomResizePreview;delete this.renderer.domElement.dataset.roomResizeHandles;return;
    }
    const entering=this.resizeDraft?.roomId!==draft.roomId;
    this.resizeDraft=draft;
    if(entering){this.clearGesture();this.stopCameraMotion();}
    const t=draft.target,unchanged=t.c===room.c&&t.r===room.r&&t.w===room.w&&t.h===room.h;
    const q=roomResizeQuote(game,room.id,t),valid=unchanged||!q.block;
    const key=JSON.stringify([room.id,room.c,room.r,room.w,room.h,t,valid,q.block,q.cost]);
    if(key===this.resizeKey)return;
    this.resizeKey=key;this.clearGroup(this.resizeGroup);
    if(entering||this.draftFramed&&!this.resizeDrag)this.frameDraft();
    const color=valid?0x28c6a0:0xe65a55;
    const x=(t.c-this.cols/2)*TILE_SIZE,z=(t.r-this.rows/2)*TILE_SIZE,w=t.w*TILE_SIZE,h=t.h*TILE_SIZE;
    const outline=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,.53,z),new THREE.Vector3(x+w,.53,z),new THREE.Vector3(x+w,.53,z+h),new THREE.Vector3(x,.53,z+h)]),new THREE.LineBasicMaterial({color,depthTest:false,depthWrite:false,toneMapped:false}));
    outline.renderOrder=90;this.resizeGroup.add(outline);
    const mat=(c:number)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.38,depthWrite:false,depthTest:false,toneMapped:false});
    for(let r=Math.min(room.r,t.r);r<Math.max(room.r+room.h,t.r+t.h);r++)for(let c=Math.min(room.c,t.c);c<Math.max(room.c+room.w,t.c+t.w);c++){
      const before=c>=room.c&&c<room.c+room.w&&r>=room.r&&r<room.r+room.h;
      const after=c>=t.c&&c<t.c+t.w&&r>=t.r&&r<t.r+t.h;
      if(before===after)continue;
      const tile=new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE*.96,.05,TILE_SIZE*.96),mat(after?color:0xe65a55));
      tile.position.set((c+.5-this.cols/2)*TILE_SIZE,.19,(r+.5-this.rows/2)*TILE_SIZE);tile.renderOrder=80;this.resizeGroup.add(tile);
    }
    this.addResizeHandles(this.resizeGroup,t,color);
    this.renderer.domElement.dataset.roomResizePreview=JSON.stringify({roomId:room.id,...t,valid,block:unchanged?null:q.block,cost:q.cost,added:q.added,removed:q.removed});
    this.invalidate();
  }
  private updateEquipmentMovePoint(e:PointerEvent){
    const room=this.currentGame?.rooms.find(r=>r.id===this.equipmentMoveDraft?.roomId);
    if(!room)return;
    const ground=this.getGroundIntersection(e.clientX,e.clientY);
    if(!ground)return;
    // Intersect the actual room floor rather than the terrain plane.
    const floor=this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.16),new THREE.Vector3());
    if(floor)this.options.onEquipmentMovePoint?.(floor.x-(room.c-this.cols/2)*TILE_SIZE,floor.z-(room.r-this.rows/2)*TILE_SIZE);
  }
  public setEquipmentMovePreview(draft:EquipmentMoveDraft|null){
    const game=this.currentGame,room=game?.rooms.find(r=>r.id===draft?.roomId),item=room&&draft?(draft.install?{...draft.install,level:1}:room.slots[draft.index]?.item):null;
    const size=item&&equipmentFootprint(item.defId,item.level);
    if(!draft||!game||!room||!item||!size){
      this.equipmentMoveDraft=null;this.equipmentMovePointer=null;this.moveSight=undefined;
      this.equipmentMoveGhost?.dispose();this.equipmentMoveGhost=null;
      if(this.equipmentMoveFootprint){this.equipmentMoveFootprint.geometry.dispose();this.equipmentMoveFootprint.material.dispose();this.equipmentMoveFootprint=null;}
      if(this.equipmentMoveArrow){this.equipmentMoveArrow.geometry.dispose();this.equipmentMoveArrow.material.dispose();this.equipmentMoveArrow=null;}
      this.equipmentMoveGroup.clear();this.equipmentMoveGhostKey="";
      delete this.renderer.domElement.dataset.equipmentMovePreview;delete this.renderer.domElement.dataset.equipmentMoveTargets;this.invalidate();return;
    }
    const entering=!this.equipmentMoveDraft;
    this.equipmentMoveDraft=draft;
    if(entering){this.clearGesture();this.stopCameraMotion();}
    const block=equipmentDraftBlock(game,draft),key=JSON.stringify([room.id,draft.index,item.defId,item.level,item.mat,!!block]);
    if(this.equipmentMoveGhostKey!==key){
      this.equipmentMoveGhost?.dispose();
      if(this.equipmentMoveFootprint){this.equipmentMoveFootprint.geometry.dispose();this.equipmentMoveFootprint.material.dispose();}
      if(this.equipmentMoveArrow){this.equipmentMoveArrow.geometry.dispose();this.equipmentMoveArrow.material.dispose();}
      this.equipmentMoveGroup.clear();
      this.equipmentMoveGhost=createEquipmentPreview(item.defId,item.mat,!block,item.level);
      this.equipmentMoveGroup.add(this.equipmentMoveGhost.root);
      this.equipmentMoveFootprint=new THREE.Mesh(new THREE.PlaneGeometry(size.width,size.depth),new THREE.MeshBasicMaterial({color:block?0xce554e:0x35b478,transparent:true,opacity:.38,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
      this.equipmentMoveFootprint.rotation.x=-Math.PI/2;this.equipmentMoveFootprint.position.y=.025;this.equipmentMoveGroup.add(this.equipmentMoveFootprint);
      const arrowShape=new THREE.Shape();arrowShape.moveTo(-.22,0);arrowShape.lineTo(.22,0);arrowShape.lineTo(0,.34);arrowShape.closePath();
      this.equipmentMoveArrow=new THREE.Mesh(new THREE.ShapeGeometry(arrowShape),new THREE.MeshBasicMaterial({color:block?0xb53b35:0x1a7c52,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
      this.equipmentMoveArrow.rotation.x=Math.PI/2;this.equipmentMoveArrow.position.set(0,.032,size.depth/2+.06);this.equipmentMoveGroup.add(this.equipmentMoveArrow);
      this.equipmentMoveGhostKey=key;
    }
    this.equipmentMoveGroup.position.set((room.c-this.cols/2)*TILE_SIZE+draft.pose.x,.16,(room.r-this.rows/2)*TILE_SIZE+draft.pose.z);
    this.equipmentMoveGroup.rotation.y=-draft.pose.turn*Math.PI/2;
    this.moveSight=floorSight(this.equipmentMoveGroup.position,size.width,size.depth,draft.pose.turn);
    this.renderer.domElement.dataset.equipmentMovePreview=JSON.stringify({...draft,valid:!block,block,level:item.level,world:{x:this.equipmentMoveGroup.position.x,z:this.equipmentMoveGroup.position.z,yaw:this.equipmentMoveGroup.rotation.y}});
    this.invalidate();
  }
  private updateDecorMovePoint(e:PointerEvent){
    const room=this.currentGame?.rooms.find(r=>r.id===this.decorMoveDraft?.roomId);
    if(!room)return;
    const ground=this.getGroundIntersection(e.clientX,e.clientY);
    if(!ground)return;
    const floor=this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.16),new THREE.Vector3());
    if(floor)this.options.onDecorMovePoint?.(floor.x-(room.c-this.cols/2)*TILE_SIZE,floor.z-(room.r-this.rows/2)*TILE_SIZE);
  }
  private restoreDecor(){
    for(const prop of this.maskedDecor)prop.visible=true;
    if(this.maskedDecor.length)this.lightRig?.invalidate();
    this.maskedDecor.length=0;
  }
  // An automatic sign can occupy the same bay until a valid move is confirmed.
  // Hide only the temporary duplicates. Never hide another player's purchase.
  private maskDecor(draft:DecorMoveDraft,valid:boolean){
    const room=this.buildingsGroup.children.find(r=>r.userData.roomId===draft.roomId);
    if(!room)return;
    const pose=draft.pose;
    const bay=valid&&isWallDecorPose(pose)
      ?room.getObjectByName("envelope-"+pose.side)?.getObjectByName("upper"):null;
    room.traverse(node=>{
      if(!node.visible||!(node instanceof THREE.Group))return;
      const owner=node.userData.ownedIndex;
      if((!draft.buy&&owner===draft.index)||
         (bay&&node.parent===bay&&owner===undefined&&node.name.startsWith("aurelia-wall-")&&Math.abs(node.position.x-pose.x)<.02)){
        node.visible=false;
        this.maskedDecor.push(node);
      }
    });
    if(this.maskedDecor.length)this.lightRig?.invalidate();
  }
  private clearDecorMoveGroup(){
    this.decorMoveGhost?.dispose();this.decorMoveGhost=null;
    this.decorMoveGroup.traverse(node=>{
      if(node instanceof THREE.Mesh){
        node.geometry?.dispose();
        const mats=Array.isArray(node.material)?node.material:[node.material];
        for(const m of mats)m?.dispose();
      }
    });
    this.decorMoveGroup.clear();
    this.decorMoveGhostKey="";
  }
  public setDecorMovePreview(draft:DecorMoveDraft|null){
    this.restoreDecor();
    const game=this.currentGame,room=game?.rooms.find(r=>r.id===draft?.roomId),def=draft?decorDef(draft.decorId):undefined;
    if(!draft||!game||!room||!def){
      this.decorMoveDraft=null;this.decorMovePointer=null;
      this.clearDecorMoveGroup();
      delete this.renderer.domElement.dataset.decorMovePreview;this.invalidate();return;
    }
    const entering=!this.decorMoveDraft;
    this.decorMoveDraft=draft;
    if(entering){this.clearGesture();this.stopCameraMotion();}
    const block=decorDraftBlock(game,draft);
    const baseX=(room.c-this.cols/2)*TILE_SIZE,baseZ=(room.r-this.rows/2)*TILE_SIZE;
    if(isFloorDecorPose(draft.pose)){
      const size=floorDecorSize(draft.decorId);
      if(!size){this.clearDecorMoveGroup();delete this.renderer.domElement.dataset.decorMovePreview;this.invalidate();return;}
      const key=JSON.stringify(["floor",room.id,draft.index,draft.decorId,!!block]);
      if(this.decorMoveGhostKey!==key){
        this.clearDecorMoveGroup();
        this.decorMoveGhost=createFloorDecorPreview(draft.decorId,room.type,!block);
        if(this.decorMoveGhost)this.decorMoveGroup.add(this.decorMoveGhost.root);
        const footprint=new THREE.Mesh(
          new THREE.PlaneGeometry(size.width,size.depth),
          new THREE.MeshBasicMaterial({color:block?0xce554e:0x35b478,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}),
        );
        footprint.rotation.x=-Math.PI/2;footprint.position.y=.025;this.decorMoveGroup.add(footprint);
        const arrowShape=new THREE.Shape();arrowShape.moveTo(-.16,0);arrowShape.lineTo(.16,0);arrowShape.lineTo(0,.26);arrowShape.closePath();
        const arrow=new THREE.Mesh(
          new THREE.ShapeGeometry(arrowShape),
          new THREE.MeshBasicMaterial({color:block?0xb53b35:0x1a7c52,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}),
        );
        arrow.rotation.x=Math.PI/2;arrow.position.set(0,.032,size.depth/2+.05);this.decorMoveGroup.add(arrow);
        this.decorMoveGhostKey=key;
      }
      this.decorMoveGroup.position.set(baseX+draft.pose.x,.16,baseZ+draft.pose.z);
      this.decorMoveGroup.rotation.set(0,-draft.pose.turn*Math.PI/2,0);
    }else if(isWallDecorPose(draft.pose)){
      const wallPose=draft.pose;
      const kind=decorWallKind(draft.decorId);
      const dim=kind?wallDecorDim(kind):{width:.46,height:.38};
      const opts=roomDecorLayout(game,room).options;
      const cand=wallDecorCandidates(opts,draft.decorId,draft.buy?undefined:draft.index).find(c=>c.side===wallPose.side&&Math.abs(c.x-wallPose.x)<.02);
      const slotY=cand?.y??1.04;
      const key=JSON.stringify(["wall",room.id,draft.index,draft.decorId,slotY.toFixed(2),!!block]);
      if(this.decorMoveGhostKey!==key){
        this.clearDecorMoveGroup();
        if(kind){
          this.decorMoveGhost=createWallDecorPreview(kind,opts,!block);
          this.decorMoveGroup.add(this.decorMoveGhost.root);
        }
        const color=block?0xce554e:0x35b478;
        const frame=new THREE.Mesh(
          new THREE.PlaneGeometry(dim.width+.1,dim.height+.1),
          new THREE.MeshBasicMaterial({color,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}),
        );
        frame.position.z=-.012;
        this.decorMoveGroup.add(frame);
        const drop=new THREE.Mesh(
          new THREE.PlaneGeometry(.04,slotY),
          new THREE.MeshBasicMaterial({color,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}),
        );
        drop.position.set(0,-slotY/2,0);this.decorMoveGroup.add(drop);
        const dot=new THREE.Mesh(
          new THREE.CircleGeometry(.14,16),
          new THREE.MeshBasicMaterial({color,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}),
        );
        dot.rotation.x=-Math.PI/2;dot.position.set(0,-slotY+.03,.12);this.decorMoveGroup.add(dot);
        this.decorMoveGhostKey=key;
      }
      const roomW=room.w*TILE_SIZE,roomD=room.h*TILE_SIZE;
      const cx=baseX+roomW/2,cz=baseZ+roomD/2,inset=WALL_THICKNESS+.014;
      if(wallPose.side==="N"){this.decorMoveGroup.position.set(cx+wallPose.x,.16+slotY,cz-roomD/2+inset);this.decorMoveGroup.rotation.set(0,0,0);}
      else if(wallPose.side==="S"){this.decorMoveGroup.position.set(cx+wallPose.x,.16+slotY,cz+roomD/2-inset);this.decorMoveGroup.rotation.set(0,Math.PI,0);}
      else if(wallPose.side==="E"){this.decorMoveGroup.position.set(cx+roomW/2-inset,.16+slotY,cz+wallPose.x);this.decorMoveGroup.rotation.set(0,-Math.PI/2,0);}
      else{this.decorMoveGroup.position.set(cx-roomW/2+inset,.16+slotY,cz+wallPose.x);this.decorMoveGroup.rotation.set(0,Math.PI/2,0);}
    }
    if(this.decorMoveGhost)this.maskDecor(draft,!block);
    this.renderer.domElement.dataset.decorMovePreview=JSON.stringify({...draft,valid:!block,block});
    this.invalidate();
  }
  public setEquipmentPreview(preview:EquipmentPreview|null){
    const game=this.currentGame,room=game?.rooms.find(r=>r.id===preview?.roomId);
    const anchor=room&&preview?anchorTiles(room)[preview.index]:undefined;
    const slot=room&&preview?room.slots[preview.index]:undefined;
    const pose=room&&preview&&game?equipmentPose(room,preview.index,campusNavigation(game).doors.get(room.id)):null;
    const visible=!!(game&&preview&&room&&anchor&&slot&&!slot.item&&this.selectedRoomId===room.id&&this.selectedSlotIndex===preview.index);
    const block=visible&&game&&preview?canInstall(game,preview.roomId,preview.index,preview.defId,preview.mat):null;
    const key=visible&&preview&&anchor?JSON.stringify([preview.roomId,preview.index,preview.defId,preview.mat,anchor.c,anchor.r,pose,block]):"";
    if(key===this.equipmentPreviewKey)return;
    this.equipmentPreviewKey=key;
    this.equipmentPreviewAsset?.root.removeFromParent();this.equipmentPreviewAsset?.dispose();this.equipmentPreviewAsset=null;this.previewSight=undefined;
    delete this.renderer.domElement.dataset.equipmentPreview;
    this.invalidate();
    if(!visible||!preview||!anchor||!room||!pose)return;
    const asset=createEquipmentPreview(preview.defId,preview.mat,!block);
    asset.root.position.set((room.c-this.cols/2)*TILE_SIZE+pose.x,.16,(room.r-this.rows/2)*TILE_SIZE+pose.z);
    this.equipmentPreviewGroup.add(asset.root);this.equipmentPreviewAsset=asset;
    const footprint=equipmentFootprint(preview.defId,1);
    if(footprint)this.previewSight=floorSight(asset.root.position,footprint.width,footprint.depth,pose.turn);
    this.renderer.domElement.dataset.equipmentPreview=JSON.stringify({...preview,c:anchor.c,r:anchor.r,valid:!block,mode:asset.mode});
  }
  public setSelectedStaff(id:string|null){
    if(this.selectedStaffId===id)return;
    if(this.focusedStaffId&&this.focusedStaffId!==id)this.stopCameraMotion();
    this.selectedStaffId=id;
    if(id&&!this.staffSelectionRing){
      const ring=new THREE.Mesh(new THREE.RingGeometry(.32,.44,48),new THREE.MeshBasicMaterial({color:0xf0c66f,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
      ring.name="aurelia-staff-selection";ring.rotation.x=-Math.PI/2;this.scene.add(ring);this.staffSelectionRing=ring;
    }
    this.updateStaffSelection();this.staffEvidenceDirty=true;this.invalidate();
  }
  private updateStaffSelection(){
    const ring=this.staffSelectionRing;
    if(!ring)return;
    const agent=this.staffAgents.find(a=>a.id===this.selectedStaffId);
    ring.visible=!!agent;
    if(agent){ring.position.set(agent.group.position.x,agent.currentPos.y+.016,agent.group.position.z);this.renderer.domElement.dataset.selectedStaff=agent.id;}
    else delete this.renderer.domElement.dataset.selectedStaff;
  }
  private layoutStaffStatusBadges(){
    const width=this.container.clientWidth,height=this.container.clientHeight;
    if(!width||!height)return;
    const selected=this.staffAgents.find(a=>a.id===this.selectedStaffId);
    // Keep ordinary campus play uncluttered; the staff overlay reveals at
    // most two additional recorded path blockers, never decorative alarms.
    const extra=this.overlayMode==="staff"?this.staffAgents.filter(a=>a!==selected&&a.presentation?.pose==="blocked").slice(0,2):[];
    const agents=this.staffTrace?[]:selected?[selected,...extra]:extra;
    const styles:Record<StaffPresentation["pose"],{label:string;color:string}>={
      walking:{label:"In arrivo",color:"#36546b"},blocked:{label:"Percorso bloccato",color:"#914c35"},
      idle:{label:"In attesa",color:"#425651"},waiting:{label:"In attesa",color:"#425651"},
      ready:{label:"Pronto",color:"#346052"},working:{label:"Al lavoro",color:"#286557"},
      support:{label:"Supporto",color:"#36546b"},resting:{label:"In pausa",color:"#756032"}
    };
    for(const entry of this.staffStatusBadges)entry.sprite.visible=false;
    const candidates=agents.map((agent,index)=>{
      const recorded=agent.presentation?.pose??"idle";
      const displayed=agent.rig.root.userData.pose;
      const pose:StaffPresentation["pose"]=recorded==="blocked"?recorded:displayed==="walking"||displayed==="resting"?displayed:recorded;
      let entry=this.staffStatusBadges[index];
      if(!entry||entry.key!==pose){
        if(entry){entry.sprite.removeFromParent();this.disposeHierarchy(entry.sprite);}
        const style=styles[pose],sprite=this.activityLabel(style.label,style.color);
        sprite.name="aurelia-staff-status";sprite.renderOrder=12;this.scene.add(sprite);
        entry={key:pose,sprite};this.staffStatusBadges[index]=entry;
      }
      const sprite=entry.sprite;
      // Anchor to the rendered head, not the assigned room or saved tile.
      agent.rig.head.getWorldPosition(sprite.position);
      sprite.position.y+=.60;
      const pixelWidth=pose==="blocked"?140:104,pixelHeight=pixelWidth/4;
      const pixelsPerUnit=height/Math.max(1,this.currentZoom);
      sprite.scale.set(pixelWidth/pixelsPerUnit,pixelHeight/pixelsPerUnit,1);
      const point=sprite.position.clone().project(this.camera);
      const x=(point.x+1)*width/2,y=(1-point.y)*height/2;
      return {id:agent.id,x,y,width:pixelWidth,height:pixelHeight,priority:agent===selected?10:1,pose,sprite};
    });
    const safe=this.visibleRoomRect();
    const fitting=candidates.filter(p=>p.x-p.width/2>=safe.left*width&&p.x+p.width/2<=safe.right*width&&p.y-p.height/2>=safe.top*height&&p.y+p.height/2<=safe.bottom*height);
    const visible=new Set(placeRoomLabels(fitting,width,height).map(p=>p.id));
    for(const c of candidates)c.sprite.visible=visible.has(c.id);
    // Evidence describes the actual sprite, including suppression at UI edges.
    this.renderer.domElement.dataset.staffStatusBadges=JSON.stringify(candidates.map(c=>({id:c.id,pose:c.pose,visible:c.sprite.visible,x:c.x,y:c.y})));
  }
  public focusSelectedStaff(){
    if(this.activePointers.size||this.editingMap()||!this.selectedStaffId)return;
    this.setFocus(null,this.selectedStaffId);
    if(!this.frameFocusedStaff(this.cameraMotion?.toAngle??this.cameraAngle))this.stopCameraMotion();
  }
  private frameFocusedStaff(angle:number){
    const agent=this.staffAgents.find(a=>a.id===this.focusedStaffId);if(!agent)return false;
    const aspect=(this.container.clientWidth||800)/(this.container.clientHeight||600);
    const rect=this.visibleRoomRect();this.focusRect=rect;
    this.trackedPosition=null;
    if(this.staffTrace?.id===agent.id)return this.framePath(this.staffTrace.cells,angle,rect,aspect);
    const p=agent.group.position;
    this.trackedPosition=p.clone();
    this.frameSubject(angle,{width:1.65,depth:1.65,height:1.5,aspect,rect,
      center:{x:p.x,y:agent.rig.marker.getWorldPosition(new THREE.Vector3()).y-.55,z:p.z},margin:1.16,limit:CAMERA_MAX_ZOOM});
    return true;
  }
  // Sample the final visual root once, after detours, local routines, seating and café poses.
  private followStaff(delta:number,reduced:boolean){
    const last=this.trackedPosition;
    if(!last||!this.focusedStaffId||this.staffTrace||this.lineRoute)return;
    const p=this.staffAgents.find(a=>a.id===this.focusedStaffId)?.group.position;
    if(!p){this.stopCameraMotion();return;}
    const {x,z}=trackingStep(p.x-last.x,p.z-last.z,delta,Math.min(this.currentZoom,this.cameraMotion?.toZoom??this.currentZoom),reduced);
    if(!x&&!z)return;
    last.x+=x;last.z+=z;
    this.camTarget.x+=x;this.camTarget.z+=z;
    const m=this.cameraMotion;
    if(m){
      m.fromTarget.x+=x;m.fromTarget.z+=z;
      m.toTarget.x+=x;m.toTarget.z+=z;
      if(m.subject){m.subject.center.x+=x;m.subject.center.z+=z;}
    }
    this.clampCameraTarget();this.updateCameraPosition();
  }
  public setSelectedSlot(index:number|null){
    if(this.selectedSlotIndex===index)return;
    this.selectedSlotIndex=index;this.updateSelection();
  }
  private restoreSlab(){if(this.selectedSlab){this.selectedSlab.removeFromParent();this.selectedSlab=null;}}

  private updateSelection(){
    this.restoreSlab();this.clearGroup(this.selectionGroup);
    const game=this.currentGame;if(!game)return;
    const cell=this.selectedCell;
    if(cell&&!game.tiles[cell.r]?.[cell.c]?.roomId){
      for(const batch of this.terrainPickables)if(batch instanceof CampusTiles){
        this.selectedSlab=batch.highlight(cell,this.selectionMaterial);
        if(this.selectedSlab){this.scene.add(this.selectedSlab);break;}
      }
    }
    const room=game.rooms.find(r=>r.id===this.selectedRoomId);
    if(room){
      const outline=createRoomSelection(room.w*TILE_SIZE,room.h*TILE_SIZE,room.id);
      outline.position.set((room.c+room.w/2-this.cols/2)*TILE_SIZE,0,(room.r+room.h/2-this.rows/2)*TILE_SIZE);
      this.selectionGroup.add(outline);
    }
    this.slotSight=undefined;
    delete this.renderer.domElement.dataset.selectedSlot;
    if(room&&this.selectedSlotIndex!==null){
      const slot=room.slots[this.selectedSlotIndex],anchor=anchorTiles(room)[this.selectedSlotIndex],pose=equipmentPose(room,this.selectedSlotIndex,campusNavigation(game).doors.get(room.id));
      if(slot&&anchor&&pose){
        const size=slot.item?2.12:1.32;
        const ring=createRoomSelection(size,size,room.id);ring.name="aurelia-slot-selection";
        ring.position.set((room.c-this.cols/2)*TILE_SIZE+pose.x,.045,(room.r-this.rows/2)*TILE_SIZE+pose.z);
        this.selectionGroup.add(ring);
        this.slotSight=floorSight(ring.position,size,size,0);
        this.renderer.domElement.dataset.selectedSlot=JSON.stringify({roomId:room.id,index:this.selectedSlotIndex,c:anchor.c,r:anchor.r,occupied:!!slot.item,...(slot.item?.floorPose?{floorPose:pose}:{})});
      }
    }
    this.selectionUpdates++;this.invalidate();
  }

  private disposeHierarchy(obj: THREE.Object3D) {
    // Shared local geometry/materials are released only once per owned group.
    const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),spriteMaps=new Set<THREE.Texture>();
    obj.traverse(child=>{
      if(child instanceof THREE.Sprite){
        if(child.material.map)spriteMaps.add(child.material.map);
        materials.add(child.material);
      }else if(child instanceof THREE.Mesh||child instanceof THREE.Line){
        if(child instanceof THREE.InstancedMesh)child.dispose();
        geometries.add(child.geometry);
        for(const m of Array.isArray(child.material)?child.material:[child.material]){
          materials.add(m);
          const map=(m as THREE.MeshBasicMaterial).map;
          if(map?.userData.aureliaOwnedTexture)spriteMaps.add(map);
        }
      }
    });
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
    for(const t of spriteMaps)t.dispose();
  }

  private clearGroup(group: THREE.Group) {
    if(group.children.length){
      this.disposeHierarchy(group);group.clear();this.invalidate();
    }
  }

  private rebuildScene(sameWeek=true) {
    const game = this.currentGame;
    if (!game) return;

    this.finishEquipmentMotion();
    const rebuildStart=performance.now();this.restoreSlab();
    const previousGuests=[...this.visitors,...this.couriers];
    const contacts=new Map<string,THREE.Matrix4>();
    for(const a of this.staffAgents){
      const slot=a.assignedSeat&&a.presentation?a.presentation.roomId+":"+a.presentation.stationIndex:undefined;
      const key=a.withdraw?.key??a.contactKey??slot;
      const model=key&&this.stationModels.get(key);
      if(key&&model){
        model.updateWorldMatrix(true,false);
        contacts.set(key,model.matrixWorld.clone());
      }
    }
    this.disposeStarterArt();
    this.interactiveMeshes = [];
    this.animatedSpinners = [];
    this.animatedEmissives = [];

    // Keep the avenue and its animation state across normal simulation updates.
    if (!this.environmentBuilt) {
      this.walls.clear();
      this.clearGroup(this.environmentGroup);
      this.buildEnvironment(game);
      this.environmentBuilt = true;
    }

    const nextTerrainKey=terrainSignature(game);
    const topologyChanged=nextTerrainKey!==this.terrainKey;
    if(topologyChanged){
      this.clearGroup(this.activityEffects);this.activityMotions=[];
      this.clearGroup(this.groundGroup);this.clearGroup(this.corridorsGroup);
      this.buildTerrain(game);this.buildCorridors(game);
      this.terrainPickables=this.interactiveMeshes.slice();this.terrainKey=nextTerrainKey;this.terrainBuilds++;
    }else{this.interactiveMeshes=this.terrainPickables.slice();}
    this.restoreDecor();
    this.walls.detach();
    this.clearGroup(this.buildingsGroup);
    this.roomEnvelopes=[];this.labelObstacles=[];this.roomLabels=[];this.placedRoomLabels=[];
    this.clearGroup(this.propsGroup);
    this.clearGroup(this.effectsGroup);

    this.contactFootprints=[];this.furnitureFootprints=[];this.reliefFloors.clear();
    this.staffObstacles.clear();this.staffStationBounds.clear();this.stationModels.clear();
    this.buildRooms(game);
    this.wardAccess.sync(game,this.stationModels);
    this.diningTables.length=0;
    for(const room of game.rooms)if(room.type==="canteen"){
      room.slots.forEach(({item},index)=>{
        if(item?.defId!=="tavolo-mensa")return;
        const key=room.id+":"+index;
        const table=this.stationModels.get(key),own=this.staffStationBounds.get(key);
        if(!table||!own)return;
        fitDiningChairs(table,this.roomStaffBounds(room),own,this.staffObstacles.get(room.id)??[]);
        this.diningTables.push(table);
      });
    }
    this.officeDesks.length=0;
    for(const room of game.rooms)if(room.type==="hq"){
      room.slots.forEach(({item},index)=>{
        if(item?.defId!=="scrivania")return;
        const key=room.id+":"+index;
        const machine=this.stationModels.get(key),own=this.staffStationBounds.get(key);
        if(!machine||!own)return;
        machine.userData.deskBlocked=!deskAccessClear(machine,this.roomStaffBounds(room),own,this.staffObstacles.get(room.id)??[]);
        this.officeDesks.push(machine);
      });
    }
    this.walls.prune();
    if(this.decorMoveDraft)this.setDecorMovePreview(this.decorMoveDraft);
    this.lightRig?.setEquipment(this.starterArt.map(a=>a.asset.root));
    // Inspect the same actual world-space meshes used by character stance collision.
    // Diagnostic only: do not invalidate historical fixed-slot rooms.
    for(const envelope of this.roomEnvelopes){
      const room=game.rooms.find(r=>r.id===envelope.root.userData.roomId);
      const door=envelope.root.userData.door;
      if(room&&door)envelope.root.userData.entranceClearance=entranceAudit(this.roomStaffBounds(room),door.side,door.offset,this.staffObstacles.get(room.id)??[]);
    }
    this.syncStaffAgents(game,topologyChanged,sameWeek,topologyChanged?[]:previousGuests,contacts);
    this.restoreSeatPositions();
    this.syncGuests(game,previousGuests,!topologyChanged);
    this.contactShadows?.update([...this.contactFootprints,...this.furnitureFootprints]);
    if(game.rooms.length){
      const minX=(Math.min(...game.rooms.map(r=>r.c))-this.cols/2)*TILE_SIZE,maxX=(Math.max(...game.rooms.map(r=>r.c+r.w))-this.cols/2)*TILE_SIZE;
      const minZ=(Math.min(...game.rooms.map(r=>r.r))-this.rows/2)*TILE_SIZE,maxZ=(Math.max(...game.rooms.map(r=>r.r+r.h))-this.rows/2)*TILE_SIZE;
      this.lightRig?.setRegion({minX,maxX,minZ,maxZ});
    }
    this.lightRig?.invalidate();
    this.updateSelection();
    this.sceneBuilds++;this.lastRebuildMs=performance.now()-rebuildStart;this.invalidate();
    this.publishStarterArtEvidence();
  }

  // ------------------------------------------
  // 1. CAMPUS EXTERIOR ENVIRONMENT & UTILITIES
  // ------------------------------------------
  private buildEnvironment(game: Game) {
    const campusWidth = this.cols * TILE_SIZE;
    const campusDepth = this.rows * TILE_SIZE;

    const island=parkIsland(campusWidth,campusDepth,withRepeat(grassTexture(),1,1));
    this.environmentGroup.add(island);

    this.riviera=createRiviera(campusWidth,campusDepth);
    this.shoreLife=createShoreLife(campusWidth,campusDepth);
    this.lake=createLake(campusWidth,campusDepth,this.riviera.root,this.riviera.ship,this.shoreLife.boats);
    this.environmentGroup.add(this.riviera.root,this.lake.root,this.shoreLife.root);

    // 2. Concrete Campus Podium Under the Grid (strictly lower than tile surface to prevent z-fighting)
    const concreteTex = withRepeat(concreteTexture(), 10, 10);
    const plinthMat = new THREE.MeshStandardMaterial({
      map: concreteTex,
      color: 0xECE4D4,
      roughness: 0.78,
      metalness: 0.04,
    });
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(campusWidth + 3.2, 0.24, campusDepth + 3.2),
      plinthMat
    );
    plinth.position.set(0, -0.24, 0);
    plinth.receiveShadow = true;
    this.environmentGroup.add(plinth);

    // Architectural travertine perimeter curb & coping around North and West foundation edges
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xC6BFA9, roughness: 0.76 });
    const promenade=createCampusPromenade(campusWidth,campusDepth);
    this.environmentGroup.add(promenade);

    // 3. Perimeter Asphalt Two-Lane Roadway (South & East Borders)
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xF5F2E8 });


    // Art-only site architecture plan (computed first so roadside curbs break cleanly at crosswalk, driveway and roundabouts)
    const site=exteriorSitePlan(campusWidth,campusDepth);
    const net=roadLayout(campusWidth,campusDepth);
    const roadZ=net.roadZ;
    const roadX=net.roadX;
    const roadWidth=5.4;
    // One instance per uninterrupted curb run stopping cleanly at roundabout throats.
    const curbRuns:THREE.Matrix4[]=[];
    const curb=(alongX:boolean,axis:number,startAll:number,endAll:number,cuts:readonly [number,number][])=>{
      let cursor=startAll;
      for(const [start,stop] of [...cuts,[endAll,endAll]].sort((a,b)=>a[0]-b[0])){
        const length=Math.min(start,endAll)-cursor;
        if(length>.2){
          const mid=cursor+length*.5;
          const segment=new THREE.Matrix4().makeScale(alongX?length:.24,.1,alongX?.24:length);
          curbRuns.push(segment.setPosition(alongX?mid:axis,-.17,alongX?axis:mid));
        }
        cursor=Math.max(cursor,stop);
      }
    };

    // World-metre asphalt repeat so straight decks match roundabout rings seamlessly.
    const southRoadTex=withRepeat(asphaltTexture(),net.southDeck.length/4.5,roadWidth/4.5);
    const southRoadMat=new THREE.MeshStandardMaterial({map:southRoadTex,roughness:.84});
    const southRoad=new THREE.Mesh(new THREE.BoxGeometry(net.southDeck.length,.12,roadWidth),southRoadMat);
    southRoad.position.set(net.southDeck.centerX,-.22,roadZ);
    southRoad.receiveShadow=true;
    this.environmentGroup.add(southRoad);

    const driveCut:[number,number]=[site.driveway.x-site.driveway.width/2-.1,site.driveway.x+site.driveway.width/2+.1];
    curb(true,roadZ-roadWidth/2-.12,net.sw.xJoin-.30,campusWidth/2+1.6,[[-2.9,2.9]]);
    curb(true,roadZ+roadWidth/2+.12,net.sw.xJoin-.30,net.se.x-4.05,[[-2.9,2.9],driveCut]);

    const eastRoadTex=withRepeat(asphaltTexture(),roadWidth/4.5,net.eastDeck.length/4.5);
    const eastRoadMat=new THREE.MeshStandardMaterial({map:eastRoadTex,roughness:.84});
    const eastRoad=new THREE.Mesh(new THREE.BoxGeometry(roadWidth,.12,net.eastDeck.length),eastRoadMat);
    eastRoad.position.set(roadX,-.222,net.eastDeck.centerZ); // Keep the corner clear of coplanar asphalt.
    eastRoad.receiveShadow=true;
    this.environmentGroup.add(eastRoad);

    curb(false,roadX-roadWidth/2-.12,net.ne.zJoin-.30,campusDepth/2+1.6,[]);
    curb(false,roadX+roadWidth/2+.12,net.ne.zJoin-.30,net.se.z-4.05,[]);

    const edging=new THREE.InstancedMesh(new THREE.BoxGeometry(),curbMat,curbRuns.length);
    edging.name="aurelia-cordoli";
    curbRuns.forEach((transform,i)=>edging.setMatrixAt(i,transform));
    this.environmentGroup.add(edging);
    const paint=createRoadDetails(campusWidth,campusDepth);
    this.environmentGroup.add(paint);
    const dm = new THREE.Matrix4();

    // Painted Pedestrian Crosswalk (Zebra Stripes) leading into the campus gate
    const stripes=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.02,4.7),lineMat,7);
    for(let i=0;i<7;i++)stripes.setMatrixAt(i,dm.makeTranslation(-2.4+i*.8,-.15,roadZ));
    this.environmentGroup.add(stripes);
    this.cullExterior=exteriorVisibility(island,promenade,paint,southRoad,eastRoad,edging,stripes);

    const entrance=createEntrance(site.entrance);
    this.avenue=createAvenue(campusWidth,campusDepth,entrance,this.options.avenueSession,southRoadTex);
    this.environmentGroup.add(entrance,this.avenue.root,createParking(site.parking,site.driveway),createUtilityYard(site.utilities));
    this.buildPerimeterLandscaping(campusWidth,campusDepth,roadZ,roadX);
  }

  private buildPerimeterLandscaping(campusW:number,campusD:number,_roadZ:number,_roadX:number){
    const park=createLandscape(perimeterLayout(campusW,campusD),"aurelia-perimeter");
    this.environmentGroup.add(park);
    this.cullPerimeter=landscapeVisibility(park);
  }

  // Terrain, garden tiles and owned parcels.
  private buildTerrain(game: Game) {
    const gardenPoints:GardenPoint[]=[];
    const fields:Field[]=[];
    const survey:GardenPoint[]=[];
    const slabs=[];
    const slabGeo = new THREE.BoxGeometry(TILE_SIZE * 0.992, 0.22, TILE_SIZE * 0.992);

    const paverTex = withRepeat(paverTexture(), 1, 1);
    const matOwnedLot = new THREE.MeshStandardMaterial({
      map: paverTex,
      color: 0xF3ECE0,
      roughness: 0.72,
      metalness: 0.02,
    });
    const gardenTex = withRepeat(grassTexture(), 1.5, 1.5);
    const matGarden = new THREE.MeshStandardMaterial({
      map: gardenTex,
      color: 0xc8e5bb,
      roughness: 0.86,
      metalness: 0.02,
    });
    const plots=campusParcels(game);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const tile = game.tiles[r]?.[c];
        if (!tile) continue;

        const posX = (c - this.cols / 2 + 0.5) * TILE_SIZE;
        const posZ = (r - this.rows / 2 + 0.5) * TILE_SIZE;

        const parcel = plots.find((p) => c >= p.c0 && c < p.c1 && r >= p.r0 && r < p.r1);
        const isOwned = !!parcel && game.owned.includes(parcel.id);
        // Until purchase, a lot is one selectable meadow in either layout.
        if(!isOwned)continue;
        const mat = tile.ground === "garden" ? matGarden : matOwnedLot;

        slabs.push({c,r,x:posX,z:posZ,material:mat});

        // Rich decorative 3D park gardens on garden tiles
        if (tile.ground === "garden" && !tile.roomId && !tile.corridor) {
          gardenPoints.push({x:posX,z:posZ});
        }

      }
    }

    for(const batch of campusTiles(slabGeo,slabs)){
      this.groundGroup.add(batch);
      this.interactiveMeshes.push(batch);
    }
    this.groundGroup.add(createLandscape(gardenLayout(gardenPoints),"aurelia-gardens"));

    // Unowned parcel billboards: "LOTTO DISPONIBILE"
    for (const p of plots) {
      if (game.owned.includes(p.id)) continue;

      const centerX = ((p.c0 + p.c1) / 2 - this.cols / 2) * TILE_SIZE;
      const centerZ = ((p.r0 + p.r1) / 2 - this.rows / 2) * TILE_SIZE;

      const w=(p.c1-p.c0)*TILE_SIZE,d=(p.r1-p.r0)*TILE_SIZE;
      fields.push({x:centerX,z:centerZ,width:w,depth:d});
      const tex=withRepeat(grassTexture(),w/12,d/12);
      const material=new THREE.MeshStandardMaterial({map:tex,color:parcelLandscapeTint(p.id),roughness:.92});
      const land=new THREE.Mesh(new THREE.BoxGeometry(w-.08,.22,d-.08),material);
      land.position.set(centerX,-.11,centerZ);land.receiveShadow=true;
      land.userData={type:"parcel",parcelId:p.id};
      this.groundGroup.add(land,createLandBoundary(centerX,centerZ,w,d));this.interactiveMeshes.push(land);
      // Survey markers define boundaries rather than filling every third tile.
      for(const [x,z] of [[centerX-w/2+.24,centerZ-d/2+.24],[centerX+w/2-.65,centerZ-d/2+.24],[centerX-w/2+.24,centerZ+d/2-.65],[centerX+w/2-.65,centerZ+d/2-.65]] as const)survey.push({x,z});
      const signGroup = new THREE.Group();
      signGroup.position.set(centerX, 0, centerZ);
      signGroup.userData = { type: "parcel", parcelId: p.id };

      const signPost1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x345250, metalness: 0.45, roughness: 0.45 })
      );
      signPost1.position.set(-0.6, 0.9, 0);
      signPost1.castShadow = true;
      signGroup.add(signPost1);

      const signPost2 = signPost1.clone();
      signPost2.position.set(0.6, 0.9, 0);
      signGroup.add(signPost2);

      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.0, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x246A62, roughness: 0.48, metalness: 0.12 })
      );
      signBoard.position.set(0, 1.5, 0);
      signBoard.castShadow = true;
      signGroup.add(signBoard);

      const signHeader = new THREE.Mesh(
        new THREE.BoxGeometry(1.74, 0.24, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xD9A443, roughness: 0.36, metalness: 0.22 })
      );
      signHeader.position.set(0, 1.92, 0);
      signGroup.add(signHeader);
      signGroup.add(createLandPlaque(p));

      this.groundGroup.add(signGroup);
      this.interactiveMeshes.push(signBoard);
    }
    const meadows=createLandscape(fieldLayout(fields),"aurelia-meadows");
    this.groundGroup.add(meadows);
    this.cullMeadows=landscapeVisibility(meadows);
    this.createSurveyorStakes(survey);
  }

  private createSurveyorStakes(points: GardenPoint[]) {
    if(!points.length)return;
    const stakes=new THREE.InstancedMesh(
      new THREE.CylinderGeometry(.03,.04,.72,6),
      new THREE.MeshStandardMaterial({color:0xefe9da,roughness:.65}),points.length);
    const flags=new THREE.InstancedMesh(
      new THREE.BoxGeometry(.22,.13,.025),
      new THREE.MeshStandardMaterial({color:0x288b83,roughness:.35}),points.length);
    const matrix=new THREE.Matrix4();
    points.forEach(({x,z},i)=>{
      stakes.setMatrixAt(i,matrix.makeTranslation(x+.4,.36,z+.4));
      flags.setMatrixAt(i,matrix.makeTranslation(x+.51,.66,z+.4));
    });
    stakes.castShadow=true;
    this.groundGroup.add(stakes,flags);
  }

  // Corridors retain the authoritative M2.1 graph.
  private buildCorridors(game: Game) {
    // All openings, including thresholds, follow the current navigation snapshot.
    const tints=new Map(game.rooms.map(room=>[room.id,ROOM_ART[room.type]?.trim??"#64928C"]));
    const modules=corridorModules(campusNavigation(game),tints);
    this.corridorsGroup.add(createCorridorArchitecture(modules,this.cols,this.rows,TILE_SIZE));
  }

  // ------------------------------------------
  // 4. CLEANROOM BUILDINGS & ADVANCED ARCHITECTURE
  // ------------------------------------------
  private buildRooms(game: Game) {
    const loads=rackStock(game,activeRacks(game));
    const power = powerReport(game);
    this.updateNetworkSignals(game,power);
    for (const room of game.rooms) {
      this.buildSingleRoom(game, room, power, loads);
    }

  }

  private updateNetworkSignals(game:Game,power=powerReport(game)){
    if(this.signalRooms.size)this.roomLabels=this.roomLabels.filter(({sprite})=>!sprite.userData.signal);
    this.clearGroup(this.networkGroup);
    this.signalRooms.clear();
    if(this.lineRoute)return;
    const {paths,badges}=networkSignals(game,power,this.overlayMode,this.selectedRoomId,this.staffTrace,shop=>workshopPlan(game,shop).trip,()=>automationStatus(game).active);
    for(const path of paths)this.networkGroup.add(lineRouteMarkers(path,this.cols,this.rows));
    for(const {room,label,color} of badges){
      const sprite=this.activityLabel(label,color,51);
      const {minX,maxX,minZ,maxZ}=this.roomStaffBounds(room);
      const roomBox=new THREE.Box3(new THREE.Vector3(minX,0,minZ),new THREE.Vector3(maxX,2.4,maxZ));
      sprite.position.set((minX+maxX)/2,2.8,(minZ+maxZ)/2);
      sprite.userData.signal=true;
      sprite.frustumCulled=false;
      sprite.renderOrder=991;
      this.networkGroup.add(sprite);
      this.signalRooms.add(room.id);
      this.roomLabels.push({id:room.id,sprite,roomBox,priority:5});
    }
  }

  private staffWorld(cell:{c:number;r:number}){
    return new THREE.Vector3((cell.c-this.cols/2+0.5)*TILE_SIZE,0.16,(cell.r-this.rows/2+0.5)*TILE_SIZE);
  }

  private roomStaffBounds(room:Room):BoundsXZ{
    return {minX:(room.c-this.cols/2)*TILE_SIZE,maxX:(room.c+room.w-this.cols/2)*TILE_SIZE,minZ:(room.r-this.rows/2)*TILE_SIZE,maxZ:(room.r+room.h-this.rows/2)*TILE_SIZE};
  }
  private rememberStaffObstacle(room:Room,objects:THREE.Object3D[],stationIndex?:number){
    const bounds=new THREE.Box3();
    for(const obj of objects){obj.updateWorldMatrix(true,true);bounds.union(new THREE.Box3().setFromObject(obj));}
    if(bounds.isEmpty())return;
    this.labelObstacles.push(bounds);
    const b={minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z};
    const station=stationIndex!==undefined;
    const shadow=floorContact(this.roomStaffBounds(room),b,station);
    // The espresso plinth projects beyond the cabinet. Use its body at
    // knee height on the serving side only, preserving the full bounds for
    // placement, shadows, labels and all other faces of the station.
    if(stationIndex!==undefined&&room.slots[stationIndex]?.item?.defId==="espresso"){
      const machine=objects[0]!;
      const edge=machine.localToWorld(new THREE.Vector3(0,0,.445));
      if(Math.cos(machine.rotation.y)>.5)b.maxZ=edge.z;
      else if(Math.cos(machine.rotation.y)<-.5)b.minZ=edge.z;
      else if(Math.sin(machine.rotation.y)>.5)b.maxX=edge.x;
      else b.minX=edge.x;
    }
    const obstacles=this.staffObstacles.get(room.id)??[];obstacles.push(b);this.staffObstacles.set(room.id,obstacles);
    if(stationIndex!==undefined){
      const key=room.id+":"+stationIndex;
      this.staffStationBounds.set(key,b);
      if(objects[0]){
        objects[0].userData.stationDefId=room.slots[stationIndex]?.item?.defId;
        this.stationModels.set(key,objects[0]);
      }
    }
    if(shadow.width>0&&shadow.depth>0){
      (station?this.contactFootprints:this.furnitureFootprints).push(shadow);
    }
  }
  private planStaffStances(game:Game,rows:StaffPresentation[],orders:CafeOrder[]){
    // When somebody heads out for coffee, don't shuffle a neighbour
    // straight through their path to fill the newly vacated stance.
    const origins=new Set(orders.flatMap(o=>{
      const row=rows.find(p=>p.staffId===o.guestId);
      const start=row?.path[0];
      return !o.quick&&start&&row.path.length>1?[game.tiles[start.r]?.[start.c]?.roomId]:[];
    }));
    const last=origins.size?new Map(this.staffStances):undefined;
    this.staffStances.clear();this.idleRoutes.clear();this.breakVisitors.clear();
    this.visits.clear();this.workPairs.clear();this.waitTargets.clear();this.waitPartners.clear();
    const nav=campusNavigation(game);
    const leads=rows.filter(r=>r.jobId&&r.stationIndex!==null&&(r.pose==="working"||r.pose==="ready"));
    const occupied=new Map<string,PointXZ[]>();
    // Working staff reserve their station frontage first. Stable IDs break ties.
    const ordered=[...rows].sort((a,b)=>Number(b.stationIndex!==null)-Number(a.stationIndex!==null)||a.staffId.localeCompare(b.staffId));
    for(const row of ordered){
      // Use physical room, not assignment: a person en route must remain en route.
      const physicalId=game.tiles[row.cell.r]?.[row.cell.c]?.roomId;
      const room=game.rooms.find(r=>r.id===physicalId);if(!room)continue;
      const entrance=nav.doors.get(room.id);
      if(row.waitingFor&&entrance)this.waitTargets.set(row.staffId,this.staffWorld(entrance.outside));
      const base=this.staffWorld(row.cell),bounds=this.roomStaffBounds(room),obstacles=this.staffObstacles.get(room.id)??[];
      const people=occupied.get(room.id)??[];
      const station=row.roomId===room.id&&row.stationIndex!==null&&["working","ready"].includes(row.pose)?this.staffStationBounds.get(room.id+":"+row.stationIndex):undefined;
      // Keep the doorway clear and spread waiting colleagues along the
      // entrance rather than stacking them all on the same tile.
      const doorSide=nav.doors.get(room.id)?.side;
      const home=base.clone();
      const leaving=row.pose==="walking"&&row.remaining.length>0;
      if(doorSide&&(leaving||isCommonIdle(room.type,row.roomId,room.id,row.pose,row.stationIndex))){
        const horizontal=doorSide==="N"||doorSide==="S";
        const along=horizontal?"x":"z",across=horizontal?"z":"x";
        const sign=home[along]<(horizontal?(bounds.minX+bounds.maxX)/2:(bounds.minZ+bounds.maxZ)/2)?1:-1;
        // Keep a central aisle clear even when the head count changes
        // during an order. The first row must stay out of an exit path.
        const rowIndex=Math.floor(people.length/2);
        const space=.62+(rowIndex%2)*.04;
        home[along]+=sign*(people.length%2===0?space:-space);
        home[across]+=(doorSide==="N"||doorSide==="W"?1:-1)*(.39+.98*rowIndex);
      }
      const old=last?.get(row.staffId);
      if(old?.roomId===room.id&&origins.has(room.id)&&isCommonIdle(room.type,row.roomId,room.id,row.pose,row.stationIndex)&&
        isStaffStanceClear(old.point,bounds,obstacles,people))home.copy(old.point);
      let point=planStaffStance(bounds,home,obstacles,people,station)??planStaffStance(bounds,base,obstacles,[],station);
      const stationId=row.stationIndex===null?null:room.slots[row.stationIndex]?.item?.defId;
      const bar=stationId==="espresso";
      const visitorTable=stationId==="colloqui"||stationId==="tavolo-negoziale";
      const manual=checkedEquipmentLayout(room);
      const machine=station&&row.stationIndex!==null?this.stationModels.get(room.id+":"+row.stationIndex):undefined;
      const front=machine&&stationId?workContactApproach(stationId,machine):null;
      const lead=row.pose==="support"&&row.jobId?leads.find(r=>r.roomId===room.id&&r.jobId===row.jobId):null;
      const coworker=lead&&this.staffStances.get(lead.staffId);
      const workingFace=machine&&stationId&&staffWorkMotion("working",stationId)&&!visitorTable&&!bar;
      if(manual||visitorTable||bar||front||workingFace||coworker){
        const door=nav.doors.get(room.id),entrance=door&&this.staffWorld(door.inside);
        const physical=obstacles.map((b,i)=>({id:String(i),bounds:b}));
        const approaches=station?stationApproaches(station):[];
        // Conversation partners sit opposite the staff member. A barista
        // needs the front of the espresso machine, including in rotated rooms.
        const turn=station&&row.stationIndex!==null&&visitorTable?equipmentPose(room,row.stationIndex,door)?.turn:undefined;
        const preferred:PointXZ[]=turn===undefined?[]:[2,1,3].map(side=>approaches[(side-turn+4)%4]!);
        if(bar&&machine)preferred.push(machine.localToWorld(new THREE.Vector3(0,0,.83)));
        if(front&&machine)preferred.push(front,front.clone().addScaledVector(machine.getWorldDirection(new THREE.Vector3()),.068));
        // When an exact socket is obstructed the operator may still observe
        // the panel from the closest reachable point on its working face.
        if(workingFace&&machine&&station)preferred.push(stationFront(machine,approaches));
        if(coworker?.station){
          // A second operator stands beside the worker, never on the same socket.
          const p=coworker.point,b=coworker.station;
          const dx=(b.minX+b.maxX)/2-p.x,dz=(b.minZ+b.maxZ)/2-p.z;
          const norm=Math.hypot(dx,dz)||1;
          for(const d of [.94,-.94,1.3,-1.3]){
            preferred.push({x:p.x+(dz*d-dx*.18)/norm,z:p.z-(dx*d+dz*.18)/norm});
          }
        }
        const candidates=[...preferred,...(point?[point]:[]),...approaches,...(!station&&entrance?[entrance]:[])];
        const graph=entrance&&interiorWalkGraph(bounds,physical,entrance,candidates);
        point=candidates.find(p=>isStaffStanceClear(p,bounds,obstacles,people)&&!!graph&&!!graph.route(p))??candidates.find(p=>isStaffStanceClear(p,bounds,obstacles)&&!!graph&&!!graph.route(p))??(manual?null:point);
      }
      if(!point)continue;
      if(lead&&coworker?.station&&Math.hypot(point.x-coworker.point.x,point.z-coworker.point.z)<1.9&&
        !this.workPairs.has(lead.staffId)&&idleSegmentClear(point,coworker.point,bounds,obstacles,[])){
        const seed=staffSeed(lead.staffId);
        this.workPairs.set(row.staffId,{lead:false,peer:lead.staffId,seed});
        this.workPairs.set(lead.staffId,{lead:true,peer:row.staffId,seed});
      }
      people.push(point);occupied.set(room.id,people);
      this.staffStances.set(row.staffId,{roomId:room.id,point:new THREE.Vector3(point.x,.16,point.z),station,clear:isStaffStanceClear(point,bounds,obstacles)});
    }
    // Plan against real obstacles and all other routes, not just their end points.
    const members=new Map(game.staff.map(s=>[s.id,s]));
    const claimed=new Map<string,Set<string>>();
    const interests=new Map<string,Interest[]>();
    const busy=new Set(rows.filter(r=>r.stationIndex!==null).map(r=>r.roomId+":"+r.stationIndex));
    // A real welfare stop has priority over a free colleague's local visit.
    for(const row of rows)if(row.loungeVisit)busy.add(row.loungeVisit.roomId+":"+row.loungeVisit.stationIndex);
    for(const a of this.staffAgents)for(const {visit} of a.routePlayback?.stops??[])busy.add(visit.roomId+":"+visit.stationIndex);
    // Reserve the barista and visitor before planning optional outings.
    // Nobody else should claim the pass during this appointment.
    for(const order of orders)busy.add(order.roomId+":"+order.counter);
    for(const row of ordered){
      if(orders.some(o=>o.hostId===row.staffId||!o.quick&&o.guestId===row.staffId))continue;
      const stance=this.staffStances.get(row.staffId),room=game.rooms.find(r=>r.id===stance?.roomId);
      const person=members.get(row.staffId);
      if(!stance||!room||!person||person.course||person.recovery||person.leave>0||
        !isCommonIdle(room.type,row.roomId,room.id,row.pose,row.stationIndex))continue;
      const reserved=[...this.staffStances].filter(([id,s])=>id!==row.staffId&&s.roomId===room.id)
        .flatMap(([id,s])=>[[s.point] as IdleRoute,...(this.visits.get(id)??[]).map(v=>v.seat?[...v.route,v.seat.target]:v.route)]);
      const obstacles=this.staffObstacles.get(room.id)??[],bounds=this.roomStaffBounds(room);
      const taken=claimed.get(room.id)??new Set<string>();
      claimed.set(room.id,taken);
      let places=interests.get(room.id);
      if(!places){
        const panes=this.roomEnvelopes.find(e=>e.root.userData.roomId===room.id)?.glazing;
        places=roomInterests(bounds,nav.doors.get(room.id)?.side,panes);
        const shell=this.buildingsGroup.children.find(o=>o.userData.roomId===room.id);
        const center=(b:BoundsXZ)=>({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2});
        const corner=shell?.getObjectByName("aurelia-hq-refreshments");
        if(corner?.parent){
          const b=new THREE.Box3().setFromObject(corner.parent);
          const box={minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z};
          if(!b.isEmpty())places.push({key:"coffee",kind:"refreshment",look:center(box),spots:stationApproaches(box)});
        }
        // Placed notices are points of interest even when their wall is cut away.
        shell?.traverse(obj=>{
          if(!obj.name.startsWith("aurelia-wall-")||obj.userData.ownedIndex===undefined)return;
          const look=obj.getWorldPosition(new THREE.Vector3()),spot=obj.localToWorld(new THREE.Vector3(0,0,.81));
          places!.push({key:"wall-"+obj.userData.ownedIndex,look,spots:[spot],kind:"notice"});
        });
        for(const [index,{item}] of room.slots.entries()){
          const key=room.id+":"+index,b=this.staffStationBounds.get(key),machine=this.stationModels.get(key);
          if(!item||!b||!machine||busy.has(key)||!acceptsContact(machine))continue;
          const id=item.defId;
          // The café owns its counter. A generic leisure animation would
          // produce another cup even when the barista has been reassigned.
          if(room.type==="cafe"&&id==="banco-rapido")continue;
          const common=["canteen","lounge","arcade","cafe"].includes(room.type);
          const front=workContactApproach(id,machine);
          const contact=front&&isStaffStanceClear(front,bounds,obstacles)?front:
            front?.addScaledVector(machine.getWorldDirection(new THREE.Vector3()),.065);
          const seats=common?leisureSpots(id,machine,b):[];
          places.push({key,kind:common?"rest":"station",id,look:center(b),spots:stationApproaches(b),contact,
            furniture:seats.length?{box:b,seats}:undefined});
        }
        interests.set(room.id,places);
      }
      const allowed=places.filter(p=>(!p.furniture||!person.roomId)
        &&(p.kind!=="refreshment"||mayVisitRefreshment(room.type,row.role))
        &&(p.kind!=="station"||person.roomId||room.type==="hq"&&(p.id==="agenda"||p.id==="scrivania")));
      const visits=planRoutine({person,type:room.type,home:stance.point,room:bounds,blocks:obstacles,reserved,places:allowed,claimed:taken,seed:staffSeed(row.staffId),waitingFor:row.waitingFor});
      this.visits.set(row.staffId,visits);
      if(visits.some(v=>v.kind==="refreshment"))this.breakVisitors.add(row.staffId);
      if(visits[0])this.idleRoutes.set(row.staffId,visits[0].route);
    }
    this.socialGroups.clear();
    const candidates=ordered.flatMap(row=>{
      const s=this.staffStances.get(row.staffId),visits=this.visits.get(row.staffId);
      const member=members.get(row.staffId);
      return s?[{id:row.staffId,roomId:s.roomId,point:s.point,outings:visits?.map(v=>v.seat?[...v.route,v.seat.target]:v.route),
        eligible:!!visits,trait:member?.trait,energy:member?.energy,morale:member?.morale}]:[];
    });
    const rooms=new Map(game.rooms.map(r=>[r.id,{bounds:this.roomStaffBounds(r),obstacles:this.staffObstacles.get(r.id)??[]}]));
    const groups=planSocialGroups(candidates,rooms);
    const previousAges=this.socialAges;
    this.socialAges=new Map();
    const reasons=new Map(rows.map(r=>[r.staffId,r.waitingFor]));
    for(const group of groups){
      // A member's new order or layout invalidates the shared clock, so
      // everyone affected walks back from the actual point they reached.
      group.key=JSON.stringify([group.key,group.members.map(id=>[reasons.get(id),this.visits.get(id)?.map(v=>
        [v.key,v.gear,v.seat?.index,v.seat?.target.x,v.seat?.target.z,v.route.map(p=>[p.x,p.z])])])]);
      // In the same QC queue, let the second operator look to a nearby
      // colleague after the first checks the time. Never address a distant peer.
      for(const pair of new Set(group.rounds[0]!.values())){
        if(!pair.travel&&reasons.get(pair.a)==="quality"&&reasons.get(pair.b)==="quality")
          this.waitPartners.set(pair.b,pair.a);
      }
      for(const id of group.members)this.socialGroups.set(id,group);
      this.socialAges.set(group.key,previousAges.get(group.key)??0);
    }
  }
  private idleRoutineKey(row:StaffPresentation){
    const stance=this.staffStances.get(row.staffId);
    const room=this.currentGame?.rooms.find(r=>r.id===stance?.roomId);
    if(!stance||!room||!this.visits.has(row.staffId))return null;
    return JSON.stringify([stance.roomId,stance.point.x,stance.point.z,row.roomId,row.waitingFor,this.visits.get(row.staffId)?.map(v=>[v.key,v.gear,v.seat?.index,v.seat?.target.x,v.seat?.target.z,v.route.map(p=>[p.x,p.z])]),this.socialGroups.get(row.staffId)?.key??null,this.breakVisitors.has(row.staffId)]);
  }
  private staffStation(row:StaffPresentation):THREE.Vector3{
    return this.staffStances.get(row.staffId)?.point??this.staffWorld(row.cell);
  }
  /** Follow the same swept clearance graph against actual visual meshes.
   * In manually arranged rooms never fall back to a straight line through a machine. */
  private followInteriorWalk(agent:StaffAgent,room:Room,target:THREE.Vector3,budget:number):boolean{
    const bounds=this.roomStaffBounds(room),obstacles=(this.staffObstacles.get(room.id)??[]).map((b,i)=>({id:String(i),bounds:b}));
    const key=JSON.stringify([this.sceneBuilds,room.id,target.x,target.z]);
    if(agent.localWalk?.key!==key){
      const start={x:agent.currentPos.x,z:agent.currentPos.z},goal={x:target.x,z:target.z};
      const route=walkSegmentClear(bounds,obstacles,start,goal)?[start,goal]:interiorWalkGraph(bounds,obstacles,start,[goal])?.route(goal)??null;
      agent.localWalk={key,route,index:1};
    }
    const walk=agent.localWalk;
    if(!walk?.route)return false;
    const left=Math.max(0,budget);
    // Stop at each turn for one frame: never visually cut across a corner.
    if(walk.index<walk.route.length&&left>1e-8){
      const p=walk.route[walk.index]!,dx=p.x-agent.currentPos.x,dz=p.z-agent.currentPos.z,d=Math.hypot(dx,dz);
      if(d<=left+1e-8){agent.currentPos.set(p.x,target.y,p.z);walk.index++;}
      else {agent.currentPos.x+=dx*left/d;agent.currentPos.z+=dz*left/d;}
    }
    return true;
  }
  private updateStaffAttire(agent:StaffAgent){
    const game=this.currentGame;if(!game)return false;
    const c=Math.floor(agent.currentPos.x/TILE_SIZE+this.cols/2),r=Math.floor(agent.currentPos.z/TILE_SIZE+this.rows/2);
    const attire=staffAttireAt(game,agent.id,{c,r},agent.routePlayback?.pending);
    const service=game.rooms.find(r=>r.type==="workshop"&&r.id===agent.roomId)?.serviceLog;
    const repairKit=service?.week===game.week&&service.worker===agent.id;
    const member=game.staff.find(s=>s.id===agent.id),badge=member?.qualification??"";
    if(agent.rig.root.userData.qualification===badge&&agent.rig.root.userData.attire===attire&&agent.rig.root.userData.repairKit===repairKit)return false;
    const old=agent.rig;
    // Keep agent/group identity, position, route and walk phase; replace only owned art.
    agent.rig=createStaffRig(agent.role,agent.id,attire,member?.name,repairKit,badge);
    agent.group.remove(old.root);this.disposeHierarchy(old.root);agent.group.add(agent.rig.root);
    this.staffEvidenceDirty=true;
    return true;
  }
  private stationWorkMotion(row:StaffPresentation,pose:StaffPresentation["pose"]){
    const stance=this.staffStances.get(row.staffId);
    if(pose==="support")return staffWorkMotion(pose);
    if(!stance?.station||stance.roomId!==row.roomId||row.stationIndex===null)return null;
    const room=this.currentGame?.rooms.find(r=>r.id===row.roomId);
    if(!room)return null;
    // staffPresentation already verifies the assignment, including lessons,
    // a QC self-check, and service calls that do not carry a production job.
    const machine=this.stationModels.get(room.id+":"+row.stationIndex);
    if(!machine||!acceptsContact(machine)||!stance.clear)return null;
    return staffWorkMotion(pose,room.slots[row.stationIndex]?.item?.defId);
  }
  private assignedKey(agent:StaffAgent,row:StaffPresentation){
    if(row.stationIndex===null||!row.roomId||!(row.pose==="working"||row.pose==="resting"))return;
    const person=this.currentGame?.staff.find(s=>s.id===agent.id);
    const course=row.pose==="working"&&person?.course?.mode;
    if(!course&&!(row.pose==="resting"&&person?.recovery&&!person.recovery.returning))return;
    return row.roomId+":"+row.stationIndex+":"+(course?(person?.course?.second?"right":"left"):"recovery");
  }
  private seatAssigned(agent:StaffAgent,row:StaffPresentation,time:number,reduced:boolean,dt:number){
    const key=this.assignedKey(agent,row);
    if(!key){agent.assignedSeat=undefined;return false;}
    const slot=row.roomId+":"+row.stationIndex,desk=this.stationModels.get(slot);
    const room=this.currentGame?.rooms.find(r=>r.id===row.roomId),own=this.staffStationBounds.get(slot);
    if(!desk||!room||!own)return false;
    const previous=agent.assignedSeat;
    if(previous?.key!==key||previous.model!==desk.uuid||previous.route[0]!.x!==agent.currentPos.x||previous.route[0]!.z!==agent.currentPos.z){
      agent.assignedSeat=assignedPath(key,row.pose==="working"?"lesson":"recovery",key.endsWith("right")?1:-1,
        agent.currentPos,desk,this.roomStaffBounds(room),this.staffObstacles.get(room.id)??[],own)??undefined;
      // Recheck clearance on rebuild without restarting the seated performance.
      if(previous?.key===key&&agent.assignedSeat){
        const next=agent.assignedSeat;
        next.elapsed=previous.elapsed>=previous.travel?next.travel+(previous.elapsed-previous.travel)
          :next.travel*previous.elapsed/previous.travel;
      }
    }
    return !!agent.assignedSeat&&playAssignedSeat(agent,agent.assignedSeat,time,dt*this.staffSpeed,reduced);
  }
  private serveEspresso(agent:StaffAgent,row:StaffPresentation,time:number,reduced:boolean){
    if(row.pose!=="working"||row.stationIndex===null||!row.roomId)return false;
    const room=this.currentGame?.rooms.find(r=>r.id===row.roomId);
    if(room?.type!=="cafe"||room.slots[row.stationIndex]?.item?.defId!=="espresso")return false;
    const machine=this.buildingsGroup.children.find(o=>o.userData.roomId===row.roomId)?.children.find(o=>o.userData.equipmentSlot===row.stationIndex);
    if(!machine)return false;
    const front=machine.localToWorld(new THREE.Vector3(0,0,.83));
    // A manually placed counter may have its working face turned to a wall.
    // Keep the safe side stance in that case, never snap through the counter.
    if(front.distanceTo(agent.currentPos)>.4)return false;
    agent.group.position.copy(front);
    agent.group.rotation.y=machine.rotation.y+Math.PI;
    poseCounterStaff(agent.rig,"espresso",1,time,reduced);
    return true;
  }
  private contactAtStation(agent:StaffAgent,row:StaffPresentation,time:number,reduced:boolean,strength:number,peer?:THREE.Vector3,signal=0){
    if(row.stationIndex===null||row.pose!=="working"||!row.roomId)return false;
    const machine=this.stationModels.get(row.roomId+":"+row.stationIndex);
    const id=this.currentGame?.rooms.find(r=>r.id===row.roomId)?.slots[row.stationIndex]?.item?.defId;
    const stance=this.staffStances.get(row.staffId);
    if(!id||!machine||!acceptsContact(machine)||!stance?.clear||!stance.station||stance.roomId!==row.roomId)return false;
    const cue=peer&&signal>0?(machine.worldToLocal(peer.clone()).x<0?signal:-signal):0;
    if(!poseWorkContact(agent.rig,agent.group,agent.currentPos,machine,id,time,reduced,reduced?1:strength,cue))return false;
    agent.contactKey=row.roomId+":"+row.stationIndex;
    return true;
  }
  /** Reserve a route once per new batch of walks, independent of render
   * order. A selection or stationary camera must never restart the journey. */
  private planTraffic(game:Game,guests:readonly GuestVisit[]=[...this.visitors,...this.couriers]){
    const trips:TrafficTrip[]=[];
    const routes=new Map<string,{agent:StaffAgent;departure:PointXZ[]}>();
    const floorPath=(id:string,roomId:string|undefined,start:PointXZ,end:PointXZ,arriving=false)=>{
      const room=game.rooms.find(r=>r.id===roomId);
      if(!room)return [];
      const bounds=this.roomStaffBounds(room);
      const blocks=(this.staffObstacles.get(room.id)??[]).map((bounds,i)=>({id:String(i),bounds}));
      // Test the final walk inside the room too. A line to a rear place
      // can pass straight through somebody already in the first row.
      const waiting:IdleRoute[]=[];
      for(const other of this.staffAgents){
        if(other.id===id)continue;
        if(arriving){
          const place=this.staffStances.get(other.id);
          if(place&&place.roomId===roomId)waiting.push([place.point]);
        }else waiting.push([other.currentPos]);
      }
      const clear=(a:PointXZ,b:PointXZ)=>idleSegmentClear(a,b,bounds,this.staffObstacles.get(room.id)??[],waiting);
      if(clear(start,end))return [];
      for(const bend of [{x:end.x,z:start.z},{x:start.x,z:end.z}]){
        if(clear(start,bend)&&clear(bend,end))return [bend];
      }
      if(walkSegmentClear(bounds,blocks,start,end))return [];
      return interiorWalkGraph(bounds,blocks,start,[end])?.route(end)?.slice(1,-1)??null;
    };
    for(const a of this.staffAgents){
      const p=a.routePlayback,row=a.presentation;
      if(!p?.pending.length||!row){a.traffic=undefined;continue;}
      const path=[p.cell,...p.pending].map(cell=>{
        const {x,z}=this.staffWorld(cell);
        return {x,z,room:game.tiles[Math.round(cell.r)]?.[Math.round(cell.c)]?.roomId??undefined};
      });
      const first=path[0]!,last=path[path.length-1]!,end=this.staffStation(row);
      const moving=!!a.traffic&&!a.withdraw&&!activeRestStop(p)&&Math.hypot(a.currentPos.x-first.x,a.currentPos.z-first.z)<.001;
      const offset=moving?{x:a.group.position.x-first.x,z:a.group.position.z-first.z}:undefined;
      const start=moving?a.group.position:a.currentPos;
      const approach=moving?[]:floorPath(a.id,first.room,start,first);
      // Leave blocked and manually rearranged layouts to the existing
      // interior walker. Never introduce a straight-line shortcut.
      if(!approach){a.traffic=undefined;continue;}
      const releaseSeconds=a.assignedSeat?a.assignedSeat.elapsed/this.staffSpeed:a.withdraw?Math.max(0,a.withdraw.weight*(a.withdraw.seat?(a.withdraw.seat.kind==="tavolo-mensa"?DINING_SECONDS:.72):a.withdraw.id==="scrivania"?DESK_SECONDS:RELEASE_SECONDS)-(a.withdraw.elapsed??0)):0;
      const release=releaseSeconds*STEPS_PER_WEEK*1000/weekDurationMs(this.staffSpeed);
      const stops=p.stops?.map(s=>({after:s.after,duration:s.remaining}));
      const departure=floorPath(a.id,last.room,last,end,true)??[];
      trips.push({id:a.id,start,path,end,stops,approach,departure,offset,release,priority:moving?1:0});
      routes.set(a.id,{agent:a,departure});
    }
    // Guests are recreated after staff, so use their previous crossings
    // while reconstructing the same map. Existing carts keep their slots.
    const live=guests.filter(g=>g.inTransit).map(g=>g.crossing);
    for(const m of this.activityMotions)if(m.crossing)live.push(m.crossing);
    for(const [id,plan] of planTraffic(trips,live)){
      const {agent,departure}=routes.get(id)!;
      agent.traffic={plan,clock:0,travel:0,departure};
    }
  }
  private settleStaffAgent(agent:StaffAgent,row:StaffPresentation){
    agent.traffic=undefined;posePassing(agent.rig,null);poseServiceGesture(agent.rig,null);
    agent.localWalk=undefined;agent.leavingRoutine=false;agent.withdraw=undefined;agent.contactKey=undefined;agent.leisure=undefined;
    agent.rig.root.userData.intention=null;agent.rig.root.userData.subject=null;agent.rig.root.userData.coordination=null;
    const position=this.staffStation(row);
    const reframe=this.focusedStaffId===agent.id&&!this.staffTrace&&!this.lineRoute&&agent.currentPos.distanceToSquared(position)>.0001;
    agent.currentPos.copy(position);agent.group.position.copy(agent.currentPos);agent.gait=0;
    this.updateStaffAttire(agent);
    const station=this.staffStances.get(row.staffId)?.station;
    if(station)agent.group.rotation.y=Math.atan2((station.minX+station.maxX)/2-agent.currentPos.x,(station.minZ+station.maxZ)/2-agent.currentPos.z);
    const pose=row.pose==="walking"?"idle":row.pose;
    const member=this.currentGame?.staff.find(s=>s.id===agent.id),profile=staffPersonality(member?.trait);
    agent.rig.motionStyle=staffMotionStyle(member?.trait,member?.energy,member?.morale,window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if(!this.seatAssigned(agent,row,this.workTime,true,0)&&!this.serveEspresso(agent,row,this.workTime,true)&&!this.contactAtStation(agent,row,this.workTime,true,1))poseStaffRig(agent.rig,pose,this.workTime*profile.tempo,agent.walkCycle,{gesture:"rest",strength:0,work:this.stationWorkMotion(row,pose)});
    agent.reachAge=agent.contactKey?(agent.rig.root.userData.workContact?.id==="scrivania"?DESK_SECONDS:REACH_SECONDS):0;
    applyStaffExpression(agent.rig,staffExpression(pose,member?.energy,member?.morale),this.workTime,profile,true);
    // A manually advanced week settles the model without playing its walk.
    if(reframe)this.frameFocusedStaff(this.cameraMotion?.toAngle??this.cameraAngle);
  }
  private publishStaffPositions(){
    const selected=this.staffAgents.find(a=>a.id===this.selectedStaffId);
    const appearance=selected?{id:selected.id,attire:selected.rig.root.userData.attire as StaffAttire}:null;
    const key=appearance?appearance.id+":"+appearance.attire:"";
    if(key!==this.reportedSelectedAttire){this.reportedSelectedAttire=key;this.options.onSelectedAttire?.(appearance);}
    this.lastStaffEvidenceMs=performance.now();this.staffEvidenceDirty=false;
    this.renderer.domElement.dataset.staffAgents=JSON.stringify(this.staffAgents.map(a=>{
      const stance=this.staffStances.get(a.id),p=a.group.position,stop=a.routePlayback?activeRestStop(a.routePlayback):undefined;
      return {id:a.id,qualification:a.rig.root.userData.qualification,meshId:a.group.uuid,roomId:a.roomId,pose:a.presentation?.pose,rigPose:a.rig.root.userData.pose,rigVersion:a.rig.root.userData.rigVersion,identity:a.rig.root.userData.identity,motionStyle:a.rig.motionStyle,attire:a.rig.root.userData.attire,expression:a.rig.root.userData.expression??"neutral",stationIndex:a.presentation?.stationIndex,
        position:{x:p.x,y:p.y,z:p.z},ambientGesture:a.rig.root.userData.ambientGesture??null,ambientActivity:a.rig.root.userData.ambientActivity??null,workMotion:a.rig.root.userData.workMotion??null,socialGesture:a.rig.root.userData.socialGesture??null,reaction:a.rig.root.userData.reaction??null,socialPartner:a.rig.root.userData.socialPartner??null,breakVisit:this.breakVisitors.has(a.id),idleDestination:this.idleRoutes.get(a.id)?.at(-1)??null,idleRoute:this.idleRoutes.get(a.id)??null,physicalRoomId:stop?.visit.roomId??stance?.roomId??null,restVisit:stop?.visit??null,seatedActivity:a.rig.root.userData.seatedActivity??null,seatBlend:a.rig.root.userData.seatBlend??0,stance:stance?{x:stance.point.x,z:stance.point.z,clear:stance.clear}:null,
        passing:a.rig.root.userData.passing?.kind??null,leisure:a.leisure?.seat.kind??null,intention:a.rig.root.userData.intention??null,subject:a.rig.root.userData.subject??null,contact:a.rig.root.userData.workContact?.id??null,contactWeight:a.rig.root.userData.workContact?.weight??0,coordination:a.rig.root.userData.coordination??null,
        localWalk:a.localWalk?{route:a.localWalk.route,index:a.localWalk.index}:null,
        settled:!a.routePlayback?.pending.length&&!a.withdraw&&(!a.contactKey||a.rig.root.userData.workContact?.weight>=.999)&&
          (a.contactKey&&a.presentation?.pose==="working"?a.currentPos:p).distanceTo(stance?.point??a.currentPos)<.04};
    }));
  }

  // Agents live in one world-space group, independent of building mesh rebuilds.
  private occupiedCrossings(){
    const live:LiveCrossing[]=[];
    for(const a of this.staffAgents)if(a.traffic)live.push(a.traffic);
    for(const a of this.visitors)if(a.inTransit)live.push(a.crossing);
    for(const a of this.couriers)if(a.inTransit)live.push(a.crossing);
    for(const m of this.activityMotions)if(m.crossing)live.push(m.crossing);
    return live;
  }

  private guestHost(guest:GuestVisit){
    return this.staffAgents.find(a=>{
      const row=a.presentation;
      if(row?.roomId!==guest.roomId||a.withdraw||a.routePlayback?.pending.length||a.rig.root.userData.pose==="walking")return false;
      const place=this.staffStances.get(a.id);
      if(!place?.clear||place.roomId!==guest.roomId||a.group.position.distanceTo(place.point)>.35)return false;
      if(guest.actor.kind==="delivery")return row.pose==="idle"&&a.group.position.distanceTo(guest.floor.stand)<2.6;
      return row.stationIndex===guest.slot&&row.pose==="working";
    });
  }

  private syncGuests(game:Game,previous:GuestVisit[],sameMap:boolean){
    const hq=game.rooms.find(r=>r.type==="hq");
    if(!hq)return;
    const nav=campusNavigation(game),reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for(const room of game.rooms){
      const delivery=room.type==="warehouse"&&room.receipt?.week===game.week;
      const candidates=room.type==="hr"&&room.interviewWeek===game.week?game.candidates.filter(c=>c.shortlist).slice(0,2):[];
      const first=previous.find(v=>!v.departing&&v.roomId===room.id&&v.place==="first");
      if(first&&candidates[1]?.id===first.rig.root.userData.interview)candidates.reverse();
      const client=room.type==="meeting"&&game.partnership?.status==="active"&&game.partnership.roomId===room.id?game.partnership:null;
      if(!delivery&&!candidates.length&&!client)continue;
      if(!delivery&&!roomActivity(game,room)?.crewWorking)continue;
      const station=delivery?"accettazione":candidates.length?"colloqui":"tavolo-negoziale";
      const slot=room.slots.findIndex(s=>s.item?.defId===station);
      const desk=this.stationModels.get(room.id+":"+slot),door=nav.doors.get(room.id);
      if(!desk||desk.userData.unavailable||!door)continue;
      // Only show the last stretch of a real connected corridor, never
      // guess an entrance by drawing a line through a neighbouring room.
      const street=doorRoute(nav,hq.id,room.id).slice(-3).map(c=>this.staffWorld(c));
      if(!street.length)continue;
      const occupied=Array.from(this.staffStances.values()).filter(p=>p.roomId===room.id).map(p=>p.point);
      const floor=planGuestRoute(station,desk,this.staffWorld(door.inside),this.roomStaffBounds(room),
        this.staffObstacles.get(room.id)??[],occupied,door.side);
      if(!floor)continue;
      // Build both reservations before sampling either actor. The shortlist
      // is authoritative, so hiring either person immediately frees their place.
      const visits:GuestVisit[]=[];
      for(const [index,candidate] of (candidates.length?candidates:[undefined]).entries()){
        const actor=candidate?createOfficeGuest(desk,"interview",candidate.role,candidate.id,candidate.name,candidate.id+"/"+game.week)
          :client?createOfficeGuest(desk,"meeting","commercial",client.clientId,client.clientName,client.id)
          :receiptVisitor(room,game.week,desk);
        if(!actor)continue;
        const old=previous.find(g=>!g.departing&&g.roomId===room.id&&g.key===actor.key);
        // Keep a surviving person's turn, including a sit or rise in
        // progress when the player hires the other candidate.
        const place=candidates.length===2?(index?"second":"first"):old?.place;
        const waiting=place==="second"?planInterviewRoute(floor,desk,this.roomStaffBounds(room),
          this.staffObstacles.get(room.id)??[],occupied,door.side)??undefined:undefined;
        if(waiting?.chair){
          const seat=createInterviewSeat(waiting.chair,waiting.angle);
          this.propsGroup.add(seat);
          this.rememberStaffObstacle(room,[seat]);
        }
        // In a packed office the next guest joins at the door once
        // the first has left. Never put a waiting seat in the aisle.
        const entry=place==="second"&&!waiting?street.slice(-1):street;
        const guest=new GuestVisit(room.id,slot,actor,desk,waiting??floor,entry,this.occupiedCrossings(),
          reduced||!this.playbackRate,old,place,waiting);
        if(candidate)guest.rig.root.userData.interview=candidate.id;
        if(client)guest.rig.root.userData.partner=client.id;
        if(!delivery){
          guest.group.userData.exitLayout=this.visitLayout(room);
          guest.group.userData.exitHost=this.staffAgents.find(a=>a.presentation?.roomId===room.id&&a.presentation.stationIndex===slot)?.id;
        }
        visits.push(guest);
        (delivery?this.couriers:this.visitors).push(guest);
        this.propsGroup.add(guest.group);
      }
      for(const guest of visits)this.advanceGuest(guest,0,reduced);
    }
    // A report ending does not instantly remove the people sitting at a
    // table. Recreate only the visual return journey on an unchanged floor.
    if(!sameMap||reduced)return;
    const leaving:GuestVisit[]=[];
    for(const old of previous){
      if(old.actor.kind==="delivery"||(!old.departing&&!this.playbackRate)||!old.group.visible)continue;
      if(this.visitors.some(v=>v.roomId===old.roomId&&v.slot===old.slot))continue;
      if(old.actor.kind==="interview"&&game.staff.some(s=>s.id===old.rig.root.userData.interview))continue;
      const room=game.rooms.find(r=>r.id===old.roomId),desk=this.stationModels.get(old.roomId+":"+old.slot);
      if(!room||!desk||!nav.doors.has(room.id))continue;
      const layout=this.visitLayout(room),before=old.group.userData.exitLayout as string[]|undefined;
      if(!before||layout.some((value,i)=>value&&before[i]!==value))continue;
      const guest=old.departure(desk,[...this.occupiedCrossings(),...leaving.filter(g=>g.inTransit).map(g=>g.crossing)]);
      if(!guest)continue;
      guest.group.userData.exitLayout=layout;
      guest.group.userData.exitHost=old.group.userData.exitHost;
      if(guest.waiting?.chair){
        const seat=createInterviewSeat(guest.waiting.chair,guest.waiting.angle);
        this.propsGroup.add(seat);
        this.rememberStaffObstacle(room,[seat]);
      }
      leaving.push(guest);
      this.propsGroup.add(guest.group);
    }
    this.visitors.push(...leaving);
    for(const guest of leaving)this.advanceGuest(guest,0,reduced);
  }

  private visitLayout(room:Room){
    // Removing a secondary console can end a meeting but frees floor space.
    // Adding or moving an obstacle invalidates the remembered route.
    return [JSON.stringify([room.c,room.r,room.w,room.h,room.decor,room.decorPoses]),
      ...room.slots.map(s=>s.item?JSON.stringify([s.item.defId,s.item.floorPose]):"")];
  }

  private advanceGuest(guest:GuestVisit,seconds:number,reduced:boolean){
    const peer=guest.place?this.visitors.find(v=>v!==guest&&v.departing===guest.departing&&v.roomId===guest.roomId):undefined;
    guest.update(seconds,1000*STEPS_PER_WEEK/weekDurationMs(1),reduced,guest.departing?undefined:this.guestHost(guest),()=>this.occupiedCrossings(),peer);
  }

  private syncCafe(game:Game,orders:CafeOrder[]){
    const previous=this.cafeVisits;
    this.cafeVisits=[];
    for(const visit of previous)visit.stop();
    if(!orders.length)return;
    const nav=campusNavigation(game);
    for(const {roomId,hostId,guestId,quick,espresso,counter} of orders){
      const room=game.rooms.find(r=>r.id===roomId),door=nav.doors.get(roomId);
      const host=this.staffAgents.find(a=>a.id===hostId),guest=this.staffAgents.find(a=>a.id===guestId);
      const machine=this.stationModels.get(roomId+":"+espresso),desk=this.stationModels.get(roomId+":"+counter);
      const brew=this.staffStances.get(hostId)?.point;
      if(!room||!door||!host||!guest||!machine||!desk||!brew||desk.userData.unavailable||machine.userData.unavailable)continue;
      const entrance=this.staffWorld(door.inside);
      const start=quick?entrance:this.staffStances.get(guestId)?.point;
      if(!start)continue;
      const occupied=[...this.staffStances].filter(([id,s])=>id!==guestId&&id!==hostId&&s.roomId===roomId).map(([,s])=>s.point);
      const route=planCafeRoute(start,brew,desk,this.roomStaffBounds(room),this.staffObstacles.get(roomId)??[],occupied,door.side,entrance);
      if(!route)continue;
      if(route.chair){
        const table=createCafeTable(route);this.propsGroup.add(table);
        this.rememberStaffObstacle(room,[table]);
      }
      const visit=new CafeVisit(roomId,guest,host,quick,route,machine.rotation.y+Math.PI,desk.rotation.y+Math.PI,
        this.starterArt.find(e=>e.asset.root===machine)?.asset,this.starterArt.find(e=>e.asset.root===desk)?.asset,
        previous.find(o=>o.roomId===roomId));
      this.propsGroup.add(visit.cup);
      this.cafeVisits.push(visit);
    }
    this.advanceCafe(0,window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  private advanceCafe(dt:number,reduced:boolean){
    for(const visit of this.cafeVisits){
      const path=visit.guest.routePlayback;
      const stop=path&&activeRestStop(path);
      visit.update(dt,stop?.visit.quick&&stop.visit.roomId===visit.roomId?1-stop.remaining/stop.total:null,reduced);
    }
  }

  private restoreSeatPositions(){
    for(const a of this.staffAgents){
      const key=a.withdraw?.key??a.contactKey;
      const contact=a.rig.root.userData.workContact;
      if(key&&contact?.id==="scrivania"){
        const model=this.stationModels.get(key);
        if(model?.userData.stationDefId==="scrivania")positionDeskChair(model,deskPose(contact.weight));
      }
      const rest=a.withdraw?.seat?a.withdraw:a.leisure;
      if(rest?.seat)positionLeisureChair(rest.seat,rest.weight);
      const stop=a.routePlayback&&activeRestStop(a.routePlayback);
      const spot=a.seatApproach?.spot;
      if(stop&&spot&&a.seatApproach?.route){
        const phase=seatPhase(1-stop.remaining/stop.total,window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        positionLeisureChair(spot,phase.sit);
      }
    }
    for(const table of this.diningTables)finishDiningFrame(table);
  }

  private syncStaffAgents(game:Game,topologyChanged:boolean,sameWeek:boolean,
    previousGuests:readonly GuestVisit[],contacts:ReadonlyMap<string,THREE.Matrix4>){
    const rows=staffPresentation(game);
    const orders=cafeOrders(game,rows);
    // Reserve an actual espresso stance for a casual order too. This is a
    // presentation row, never a change to the work report or assignment.
    for(const o of orders)if(!o.quick){
      const host=rows.find(p=>p.staffId===o.hostId)!;
      host.stationIndex=o.espresso;host.pose="ready";
    }
    const previousStances=new Map(this.staffStances);
    this.planStaffStances(game,rows,orders);
    const rebind=(key:string,spot:LeisureSpot)=>rebindLeisure(spot,this.stationModels.get(key),this.staffStationBounds.get(key));
    const ids=new Set(rows.map(r=>r.staffId));
    let replan=topologyChanged||this.staffAgents.some(a=>!ids.has(a.id)&&a.traffic);
    for(const agent of this.staffAgents.filter(a=>!ids.has(a.id))){
      this.staffGroup.remove(agent.group);this.disposeHierarchy(agent.group);this.idleRoutines.delete(agent.id);
    }
    this.staffAgents=this.staffAgents.filter(a=>ids.has(a.id));
    const energyById=new Map(game.staff.map(s=>[s.id,s.energy??100]));
    for(const row of rows){
      let agent=this.staffAgents.find(a=>a.id===row.staffId);
      if(!agent){
        const p=this.staffWorld(row.cell);
        agent=this.createAnimatedStaffAgent(row.staffId,row.role,row.roomId??"corridor",this.staffGroup,p.x,p.y,p.z,[],false);
      }
      // No live pose may retain the model removed by clearGroup(). In
      // particular localToWorld on a detached chair uses room-local space.
      const rest=agent.leisure;
      if(rest){
        const seat=rebind(rest.key,rest.seat);
        agent.leisure=seat?{...rest,seat}:undefined;
      }
      const withdrawal=agent.withdraw;
      if(withdrawal?.seat){
        const seat=rebind(withdrawal.key,withdrawal.seat);
        agent.withdraw=seat?{...withdrawal,seat}:undefined;
      }
      const previous=agent.routePlayback;
      const visit=previous&&activeRestStop(previous)?.visit;
      if(agent.seatApproach?.spot){
        const seat=visit&&rebind(visit.roomId+":"+visit.stationIndex,agent.seatApproach.spot);
        if(seat)agent.seatApproach.spot=seat;
        else{
          if(agent.seatApproach.route){
            // The booked table was moved or sold in pause. Do not leave a
            // seated actor in mid-air or discard the rest of the walk.
            agent.group.position.copy(agent.currentPos);
            poseStaffRig(agent.rig,"idle",this.workTime,agent.walkCycle);
          }
          agent.seatApproach=undefined;
        }
      }
      const contactKey=agent.withdraw?.key??agent.contactKey;
      const model=contactKey&&this.stationModels.get(contactKey);
      if(model)model.updateWorldMatrix(true,false);
      const sameContact=!contactKey||!!(model&&contacts.get(contactKey)?.equals(model.matrixWorld)
        &&model.userData.stationDefId===(agent.withdraw?.id??agent.rig.root.userData.workContact?.id));
      if(!sameContact){agent.withdraw=undefined;agent.contactKey=undefined;}
      const invalidated=topologyChanged&&!!previous?.pending.length;
      // A manual week can be a round trip to a break room. Even if
      // the final cell is identical, the trip has already elapsed.
      const advancedWhilePaused=!this.playbackRate&&!!previous&&
        (!sameWeek||previous.authoritative.c!==row.cell.c||previous.authoritative.r!==row.cell.r);
      agent.routePlayback=syncStaffPlayback(invalidated||advancedWhilePaused?undefined:previous,row);
      if(previous!==agent.routePlayback&&(previous?.pending.length||agent.routePlayback.pending.length))replan=true;
      const sameWork=agent.presentation?.pose===row.pose&&(row.pose==="working"||row.pose==="support")&&agent.presentation.jobId===row.jobId&&
        agent.presentation.roomId===row.roomId&&agent.presentation.stationIndex===row.stationIndex;
      const newPhase=sameWork&&row.pose==="working"&&(agent.presentation?.lastWork?.lotId!==row.lastWork?.lotId||agent.presentation?.lastWork?.phase!==row.lastWork?.phase);
      const leavingWork=!!agent.presentation&&["working","support","ready"].includes(agent.presentation.pose)&&!sameWork;
      if(row.waitingFor!==agent.presentation?.waitingFor||row.roomId!==agent.presentation?.roomId)
        agent.waitAge=this.waitPartners.has(row.staffId)?-.92:0;
      agent.presentation=row;agent.roomId=row.roomId??"corridor";
      const key=this.idleRoutineKey(row),routine=this.idleRoutines.get(row.staffId);
      // A café visit owns its own phase. A repaint of the same room must
      // not move the underlying stance to the visible seat or cup handoff.
      const continuingCafe=orders.some(o=>!o.quick&&o.guestId===row.staffId&&this.cafeVisits.some(v=>
        !v.quick&&v.roomId===o.roomId&&v.guest.id===row.staffId&&v.host.id===o.hostId));
      const preserveIdle=(continuingCafe||!!key&&routine?.key===key)&&!topologyChanged&&!agent.routePlayback.pending.length&&!advancedWhilePaused;
      // If an order interrupts a visit, start at the last clear floor point
      // actually reached. Walk back by the interior graph instead of snapping.
      if(topologyChanged||advancedWhilePaused)agent.withdraw=undefined;
      if(!preserveIdle&&!agent.withdraw&&(agent.lastIdleStop||leavingWork)&&previous&&!topologyChanged&&!advancedWhilePaused){
        if(agent.lastIdleStop)agent.currentPos.copy(agent.lastIdleStop);
        agent.leavingRoutine=true;
        // The seated pose is inside the desk footprint. Reverse the last
        // contact before starting the walk from its verified floor approach.
        const contact=agent.rig.root.userData.workContact;
        if(agent.contactKey&&contact?.weight>0)agent.withdraw={key:agent.contactKey,id:contact.id,weight:contact.weight,
          sampleTime:agent.lastIdleStop?routine?.age:this.workTime};
        const rest=agent.leisure;
        if(rest&&rest.weight>0)agent.withdraw={...rest,id:rest.seat.kind};
      }
      if(!preserveIdle){
        agent.lastIdleStop=undefined;
        if(!sameWork||newPhase)agent.workingTime=0;
        if(!sameWork)agent.reachAge=0;
        const pair=this.socialGroups.get(row.staffId);if(pair)this.socialAges.set(pair.key,0);
        if(key)this.idleRoutines.set(row.staffId,{key,age:0,energy:energyById.get(row.staffId)??100});else this.idleRoutines.delete(row.staffId);
      }
      // In pause, preserve the gesture only when its station is still
      // in the same place. Keep the new order and its routine above.
      if(!this.playbackRate&&sameWeek&&!topologyChanged&&sameContact&&previous===agent.routePlayback){
        if(agent.withdraw)continue;
        const old=previousStances.get(row.staffId),now=this.staffStances.get(row.staffId);
        if(old&&now&&old.clear===now.clear&&old.point.equals(now.point)){
          if(agent.assignedSeat){
            const slot=row.roomId+":"+row.stationIndex,desk=this.stationModels.get(slot);
            desk?.updateWorldMatrix(true,false);
            if(desk&&this.assignedKey(agent,row)===agent.assignedSeat.key&&contacts.get(slot)?.equals(desk.matrixWorld))continue;
          }else if(sameWork&&!newPhase)continue;
        }
      }
      if(!agent.routePlayback.pending.length&&!preserveIdle){
        // Keep the last clear position while entering a station in an automatic
        // layout too. Otherwise the first work tick can snap straight to the
        // controls and each following tick can restart a seated/reaching pose.
        const physicalId=game.tiles[row.cell.r]?.[row.cell.c]?.roomId;
        const room=game.rooms.find(r=>r.id===physicalId);
        const point={x:agent.currentPos.x,z:agent.currentPos.z};
        const atStation=!!this.staffStances.get(row.staffId)?.station||row.pose==="support";
        const keep=!!previous&&this.playbackRate>0&&!advancedWhilePaused&&!!room&&
          (checkedEquipmentLayout(room)||agent.leavingRoutine||row.pose==="walking"||atStation)&&
          walkSegmentClear(this.roomStaffBounds(room),(this.staffObstacles.get(room.id)??[]).map((bounds,i)=>({id:String(i),bounds})),point,point);
        if(!keep)this.settleStaffAgent(agent,row);
        else if(atStation&&agent.currentPos.distanceToSquared(this.staffStation(row))>.0001)agent.leavingRoutine=true;
      }
    }
    this.syncCafe(game,orders);
    if(replan)this.planTraffic(game,previousGuests);
    this.staffBatch.setRigs(this.staffAgents.map(a=>a.rig));this.staffBatch.update();
    this.publishStaffPositions();
    this.invalidate();
  }

  private buildSingleRoom(game: Game, room: Room, power: ReturnType<typeof powerReport>, loads:ReadonlyMap<Gear,RackLoad>) {
    const theme = ROOM_THEMES[room.type] || ROOM_THEMES.pilot;
    const online = roomOnline(game, room);
    const unpoweredList=power.off;
    const activity=roomActivity(game,room);
    const line=room.type==="pack"||room.type==="stability"?packActivity(game,room):undefined;
    const entry=room.type==="gown"||room.type==="sterile"?wardEntry(game,room):undefined;
    const flow=room.type==="quarantine"||room.type==="shipping"
      ? logisticsActive(game,room.type) : undefined;

    const roomW = room.w * TILE_SIZE;
    const roomD = room.h * TILE_SIZE;
    const posX = (room.c + room.w / 2 - this.cols / 2) * TILE_SIZE;
    const posZ = (room.r + room.h / 2 - this.rows / 2) * TILE_SIZE;

    const roomRoot = new THREE.Group();
    roomRoot.position.set(posX, 0, posZ);
    roomRoot.userData = { type: "room", roomId: room.id };

    // Signs, floor inlays, furniture and the wall opening share one plan.
    const {options:decorOpts, starter, furniture, bench}=roomDecorLayout(game,room);
    const reserve:ReserveDisplay={
      ratio:decorOpts.reserveRatio??0,
      flow:power.reserveUsed?-1:power.supply>power.demand&&(decorOpts.reserveRatio??0)<1?1:0,
    };
    const doorSide=decorOpts.door?.side;
    if(decorOpts.door)this.labelObstacles.push(doorwayLabelBounds(posX,posZ,roomW,roomD,decorOpts.door));

    // 1. FLOOR COLOR BASED ON OVERLAY MODE
    const starterTheme = ROOM_ART[room.type]??null;
    let floorColor = online ? (starterTheme ? new THREE.Color(starterTheme.floor).getHex() : theme.floor) : 0x94a3b8;
    let emissiveColor = 0x000000;
    let emissiveInt = 0;

    if (this.overlayMode === "power") {
      const isUnpowered = unpoweredList.some((p) => p.roomId === room.id) || !online;
      floorColor = isUnpowered ? 0xef4444 : 0x06b6d4;
      emissiveColor = isUnpowered ? 0xef4444 : 0x06b6d4;
      emissiveInt = 0.35;
    } else if (this.overlayMode === "quality") {
      floorColor = room.type === "sterile" || room.type === "plant" ? 0x10b981 : 0xf59e0b;
      emissiveColor = floorColor;
      emissiveInt = 0.25;
    } else if (this.overlayMode === "staff") {
      const crew = game.staff.filter((s) => s.roomId === room.id);
      const def = roomDef(room.type);
      floorColor = def.role && crew.length === 0 ? 0xf59e0b : 0x10b981;
      emissiveColor = floorColor;
      emissiveInt = 0.3;
    }

    // Functional matte finish; diagnostic overlays retain a neutral resin base.
    const floorFinish=roomFloorFinish(room.type,this.overlayMode==="normal");
    const surface=room.type==="pilot"&&this.overlayMode==="normal"?pilotResinTexture():roomFinishTexture(floorFinish.surface ?? floorFinish.finish);
    const finishTex=withRepeat(surface,Math.max(1,room.w),Math.max(1,room.h));
    const floorGeo = new THREE.BoxGeometry(roomW * 0.98, 0.16, roomD * 0.98);
    const floorMat = new THREE.MeshStandardMaterial({
      map: finishTex,
      ...(this.overlayMode==="normal"?{aoMap:roomPerimeterAoTexture(),aoMapIntensity:.92}:{}),
      color: floorColor,
      emissive: emissiveColor,
      emissiveIntensity: emissiveInt,
      roughness:floorFinish.roughness,
      metalness:floorFinish.metalness,
    });
    const relief=finishDetail(floorFinish.finish).relief;
    if(this.overlayMode==="normal"&&relief>0){
      floorMat.bumpScale=relief;
      if(this.renderBudget.tier!=="low")floorMat.bumpMap=finishTex;
      this.reliefFloors.add(floorMat);
    }
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = 0.08;
    floorMesh.receiveShadow = true;
    floorMesh.userData = { type: "room", roomId: room.id, finish:floorFinish.finish };
    roomRoot.add(floorMesh);
    // The full room is registered once below: equipment and visible walls can select it.

    if(this.overlayMode==="normal"){
      if(isFoundingRoom(room.type)){
        roomRoot.add(foundingFloor(room.type,roomW,roomD,doorSide));
      }else if(hasPrintedBorder(room.type)){
        roomRoot.add(finishingBorder(room.type,roomW,roomD,doorSide));
      }else if(room.type==="sterile"||room.type==="gown"){
        roomRoot.add(wardBorder(room.type,roomW,roomD,doorSide));
      }else if(room.type==="quarantine"||room.type==="shipping"){
        roomRoot.add(logisticsBorder(room.type,roomW,roomD,doorSide));
      }else if(theme.motif==="hazard"||theme.motif==="dock"){
        const border=pilotStripe(roomW,roomD,doorSide);
        border.name="dispatch-floor-inlay";
        border.material.color.setHex(theme.trim);
        roomRoot.add(border);
      }
    }

    const wallHeight=decorOpts.height;
    const envelope=this.walls.mount(roomRoot,room.id,room.type,room.level,online,starterTheme?.trim??theme.accent,decorOpts);
    const anchors=anchorTiles(room),roomDoor=campusNavigation(game).doors.get(room.id);
    const poses=room.slots.map((_,i)=>equipmentPose(room,i,roomDoor));
    const fittedRoom=room.type==="plant"||room.type==="discovery"?room.type:null;
    // The automatic station nearest the door may be reassigned to a spare tile.
    // Hand-placed stations are already reserved by roomDecorLayout.
    const counter=fittedRoom?serviceCounter(fittedRoom,decorOpts,online,room.slots.flatMap((slot,i)=>{
      const pose=!slot.item?.floorPose&&poses[i];
      return pose?[pose]:[];
    })):null;
    if(online&&this.overlayMode==="normal"&&fittedRoom){
      addInteriorDaylight(floorMat,floorGeo,fittedRoom,roomW,roomD,envelope.glazing,counter?.placement??null);
    }else if(online && this.overlayMode==="normal" && starter && starter.kind!=="warehouse"){
      addInteriorDaylight(floorMat,floorGeo,starter.kind,roomW,roomD,envelope.glazing,furniture);
    }
    if(this.overlayMode==="normal")applyRoomInlay(floorMat,floorGeo,room.type,roomW,roomD,room.level,decorOpts.door);
    envelope.setViewAngle(this.cameraAngle);
    this.roomEnvelopes.push(envelope);

    const furnitureStart=roomRoot.children.length;
    // 4. Starter interiors: optional decorative furniture, never an equipment slot.
    if(starter){
      const builtIn=createStarterInterior(starter,furniture);
      roomRoot.add(builtIn);
      if(furniture&&builtIn.children[0])fitCabinetBehindDecor(envelope.root,furniture.side,builtIn.children[0]);
    }else if(fittedRoom){
      if(counter){
        roomRoot.add(counter.mesh);
        fitCabinetBehindDecor(envelope.root,counter.placement.side,counter.mesh);
      }
    }else if(allowsBenchConsole(room.type)){
      // A decorative terminal can occupy the side approach to a chair.
      const terminal=benchConsole(decorOpts,bench,online,room.slots.flatMap(({item},i)=>{
        const pose=poses[i],size=item&&equipmentFootprint(item.defId,item.level);
        return pose&&size?[{pose,size}]:[];
      }));
      if(terminal){
        roomRoot.add(terminal);
        fitCabinetBehindDecor(envelope.root,"N",terminal);
      }
    }
    this.rememberStaffObstacle(room,roomRoot.children.slice(furnitureStart));
    // M3.2c.1: Lived-in Atelier room decor (plants, water coolers, bins, mats, clocks, corkboards, posters).
    // Each floor prop registers its own tiny corner obstacle; the flat mat stays walkable.
    const decor = createRoomDecor(decorOpts);
    for (const prop of decor.floorProps) {
      // The automatic plant at the corner can cover the lateral access of
      // the paired desk. Never elide a purchased or manually placed object.
      if(room.type==="classroom"&&prop.userData.ownedIndex===undefined&&prop.name==="aurelia-decor-plant"&&
          room.slots.some(({item},i)=>{
            const pose=poses[i];
            if(!pose||!(item?.defId==="banco-coppie"||item?.defId==="postazione-tutor"))return false;
            const p=prop.position.clone().sub(new THREE.Vector3(pose.x-roomW/2,0,pose.z-roomD/2)).applyAxisAngle(new THREE.Vector3(0,1,0),pose.turn*Math.PI/2);
            return Math.abs(Math.abs(p.x)-.85)<.55&&Math.abs(p.z-.45)<.55;
          })){
        this.disposeHierarchy(prop);continue;
      }
      roomRoot.add(prop);
      this.rememberStaffObstacle(room, [prop]);
    }
    if (decor.mat) roomRoot.add(decor.mat);
    if(room.decor?.length){
      const placed:number[]=[];
      roomRoot.traverse(node=>{
        if(node.userData.ownedIndex!==undefined)placed.push(node.userData.ownedIndex);
      });
      envelope.root.userData.placedDecor=placed.sort((a,b)=>a-b);
    }
    // Upgrades belong to the cutaway walls. Keep the whole floor visible
    // and reserve obstacles only for objects that are actually on the floor.
    room.slots.forEach((slot, index) => {
      const tilePos = anchors[index],pose=poses[index];
      if (!tilePos||!pose) return;

      const slotWorldX = pose.x-roomW/2;
      const slotWorldZ = pose.z-roomD/2;

      if (!slot.item) {
        this.createEmptySlotMarker(roomRoot, slotWorldX, 0.16, slotWorldZ,room.id,index);
      } else {
        const shed = unpoweredList.some((h) => h.roomId === room.id && h.index === index);
        const isGearOff = !online || !!room.fault || room.halt > 0 || shed;
        const objectStart=roomRoot.children.length;
        const load=loads.get(slot.item);
        const working=!isGearOff&&(slot.item.defId==="accumulatore"?reserve.flow!==0
          :line!==undefined?line.includes(slot.item.defId)
          :entry!==undefined?wardWorking(slot.item.defId,activity,entry)
          :activity?activity.machineIds.includes(slot.item.defId):flow??true);
        const stop=equipmentStop(online,shed,!!room.fault,room.halt>0,activity?.kind==="blocked",working);
        this.createDedicated3DProp(
          roomRoot,
          slot.item.defId,
          slot.item.mat,
          slot.item.level,
          slotWorldX,
          0.16,
          slotWorldZ,
          !isGearOff,
          working,
          slot.item.defId==="scaffale"?(load?load.units/load.capacity:0):undefined,
          slot.item.defId==="freezer"?coldStorageStatus(game,room):undefined,
          slot.item.defId==="accumulatore"?reserve:undefined,
          stop
        );
        for(const object of roomRoot.children.slice(objectStart)){object.userData.equipmentSlot=index;object.userData.unavailable=isGearOff;object.rotation.y=-pose.turn*Math.PI/2; if(slot.item?.floorPose)object.userData.floorPose={...pose};}
        this.rememberStaffObstacle(room,roomRoot.children.slice(objectStart),index);
      }
    });

    if(activity&&activity.kind!=="idle"&&this.overlayMode==="normal"){
      const receipt=room.type==="warehouse"&&activity.kind==="making"&&room.receipt?.week===game.week&&!room.receipt.issue?room.receipt:null;
      const service=activity.kind==="blocked"&&["hr","meeting","cafe"].includes(room.type);
      const label=receipt?"Scarico +"+receipt.units+" "+MAT_LABEL[receipt.key]:service?serviceBadge(activity.label):activity.label;
      const badge=this.activityLabel(label,activity.kind==="blocked"||activity.kind==="waiting"?"#a96516":"#146c58",service?46:51);
      badge.userData.lesson=room.type==="classroom";
      badge.position.set(0,wallHeight+.65,0);
      roomRoot.add(badge);
      const {minX,maxX,minZ,maxZ}=this.roomStaffBounds(room);
      const roomBox=new THREE.Box3(new THREE.Vector3(minX,0,minZ),new THREE.Vector3(maxX,wallHeight+.24,maxZ));
      // A room may be partly cropped while a clear wall or aisle remains on screen.
      badge.frustumCulled=false;
      this.roomLabels.push({id:room.id,sprite:badge,roomBox,priority:activity.kind==="blocked"?3:activity.kind==="waiting"?2:1});
    }

    this.buildingsGroup.add(roomRoot);
    this.interactiveMeshes.push(roomRoot);
  }

  private createEmptySlotMarker(parent: THREE.Group, x: number, y: number, z: number,roomId:string,index:number) {
    const slotGroup = new THREE.Group();
    slotGroup.position.set(x, y, z);
    slotGroup.name="aurelia-empty-slot";slotGroup.userData.emptySlot={roomId,index};

    // 1. Soft low-profile recessed placement pad
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.016, 0.96),
      new THREE.MeshStandardMaterial({ color: 0xF5F1E6, roughness: 0.68, transparent: true, opacity: 0.82 })
    );
    pad.position.y = 0.009;
    pad.receiveShadow = true;
    slotGroup.add(pad);

    // 2. Slim L-shaped brushed-teal corner markers (single instanced draw)
    const cornerMat = new THREE.MeshStandardMaterial({ color: 0x298A82, roughness: 0.36, metalness: 0.28 });
    const corners = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cornerMat, 8);
    const barLen = 0.20, barW = 0.044, barH = 0.018;
    const m = new THREE.Matrix4();
    let idx = 0;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        m.makeScale(barLen, barH, barW).setPosition(sx * (0.44 - barLen / 2 + barW / 2), 0.020, sz * 0.44);
        corners.setMatrixAt(idx++, m);
        m.makeScale(barW, barH, barLen).setPosition(sx * 0.44, 0.020, sz * (0.44 - barLen / 2 + barW / 2));
        corners.setMatrixAt(idx++, m);
      }
    }
    corners.instanceMatrix.needsUpdate = true;
    corners.computeBoundingSphere();
    slotGroup.add(corners);

    // 3. Clean slender centered plus icon (static when paused)
    const plusMat = new THREE.MeshStandardMaterial({ color: 0x24857E, roughness: 0.42, metalness: 0.16 });
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.064), plusMat);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.016, 0.34), plusMat);
    h.position.y = v.position.y = 0.024;
    slotGroup.add(h, v);
    parent.add(slotGroup);
  }

  // ==========================================
  // DEDICATED PROCEDURAL 3D MODELS FOR ALL 56 GEAR
  // ==========================================
  private createDedicated3DProp(
    parent: THREE.Group,
    defId: string,
    matKey: MatKey | undefined,
    level: number,
    x: number,
    y: number,
    z: number,
    isOnline: boolean,
    working: boolean,
    fill?:number,
    cold?:ColdStorageStatus,
    reserve?:ReserveDisplay,
    stop?:StopReason
  ) {
    if(hasStarterAsset(defId)||hasProductionAsset(defId)){
      const {asset,stats:batch}=batchEquipment(hasStarterAsset(defId)?createStarterAsset(defId,level):createProductionAsset(defId,level,matKey,fill,cold,reserve));
      // Preserve actual slot center and legacy crew clearance; no new placement logic.
      asset.root.position.set(x,y,z);asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const activity:AssetActivity=stop||!isOnline?"offline":working?"working":"idle";
      asset.pose(activity,defId==="espresso"||defId==="banco-rapido"||window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:this.workTime,stop);parent.add(asset.root);
      this.starterArt.push({asset,id:defId,level,activity,batch});
      return;
    }
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const metalMat = new THREE.MeshStandardMaterial({
      color: isOnline ? 0xe2e8f0 : 0x94a3b8,
      metalness: 0.85,
      roughness: 0.2,
    });

    if (defId === "reattore") {
      const radius = 0.22 + level * 0.08;
      const height = 0.65 + level * 0.3;

      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 16), metalMat);
      body.position.y = height / 2 + 0.15;
      body.castShadow = true;
      group.add(body);

      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), metalMat);
      motor.position.y = height + 0.25;
      group.add(motor);
      const handle=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.045,0.065),new THREE.MeshStandardMaterial({color:0x207d69,roughness:0.45}));
      handle.position.y=0.11;motor.add(handle);
      if(working)this.animatedSpinners.push({ mesh: motor, speed: 6 });

      const liquidColor = 0xf59e0b;
      const glassGauge = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, height * 0.6, 8),
        new THREE.MeshStandardMaterial({
          color: isOnline ? liquidColor : 0x64748b,
          emissive: isOnline ? liquidColor : 0x000000,
          emissiveIntensity: working ? 0.65 : isOnline ? 0.08 : 0,
          roughness: 0.1,
        })
      );
      glassGauge.position.set(radius * 0.9, height * 0.5 + 0.15, 0);
      group.add(glassGauge);
      if (working) {
        this.animatedEmissives.push({ mat: glassGauge.material as THREE.MeshStandardMaterial, baseColor: liquidColor, speed: 4 });
      }

      if (level >= 2) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, height * 1.1, 8), metalMat);
        col.position.set(-radius * 1.05, height * 0.55 + 0.15, 0);
        group.add(col);
      }
      if (level >= 3) {
        const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.12, height + 0.3, 0.04), metalMat);
        ladder.position.set(0, (height + 0.3) / 2, radius * 1.02);
        group.add(ladder);
      }
    } else if (defId === "reattore-gmp") {
      const radius = 0.38 + level * 0.08;
      const height = 1.0 + level * 0.35;

      const vessel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 20), metalMat);
      vessel.position.y = height / 2 + 0.25;
      vessel.castShadow = true;
      group.add(vessel);

      const dish = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metalMat);
      dish.position.y = 0.25;
      group.add(dish);

      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI * 2) / 4;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), metalMat);
        leg.position.set(Math.cos(ang) * (radius * 0.88), 0.22, Math.sin(ang) * (radius * 0.88));
        group.add(leg);
      }

      if (level >= 2) {
        const platform = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.8, 0.08, radius * 2.2), metalMat);
        platform.position.y = height * 0.75 + 0.25;
        group.add(platform);
      }
    } else if (defId === "bioreattore") {
      const radius = 0.3 + level * 0.07;
      const height = 0.85 + level * 0.25;

      const vessel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 16), metalMat);
      vessel.position.y = height / 2 + 0.2;
      group.add(vessel);

      const liquidColor = 0x06b6d4;
      const gauge = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, height * 0.7, 8),
        new THREE.MeshStandardMaterial({
          color: isOnline ? liquidColor : 0x475569,
          emissive: isOnline ? liquidColor : 0x000000,
          emissiveIntensity: working ? 0.8 : isOnline ? 0.08 : 0,
        })
      );
      gauge.position.set(radius * 0.9, height * 0.5 + 0.2, 0);
      group.add(gauge);

      const manifold = new THREE.Mesh(new THREE.BoxGeometry(0.18, height * 0.8, 0.12), metalMat);
      manifold.position.set(-radius * 0.95, height * 0.5 + 0.2, 0);
      group.add(manifold);
    } else if (["hplc", "lcms", "sintetizzatore", "saggi", "micro"].includes(defId)) {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.88 + level * 0.12, 0.52),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      tower.position.y = (0.88 + level * 0.12) / 2;
      tower.castShadow = true;
      group.add(tower);

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.24),
        new THREE.MeshBasicMaterial({ color: isOnline ? 0x0284c7 : 0x1e293b })
      );
      screen.position.set(0, 0.58, 0.27);
      group.add(screen);

      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, 0.02),
        new THREE.MeshBasicMaterial({ color: isOnline ? 0x10b981 : 0xef4444 })
      );
      led.position.set(0.2, 0.76, 0.27);
      group.add(led);

      if (defId === "hplc" || defId === "lcms") {
        for (let i = 0; i < 3; i++) {
          const bottle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8),
            new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.6, roughness: 0.1 })
          );
          bottle.position.set(-0.16 + i * 0.16, 0.96 + level * 0.12, 0);
          group.add(bottle);
        }
      }
    } else if (["cappa", "isolatore", "vestizione"].includes(defId)) {
      const cabinet = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 1.15, 0.58),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.3 })
      );
      cabinet.position.y = 0.575;
      cabinet.castShadow = true;
      group.add(cabinet);

      const sash = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 0.56),
        new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.55, roughness: 0.08 })
      );
      sash.position.set(0, 0.52, 0.3);
      group.add(sash);

      if (defId === "isolatore") {
        for (let i = 0; i < 2; i++) {
          const port = new THREE.Mesh(
            new THREE.RingGeometry(0.05, 0.08, 12),
            new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide })
          );
          port.position.set(-0.16 + i * 0.32, 0.42, 0.305);
          group.add(port);
        }
      }
    } else if (defId === "scaffale" || defId === "imp" || defId === "armadietti") {
      const rackHeight = 0.65 + level * 0.35;
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.92, rackHeight, 0.46), frameMat);
      rack.position.y = rackHeight / 2;
      rack.castShadow = true;
      group.add(rack);

      const bottleColor = matKey === "solvent" ? 0x1e40af : matKey === "eccipient" ? 0xf8fafc : 0xb45309;
      const count = level * 2;
      for (let i = 0; i < count; i++) {
        const drum = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8),
          new THREE.MeshStandardMaterial({ color: bottleColor, roughness: 0.3 })
        );
        drum.position.set(-0.25 + (i % 2) * 0.5, 0.2 + Math.floor(i / 2) * 0.32, 0.15);
        group.add(drum);
      }
    } else if (["blister", "astuccio", "riempimento", "fill-sterile", "serial", "baia"].includes(defId)) {
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.36, 0.46),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.3 })
      );
      table.position.y = 0.25;
      table.castShadow = true;
      group.add(table);

      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 })
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(-0.2, 0.55, 0);
      group.add(wheel);
      if(working)this.animatedSpinners.push({ mesh: wheel, speed: 4 });

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), metalMat);
      arm.position.set(0.2, 0.58, 0);
      group.add(arm);
    } else if (defId === "trasformatore" || defId === "generatore") {
      const transformer = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.85 + level * 0.15, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
      );
      transformer.position.y = (0.85 + level * 0.15) / 2;
      transformer.castShadow = true;
      group.add(transformer);

      const coilMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8, roughness: 0.2 });
      for (let i = 0; i < 3; i++) {
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.28, 8), coilMat);
        coil.position.set(-0.22 + i * 0.22, 0.95 + level * 0.15, 0);
        group.add(coil);
      }
    } else if (defId === "pw" || defId === "wfi") {
      const still = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.25, 16), metalMat);
      still.position.y = 0.65;
      still.castShadow = true;
      group.add(still);

      const pipeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.1 });
      const pipe = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 16), pipeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(0, 0.7, 0);
      group.add(pipe);
    } else if (["freezer", "freezer-campioni", "climatica"].includes(defId)) {
      const fridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.15, 0.58),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.2, metalness: 0.4 })
      );
      fridge.position.y = 0.575;
      fridge.castShadow = true;
      group.add(fridge);

      const led = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.12),
        new THREE.MeshBasicMaterial({ color: isOnline ? 0x0284c7 : 0x64748b })
      );
      led.position.set(0, 0.9, 0.3);
      group.add(led);
    } else if (["filtro", "filtro-pilota", "cip"].includes(defId)) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.65), metalMat);
      skid.position.y = 0.225;
      group.add(skid);

      for (let i = 0; i < 2; i++) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.6, 12), metalMat);
        tank.position.set(-0.2 + i * 0.4, 0.65, 0);
        group.add(tank);
      }
    } else if (["letti", "monitor-1", "monitor-2", "pharmacy", "unitdose"].includes(defId)) {
      if (defId === "letti") {
        const bed = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.32, 1.1),
          new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })
        );
        bed.position.y = 0.2;
        bed.castShadow = true;
        group.add(bed);

        const ivPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), metalMat);
        ivPole.position.set(0.38, 0.55, -0.4);
        group.add(ivPole);
      } else {
        const cart = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.45), metalMat);
        cart.position.y = 0.375;
        group.add(cart);

        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.22), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
        screen.position.set(0, 0.6, 0.23);
        group.add(screen);
      }
    } else if (defId === "transpallet") {
      const palletJack = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.35, 0.85),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 })
      );
      palletJack.position.y = 0.2;
      group.add(palletJack);
    } else if (defId === "gabbia") {
      const cage = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.1, 0.85),
        new THREE.MeshStandardMaterial({ color: 0xd97706, wireframe: true })
      );
      cage.position.y = 0.55;
      group.add(cage);
    } else {
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.42, 0.48),
        new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.4 })
      );
      desk.position.y = 0.25;
      desk.castShadow = true;
      group.add(desk);

      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.04), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      mon.position.set(0, 0.58, -0.1);
      group.add(mon);
    }

    // A compact activity lamp on actual production and QC equipment.
    if(["reattore","reattore-gmp","bioreattore","filtro","filtro-pilota","isolatore","bilancia","hplc","banco","lcms","sintetizzatore"].includes(defId)){
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.065,8,6),new THREE.MeshStandardMaterial({
        color:working?0x49d5a5:isOnline?0x64748b:0xc46b53,emissive:working?0x23a57b:0x000000,emissiveIntensity:working?0.65:0
      }));
      lamp.position.set(0.35,0.88,0.29);group.add(lamp);
      if(working)this.animatedEmissives.push({mat:lamp.material,baseColor:0x23a57b,speed:3});
    }
    parent.add(group);
  }

  private layoutRoomLabels(){
    if(!this.roomLabels.length)return;
    const width=this.container.clientWidth,height=this.container.clientHeight;
    if(!width||!height)return;
    const pixelsPerUnit=height/this.currentZoom;
    const labelWidth=Math.max(94,Math.min(152,3.2*pixelsPerUnit));
    const point=new THREE.Vector3();
    const blocked:LabelRect[]=[];
    let safe:LabelRect|undefined;
    let rect:((bounds:THREE.Box3)=>LabelRect)|undefined;
    if(!this.staffTrace||this.signalRooms.size){
      const project=new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
      const scratch=new THREE.Box3();
      rect=(bounds:THREE.Box3):LabelRect=>{
        const {min,max}=scratch.copy(bounds).applyMatrix4(project);
        return {x:(2+min.x+max.x)*width/4,y:(2-min.y-max.y)*height/4,
          width:(max.x-min.x)*width/2,height:(max.y-min.y)*height/2};
      };
      const ui=this.visibleRoomRect();
      safe={x:(ui.left+ui.right)*width/2,y:(ui.top+ui.bottom)*height/2,
        width:(ui.right-ui.left)*width,height:(ui.bottom-ui.top)*height};
      // These bounds are already measured during construction. Do not traverse
      // the meshes again when the camera or the workers move.
      for(const bounds of this.labelObstacles)blocked.push(rect(bounds));
      for(const {sprite} of this.staffStatusBadges)if(sprite.visible){
        sprite.getWorldPosition(point).project(this.camera);
        blocked.push({x:(1+point.x)*width/2,y:(1-point.y)*height/2,
          width:sprite.scale.x*pixelsPerUnit,height:sprite.scale.y*pixelsPerUnit});
      }
      for(const cast of [this.staffAgents,this.visitors,this.couriers])for(const agent of cast){
        if(!agent.group.visible)continue;
        agent.group.getWorldPosition(point).project(this.camera);
        blocked.push({x:(1+point.x)*width/2,y:(1-point.y)*height/2-.55*pixelsPerUnit,
          width:1.04*pixelsPerUnit,height:1.86*pixelsPerUnit});
      }
    }
    // A selected network or technician replaces the ordinary status at each
    // destination. Restore it immediately when the player closes the map.
    const candidates=this.roomLabels.filter(({sprite,id})=>sprite.userData.signal ||
      (!this.staffTrace&&!this.signalRooms.has(id)&&(id!==this.selectedRoomId||!sprite.userData.lesson))).map(({id,sprite,priority,roomBox})=>{
      sprite.getWorldPosition(point);point.project(this.camera);
      const w=Math.min(labelWidth,124),h=w/4;
      sprite.scale.set(w/pixelsPerUnit,h/pixelsPerUnit,1);
      const label={id,x:(point.x+1)*width/2,y:(1-point.y)*height/2,width:w,height:h,priority:priority+(id===this.selectedRoomId?10:0)};
      if(!safe||!rect)return label;
      const bounds=rect(roomBox);
      const anchors=roomLabelAnchors(label,bounds,safe,blocked);
      // A dense room can leave no unobstructed spot. For an explicit route
      // retain the destination above its room, still clear of the HUD and
      // other labels. Ordinary activity always yields to scenery.
      if(sprite.userData.signal)anchors.push(...roomLabelAnchors(label,bounds,safe,[]));
      return {...label,anchors};
    });
    const placed=placeRoomLabels(candidates,width,height);
    this.placedRoomLabels=placed.map(p=>p.id);
    const visible=new Map(placed.map(p=>[p.id,p]));
    for(const {sprite,id} of this.roomLabels){
      const p=visible.get(id);
      sprite.visible=!!p && (!!sprite.userData.signal===this.signalRooms.has(id));
      if(sprite.visible && p){
        // Use the sprite pivot so the logical room anchor never drifts.
        sprite.getWorldPosition(point).project(this.camera);
        sprite.center.set(.5+((1+point.x)*width/2-p.x)/p.width,.5+(p.y-(1-point.y)*height/2)/p.height);
      }
    }
  }
  private activityLabel(label:string,color:string,fontSize=39){
    const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(6,6,500,116,36);ctx.fill();
    ctx.strokeStyle="#fff6e5";ctx.lineWidth=5;ctx.stroke();
    ctx.font="bold "+fontSize+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#ffffff";ctx.fillText(label,256,64,465);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false}));
    sprite.scale.set(3.2,0.8,1);sprite.renderOrder=10;return sprite;
  }
  private trafficPositions(stationaryOnly=false){
    const points=this.staffAgents.filter(a=>a.group.visible&&(!stationaryOnly||!a.traffic)).map(a=>a.group.position);
    for(const list of [this.visitors,this.couriers])for(const g of list){
      if(g.group.visible&&(!stationaryOnly||!g.inTransit))points.push(g.group.position);
    }
    return points;
  }

  private dockLayout(room:Room){
    return JSON.stringify([this.staffObstacles.get(room.id),room.slots.map(s=>[s.item?.defId,s.item?.mat,s.item?.floorPose])]);
  }

  private playProductionEvents(game:Game){
    const report=game.productionReport;if(!report)return;
    if(this.eventWeek!==report.week){
      // Several manual steps can be requested while playback is paused.
      // Keep only the current report instead of stacking frozen shipments.
      if(!this.playbackRate){this.clearGroup(this.activityEffects);this.activityMotions=[];}
      this.eventKeys.clear();this.eventWeek=report.week;this.eventCounts={transfers:0,deliveries:0,fallbacks:0};
    }
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const center=(r:Room)=>new THREE.Vector3((r.c+r.w/2-this.cols/2)*TILE_SIZE,0.8,(r.r+r.h/2-this.rows/2)*TILE_SIZE);
    const add=(object:THREE.Object3D,points:THREE.Vector3[],duration:number,kind:"transfer"|"reward"|"unload",pose?:(fraction:number)=>void,interrupt?:()=>boolean)=>{
      while(this.activityMotions.length>=12){const old=this.activityMotions.shift()!;this.activityEffects.remove(old.object);this.disposeHierarchy(old.object);}
      object.position.copy(points[0]!);if(kind==="transfer")object.rotation.y=sampleTransfer(points,0).angle;
      this.activityEffects.add(object);const motion={object,points,age:0,duration,kind,pose,interrupt,crossing:undefined as LiveCrossing|undefined};
      this.activityMotions.push(motion);this.invalidate();
      return motion;
    };
    for(const room of game.rooms){
      const receipt=room.receipt;
      if(!receipt||receipt.issue||receipt.week!==report.week)continue;
      const key="receipt-"+room.id+"-"+receipt.week;
      if(this.eventKeys.has(key))continue;
      this.eventKeys.add(key);
      const door=campusNavigation(game).doors.get(room.id);
      // A second receipt may arrive before the first animation finishes at high speed.
      const prior=this.activityMotions.findIndex(m=>m.kind==="unload"&&m.object.userData.dock===room.id);
      if(prior>=0){
        const old=this.activityMotions.splice(prior,1)[0]!;
        this.activityEffects.remove(old.object);
        this.disposeHierarchy(old.object);
      }
      const entrance=this.roomEnvelopes.find(e=>e.root.userData.roomId===room.id)?.root.userData.entranceClearance;
      // The receiving-desk courier owns this receipt. Never send a second
      // pallet with the same shipment through them, even on a scene rebuild.
      const deliveredByHand=this.couriers.some(g=>g.roomId===room.id);
      if(door&&!reduced&&entrance?.clear&&!deliveredByHand){
        const origin=this.staffWorld(door.outside),entry=this.staffWorld(door.inside);
        const heading=Math.atan2(entry.x-origin.x,entry.z-origin.z);
        const active=new Set(Array.from(activeRacks(game,receipt.key),r=>r.item));
        const racks=room.slots.flatMap(({item},slot)=>{
          const bounds=this.staffStationBounds.get(room.id+":"+slot);
          return item?.mat&&active.has(item)&&bounds?[{slot,key:item.mat,bounds}]:[];
        });
        const people=()=>this.trafficPositions();
        const run=planRackDelivery(this.roomStaffBounds(room),entry,this.staffObstacles.get(room.id)??[],racks,receipt.key,people());
        const path=run?.points.map(p=>new THREE.Vector3(p.x-origin.x,0,p.z-origin.z).applyAxisAngle(new THREE.Vector3(0,1,0),-heading));
        const unloading=createUnloading(receipt.key,receipt.units,path);
        unloading.root.userData.dock=room.id;
        unloading.root.userData.rackSlot=run?.slot??null;
        unloading.root.rotation.y=heading;
        // A rebuild can move the destination without changing corridor topology.
        const layout=this.dockLayout(room);
        let last=game;
        const interrupt=()=>{
          if(last!==this.currentGame){
            const next=this.currentGame?.rooms.find(r=>r.id===room.id);
            if(!next||this.dockLayout(next)!==layout)return true;
            last=this.currentGame!;
          }
          return unloading.nearPerson(people());
        };
        add(unloading.root,[origin],unloading.duration,"unload",unloading.pose,interrupt);
      }
      // Normal view already shows the receipt in its collision-aware room label.
      if(this.overlayMode!=="normal"){
        const pos=center(room);pos.y=2.8;
        add(this.activityLabel("+"+receipt.units+" "+MAT_LABEL[receipt.key],"#146c58"),[pos],2,"reward");
      }
    }
    if(report.selfChecks){
      for(const [roomId,check] of Object.entries(report.selfChecks)){
        const room=game.rooms.find(r=>r.id===roomId);
        if(!room)continue;
        const key="selfcheck-"+room.id+"-"+report.week;
        if(this.eventKeys.has(key))continue;
        this.eventKeys.add(key);
        const pos=center(room);pos.y=2.8;
        add(this.activityLabel("Autoverifica · "+check.weeks+" sett.","#146c58"),[pos],2,"reward");
      }
    }
    const trips=[
      ...(report.supplies??[]).slice(0,4).map(h=>({...h,kind:"supply" as const})),
      ...(report.handoffs??[]).slice(0,6).map(h=>({...h,kind:"handoff" as const})),
    ];
    for(const h of trips){
      const from=game.rooms.find(r=>r.id===h.fromRoomId),to=game.rooms.find(r=>r.id===h.toRoomId);if(!from||!to)continue;
      const key=productionEffectKey(report.week,h.kind,h.lotId,h.kind==="supply"?from.id:to.id);if(this.eventKeys.has(key))continue;this.eventKeys.add(key);
      const route=corridorRoute(game,from,to);
      const points=route.map(p=>new THREE.Vector3((p.c+0.5-this.cols/2)*TILE_SIZE,.13,(p.r+0.5-this.rows/2)*TILE_SIZE));
      const parked=this.trafficPositions(true);
      for(const m of this.activityMotions)if(m.kind==="unload")parked.push(m.object.position);
      const crossing=!reduced&&bookTransfer(key,points,this.occupiedCrossings(),parked);
      if(!crossing){
        this.eventCounts.fallbacks++;
        // Occupied route, shared threshold or reduced motion.
        const pos=center(to);pos.y=2.6;
        add(this.activityLabel(h.kind==="supply"?"Scorte ricevute":"Campione ricevuto","#197a69"),[pos],1.3,"reward");continue;
      }
      const parcel=createSampleTrolley(h.kind==="supply"?"supplies":"sample");
      this.eventCounts.transfers++;
      const seconds=weekDurationMs(1)/1000/STEPS_PER_WEEK;
      const motion=add(parcel,points,crossing.plan.duration*seconds,"transfer");
      motion.age=crossing.clock*seconds;
      motion.crossing=crossing;
      parcel.visible=motion.age>=0;
    }
    for(const delivery of report.deliveries.slice(0,6)){
      const room=game.rooms.find(r=>r.id===delivery.roomId);if(!room)continue;
      const key=productionEffectKey(report.week,"delivery",delivery.lotId,room.id);if(this.eventKeys.has(key))continue;this.eventKeys.add(key);this.eventCounts.deliveries++;
      const pos=center(room);pos.y=2.8+0.4*(room.level-1);
      add(this.activityLabel(delivery.paidNow?"+"+euro(delivery.amount):"Lotto consegnato","#146c58"),[pos],2.2,"reward");
    }
  }

  // ==========================================
  // ANIMATED 3D STAFF SYSTEM
  // ==========================================
  private createAnimatedStaffAgent(
    id: string,
    role: Role,
    roomId: string,
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    patrolPoints: THREE.Vector3[],
    crewWorking?:boolean
  ) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const rig=createStaffRig(role,id,undefined,this.currentGame?.staff.find(s=>s.id===id)?.name);
    group.add(rig.root);

    parent.add(group);

    const agent: StaffAgent = {
      id,
      role,
      roomId,
      group,
      rig,
      currentPos: new THREE.Vector3(x, y, z),
      targetPos: new THREE.Vector3(x, y, z),
      homePos: new THREE.Vector3(x, y, z),
      patrolPoints,
      patrolIndex:0,
      state: crewWorking===false?"idle":"working",
      fixedStation:crewWorking!==undefined,
      stateTimer: 2 + rig.seed * 4,
      walkCycle: rig.seed * Math.PI * 2,
      seed: rig.seed * 10,
    };

    this.staffAgents.push(agent);
    return agent;
  }

  // ------------------------------------------
  // RENDER LOOP & REAL-TIME ANIMATIONS
  // ------------------------------------------
  private updateAnimations(realDelta: number, _time: number, elapsed=realDelta) {
    const delta=realDelta*this.playbackRate;
    this.advanceConstruction(realDelta);this.advanceEquipmentMotion(realDelta);
    this.workTime+=delta;

    const time=this.workTime;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(delta>0)for(const e of this.starterArt)if(e.activity==="working"&&e.id!=="espresso"&&e.id!=="banco-rapido")e.asset.pose(e.activity,reduced?0:time);
    for (const item of this.animatedSpinners) {
      item.mesh.rotation.y += item.speed * delta;
    }

    for (const em of this.animatedEmissives) {
      em.mat.emissiveIntensity = 0.5 + Math.sin(time * em.speed) * 0.35;
    }

    const sharedClock=this.activityMotions.some(m=>m.kind!=="reward")||
      this.couriers.some(g=>g.inTransit)||this.visitors.some(g=>g.inTransit);
    for(let i=this.activityMotions.length-1;i>=0;i--){
      const motion=this.activityMotions[i]!;
      // Rewards may finish fading in pause. Physical props stay on the
      // same clock as the people who share the corridor.
      if(motion.kind!=="reward"&&!delta)continue;
      motion.age+=motion.kind==="reward"?realDelta:realDelta*this.staffSpeed;
      if(motion.crossing){
        motion.crossing.clock=motion.age*1000*STEPS_PER_WEEK/weekDurationMs(1);
        motion.object.visible=motion.age>=0;
        if(!motion.object.visible)continue;
      }
      const f=Math.min(1,motion.age/motion.duration);
      if(motion.kind==="reward"){
        motion.object.position.copy(motion.points[0]!);if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)motion.object.position.y+=f*.45;
        if((motion.object as THREE.Sprite).isSprite)(motion.object as THREE.Sprite).material.opacity=Math.min(1,(1-f)*4);
      }else if(motion.kind==="unload"){
        motion.pose?.(f);
      }else{
        const sample=sampleTransfer(motion.points,f);motion.object.position.copy(sample.position);motion.object.rotation.y=sample.angle;
      }
      if(f>=1||motion.interrupt?.()){this.activityEffects.remove(motion.object);this.disposeHierarchy(motion.object);this.activityMotions.splice(i,1);}
    }
    this.avenue?.advance(delta>0&&!reduced ? realDelta : 0);
    if(delta===0)return;
    this.expressionTime+=realDelta;
    this.lightRig?.poseChanged();
    this.riviera?.advance(realDelta,reduced);
    this.shoreLife?.advance(realDelta,reduced);
    this.lake?.advance(realDelta,reduced);
    // Keep a single clock for corridor reservations. A costly frame must
    // not make the entire walk trail behind a running production shift.
    const travelSeconds=elapsed>realDelta&&!sharedClock&&!this.staffAgents.some(a=>a.withdraw||a.assignedSeat&&a.traffic||a.routePlayback&&activeRestStop(a.routePlayback))
      ?stationTravelSeconds(realDelta,elapsed,weekDurationMs(this.staffSpeed)/1000/STEPS_PER_WEEK):realDelta;
    const socialReady=new Set<string>(),checkedPairs=new Set<string>();
    const sharedWork=new Map<string,number>();
    if(!reduced){
      const agents=new Map(this.staffAgents.map(a=>[a.id,a]));
      // Only start the exchange after both colleagues have actually arrived.
      // Sample their clocks before advancing either, independent of render order.
      for(const [id,pair] of this.workPairs){
        if(!pair.lead)continue;
        const a=agents.get(id),b=agents.get(pair.peer);
        if(a?.presentation?.pose!=="working"||b?.presentation?.pose!=="support"||
          !a.presentation.jobId||a.presentation.jobId!==b.presentation.jobId||
          [a,b].some(p=>p.withdraw||!p.presentation||!p.routePlayback||p.routePlayback.pending.length||activeRestStop(p.routePlayback)||
          p.currentPos.distanceTo(this.staffStation(p.presentation))>.01))continue;
        const age=Math.min(a.workingTime??0,b.workingTime??0);
        sharedWork.set(id,age);sharedWork.set(pair.peer,age);
      }
      for(const pair of this.socialGroups.values()){
        if(checkedPairs.has(pair.key))continue;checkedPairs.add(pair.key);
        const ready=pair.members.every(id=>{
          const a=agents.get(id),r=a?.presentation;
          return !!(a&&r&&!a.withdraw&&(!r.waitingFor||(a.waitAge??0)>=WAIT_INTRO)&&a.routePlayback&&
            !a.routePlayback.pending.length&&!activeRestStop(a.routePlayback)&&
            this.idleRoutines.has(id)&&a.currentPos.distanceTo(this.staffStation(r))<.01);
        });
        if(ready){socialReady.add(pair.key);this.socialAges.set(pair.key,(this.socialAges.get(pair.key)??0)+realDelta);}
        else this.socialAges.set(pair.key,0);
      }
    }
    let wardrobeChanged=false;
    for(const {host,guest} of this.cafeVisits){
      poseCafe(guest.rig,guest.group,null);poseCafe(host.rig,host.group,null);
    }
    // A chair is driven only by the person currently touching it. Invalidate
    // last frame's pose if the visitor, route or station has disappeared.
    for(const desk of this.officeDesks)positionDeskChair(desk);
    const previousPoses=new Map<string,StaffPoseSnapshot>();
    const members=new Map(this.currentGame?.staff.map(s=>[s.id,s])??[]);
    for(const agent of this.staffAgents){
      const row=agent.presentation,previous=agent.routePlayback;
      if(!row||!previous||!this.currentGame)continue;
      agent.rig.walkFocus=undefined;
      posePassing(agent.rig,null);poseServiceGesture(agent.rig,null);
      previousPoses.set(agent.id,captureStaffPose(agent.rig));
      if(!previous.pending.length)agent.traffic=undefined;
      // Give the departing visitor the aisle before routing the host to
      // their idle point. Do not hold an actual commute or chair release.
      if(!reduced&&!previous.pending.length&&!agent.withdraw&&!agent.assignedSeat){
        const leaving=this.visitors.find(v=>v.departing&&v.group.visible&&v.group.userData.exitHost===agent.id);
        if(leaving){
          const p=leaving.group.position;
          agent.group.rotation.y=turnStaff(agent.group.rotation.y,Math.atan2(p.x-agent.currentPos.x,p.z-agent.currentPos.z),realDelta,reduced);
          agent.rig.root.userData.coordination=null;
          agent.rig.root.userData.intention="idle";
          poseStaffRig(agent.rig,"idle",time,0);
          continue;
        }
      }
      const traffic=agent.traffic;
      if(traffic){
        const dt=travelSeconds*1000*STEPS_PER_WEEK/weekDurationMs(this.staffSpeed);
        traffic.clock+=dt;
      }
      agent.rig.root.userData.coordination=null;
      agent.contactKey=undefined;agent.leisure=undefined;
      if(agent.withdraw){
        const w=agent.withdraw,model=this.stationModels.get(w.key);
        if(w.seat)w.weight-=realDelta/(w.seat.kind==="tavolo-mensa"?DINING_SECONDS:.72);
        else w.elapsed=(w.elapsed??0)+realDelta;
        const grip=w.id==="scrivania"?Math.max(0,w.weight-(w.elapsed??0)/DESK_SECONDS):releaseWeight(w.weight,w.elapsed??0);
        if(!reduced&&model&&w.weight>0&&w.seat){
          poseLeisure(agent.rig,agent.group,w.seat,w.weight,time,1);
          agent.rig.root.userData.intention="withdraw";
          continue;
        }
        if(!reduced&&model&&!w.seat&&model.userData.stationDefId===w.id&&grip>0&&poseWorkContact(agent.rig,agent.group,agent.currentPos,model,w.id,w.sampleTime??time,false,grip)){
          const data=agent.rig.root.userData;
          data.pose="idle";data.intention="withdraw";data.subject=w.id;data.workMotion=null;
          continue;
        }
        agent.withdraw=undefined;
      }
      if(agent.assignedSeat&&(previous.pending.length||agent.assignedSeat.key!==this.assignedKey(agent,row))){
        if(playAssignedSeat(agent,agent.assignedSeat,time,realDelta*this.staffSpeed,reduced,true))continue;
        agent.assignedSeat=undefined;
      }
      const start=agent.currentPos.clone();
      // Return from the room-local stance to the door cell before starting a new corridor path.
      const centre=this.staffWorld(previous.cell);
      const localBudget=realDelta*this.staffSpeed*TILE_SIZE*2.4;
      let blockedLocal=false;
      const approach=(target:THREE.Vector3,budget:number)=>{
        const physicalId=this.currentGame?.tiles[previous.cell.r]?.[previous.cell.c]?.roomId;
        const room=this.currentGame?.rooms.find(r=>r.id===physicalId);
        if(room&&(checkedEquipmentLayout(room)||agent.leavingRoutine)){
          blockedLocal=!this.followInteriorWalk(agent,room,target,budget);
          if(!blockedLocal&&agent.currentPos.distanceTo(target)<.01)agent.leavingRoutine=false;
          return;
        }
        agent.localWalk=undefined;
        const offset=target.clone().sub(agent.currentPos),distance=offset.length();
        if(distance<=budget+1e-6)agent.currentPos.copy(target);
        else agent.currentPos.addScaledVector(offset,localApproachDistance(distance,budget)/distance);
      };
      const sample=traffic&&sampleTraffic(traffic.plan,traffic.clock);
      if(traffic&&sample){
        // Consume only the moving portion of this frame. The visual lane
        // does not change the authoritative cell, path or welfare stops.
        const steps=sample.travel-traffic.travel;
        if(steps>0)agent.routePlayback=advanceStaffPlayback(previous,steps*weekDurationMs(this.staffSpeed)/STEPS_PER_WEEK,true,this.staffSpeed);
        traffic.travel=sample.travel;
        traffic.cue=sample.cue;
        if(sample.travel>0||traffic.clock>=traffic.plan.departure){
          agent.currentPos.copy(this.staffWorld(agent.routePlayback!.cell));
          agent.localWalk=undefined;agent.leavingRoutine=false;
          if(!agent.routePlayback!.pending.length&&traffic.departure.length){
            // Preserve a whole frame at each bend, including on fast forward.
            const goal=this.staffStation(row);
            const id=this.currentGame.tiles[row.cell.r]?.[row.cell.c]?.roomId;
            const key=JSON.stringify([this.sceneBuilds,id,goal.x,goal.z]);
            agent.localWalk={key,route:[agent.currentPos.clone(),...traffic.departure,goal],index:1};
            agent.leavingRoutine=true;
          }
        }else agent.currentPos.set(sample.x,centre.y,sample.z);
      }else if(previous.pending.length){
        if(agent.currentPos.distanceTo(centre)>0.01)approach(centre,localBudget);
        else{
          agent.routePlayback=advanceStaffPlayback(previous,travelSeconds*1000,true,this.staffSpeed);
          agent.currentPos.copy(this.staffWorld(agent.routePlayback.cell));
        }
      }else approach(this.staffStation(row),localBudget);
      if(this.updateStaffAttire(agent))wardrobeChanged=true;
      const member=members.get(agent.id);
      agent.rig.motionStyle=staffMotionStyle(member?.trait,member?.energy,member?.morale,reduced);
      const visual=sample&&agent.routePlayback?.pending.length&&!activeRestStop(agent.routePlayback)
        ?new THREE.Vector3(sample.x,agent.currentPos.y,sample.z):null;
      const movement=visual?visual.clone().sub(agent.group.position):agent.currentPos.clone().sub(start);
      const moving=movement.lengthSq()>1e-8;
      const pose=blockedLocal?"blocked":displayedStaffPose(agent.routePlayback??previous,row);
      const priorVisual=agent.group.position.clone();
      agent.rig.root.userData.intention=null;agent.rig.root.userData.subject=null;
      agent.lastIdleStop=undefined;
      const walk=(distance:number,clock:number)=>{
        agent.gait=gaitEnvelope(agent.gait??0,distance,realDelta,reduced);
        agent.walkCycle+=staffWalkPhase(distance,agent.rig.motionStyle,agent.gait);
        poseStaffRig(agent.rig,"walking",clock,agent.walkCycle,{gesture:"walk",strength:0,gait:agent.gait});
      };
      agent.group.position.copy(visual??agent.currentPos);
      if(sample?.waiting){
        agent.rig.root.userData.intention="yield";agent.rig.root.userData.subject=sample.peer;
        poseStaffRig(agent.rig,"idle",time,agent.walkCycle,{gesture:"rest",strength:0});
        continue;
      }
      const stop=activeRestStop(agent.routePlayback??previous);
      const restRoom=stop?this.currentGame.rooms.find(r=>r.id===stop.visit.roomId):undefined;
      const item=stop&&restRoom?.slots[stop.visit.stationIndex]?.item;
      // A stale path can finish after a sale, power cut or reassignment.
      // Keep the walk and its duration, never serve a nonexistent booking.
      if(stop?.visit.quick&&!row.loungeVisit?.quick){
        poseStaffRig(agent.rig,"resting",0,agent.walkCycle);continue;
      }
      const seatSpec=stop&&item?welfareSeat(item.defId,stop.visit.seat):null;
      if(stop&&restRoom&&seatSpec&&item){
        const furniture=this.buildingsGroup.children.find(o=>o.userData.roomId===restRoom.id)?.children.find(o=>o.userData.equipmentSlot===stop.visit.stationIndex);
        if(furniture){
          const modelKey=restRoom.id+":"+stop.visit.stationIndex;
          const box=this.staffStationBounds.get(modelKey);
          const key=JSON.stringify([modelKey,stop.visit.seat,agent.currentPos.x,agent.currentPos.z,furniture.uuid]);
          if(agent.seatApproach?.key!==key){
            const spot=box&&leisureSpots(item.defId,furniture,box)[stop.visit.seat];
            const open=spot&&(spot.kind!=="tavolo-mensa"||diningTravel(furniture,spot.index)>0);
            const route=open?planSeatApproach(agent.currentPos,spot.approach,this.roomStaffBounds(restRoom),this.staffObstacles.get(restRoom.id)??[]):null;
            agent.seatApproach={key,route,spot};
          }
          const {route,spot}=agent.seatApproach;
          if(route&&spot){
            const approach=spot.approach;
            const progress=1-stop.remaining/stop.total,phase=seatPhase(progress,reduced),sample=sampleIdleRoute(route,phase.approach*idleRouteLength(route));
            agent.group.position.set(sample.point.x,approach.y,sample.point.z);
            if(phase.walk){
              const angle=sample.angle+(progress>.82?Math.PI:0);
              agent.group.rotation.y=turnStaff(agent.group.rotation.y,angle,realDelta,reduced);
              walk(agent.group.position.distanceTo(priorVisual),time);
            }else{
              poseLeisure(agent.rig,agent.group,spot,phase.sit,time,progress,reduced,(stop.visit.seat+this.currentGame.week)%2===0);
            }
            continue;
          }
        }
        // A blocked or missing presentation route never fabricates a seat.
        poseStaffRig(agent.rig,"resting",reduced?0:time,agent.walkCycle);continue;
      }
      agent.seatApproach=undefined;
      if(!moving&&!blockedLocal&&!previous.pending.length&&(this.seatAssigned(agent,row,time,reduced,realDelta)||this.serveEspresso(agent,row,time,reduced)))continue;
      if(moving){
        agent.workingTime=0;agent.reachAge=0;
        const heading=Math.atan2(movement.x,movement.z);
        const bend=traffic&&!reduced?walkBend(traffic.plan,traffic.clock,heading,weekDurationMs(1)/1000/STEPS_PER_WEEK):undefined;
        agent.rig.walkFocus=bend?.look;
        agent.group.rotation.y=turnStaff(agent.group.rotation.y,bend?.hips??heading,traffic?realDelta*this.staffSpeed:realDelta,reduced);
        walk(movement.length(),time);
      }else{
        const station=this.staffStances.get(agent.id)?.station;
        const visitor=!reduced&&station&&this.visitors.length?this.visitors.find(v=>!v.departing&&v.roomId===row.roomId&&v.slot===row.stationIndex&&v.atDesk):undefined;
        if(station&&Math.hypot(agent.currentPos.x-this.staffStation(row).x,agent.currentPos.z-this.staffStation(row).z)<.04){
          const face=visitor?.turning?visitor.group.position:null;
          const x=face?.x??(station.minX+station.maxX)/2,z=face?.z??(station.minZ+station.maxZ)/2;
          agent.group.rotation.y=turnStaff(agent.group.rotation.y,Math.atan2(x-agent.currentPos.x,z-agent.currentPos.z),realDelta,reduced);
        }
        const settled=pose==="walking"?"idle":pose;
        const routine=this.idleRoutines.get(agent.id);
        const data=agent.rig.root.userData;
        const room=this.currentGame.rooms.find(r=>r.id===this.staffStances.get(agent.id)?.roomId);
        const profile=staffPersonality(member?.trait);
        if(!reduced&&row.waitingFor&&!previous.pending.length&&!blockedLocal&&(settled==="waiting"||settled==="blocked")){
          agent.waitAge=(agent.waitAge??0)+realDelta;
          const listener=this.waitPartners.get(agent.id);
          const colleague=listener?this.staffAgents.find(a=>a.id===listener):null;
          const ready=!!(colleague&&!colleague.routePlayback?.pending.length&&!colleague.withdraw&&
            colleague.presentation?.waitingFor==="quality"&&colleague.currentPos.distanceTo(agent.currentPos)<1.9);
          const task=waitCue(row.waitingFor,agent.waitAge,agent.rig.seed,data.attire==="gmp",ready);
          if(task){
            const target=ready?colleague!.currentPos:this.waitTargets.get(agent.id);
            if(target&&task.activity==="seek")agent.group.rotation.y=turnStaff(agent.group.rotation.y,
              Math.atan2(target.x-agent.currentPos.x,target.z-agent.currentPos.z),realDelta,false);
            data.intention="wait";data.subject=row.waitingFor;
            poseStaffRig(agent.rig,settled,agent.waitAge,agent.walkCycle,{gesture:"rest",strength:0,task});
            continue;
          }
          if(agent.waitAge<WAIT_INTRO){
            poseStaffRig(agent.rig,settled,Math.max(0,agent.waitAge),agent.walkCycle);
            continue;
          }
        }
        if(!reduced&&!previous.pending.length&&room&&routine&&(settled==="idle"||settled==="waiting")){
          routine.age+=realDelta;
          const group=this.socialGroups.get(agent.id);
          const turn=group&&socialReady.has(group.key)?socialTurn(group,this.socialAges.get(group.key)!,agent.id):null;
          const pair=turn?.pair,social=turn?.beat;
          const face=(target:PointXZ)=>{
            const dx=target.x-agent.group.position.x,dz=target.z-agent.group.position.z;
            if(Math.hypot(dx,dz)>.015)agent.group.rotation.y=turnStaff(agent.group.rotation.y,Math.atan2(dx,dz),realDelta,false);
          };
          if(social?.hold&&social.position){
            agent.group.position.x=social.position.x;agent.group.position.z=social.position.z;
            agent.lastIdleStop=agent.group.position.clone();
            if(social.face)face(social.face);
            data.intention="conversation";data.subject=social.gesture?.partnerId??(agent.id===pair?.a?pair?.b:pair?.a);
            if(social.walking){
              walk(agent.group.position.distanceTo(priorVisual),routine.age);
              data.ambientGesture="walk";data.socialPartner=data.subject;
            }else{
              const gesture=social.gesture;
              const task=gesture?pairedCue(gesture.kind,gesture.strength,gesture.phase,room.type):null;
              poseStaffRig(agent.rig,settled,routine.age,agent.walkCycle,{gesture:"rest",strength:0,social:gesture,task});
              socialActing(agent.rig,gesture);
            }
            continue;
          }
          // Wait by the meeting point while the other person is still walking.
          // Otherwise the first walker jumps back halfway through a solo visit.
          const age=turn?.age??(group?0:routine.age);
          const sample=sampleRoutine(this.visits.get(agent.id)??[],age,agent.rig.seed,profile.tempo,routine.energy,
            turn?.window);
          const {visit,stop,weight}=sample;
          const beat=sample.beat;
          if(visit&&stop){
            this.idleRoutes.set(agent.id,visit.route);
            agent.group.position.x=stop.point.x;agent.group.position.z=stop.point.z;
            agent.lastIdleStop=agent.group.position.clone();
            data.intention=sample.direction<0?"return":sample.direction?"approach":weight>0?visit.kind:"standby";
            data.subject=visit.gear??visit.key;
            if(sample.direction){
              const angle=stop.angle+(sample.direction<0?Math.PI:0);
              agent.rig.walkFocus=sample.bend?.look;
              agent.group.rotation.y=turnStaff(agent.group.rotation.y,sample.bend?.hips??angle,realDelta,false);
              walk(agent.group.position.distanceTo(priorVisual),routine.age);
              data.ambientGesture="walk";
              continue;
            }
            if(weight>0){
              if(visit.seat){
                poseLeisure(agent.rig,agent.group,visit.seat,weight,routine.age,sample.progress??0);
                agent.leisure={key:visit.key,seat:visit.seat,weight};
                continue;
              }
              face(visit.look);
              const model=visit.contact?this.stationModels.get(visit.key):null;
              if(model&&acceptsContact(model)&&visit.gear&&poseWorkContact(agent.rig,agent.group,agent.lastIdleStop,model,visit.gear,routine.age,false,weight)){
                // An inspection has hand targets but no production reservation.
                agent.contactKey=visit.key;
                data.pose=settled;data.intention="inspection";data.workMotion=null;
                continue;
              }
              poseStaffRig(agent.rig,settled,routine.age,agent.walkCycle,{gesture:"check",strength:weight,
                task:{activity:visit.activity,strength:weight,phase:routine.age*5}});
              if(visit.kind==="refreshment")data.ambientGesture="break";
              continue;
            }
          }
          const task=idleActivity(agent.rig.role,room.type,routine.age,agent.rig.seed,beat.gesture,beat.strength);
          poseStaffRig(agent.rig,settled,routine.age,agent.walkCycle,{...beat,strength:Math.min(1,beat.strength*profile.expressiveness),
            task:task?{...task,strength:Math.min(1,task.strength*profile.expressiveness)}:null});
        }else{
          const atWork=settled==="working"||settled==="support";
          agent.workingTime=atWork?(agent.workingTime??0)+realDelta:0;
          const pair=this.workPairs.get(agent.id);
          const peer=pair?this.staffAgents.find(a=>a.id===pair.peer):undefined;
          const clock=sharedWork.get(agent.id),together=clock!==undefined;
          const friend=peer&&members.get(peer.id);
          const team=pair?.lead?{lead:member?.trait,partner:friend?.trait}:{lead:friend?.trait,partner:member?.trait};
          const task=atWork&&!reduced&&!visitor?.inConversation?workCue(clock??agent.workingTime,pair?.seed??agent.rig.seed,pair?.lead??true,together,
            room?.type==="sterile"||room?.type==="gown"||room?.type==="plant"||agent.rig.role==="operator",team):null;
          if(atWork){
            data.coordination=task?.exchange??null;
            data.intention=together&&task?"handoff":settled;
            data.subject=together&&task?peer?.id:room?.slots[row.stationIndex??-1]?.item?.defId??null;
          }
          if(settled==="support"&&peer&&together){
            const panel=this.staffStances.get(peer.id)?.station;
            const face=panel&&task?.exchange!=="answer"
              ?{x:(panel.minX+panel.maxX)/2,z:(panel.minZ+panel.maxZ)/2}:peer.currentPos;
            const dx=face.x-agent.currentPos.x,dz=face.z-agent.currentPos.z;
            agent.group.rotation.y=turnStaff(agent.group.rotation.y,Math.atan2(dx,dz),realDelta,reduced);
          }
          if(settled==="working"&&row.stationIndex!==null){
            const machine=this.stationModels.get(row.roomId+":"+row.stationIndex);
            if(machine&&acceptsContact(machine)){
              const desk=machine.userData.stationDefId==="scrivania";
              agent.reachAge=Math.min(desk?DESK_SECONDS:REACH_SECONDS,(agent.reachAge??0)+realDelta);
              // The chair controls yaw during the swivel. Feeding that yaw into
              // the ordinary reach gate would repeatedly restart the approach.
              const strength=desk?agent.reachAge/DESK_SECONDS:reachWeight(agent.reachAge,agent.group.rotation.y,machine);
              if(this.contactAtStation(agent,row,time,reduced,strength,
                  together?peer?.currentPos:undefined,task?.exchange?task.strength:0))continue;
            }else agent.reachAge=0;
          }else agent.reachAge=0;
          poseStaffRig(agent.rig,settled,reduced?0:time*profile.tempo,agent.walkCycle,{gesture:"rest",strength:0,work:this.stationWorkMotion(row,settled),task});
        }
      }
    }
    this.wardAccess.advance(this.staffAgents,realDelta*this.staffSpeed,reduced);
    for(const table of this.diningTables)finishDiningFrame(table);
    this.advanceCafe(realDelta*this.staffSpeed,reduced);
    this.followStaff(realDelta,reduced);
    for(const agent of this.staffAgents){
      const member=members.get(agent.id),profile=staffPersonality(member?.trait);
      if(agent.rig.root.userData.pose!=="walking")agent.gait=gaitEnvelope(agent.gait??0,0,realDelta,reduced);
      const data=agent.rig.root.userData;
      applyStaffReaction(agent.rig,staffReaction(data.pose,member?.energy,member?.morale,this.expressionTime,agent.rig.seed,reduced,!!(data.cafeGesture||data.socialGesture||data.ambientActivity||data.seatBlend||data.ambientGesture==="break")));
      const previousPose=previousPoses.get(agent.id);if(previousPose&&!data.cafeGesture)blendStaffPose(agent.rig,previousPose,realDelta,reduced);
      applyStaffExpression(agent.rig,staffExpression(agent.rig.root.userData.pose,member?.energy,member?.morale),this.expressionTime,profile,reduced);
      const flow=agent.traffic;
      if(flow&&!data.cafeGesture&&!reduced&&!agent.withdraw&&!activeRestStop(agent.routePlayback!)){
        posePassing(agent.rig,flow.cue??null);
      }
    }
    if(this.visitors.length||this.couriers.length){
      for(const list of [this.visitors,this.couriers])for(const guest of list){
        this.advanceGuest(guest,realDelta*this.staffSpeed,reduced);
      }
    }
    if(wardrobeChanged)this.staffBatch.setRigs(this.staffAgents.map(a=>a.rig));
    this.staffEvidenceDirty=true;
  }

  private renderLoop() {
    if(this.destroyed||this.isContextLost||!this.visible){this.animFrameId=null;return;}
    this.sleeping=false;

    const now = performance.now();
    const elapsedMs=now-this.lastTime;
    const delta = Math.min(elapsedMs / 1000, 0.1);
    this.lastTime = now;

    this.advanceCameraMotion(now);
    // Smooth fling inertia momentum when releasing finger
    if (!this.cameraMotion&&!this.isDragging && (Math.abs(this.panVelocity.x) > 0.02 || Math.abs(this.panVelocity.z) > 0.02)) {
      const travel=panTravel(delta);
      this.camTarget.x += this.panVelocity.x * travel;
      this.camTarget.z += this.panVelocity.z * travel;
      this.clampCameraTarget();
      this.updateCameraPosition();
      const decay=decayPan(delta);
      this.panVelocity.x *= decay;
      this.panVelocity.z *= decay;
    }

    const continuous=!!this.cameraMotion||this.playbackRate>0||this.isDragging||this.activePointers.size>0||!!this.movingRoomId||this.activityMotions.some(m=>m.kind==="reward")||!!this.construction||!!this.equipmentMotion||Math.abs(this.panVelocity.x)>.02||Math.abs(this.panVelocity.z)>.02;
    if(continuous&&this.wasContinuous&&this.renderBudget.observe(elapsedMs))this.applyPixelRatio();
    if(!continuous&&this.wasContinuous){
      this.renderBudget.resetSamples();
      // Flush the final camera pose and projected handles. While paused there
      // may be no later frame after the last throttled pointer move.
      this.invalidate();
    }
    this.wasContinuous=continuous;
    if(!continuous&&!this.frameDirty){
      this.animFrameId=null;
      this.sleeping=true;
      return;
    }
    this.animFrameId=requestAnimationFrame(this.renderLoop);
    this.updateAnimations(delta, this.expressionTime, elapsedMs/1000);
    // Seats and guests in transit can differ from their nominal station.
    // Re-evaluate only on frames that actually render, after the pose settles.
    const targets=this.sightTargets;
    targets.length=0;
    for(const agent of this.staffAgents)targets.push(agent.group.position);
    const guests=[...this.couriers,...this.visitors].filter(g=>g.group.visible);
    for(const guest of guests)targets.push(guest.group.position);
    if(this.decorMoveGhost)targets.push(this.decorMoveGroup.position);
    const floor=this.moveSight??this.previewSight??this.slotSight;
    let wallsChanged=false;
    for(const envelope of this.roomEnvelopes)if(envelope.setViewAngle(this.cameraAngle,targets,floor))wallsChanged=true;
    for(const entry of this.starterArt){
      if(entry.id==="cabinato"&&updateArcadeView(entry.asset.root,this.cameraAngle,targets))wallsChanged=true;
    }
    if(wallsChanged)this.lightRig?.invalidate();
    try {
      const detail=staffDetail(this.container.clientHeight/Math.max(1,this.currentZoom),this.staffBatch.getDetail(),this.renderBudget.tier);
      this.staffBatch.setDetail(detail);
      if(this.staffGlb.isReady()){
        const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const staffNames=new Map((this.currentGame?.staff??[]).map(s=>[s.id,s.name]));
        const cast=this.staffAgents.map(a=>({id:a.id,role:a.role,name:staffNames.get(a.id),group:a.group,rig:a.rig,gait:a.gait}));
        for(const guest of guests){
          guest.rig.root.visible=false;
          cast.push(guest);
        }
        if(this.staffGlb.update(cast,delta,reduced,this.playbackRate,this.camera))this.lightRig?.invalidate();
      }else{
        this.staffBatch.update(this.playbackRate>0);
      }
      this.updateStaffSelection();
      if(this.staffEvidenceDirty&&(now-this.lastStaffEvidenceMs>=150||!continuous||this.playbackRate===0))this.publishStaffPositions();
      this.lightRig?.beforeRender(this.renderer,now,continuous);
      this.layoutStaffStatusBadges();
      this.layoutRoomLabels();
      // Below ~18 pixels per person the compact body contact is sufficient.
      const close=this.container.clientHeight/this.currentZoom>14;
      const foot=(id:string,group:THREE.Group,floor:number):ContactFootprint=>({
        x:group.position.x,z:group.position.z,y:floor+.004,width:SHOE_SPAN,depth:SHOE_SPAN,
        soles:close?this.staffGlb.soleContact(id,floor):undefined,
      });
      const feet=this.staffAgents.map(a=>foot(a.id,a.group,a.currentPos.y));
      for(const {id,group} of guests)feet.push(foot(id,group,group.position.y));
      this.staffContactShadows?.update(feet);
      this.cullExterior?.(this.camera);
      this.cullPerimeter?.(this.camera);
      this.cullMeadows?.(this.camera);
      this.riviera?.cull(this.camera);
      this.shoreLife?.prepare(this.camera);
      this.lake?.prepare(this.camera,this.renderBudget.tier);
      this.renderer.render(this.scene, this.camera);
      delete this.renderer.domElement.dataset.renderError;
      this.renderedFrames++;this.frameDirty=false;
      this.meter?.record(now,continuous,this.renderBudget.tier);
      // Publish every rebuilt scene on its first successfully rendered frame.
      // A short continuous animation followed by an idle frame must not hide a topology change.
      if(this.lastEvidenceSceneBuilds!==this.sceneBuilds||now-this.lastEvidenceMs>=500||!continuous){
        this.lastEvidenceMs=now;
        this.lastEvidenceSceneBuilds=this.sceneBuilds;
        // Screen-space evidence for real canvas interaction tests, not invisible hit areas.
        const room=this.currentGame?.rooms.find(r=>r.id===this.selectedRoomId);
        const targets=room&&this.currentGame?anchorTiles(room).flatMap((_,index)=>{
          if(!room.slots[index]||room.slots[index]?.item)return [];
          const pose=equipmentPose(room,index,campusNavigation(this.currentGame!).doors.get(room.id));if(!pose)return [];
          const p=new THREE.Vector3((room.c-this.cols/2)*TILE_SIZE+pose.x,.24,(room.r-this.rows/2)*TILE_SIZE+pose.z).project(this.camera);
          return [{roomId:room.id,index,x:(p.x+1)*this.container.clientWidth/2,y:(1-p.y)*this.container.clientHeight/2}];
        }):[];
        this.renderer.domElement.dataset.slotTargets=JSON.stringify(targets);
        const mapGame=this.currentGame;
        this.renderer.domElement.dataset.parcelTargets=JSON.stringify(mapGame?campusParcels(mapGame).filter(p=>!mapGame.owned.includes(p.id)).map(p=>{
          const v=new THREE.Vector3(((p.c0+p.c1)/2-this.cols/2)*TILE_SIZE,1.5,((p.r0+p.r1)/2-this.rows/2)*TILE_SIZE).project(this.camera);
          return {id:p.id,x:(v.x+1)*this.container.clientWidth/2,y:(1-v.y)*this.container.clientHeight/2};
        }):[]);
        this.renderer.domElement.dataset.staffTargets=JSON.stringify(this.staffAgents.flatMap(a=>[
          {kind:"marker",world:this.staffGlb.markerPosition(a.id)??a.rig.marker.getWorldPosition(new THREE.Vector3())},
          {kind:"head",world:a.rig.head.getWorldPosition(new THREE.Vector3())},
          {kind:"chest",world:a.rig.body.localToWorld(new THREE.Vector3(0,.68,0))}
        ].map(({kind,world})=>{const p=world.project(this.camera);return {id:a.id,kind,x:(p.x+1)*this.container.clientWidth/2,y:(1-p.y)*this.container.clientHeight/2};})));
        // Measure the selected figure in CSS pixels, independent of DPR.
        const selected=this.staffAgents.find(a=>a.id===this.selectedStaffId);
        if(selected){
          const toScreen=(v:THREE.Vector3)=>{const p=v.project(this.camera);return {x:(p.x+1)*this.container.clientWidth/2,y:(1-p.y)*this.container.clientHeight/2};};
          const head=toScreen(selected.rig.head.getWorldPosition(new THREE.Vector3()));
          const ground=toScreen(selected.group.getWorldPosition(new THREE.Vector3()));
          this.renderer.domElement.dataset.staffFraming=JSON.stringify({id:selected.id,head,ground,headToGroundPx:Math.hypot(head.x-ground.x,head.y-ground.y),viewport:{width:this.container.clientWidth,height:this.container.clientHeight},detail:this.staffBatch.getDetail()});
        }else delete this.renderer.domElement.dataset.staffFraming;
        const equipmentTargets=room?room.slots.flatMap((slot,index)=>{
          if(!slot.item)return [];
          const parts=this.buildingsGroup.children.find(o=>o.userData.roomId===room.id)?.children.filter(o=>o.userData.equipmentSlot===index)??[];
          if(!parts.length)return [];
          const bounds=new THREE.Box3();for(const part of parts)bounds.expandByObject(part);
          if(bounds.isEmpty())return [];
          const p=bounds.getCenter(new THREE.Vector3()).project(this.camera);
          return [{roomId:room.id,index,x:(p.x+1)*this.container.clientWidth/2,y:(1-p.y)*this.container.clientHeight/2}];
        }):[];
        this.renderer.domElement.dataset.equipmentTargets=JSON.stringify(equipmentTargets);
        if(this.buildDraft){
          this.renderer.domElement.dataset.buildHandles=JSON.stringify(this.resizeHandlePositions(this.buildDraft.target).map(({edge,point})=>{
            const p=point.project(this.camera);
            return {edge,x:(p.x+1)*this.container.clientWidth/2,y:(1-p.y)*this.container.clientHeight/2};
          }));
        }else delete this.renderer.domElement.dataset.buildHandles;
        if(this.resizeDraft){this.renderer.domElement.dataset.roomResizeHandles=JSON.stringify(this.resizeHandlePositions(this.resizeDraft.target).map(({edge,point})=>{const p=point.project(this.camera);return {edge,x:(p.x+1)*this.container.clientWidth/2,y:(1-p.y)*this.container.clientHeight/2};}));}else delete this.renderer.domElement.dataset.roomResizeHandles;
        const moveRoom=this.currentGame?.rooms.find(r=>r.id===this.equipmentMoveDraft?.roomId);
        if(moveRoom&&!this.cameraMotion){const targets=Array.from({length:moveRoom.w*moveRoom.h},(_,i)=>{const x=(i%moveRoom.w+.5)*TILE_SIZE,z=(Math.floor(i/moveRoom.w)+.5)*TILE_SIZE,p=new THREE.Vector3((moveRoom.c-this.cols/2)*TILE_SIZE+x,.16,(moveRoom.r-this.rows/2)*TILE_SIZE+z).project(this.camera);return {x,z,screenX:(p.x+1)*this.container.clientWidth/2,screenY:(1-p.y)*this.container.clientHeight/2};});this.renderer.domElement.dataset.equipmentMoveTargets=JSON.stringify(targets);}else delete this.renderer.domElement.dataset.equipmentMoveTargets;
        this.renderer.domElement.dataset.manualEquipment=JSON.stringify(this.buildingsGroup.children.flatMap(r=>r.children.filter(o=>o.userData.floorPose).map(o=>({roomId:r.userData.roomId,index:o.userData.equipmentSlot,localX:o.position.x,localZ:o.position.z,yaw:o.rotation.y,floorPose:o.userData.floorPose}))))
        this.renderer.domElement.dataset.manualDecor=JSON.stringify((this.currentGame?.rooms??[]).flatMap(r=>r.decor&&r.decorPoses?Object.entries(r.decorPoses).map(([k,pose])=>({roomId:r.id,index:Number(k),decorId:r.decor![Number(k)],pose})):[]));
        const info=this.renderer.info;
        this.renderer.domElement.dataset.renderStats=JSON.stringify({lake:this.lake?.evidence(),avenue:this.avenue?.evidence(),world:this.riviera?.root.children.map(o=>o.name),campus:{cols:this.cols,rows:this.rows},tier:this.renderBudget.tier,dpr:this.renderer.getPixelRatio(),frames:this.renderedFrames,sceneBuilds:this.sceneBuilds,terrainBuilds:this.terrainBuilds,selectionUpdates:this.selectionUpdates,selectionRoomId:this.selectionGroup.getObjectByName("aurelia-room-selection")?.userData.roomId??null,roomLabels:{total:this.roomLabels.length,visible:this.placedRoomLabels},network:{rooms:[...this.signalRooms],paths:this.networkGroup.children.filter(o=>o instanceof THREE.Mesh).length},rebuildMs:Number(this.lastRebuildMs.toFixed(2)),calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,contactShadows:this.contactFootprints.length,furnitureShadows:this.furnitureFootprints.length,staffContactShadows:this.staffContactShadows?.count??0,staffShadowMatrixWrites:this.staffContactShadows?.matrixWrites??0,staffBatch:this.staffBatch.stats(),staffGlb:this.staffGlb.stats(),staffFrame:this.staffGlb.frameStats(),equipmentBatch:this.starterArt.reduce((total,e)=>({sourceParts:total.sourceParts+e.batch.sourceParts,drawParts:total.drawParts+e.batch.drawParts,instances:total.instances+e.batch.instances,batches:total.batches+e.batch.batches}),{sourceParts:0,drawParts:0,instances:0,batches:0}),shadowFrame:this.lightRig?.getFrame()??null,productionEffects:{week:this.eventWeek,...this.eventCounts,active:this.activityMotions.length},shadowMap:this.renderer.shadowMap.enabled,camera:{angle:this.cameraAngle,zoom:this.currentZoom,x:this.camTarget.x,y:this.camTarget.y,z:this.camTarget.z,moving:!!this.cameraMotion,focusedRoomId:this.focusedRoomId,focusedStaffId:this.focusedStaffId,safeRect:this.focusRect},landscape:{perimeter:this.environmentGroup.getObjectByName("aurelia-perimeter")?.userData??null,gardens:this.groundGroup.getObjectByName("aurelia-gardens")?.userData??null},architecture:["aurelia-entrance","aurelia-parking","aurelia-utilities"].filter(name=>!!this.environmentGroup.getObjectByName(name)),siteSigns:this.environmentGroup.getObjectsByProperty("name","aurelia-site-sign").length,roomSigns:this.buildingsGroup.getObjectsByProperty("name","aurelia-room-plaque").map(p=>({roomId:p.parent?.parent?.parent?.parent?.userData.roomId,...p.userData,visible:p.parent?.visible})),corridors:this.corridorsGroup.getObjectByName("aurelia-corridor-architecture")?.userData??null,roomEnvelopes:this.roomEnvelopes.map(e=>e.root.userData),floors:this.buildingsGroup.children.flatMap(r=>r.children.filter(c=>typeof c.userData.finish==="string").map(c=>({roomId:r.userData.roomId,finish:c.userData.finish}))),interiors:this.buildingsGroup.children.flatMap(r=>r.children.filter(c=>c.name.startsWith("aurelia-interior-")).map(c=>({roomId:r.userData.roomId,...c.userData})))});
      }
    } catch (error) {
      // Context-loss recovery is handled by the dedicated WebGL event listener.
      // Keep diagnostic information and retry a dirty frame rather than silently freezing.
      this.renderer.domElement.dataset.renderError=String(error);
      this.invalidate();
    }
  }

  public destroy() {
    if(this.destroyed)return;
    this.destroyed=true;this.meter?.dispose();this.meter=undefined;
    this.cameraEvents.abort();this.cameraMotion=null;
    if (this.animFrameId!==null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.finishEquipmentMotion();this.setEquipmentPreview(null);this.setEquipmentMovePreview(null);this.setDecorMovePreview(null);this.finishConstruction();this.clearGroup(this.constructionGroup);
    this.buildExample?.root.removeFromParent();this.buildExample?.dispose();this.buildExample=undefined;
    this.restoreSlab();this.clearGroup(this.selectionGroup);this.clearGroup(this.buildPreviewGroup);this.setRoomResizePreview(null);this.clearGroup(this.guideSiteGroup);this.selectionMaterial.dispose();
    this.disposeStarterArt();
    this.clearGroup(this.lineRouteGroup);
    this.clearGroup(this.networkGroup);
    this.clearGroup(this.environmentGroup);this.avenue=undefined;this.riviera=undefined;this.shoreLife=undefined;this.lake=undefined;this.cullMeadows=undefined;this.cullPerimeter=undefined;this.cullExterior=undefined;
    this.clearGroup(this.groundGroup);
    this.clearGroup(this.corridorsGroup);
    this.walls.clear();this.roomEnvelopes=[];
    this.clearGroup(this.buildingsGroup);
    this.clearGroup(this.propsGroup);
    this.staffBatch.dispose();this.staffBatchGroup.removeFromParent();
    this.staffGlb.dispose();this.staffGlbGroup.removeFromParent();this.staffMarkerGroup.removeFromParent();
    if(this.staffSelectionRing){this.staffSelectionRing.removeFromParent();this.disposeHierarchy(this.staffSelectionRing);this.staffSelectionRing=null;}
    for(const entry of this.staffStatusBadges){entry.sprite.removeFromParent();this.disposeHierarchy(entry.sprite);}
    this.staffStatusBadges=[];
    this.clearGroup(this.staffGroup);
    this.clearGroup(this.effectsGroup);
    this.clearGroup(this.phantomGroup);
    this.clearGroup(this.activityEffects);this.activityMotions=[];

    this.contactShadows?.dispose();this.contactShadows=null;
    this.staffContactShadows?.dispose();this.staffContactShadows=null;
    this.reliefFloors.clear();
    this.lightRig?.dispose();this.lightRig=null;
    this.renderer.dispose();
    // Explicitly relinquish the old WebGL context before a 2D/3D or workspace remount.
    // Listeners have been aborted, so intentional context loss cannot restart this scene.
    this.renderer.forceContextLoss();
    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
