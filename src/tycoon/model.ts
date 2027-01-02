import { collectPharmacy, pharmacyNews, pharmacyTarget } from "@/tycoon/engine/pharmacy";
import { announceWinter, closeWinterWeek, countPurchase, restoreWinter, winterDates, winterMultiplier, winterNews, winterPhase, type WinterEpisode } from "@/tycoon/engine/winter";
import { forecast, recordMarketWeek, restoreStudies, reportResult, type MarketReport, type MarketStudy } from "@/tycoon/engine/marketStudy";
import { areaHistory, areaReading, archiveDemandEvent, respiratoryEvent } from "@/tycoon/engine/areaDemand";
import { nextCandidateWeek, restoreCandidateRotation, spontaneousRole, type CandidateRotation } from "@/tycoon/engine/candidateRotation";
import { canPlanCampus, neutralCalendar, preparedPercent, prepareFromDelivery, priorityGate, priorityNames, priorityRate, restoreCampusPriority, type CampusChoice, type CampusPriority } from "@/tycoon/engine/campusPriority";
import { forecastProjects, projectBlock, projectWork, quickSlots, restoreAdoption, workOnProject, type Adoption } from "@/tycoon/engine/adoption";
import { decorFitsInRoom, floorDecorSize, isFloorDecorPose, isWallDecorPose, placedDecorIndices, type DecorPose, type RoomDecorOptions, type WallDecorPose } from "@/tycoon/engine/decorPlan";
import { interiorReservations, isStarterInterior, planInterior } from "@/tycoon/engine/interiorPlan";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import { contains, overlaps, ROOM_WALL_THICKNESS, rotatedFloorBounds, ROOM_TILE_SIZE, type FloorPose } from "@/tycoon/engine/interiorGeometry";
import { supplyPlan, usesSupplyRoutes } from "@/tycoon/engine/supplyRoutes";
import { qcRoutes, transferWeeks } from "@/tycoon/engine/qcTransfer";
import { pilotTransfer } from "@/tycoon/engine/layoutProductivity";
import { sanitizeEquipmentPoses, manualMoveBlock, manualLayoutBlock, manualEquipmentRoom, hasManualEquipment, hasManualDecor, manualTopologyBlock, checkedEquipmentLayout, equipmentPose, roomDoorReservation, localRoomBounds } from "@/tycoon/engine/equipmentPlacement";
import { decorMoveBlock, manualDecorRoom, sanitizeDecorPoses } from "@/tycoon/engine/decorPlacement";
import { campusLayout, adjacentLand, matchesLayoutDimensions, type CampusLayoutVersion, type LandId } from "@/tycoon/engine/campusLayout";
import { rectangleFootprint, rectanglePerimeter } from "@/tycoon/engine/construction";
import { deliverMilestone, collectReceivables, type Receivable, type ContractPayment } from "@/tycoon/engine/workingCapital";
import { campusNavigation, doorRoute, corridorBridge, missingConnection, cellKey, type Cell, type DoorPreference, doorCandidates, doorPreferenceOf } from "@/tycoon/engine/navigation";
import { planCampusPower } from "@/tycoon/engine/campusPower";
import { planMaintenanceTrip } from "@/tycoon/engine/coordinatedMaintenance";
import { recordStaffRestTrip, STEPS_PER_WEEK, refreshStaffMotion as planStaffMotion, staffWorkFraction, type StaffMotion } from "@/tycoon/engine/staffMotion";
import { naraBlock, clientDealFor, closingReaction, compatibleClient, customerBusy, dealTerms, needsTrial, selectClient, suiteOnly, trialBlock, trialDeal, validDeal, type ClientDeal, type ClientChannel } from "@/tycoon/engine/clientOffers";
import { agreementWeeks, flexTerms, quoteFlex, renewalWeeks } from "@/tycoon/engine/clientRelationship";
import { advanceNara, newProject, restoreNara, type Invitation, type NaraPlan } from "@/tycoon/engine/nara";
import { newClientMemory, recordClientWeek, restoreClientMemory, type ClientMemory } from "@/tycoon/engine/clientMemory";
import { attachAgreement, closingTrust, promiseFor, trustText, type ClientPromise, type PromiseResult } from "@/tycoon/engine/clientPromise";
import { BALANCE, DIFFICULTY_PROFILES, baseLineSpeed, productionRisk, type Difficulty } from "@/tycoon/balance";
import { saleReceipt, validReceipt, type SaleReceipt } from "@/tycoon/engine/saleReceipt";
import { DEFAULT_COMPANY_NAME } from "@/tycoon/brand";
import {
  TARGET_STOCK_PRESETS,
  calculateProductSale,
  quoteVolume,
  estimateWeeklyDemand,
  needsReplenishment,
  type ProductProductionMode,
} from "@/tycoon/engine/productSupply";
export { DIFFICULTY_PROFILES, type Difficulty, TARGET_STOCK_PRESETS, type ProductProductionMode };
export function gameDifficulty(g?: Pick<Game, "difficulty"> | null): Difficulty {
  return g?.difficulty === "sfida" || g?.difficulty === "sandbox" ? g.difficulty : "standard";
}
export function difficultyProfile(g?: Pick<Game, "difficulty"> | null) {
  return DIFFICULTY_PROFILES[gameDifficulty(g)];
}
import { roll, nextRandom, seedFromString, spendPhaseTime, validMoney } from "@/tycoon/engine/foundation";
import { type WeekLedger } from "@/tycoon/ledger";
import { postCash, summarizeCash, operationalRevenue, type CashEntry } from "@/tycoon/engine/cash";
import { DECOR_CATALOG, MAX_ROOM_DECOR, decorDef, decorQualityBonus, decorZoneBlock, roomComfort, roomDecorRefund, type RoomDecorId } from "@/tycoon/engine/roomComfort";
import { addFloating, withoutFloating } from "@/tycoon/floating";
import { type FinanceState, type InvestmentRound, initialFinanceState, investmentCopy, calculateCreditRating, roundEquityPercent, dilutedFounderOwnership } from "@/tycoon/finance";
import { activeRival, activeRivals, clearRetiredCompetition, competitiveHeat, leadingRival } from "@/tycoon/engine/activeRivals";
import { decisionReceipt } from "@/tycoon/engine/decisionReceipt";
import { decisionContext, decisionRelevant, equippedLine } from "@/tycoon/engine/decisionContext";
import { type DecisionEvent, DECISION_EVENTS, decisionStory } from "@/tycoon/events";
import { pickCampusAnnouncement } from "@/tycoon/engine/campusAnnouncements";
import { energyOf, moraleOf, NEEDS, ESPRESSO_RECOVERY, welfareCapacity, normalizeNeeds, updateStaffNeeds, arrivedWorkTime, planStaffRest, planIdleLoungeVisits, serviceTime, serviceEfficiency, type RestPlan, type LoungeSeat, type LoungeVisit } from "@/tycoon/engine/staffNeeds";
import { type VeteranPerk, type VeteranId, veteranPerk, grantStaffWorkXP, xpForSkill } from "@/tycoon/staff_xp";
import { calculateEnterpriseValuation, currentRank, RANKS } from "@/tycoon/valuation";
import { ACHIEVEMENTS_LIST } from "@/tycoon/achievements";

export const COLS = 20;
export const ROWS = 16;

export type Focus = "sintesi" | "biologici";
export type Modality = "chimica" | "biologico";
export type Role = "scientist" | "operator" | "qa" | "clinical" | "regulatory" | "commercial";
export type Tone = "good" | "bad" | "info";
export type Branch = "casa" | "impianto" | "qualita" | "molecole";
export type Era = "early" | "mid" | "late" | "oltre";
export type MatKey = "api" | "solvent" | "eccipient";
export type ParcelId = LandId;
export type RoomType =
  | "hq"
  | "gown"
  | "warehouse"
  | "quarantine"
  | "cold"
  | "shipping"
  | "pilot"
  | "plant"
  | "pack"
  | "sterile"
  | "qc"
  | "stability"
  | "discovery"
  | "preclinical"
  | "phase1"
  | "phase23"
  | "regulatory"
  | "hr"
  | "cafe"
  | "verification"
  | "automation"
  | "energycenter"
  | "workshop"
  | "power"
  | "water"
  | "lounge"
  | "wellness"
  | "arcade"
  | "meeting"
  | "proto"
  | "devstudio"
  | "classroom"
  | "canteen";
export type TechId =
  | "gmp"
  | "acquisti"
  | "monitoraggio"
  | "riserva"
  | "manutenzione"
  | "specialistiche"
  | "automazione"
  | "flessibili"
  | "rete-campus"
  | "interventi-coordinati"
  | "benessere"
  | "recupero"
  | "socialita"
  | "selezione"
  | "pause"
  | "turni"
  | "specializzazione"
  | "tutoraggio"
  | "didattica"
  | "formazione"
  | "rinnovi"
  | "partnership"
  | "commerciale"
  | "campioni"
  | "rapida"
  | "affidabilita"
  | "ricevimento"
  | "movimentazione"
  | "modulare"
  | "reattore50"
  | "classeC"
  | "analitica"
  | "scaleup"
  | "freddo"
  | "packaging"
  | "utilities"
  | "ideazione"
  | "prototipi"
  | "scenari-mercato"
  | "sviluppo-prodotto"
  | "memoria"
  | "scoperta"
  | "acque"
  | "asettico"
  | "preclinica"
  | "brevetti"
  | "clinica1"
  | "clinica2"
  | "clinica3"
  | "affari"
  | "stabilita"
  | "licenze"
  | "lancio"
  | "continuo"
  | "piattaforma";
export type PrototypeChoice = "economico" | "rapido";
export type PrototypeQuoteOption = {
  choice: PrototypeChoice;
  label: string;
  costMul: number;
  speedMul: number;
  estPhaseCost: number;
  estWeeks: number;
  summary: string;
};
export type PrototypeStudy = {
  id: string;
  programId: string;
  programCode: string;
  indication: string;
  startWeek: number;
  done: boolean;
  completedWeek?: number;
  options: [PrototypeQuoteOption, PrototypeQuoteOption];
  appliedChoice?: PrototypeChoice;
};
export type ProductProfile = "broad" | "niche";
export const PRODUCT_PROFILE_LABEL: Record<ProductProfile, string> = {
  broad: "Mercato ampio",
  niche: "Nicchia specialistica",
};
export type ProductDevAssignment = {
  programId: string;
  programCode: string;
  indication: string;
  startWeek: number;
  done: boolean;
  completedWeek?: number;
  selectedProfile?: ProductProfile;
};
export type PartnershipClause = "zeroScrap" | "fastTrack" | "volume";
export type PartnershipAgreement = {
  id: string;
  roomId: string;
  clientId: string;
  clientName: string;
  tier: Tier;
  targetBatches: number;
  delivered: number;
  scrapped: number;
  startWeek: number;
  dueWeek: number;
  clauses: PartnershipClause[];
  milestoneBonus: number;
  latePenalty: number;
  meetingCost: number;
  status: "active" | "completed" | "failed";
  completedWeek?: number;
};
export type Stage =
  | "discovery"
  | "lead"
  | "preclinical"
  | "patent"
  | "phase1"
  | "phase2"
  | "phase3"
  | "dossier"
  | "review"
  | "approved"
  | "launched"
  | "licensed"
  | "failed";
export type Tier = "pilota" | "standard" | "premium" | "sterile";
export type Shape = "campione" | "fornitura" | "urgenza" | "trasferimento";
export type Clauses = { rush: boolean; tight: boolean; penalty: boolean };

type RackPrep = { week:number; lotId:string; weeks:number; share:number };
export type LabIdea={id:string;indication:string;modality:Modality;price:70000;credit:0|1|1.5};
export type Gear = { idea?:LabIdea; priority?: {jobId:string;lotId:string}; prep?: RackPrep; defId: string; level: number; mat?: MatKey; floorPose?: FloorPose };
export type Room = {
  prototypeStudy?: PrototypeStudy | null;
  lastPrototypeStudy?: PrototypeStudy | null;
  devStudy?: ProductDevAssignment | null;
  lastDevProfile?: { programCode: string; profile: ProductProfile } | null;
  recoveryLog?:{week:number;staffName:string;weeks:number;energyGain:number;moraleGain:number}[];
  gameLog?:{week:number;names:[string,string];gear:string}[];
  rapidLane?:boolean;
  selfCheckQueued?:boolean;
  selfCheckLeft?:number;
  selfCheckLog?:{week:number;issue:string|null;weeks:number;worker?:string};
  inbound?:ReceiptSlot;
  receipt?:(ReceiptSlot&{week:number;issue:string|null});
  reserveCharge?:number;
  reserveTarget?:string|null;
  verificationPaused?:true;
  automationTarget?:string;
  linePolicy?:LinePolicy;
  networkEnabled?:boolean;
  networkLog?:{week:number; allocations:{roomId:string;kw:number}[]};
  coordinated?:boolean;
  id: string;
  type: RoomType;
  level: number;
  c: number;
  r: number;
  w: number;
  h: number;
  expanded: boolean;
  /** Original priced area for custom shells; absent in legacy saves. */
  customArea?:number;
  doorPreference?:DoorPreference;
  /** Opt-in larger QC layout. Never inferred from a historical footprint. */
  qcFlexibleStations?:true;
  /** Cleared as soon as the next order finishes its first start. */
  changeoverReady?:true;
  controlledAccess?:true;
  /** Optional player-purchased GMP-validated decorative items (M3.2c.2). */
  vacancy?:Role;
  interviewWeek?:number;
  /** Visual receipt of a successful filing at this office. Never gates research. */
  patentWeek?:number;
  coffeeWeek?:number;
  wear?:number;
  fault?:number;
  priorities?:string[];
  preventiveFirst?:boolean;
  serviceLog?:{week:number;target:string;targetId?:string;secondTargetId?:string;secondTarget?:string;savedSteps?:number;worker:string;cost:number;preventive:boolean;cart:boolean;spares?:boolean};
  readingIndex?: number;
  decor?: RoomDecorId[];
  decorPoses?: Record<number, DecorPose>;
  halt: number;
  slots: ({ item: Gear | null })[];
};
export type Tile = { corridor: boolean; roomId: string | null; ground: "lot" | "garden" };
export type Trait = "preciso" | "svelto" | "curioso" | "calmo" | "chiaro" | "negoziatore";
export type Staff = {
  id: string;
  name: string;
  role: Role;
  skill: number;
  salary: number;
  roomId: string | null;
  trait: Trait;
  leave: number;
  xp?: number;
  morale?: number;
  energy?: number;
  resting?: boolean;
  veteran?: VeteranPerk;
  shortlist?:boolean;
  booking?:string;
  shift?:{room:string;home:string|null};
  qualification?:Qualification;
  /** Paid at entry, including discounts. A joint course has one shared invoice. */
  course?: { paid?:number; target?:Qualification; mode?:LessonMode; partner?:string; second?:boolean; home:string|null; modules:number; returning?:boolean };
  recovery?: { paid?:number; home:string|null; total:number; left:number; returning?:boolean; startedWeek?:number };
};
export type Client = { memory?: ClientMemory; id: string; name: string; trust: number; taste: Tier; note: string; last: number };
export type ContractKind="routine"|"rush"|"specialist";
export type Offer = {
  /** Absent on orders quoted before WORLD.1c. */
  clientDeal?:ClientDeal;
  /** Quoted optional price for an extra week. Consumed on signature. */
  flexPay?:number;
  extraWeek?:boolean;
  recoveryOrder?:true;
  story?:Invitation;
  contractKind?:ContractKind;
  /** Fixed late penalty quoted at creation; absent on legacy offers/jobs. */
  latePenaltyAmount?:number;
  intro?:boolean;
  id: string;
  client: string;
  clientId: string;
  title: string;
  tier: Tier;
  shape: Shape;
  batches: number;
  pay: number;
  basePay: number;
  api: number;
  solvent: number;
  eccipient: number;
  vials: number;
  quality: number;
  baseQuality: number;
  expires: number;
  dueWeeks: number;
  clauses: Clauses;
  blurb: string;
  science: number;
  processId: string;
};
export type Step = "reazione" | "filtro" | "rilascio";
export type Job = Offer & {
  /** Absent on previously signed orders and the protected tutorial. */
  promise?:ClientPromise;
  renewalOf?:string;
  reservedLine?:string;
  /** Fee quoted on new renewals only. Releasing the line leaves payment and due date intact. */
  releaseFee?:number;
  renewed?:boolean;
  partnershipId?:string;
  ownProductId?:string;
  /** Orders signed before M3.3b.1 retain their original release time. */
  qcRouting?:1;
  supplyRouting?:1;
  status: "queued" | "active";
  done: number;
  roomId: string | null;
  progress: number;
  due: number;
  scrap: number;
  prefer: string | null;
  lateHit: boolean;
  penalScrap: boolean;
  step: Step;
  payment?: ContractPayment;
  materialsReserved?: boolean;
  /** A single change on the next successful delivery. Never replaces a player pin. */
  handoff?: { jobId: string };
  switchSetup?: true;
  delegatedSetup?: true;
};
export type Program = {
  workWeek?:number;
  approvalWeek?:number;
  id: string;
  code: string;
  indication: string;
  stage: Stage;
  progress: number;
  waiting: boolean;
  /** This particular decision was acknowledged. The study still waits, the clock need not. */
  deferred?: boolean;
  reviewLeft: number;
  authority: string | null;
  patented: boolean;
  modality: Modality;
  heat: number;
  rivalId: string | null;
  prototypeChoice?: PrototypeChoice;
  prototypeCostMul?: number;
  prototypeSpeedMul?: number;
  productProfile?: ProductProfile;
  productProfileMastery?: boolean;
};
export type Process = { id: string; clientId: string; name: string; tier: Tier; known: number; runs: number; scrap: number; house: boolean };
export type Product = {
  id: string;
  code: string;
  indication: string;
  price: number;
  patented: boolean;
  patentLeft: number;
  profile?: ProductProfile;
  profileMastery?: boolean;
  modality?: Modality;
  stock?: number;
  targetStock?: number;
  productionMode?: ProductProductionMode;
  weeklyDemand?: number;
  lastSold?: number;
  salesWeek?: number;
  marketReport?: MarketReport;
  lastSale?: SaleReceipt;
  stockoutWeeks?: number;
};
export type Rival = { id: string; name: string; share: number; note: string; acquired?: boolean };
export type LogItem = {
  week: number; text: string; tone: Tone;
  decision?: { title:string; choice:string; detail:string };
  news?: { kind:"fault"|"delivery"|"star"|"radio"; detail?:string; roomId?:string; announcementId?:string };
};
export type MarketMod = { label: string; apiMul: number; demandAdd: number; until: number } | null;

export type Game = {
  winter?: WinterEpisode;
  marketStudy?: MarketStudy;
  marketCompared?: true;
  prototypesCompared?: number;
  productProfilesApplied?: number;
  recoverySessions?:number;
  socialMatches?:number;
  partnership?:PartnershipAgreement|null;
  partnershipsCompleted?:number;
  reserveSustained?:boolean;
  specialistChecked?:true;
  supervised?:boolean;
  autoSwitched?:boolean;
  networkShared?:boolean;
  pairedRepairs?:boolean;
  rapidAnalyzed?:boolean;
  selfChecked?:boolean;
  receivedOrder?:boolean;
  renewalDelivered?:boolean;
  v: 3;
  difficulty?: Difficulty;
  /** Missing version is a legacy campus. Version 2 is opt-in until rendering is migrated. */
  layoutVersion?: CampusLayoutVersion;
  name: string;
  focus: Focus;
  week: number;
  cash: number;
  reputation: number;
  quality: number;
  seq: number;
  rngState?: number;
  /** Optional, fixed at foundation. Existing saves retain the original commercial sequence. */
  marketSeed?: number;
  /** An absent version preserves the pre-WORLD.3 sales calendar. */
  demandVersion?: 1;
  /** WORLD.3b. Do not divide the customer base of an existing campaign. */
  portfolioVersion?: 1;
  respiratoryHistory?: number[];
  nara?: NaraPlan;
  adoption?: Adoption;
  candidateRotation?: CandidateRotation;
  campusPriority?: CampusPriority;
  pendingCash?: CashEntry[];
  pendingBatchRevenue?: number;
  productionReport?: ProductionReport;
  receivables?: Receivable[];
  distress?: { negativeWeeks: number; bankrupt: boolean; bankruptcyWeek?: number };
  lastAuditWeek?: number;
  owned: ParcelId[];
  tiles: Tile[][];
  rooms: Room[];
  staff: Staff[];
  staffMotion?: Record<string,StaffMotion>;
  candidates: Staff[];
  api: number;
  solvent: number;
  eccipient: number;
  vials: number;
  science: number;
  tech: TechId[];
  mastered: TechId[];
  autoBuy: boolean;
  clients: Client[];
  offers: Offer[];
  jobs: Job[];
  processes: Process[];
  pipeline: Program[];
  products: Product[];
  rivals: Rival[];
  log: LogItem[];
  chapter: string;
  goals: string[];
  market: { apiPrice: number; demand: number };
  mod: MarketMod;
  playerShare: number;
  refinanced: boolean;
  nextEvent: number;
  stats: {
    batches: number;
    revenue: number;
    approvals: number;
    launches: number;
    licenses: number;
    highestValuation?: number;
    totalWagesPaid?: number;
    totalInterestPaid?: number;
  };
  history: number[];
  lesson: number;
  guideHidden?: boolean;
  navigationVersion?:1;
  freeConnectionTiles?:string[];
  researchPriority?:"knowledge"|"projects";
  preferredStudyId?:string;
  introState?:"available"|"accepted"|"completed"|"declined"|"legacy";
  firstImprovement?: "speed"|"quality"|"legacy";
  ledger?: WeekLedger[];
  lastWeekSummary?: WeekLedger;
  finance?: FinanceState;
  pendingDecision?: PendingDecisionState | null;
  eventHistory?: string[];
  lastEventWeek?: number;
  lastAnnouncementWeek?: number;
  campusTicker?: { week: number; text: string; tone: Tone } | null;
  achievements?: string[];
  valuation?: number;
};

export type PendingDecisionChoice = {
  id: string;
  label: string;
  cost?: number;
  blurb: string;
};

export type PendingDecisionState = {
  target?:{key:string;week:number};
  id: string;
  title: string;
  category: "regulatory" | "science" | "market" | "staff" | "production" | "opportunity";
  description: string;
  choices: PendingDecisionChoice[];
};

export type TechDef = { id: TechId; era: Era; branch: Branch; name: string; blurb: string; deep: string; cash: number; sci: number; need: TechId[] };
export type RoomDef = {
  type: RoomType;
  name: string;
  blurb: string;
  w: number;
  h: number;
  anchors: number;
  anchorsExpanded: number;
  shell: number;
  upkeep: number;
  parcels: ParcelId[];
  tech: TechId | null;
  max: number;
  role: Role | null;
  roleLabel: string;
  expand?: "e" | "s";
  need: Partial<Record<number, string>>;
};
export type GearDef = {
  id: string;
  name: string;
  kind: "machine" | "furn" | "util" | "supply";
  room: RoomType;
  tech: TechId | null;
  cost: number;
  upkeep: number;
  kw: number;
  supply: number;
  maxLevel: number;
  limit: number;
  needExpand?: boolean;
  levelTech?: Partial<Record<number, TechId>>;
  mats?: boolean;
};

export const ROLE_LABEL: Record<Role, string> = {
  scientist: "Scienza",
  operator: "Produzione",
  qa: "Qualità",
  clinical: "Clinica",
  regulatory: "Regolatorio",
  commercial: "Commerciale",
};
export const TRAIT_LABEL: Record<Trait, string> = {
  preciso: "Preciso",
  svelto: "Svelto",
  curioso: "Curioso",
  calmo: "Calmo",
  chiaro: "Chiaro",
  negoziatore: "Negoziatore",
};
export function traitNote({role,trait}:Pick<Staff,"role"|"trait">):string {
  switch(role){
    case "operator":return trait==="preciso"?"Sulla sua linea riduce il rischio di scarto.":"La sua linea lavora il 5% più in fretta.";
    case "scientist":return trait==="curioso"?"Al Banco chimico genera più conoscenza o fa avanzare i progetti più in fretta.":"Al Banco chimico fa avanzare i progetti il 4% più in fretta.";
    case "qa":return trait==="calmo"?"Con i controlli attivi aumenta la copertura qualità di 1 punto.":"Con i controlli attivi riduce il rischio di scarto.";
    case "clinical":return trait==="calmo"?"Quando è in servizio riduce il rischio di fallire gli studi clinici.":"Accelera gli studi di fase I e II nella sua unità.";
    case "regulatory":return trait==="preciso"?"In Affari regolatori riduce il rischio che la domanda torni indietro.":"In Affari regolatori prepara la domanda il 10% più in fretta.";
    case "commercial":return trait==="negoziatore"?"Migliora le nuove offerte. Se consegni senza scarti, guadagni più fiducia.":"In Sala contratti recupera 1 punto di fiducia in più se consegni dopo uno scarto.";
  }
}
const TRAIT_FOR: Record<Role, Trait[]> = {
  operator: ["preciso", "svelto"],
  scientist: ["curioso", "preciso"],
  qa: ["calmo", "preciso"],
  clinical: ["calmo", "chiaro"],
  regulatory: ["chiaro", "preciso"],
  commercial: ["negoziatore", "chiaro"],
};

export type ParcelDef = { id: ParcelId; name: string; c0: number; r0: number; c1: number; r1: number; cost: number; tech: TechId | null; needBatch: boolean; touch: ParcelId[] };
export const PARCELS: ParcelDef[] = [
  { id: "fondazione", name: "Fondazione", c0: 0, r0: 0, c1: 8, r1: 8, cost: 0, tech: null, needBatch: false, touch: [] },
  { id: "logistica", name: "Logistica", c0: 8, r0: 0, c1: 14, r1: 8, cost: 120_000, tech: null, needBatch: true, touch: ["fondazione"] },
  { id: "produzione", name: "Produzione", c0: 0, r0: 8, c1: 14, r1: 16, cost: 280_000, tech: "classeC", needBatch: false, touch: ["fondazione", "logistica"] },
  { id: "scienza", name: "Scienza", c0: 14, r0: 0, c1: 20, r1: 8, cost: 200_000, tech: "scoperta", needBatch: false, touch: ["logistica"] },
  { id: "clinica", name: "Clinica", c0: 14, r0: 8, c1: 20, r1: 16, cost: 260_000, tech: "clinica1", needBatch: false, touch: ["produzione", "scienza"] },
];

// Preserve existing prices; new plot prices are provisional for calibration.
const newLandMeta:Record<"servizi"|"espansione-ovest"|"espansione-est",Pick<ParcelDef,"name"|"cost"|"tech"|"needBatch">>={
  servizi:{name:"Servizi",cost:160_000,tech:null,needBatch:true},
  "espansione-ovest":{name:"Espansione Ovest",cost:240_000,tech:null,needBatch:true},
  "espansione-est":{name:"Espansione Est",cost:240_000,tech:null,needBatch:true},
};
const expandedLayout=campusLayout(2);
const EXPANDED_PARCELS:ParcelDef[]=expandedLayout.parcels.map(rect=>{
  const meta=PARCELS.find(p=>p.id===rect.id)??newLandMeta[rect.id as keyof typeof newLandMeta];
  return {...meta,...rect,touch:adjacentLand(expandedLayout,rect.id)};
});
export function campusParcels(g:Pick<Game,"layoutVersion">):readonly ParcelDef[]{return g.layoutVersion===2?EXPANDED_PARCELS:PARCELS;}
export function campusDimensions(g:Pick<Game,"layoutVersion">){
  const {cols,rows}=campusLayout(g.layoutVersion);
  return {cols,rows};
}
export function roomAllowedOnLand(g:Pick<Game,"layoutVersion">,def:RoomDef,id:ParcelId){
  return g.layoutVersion===2?(def.type!=="hq"||id==="fondazione"):def.parcels.includes(id);
}

export const TECH: TechDef[] = [
  { id: "gmp", era: "early", branch: "casa", name: "GMP di base", blurb: "Alza di 5 punti la qualità obiettivo. Lo Spogliatoio permette di controllare gli ingressi e ridurre gli scarti.", deep: "Qualità obiettivo +3 aggiuntivi e rischio scarti −1 punto percentuale con Spogliatoio attivo.", cash: 28_000, sci: 5, need: [] },
  { id: "acquisti", era: "early", branch: "casa", name: "Ufficio acquisti", blurb: "Amplia il Magazzino. Con il Transpallet stivi il 10% in più e risparmi 3 passi. Il Banco accettazione riduce i prezzi dell’8%.", deep: "Materiali base, solvente ed eccipiente costano un ulteriore 4% in meno.", cash: 24_000, sci: 4, need: [] },
  { id: "benessere", era: "mid", branch: "casa", name: "Benessere", blurb: "In Sala relax puoi aggiungere un Angolo lettura. Recuperi energia più lentamente, ma guadagni 3 punti di morale in più.", deep: "Ogni pausa all’Angolo lettura vale +5 morale anziché +3.", cash: 50_000, sci: 6, need: ["formazione"] },
  { id: "tutoraggio", era: "mid", branch: "casa", name: "Tutoraggio", blurb: "In aula, un collega di livello 4 o superiore può formare un allievo in una lezione. Paghi il 60% del corso interno.", deep: "Il costo della lezione con tutor scende dal 60% al 45%.", cash: 35_000, sci: 4, need: ["formazione"] },
  { id: "didattica", era: "mid", branch: "casa", name: "Didattica pratica", blurb: "In aula, due colleghi con ruoli diversi salgono di livello insieme in due lezioni. Risparmi il 20% su entrambi.", deep: "Lo sconto sulle quote del corso a coppie sale dal 20% al 35%.", cash: 65_000, sci: 8, need: ["tutoraggio"] },
  { id: "formazione", era: "early", branch: "casa", name: "Formazione", blurb: "Apri l’Aula di formazione per far salire di livello il personale. Durante il corso dovrai coprire i posti lasciati liberi.", deep: "Ogni corso di formazione costa il 15% in meno.", cash: 20_000, sci: 4, need: [] },
  { id: "rinnovi", era: "mid", branch: "casa", name: "Clienti ricorrenti", blurb: "Riserva la stessa linea al prossimo ordine di un cliente. Con l’Agenda rinnovi guadagni il 5% in più.", deep: "Il premio sui nuovi contratti rinnovati sale dal 5% al 10%.", cash: 45_000, sci: 5, need: ["commerciale"] },
  { id: "partnership", era: "mid", branch: "casa", name: "Partnership", blurb: "In Sala incontri puoi concordare più consegne con un cliente. Se raggiungi gli obiettivi, incassi un premio.", deep: "Il premio obiettivi degli accordi di partnership sale dal 18% al 28% e il cliente guadagna +9 fiducia invece di +6.", cash: 80_000, sci: 9, need: ["rinnovi"] },
  { id: "commerciale", era: "early", branch: "casa", name: "Sala contratti", blurb: "In Direzione un commerciale porta le offerte fino a 4. Al compenso base aggiunge il 5% più l’1% per livello.", deep: "Aggiungi altri 3 punti percentuali al compenso base delle nuove offerte.", cash: 30_000, sci: 5, need: ["gmp"] },
  { id: "reattore50", era: "early", branch: "impianto", name: "Reattore 50 L", blurb: "Potenzia il Reattore da banco al livello 2 per accettare ordini Standard. La velocità base aumenta del 25%.", deep: "Il Locale pilota lavora il 6% più veloce.", cash: 70_000, sci: 8, need: ["gmp"] },
  { id: "campioni", era: "mid", branch: "qualita", name: "Gestione campioni", blurb: "Decidi quale lotto controllare per primo con lo Smistatore. Il numero di controlli possibili resta uguale.", deep: "La precedenza resta attiva per tutti i lotti della commessa.", cash: 45_000, sci: 5, need: ["analitica"] },
  { id: "rapida", era: "mid", branch: "qualita", name: "Analisi rapida", blurb: "Il nuovo analizzatore richiede il 25% in meno di lavoro. Controlla fino a 1,1 lotti a settimana, esclusi gli ordini specialistici.", deep: "La capacità dell’Analizzatore rapido sale da 1,1 a 1,45 lotti equivalenti a settimana.", cash: 80_000, sci: 9, need: ["campioni"] },
  { id: "affidabilita", era: "late", branch: "qualita", name: "Affidabilità", blurb: "Dedica parte del turno di un analista all’autoverifica. Per 4 settimane riduci il rischio di scarto di 3 punti percentuali.", deep: "L’autoverifica riduce il rischio di 4 punti percentuali e dura 6 settimane.", cash: 160_000, sci: 17, need: ["rapida", "manutenzione"] },
  { id: "ricevimento", era: "mid", branch: "casa", name: "Ricevimento", blurb: "Prenota i materiali in Magazzino. Se aspetti una settimana risparmi l’8%, se ne aspetti due il 15%.", deep: "Gli sconti sui nuovi arrivi salgono al 12% (1 sett.) e al 19% (2 sett.).", cash: 65_000, sci: 7, need: ["movimentazione"] },
  { id: "movimentazione", era: "early", branch: "casa", name: "Movimentazione", blurb: "Per le consegne entro 6 passi il Carrello compatto fa risparmiare altri 3 punti percentuali sul tempo di produzione.", deep: "Il Carrello compatto copre tratte fino a 9 passi anziché 6.", cash: 35_000, sci: 4, need: ["acquisti"] },
  { id: "selezione", era: "mid", branch: "casa", name: "Selezione mirata", blurb: "Un commerciale in Ufficio personale cerca due candidati del ruolo che scegli. Servono un turno e 8.000 €.", deep: "La ricerca costa 5.000 € invece di 8.000 €.", cash: 55_000, sci: 6, need: ["formazione"] },
  { id: "pause", era: "mid", branch: "casa", name: "Pause brevi", blurb: "Apri una Caffetteria vicina alle linee. Un barista offre una pausa breve a settimana e migliora il morale di 3 punti.", deep: "Il recupero rapido sale da 155 a 175 energia per settimana equivalente.", cash: 65_000, sci: 7, need: ["benessere"] },
  { id: "recupero", era: "mid", branch: "casa", name: "Recupero programmato", blurb: "Al Centro benessere puoi concedere una o due settimane di riposo. Paghi 4.000 € a settimana e recuperi 6 o 12 punti di morale.", deep: "Le sedute costano 2.500 € invece di 4.000 € e aggiungono +10/+18 morale anziché +6/+12.", cash: 95_000, sci: 11, need: ["benessere", "selezione"] },
  { id: "socialita", era: "mid", branch: "casa", name: "Socialità", blurb: "In Sala giochi due colleghi in pausa insieme possono giocare e guadagnare 8 punti di morale.", deep: "Ogni partita in coppia vale +12 morale invece di +8 e 115 energia equivalente invece di 100.", cash: 85_000, sci: 9, need: ["benessere", "tutoraggio"] },
  { id: "turni", era: "mid", branch: "impianto", name: "Piano turni", blurb: "Nel Locale pilota puoi prenotare la squadra della prossima settimana. Gli operatori prenotati rendono il 6% in più.", deep: "Il contributo degli operatori prenotati cresce del 9% anziché del 6%.", cash: 75_000, sci: 9, need: ["modulare", "formazione"] },
  { id: "specializzazione", era: "late", branch: "casa", name: "Specializzazione", blurb: "Con due lezioni al Banco qualifiche un dipendente si specializza e rende il 10% in più nel suo reparto.", deep: "Il contributo degli specialisti aumenta del 15% anziché del 10%.", cash: 120_000, sci: 14, need: ["didattica", "turni"] },
  { id: "modulare", era: "mid", branch: "impianto", name: "Postazioni modulari", blurb: "Quando cambi ordine nel Locale pilota, il Carrello modulare riduce del 20% il tempo di avvio del primo lotto.", deep: "Il carrello riduce il tempo di avvio del 30% anziché del 20%.", cash: 50_000, sci: 6, need: ["reattore50"] },
  { id: "classeC", era: "mid", branch: "impianto", name: "Classe C", blurb: "Passa alla produzione industriale. Puoi acquistare il terreno Produzione e costruire un Impianto GMP per gli ordini più grandi.", deep: "L’Impianto GMP operativo lavora il 5% più veloce.", cash: 140_000, sci: 12, need: ["reattore50"] },
  { id: "analitica", era: "mid", branch: "qualita", name: "Analitica", blurb: "Aggiungi nuovi controlli di laboratorio. La qualità obiettivo e la copertura dei controlli aumentano di 8 punti ciascuna.", deep: "La copertura qualità del campus sale di altri 5 punti.", cash: 90_000, sci: 12, need: ["gmp"] },
  { id: "scaleup", era: "mid", branch: "impianto", name: "Scale-up", blurb: "Potenzia il reattore del Locale pilota a 200 L. In ricerca, il Sintetizzatore accelera la Selezione del 20%.", deep: "Sull’Impianto GMP il rischio scarti cala di 1 punto percentuale.", cash: 160_000, sci: 14, need: ["reattore50", "analitica"] },
  { id: "freddo", era: "mid", branch: "casa", name: "Catena del freddo", blurb: "Conserva i flaconi nella Cella frigo. Installa anche l’allarme per evitare perdite quando cambia la temperatura.", deep: "I Freezer conservano il 15% di flaconi in più.", cash: 80_000, sci: 10, need: ["gmp"] },
  { id: "packaging", era: "mid", branch: "casa", name: "Packaging", blurb: "Apri Confezionamento e Spedizioni. Puoi aumentare il compenso delle nuove offerte Standard e Scala e spedire i tuoi farmaci.", deep: "I farmaci proprietari in commercio incassano il 5% in più.", cash: 60_000, sci: 8, need: ["gmp"] },
  { id: "monitoraggio", era: "mid", branch: "impianto", name: "Monitoraggio", blurb: "Scegli quali stanze tenere accese quando la corrente non basta. Installa il Quadro consumi in Centralina.", deep: "Con il Quadro consumi attivo recuperi 1 kW di capacità.", cash: 40_000, sci: 5, need: ["utilities"] },
  { id: "riserva", era: "mid", branch: "impianto", name: "Riserva", blurb: "Conserva l’energia in eccesso nell’Accumulatore della Centralina. Ti aiuta nei momenti di maggiore consumo.", deep: "La capacità dell’Accumulatore sale da 12 a 18 kW·sett., la ricarica da 3 a 4 kW/sett. e l’erogazione da 6 a 9 kW.", cash: 100_000, sci: 11, need: ["monitoraggio"] },
  { id: "manutenzione", era: "mid", branch: "impianto", name: "Manutenzione", blurb: "Apri l’Officina manutenzione per riparare le linee guaste o intervenire dopo 20 turni di lavoro per prevenire i guasti.", deep: "La prevenzione scatta già dopo 16 turni di lavoro anziché 20.", cash: 70_000, sci: 8, need: ["monitoraggio"] },
  { id: "specialistiche", era: "late", branch: "qualita", name: "Controlli specialistici", blurb: "Con una Sala verifiche puoi affidare i lotti specialistici a un analista dedicato. Il laboratorio resta libero per gli altri ordini.", deep: "La Stazione specialistica richiede 1 kW invece di 2.", cash: 130_000, sci: 14, need: ["campioni", "stabilita"] },
  { id: "automazione", era: "late", branch: "impianto", name: "Automazione", blurb: "Assegna un operatore al Centro di automazione e scegli quale linea aiutare. Servono una Console automatica e un Ripetitore di linea. I controlli mantengono il loro ritmo.", deep: "La console attiva richiede 1 kW invece di 2. Il tempo dei controlli resta invariato.", cash: 125_000, sci: 13, need: ["modulare", "monitoraggio"] },
  { id: "flessibili", era: "late", branch: "impianto", name: "Linee flessibili", blurb: "Il Selettore di linea può anticipare un cliente a rischio di ritardo dopo la consegna di un lotto. Decidi tu quando lasciarlo fare.", deep: "Il cambio automatico richiede un ottavo del turno invece di un quarto.", cash: 175_000, sci: 18, need: ["turni", "scaleup", "classeC"] },
  { id: "rete-campus", era: "late", branch: "impianto", name: "Rete campus", blurb: "Distribuisci l’energia di riserva fra più reparti quando la corrente non basta. Serve un tecnico nel Centro gestione energetica.", deep: "Con la rete attiva ricarichi fino a 1 kW in più a settimana, solo dalla potenza libera.", cash: 185_000, sci: 20, need: ["manutenzione", "riserva"] },
  { id: "interventi-coordinati", era: "late", branch: "impianto", name: "Interventi coordinati", blurb: "Il tecnico può riparare due guasti nello stesso turno se distano al massimo 6 passi e ha tempo per entrambi.", deep: "Il tecnico abbina guasti fino a 7 passi di distanza invece di 6, se il turno basta.", cash: 95_000, sci: 10, need: ["manutenzione", "movimentazione"] },
  { id: "utilities", era: "early", branch: "impianto", name: "Energia del campus", blurb: "Costruisci una Centralina e installa un Trasformatore per alimentare più stanze. Il Gruppo elettrogeno aiuta nelle emergenze.", deep: "Con la Centralina collegata ottieni +2 kW extra senza costi di gestione.", cash: 70_000, sci: 0, need: [] },
  { id: "ideazione", era: "mid", branch: "molecole", name: "Ideazione", blurb: "Dedica un turno alla Lavagna idee. La nuova proposta partirà con un quarto della Scoperta già completato.", deep: "Le nuove proposte conservano il 37,5% della scoperta.", cash: 55_000, sci: 7, need: ["scoperta"] },
  { id: "prototipi", era: "mid", branch: "molecole", name: "Prototipi", blurb: "Prima di proseguire una ricerca, confronta due prototipi. Uno riduce i costi delle prossime fasi, l’altro le accelera.", deep: "L’opzione Economico riduce i costi di fase al 76% (invece di 82%) e Rapido porta la velocità al 130% (invece di 125%).", cash: 85_000, sci: 10, need: ["ideazione"] },
  { id: "scenari-mercato", era: "late", branch: "molecole", name: "Scenari di mercato", blurb: "Quante scorte preparare? Con un prodotto in vendita, un ricercatore nello Studio confronta tre prezzi e stima le richieste delle prossime sei settimane.", deep: "Il Proiettore comparativo non richiede più corrente. Il resto dello Studio mantiene i propri consumi.", cash: 115_000, sci: 13, need: ["sviluppo-prodotto", "monitoraggio"] },
  { id: "sviluppo-prodotto", era: "late", branch: "molecole", name: "Sviluppo prodotto", blurb: "Scegli a chi vendere il futuro farmaco. Confronta ricavi, prezzi e rischi tra un mercato ampio e una nicchia.", deep: "Il Mercato ampio conserva il 96% dei ricavi (invece di 86%) e la Nicchia riduce il sovrarischio clinico da +5 a +3 punti percentuali.", cash: 135_000, sci: 15, need: ["prototipi", "preclinica"] },
  { id: "memoria", era: "mid", branch: "molecole", name: "Memoria scientifica", blurb: "Quando il laboratorio non segue un progetto, l’Archivio studi aumenta del 20% la conoscenza che produce.", deep: "Il bonus locale dell’Archivio studi sale dal 20% al 30%.", cash: 45_000, sci: 6, need: ["scoperta"] },
  { id: "scoperta", era: "early", branch: "molecole", name: "Laboratorio di ricerca", blurb: "Puoi aprire il Laboratorio di ricerca anche sul terreno iniziale. Uno scienziato al Banco chimico produce conoscenza oppure segue un progetto.", deep: "I Laboratori di ricerca operativi producono il 12% di conoscenza in più.", cash: 100_000, sci: 0, need: [] },
  { id: "acque", era: "mid", branch: "impianto", name: "Acque", blurb: "Porta acqua purificata alla Suite sterile. Serve il circuito Loop PW per avviarla. Con il Loop WFI lavora il 10% più in fretta.", deep: "Con il Loop WFI attivo la Suite sterile guadagna un ulteriore +5% di velocità.", cash: 90_000, sci: 12, need: ["utilities"] },
  { id: "asettico", era: "late", branch: "impianto", name: "Processo asettico", blurb: "Costruisci la Suite sterile per produrre farmaci biologici in flaconi. Prepara anche lo Spogliatoio e la stanza Acque.", deep: "Nella Suite sterile il rischio scarti cala di 2 punti percentuali.", cash: 220_000, sci: 18, need: ["classeC", "freddo", "acque"] },
  { id: "preclinica", era: "late", branch: "molecole", name: "Preclinica", blurb: "Prima degli studi sulle persone servono prove in laboratorio. Puoi ora costruire il Lab preclinico e attrezzarlo.", deep: "Gli studi preclinici avanzano il 12% più veloci.", cash: 140_000, sci: 16, need: ["scoperta"] },
  { id: "brevetti", era: "late", branch: "molecole", name: "Brevetti", blurb: "In Affari regolatori puoi installare il Banco brevetti. Risparmi il 25% sul costo di deposito.", deep: "Riduce di un ulteriore 12% il costo di deposito brevetto.", cash: 80_000, sci: 14, need: ["scoperta"] },
  { id: "clinica1", era: "late", branch: "molecole", name: "Clinica I", blurb: "Acquista il terreno Clinica e apri l’Unità fase I per avviare i primi studi con persone.", deep: "Gli studi di fase I avanzano il 12% più veloci.", cash: 180_000, sci: 18, need: ["brevetti", "preclinica"] },
  { id: "clinica2", era: "late", branch: "molecole", name: "Clinica II", blurb: "Passa a studi più ampi nell’Unità fase II/III. Servono un clinico e un Dosatore per farli avanzare.", deep: "Gli studi di fase II avanzano il 10% più veloci.", cash: 200_000, sci: 20, need: ["clinica1"] },
  { id: "clinica3", era: "late", branch: "molecole", name: "Clinica III", blurb: "L’Archivio TMF raccoglie i documenti richiesti in fase III. Biostatistica riduce il rischio di fallimento di 6 punti percentuali.", deep: "Il rischio di fallimento negli studi clinici cala di altri 3 punti percentuali.", cash: 220_000, sci: 22, need: ["clinica2"] },
  { id: "affari", era: "late", branch: "molecole", name: "Affari regolatori", blurb: "Apri Affari regolatori. Qui prepari i documenti per chiedere il permesso di vendere un farmaco.", deep: "L’autorità riduce di 1 settimana i tempi di revisione del dossier.", cash: 120_000, sci: 18, need: ["clinica1"] },
  { id: "stabilita", era: "late", branch: "qualita", name: "Stabilità", blurb: "Hai 2 settimane in più per consegnare nuovi ordini Scala e rinnovi. Con la Camera climatica puoi ricevere offerte Scala.", deep: "Per i nuovi ordini Scala e i rinnovi hai 3 settimane in più invece di 2.", cash: 110_000, sci: 16, need: ["analitica"] },
  { id: "licenze", era: "late", branch: "molecole", name: "Licenze", blurb: "Cedi un progetto brevettato per incassare subito. Chi lo acquista proseguirà lo sviluppo al tuo posto.", deep: "Le cessioni in licenza rendono l’8% in più.", cash: 100_000, sci: 14, need: ["brevetti"] },
  { id: "lancio", era: "oltre", branch: "molecole", name: "Lancio globale", blurb: "Puoi raggiungere il 48% del mercato. La Serializzazione serve per la domanda negli Stati Uniti ed evita una perdita del 10% sui ricavi.", deep: "Il tetto di quota sale al 54% e i nuovi brevetti durano 60 settimane anziché 48.", cash: 280_000, sci: 26, need: ["affari", "packaging"] },
  { id: "continuo", era: "oltre", branch: "impianto", name: "Processo continuo", blurb: "Accelera la produzione nell’Impianto GMP. Il ciclo continuo aggiunge 0,25 alla velocità base della linea.", deep: "Il bonus del ciclo continuo sale da +0,25 a +0,36 alla velocità base dell’Impianto GMP.", cash: 320_000, sci: 28, need: ["scaleup", "classeC"] },
  { id: "piattaforma", era: "oltre", branch: "molecole", name: "Piattaforma", blurb: "Puoi seguire due progetti insieme. Apri un secondo Laboratorio di ricerca per farli avanzare in parallelo.", deep: "Ogni Laboratorio di ricerca dedicato alla conoscenza genera +0,25 punti extra a settimana.", cash: 360_000, sci: 30, need: ["lancio"] },
];

export const ROOMS: RoomDef[] = [
  { type: "canteen", name: "Mensa", blurb: "Qui il personale recupera energia durante le pause. Ogni tavolo ospita quattro persone se il Bancone ristoro è acceso.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 55_000, upkeep: 1_200, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: null, max: 3, role: null, roleLabel: "", need: {} },
  { type: "classroom", name: "Aula di formazione", blurb: "Fai salire di livello il personale. Installa la Postazione docente e la Lavagna, poi scegli chi mandare a lezione.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 48_000, upkeep: 900, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: "formazione", max: 1, role: null, roleLabel: "1 o 2 partecipanti", need: {} },
  { type: "lounge", name: "Sala relax", blurb: "Scegli una Poltrona per recuperare in fretta, un Divano per ospitare due persone o la lettura per migliorare il morale.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 30_000, upkeep: 300, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: null, max: 4, role: null, roleLabel: "", need: {} },
  { type: "hq", name: "Direzione", blurb: "Qui gestisci il personale e gli accordi con i clienti. Amplia la Direzione per poter assumere più persone.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 0, upkeep: 12_000, parcels: ["fondazione"], tech: null, max: 1, role: "commercial", roleLabel: "Commerciali", need: {} },
  { type: "gown", name: "Spogliatoio", blurb: "Serve per avviare l’Impianto GMP e la Suite sterile. Con gli Armadietti puoi controllare gli ingressi e ridurre gli scarti.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 40_000, upkeep: 2_000, parcels: ["fondazione", "produzione"], tech: "gmp", max: 1, role: null, roleLabel: "", need: { 2: "badge" } },
  { type: "warehouse", name: "Magazzino", blurb: "Tieni qui le scorte di materiali base, solventi ed eccipienti. Aggiungi scaffali se non hai abbastanza spazio.", w: 3, h: 2, anchors: 3, anchorsExpanded: 5, shell: 70_000, upkeep: 5_000, parcels: ["fondazione", "logistica"], tech: null, max: 2, role: null, roleLabel: "", expand: "s", need: { 2: "accettazione" } },
  { type: "quarantine", name: "Quarantena", blurb: "Tieni separati i lotti in attesa. La Gabbia evita di perdere 4 punti di copertura dei controlli. Il Registro ne aggiunge 2.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 55_000, upkeep: 3_000, parcels: ["logistica"], tech: "analitica", max: 1, role: null, roleLabel: "", need: {} },
  { type: "cold", name: "Cella frigo", blurb: "Conserva i flaconi al freddo. Con un Allarme temperatura eviti di perderne il 20% se la temperatura cambia.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 80_000, upkeep: 4_000, parcels: ["logistica"], tech: "freddo", max: 1, role: null, roleLabel: "", need: { 2: "allarme" } },
  { type: "shipping", name: "Spedizioni", blurb: "Da qui spedisci i tuoi farmaci. Senza una Baia di carico attiva incassi il 25% in meno dalle vendite.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 60_000, upkeep: 3_000, parcels: ["logistica"], tech: "packaging", max: 1, role: null, roleLabel: "", need: {} },
  { type: "pilot", name: "Locale pilota", blurb: "Qui produci i primi lotti. Servono un Reattore da banco e un operatore. Al livello 2 del reattore puoi accettare ordini Standard.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 90_000, upkeep: 6_000, parcels: ["fondazione"], tech: null, max: 1, role: "operator", roleLabel: "Operatori", need: { 2: "cappa" } },
  { type: "plant", name: "Impianto GMP", blurb: "È la linea industriale. Con il Reattore GMP al livello 2 puoi produrre anche gli ordini Scala.", w: 4, h: 3, anchors: 6, anchorsExpanded: 6, shell: 220_000, upkeep: 16_000, parcels: ["produzione"], tech: "classeC", max: 2, role: "operator", roleLabel: "Operatori", need: { 2: "cip", 3: "hvac" } },
  { type: "pack", name: "Confezionamento", blurb: "Prepara le confezioni dei farmaci. Un operatore alla Blisteratrice o all’Astucciatrice migliora le nuove offerte Standard e Scala.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 100_000, upkeep: 6_000, parcels: ["logistica", "produzione"], tech: "packaging", max: 1, role: "operator", roleLabel: "Operatori", need: {} },
  { type: "sterile", name: "Suite sterile", blurb: "Produce i lotti sterili. Servono un operatore, un Bioreattore, lo Spogliatoio e l’acqua purificata.", w: 4, h: 3, anchors: 6, anchorsExpanded: 6, shell: 260_000, upkeep: 22_000, parcels: ["produzione"], tech: "asettico", max: 1, role: "operator", roleLabel: "Operatori", need: { 2: "hvacb", 3: "wfi-ready" } },
  { type: "qc", name: "Laboratorio QC", blurb: "Qui un analista controlla ogni lotto prima della consegna. Per iniziare basta una postazione «Bilancia e pH».", w: 2, h: 2, anchors: 2, anchorsExpanded: 3, shell: 45_000, upkeep: 3_000, parcels: ["fondazione", "scienza"], tech: null, max: 2, role: "qa", roleLabel: "Analisti", expand: "e", need: {} },
  { type: "stability", name: "Stabilità", blurb: "Con un analista e la Camera climatica alzi la qualità obiettivo di 5 punti e la copertura dei controlli di 6.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 75_000, upkeep: 4_000, parcels: ["scienza"], tech: "stabilita", max: 1, role: "qa", roleLabel: "Analisti", need: {} },
  { type: "discovery", name: "Laboratorio di ricerca", blurb: "Assegna uno scienziato al Banco chimico. Può produrre punti conoscenza per le tecnologie o seguire un progetto.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 110_000, upkeep: 8_000, parcels: ["fondazione","logistica","scienza"], tech: "scoperta", max: 1, role: "scientist", roleLabel: "Scienziati", need: {} },
  { type: "proto", name: "Laboratorio di prototipazione", blurb: "Qui confronti due versioni del progetto. Scegli se risparmiare sulle prossime fasi o terminarle prima.", w: 3, h: 2, anchors: 2, anchorsExpanded: 2, shell: 55_000, upkeep: 1_100, parcels: ["fondazione","logistica","scienza"], tech: "prototipi", max: 1, role: "scientist", roleLabel: "Scienziati", need: {} },
  { type: "devstudio", name: "Studio sviluppo prodotti", blurb: "Decidi se puntare su molti clienti o su un gruppo più piccolo. La scelta cambia prezzi, rischi e ricavi.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 75_000, upkeep: 1_400, parcels: ["fondazione","scienza","clinica"], tech: "sviluppo-prodotto", max: 1, role: "scientist", roleLabel: "Ricercatore", need: {} },
  { type: "preclinical", name: "Lab preclinico", blurb: "Qui uno scienziato conduce le prove necessarie prima di passare agli studi clinici.", w: 3, h: 3, anchors: 4, anchorsExpanded: 4, shell: 160_000, upkeep: 10_000, parcels: ["scienza"], tech: "preclinica", max: 1, role: "scientist", roleLabel: "Scienziati", need: { 2: "freezer-campioni" } },
  { type: "phase1", name: "Unità fase I", blurb: "Qui cominciano gli studi sulle persone. Per farli avanzare servono un clinico, la Farmacia clinica e l’Unità letti.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 180_000, upkeep: 12_000, parcels: ["clinica"], tech: "clinica1", max: 1, role: "clinical", roleLabel: "Clinici", need: {} },
  { type: "phase23", name: "Unità fase II/III", blurb: "Prosegui gli studi con un clinico e il Dosatore. Per la fase III aggiungi l’Archivio TMF.", w: 4, h: 3, anchors: 6, anchorsExpanded: 6, shell: 260_000, upkeep: 16_000, parcels: ["clinica"], tech: "clinica2", max: 1, role: "clinical", roleLabel: "Clinici", need: {} },
  { type: "regulatory", name: "Affari regolatori", blurb: "Prepara i documenti per l’approvazione del farmaco. Con il Banco brevetti risparmi anche sul deposito.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 90_000, upkeep: 6_000, parcels: ["scienza", "clinica"], tech: "affari", max: 1, role: "regulatory", roleLabel: "Regolatori", need: {} },
  { type: "hr", name: "Ufficio personale", blurb: "Scegli il ruolo da cercare. Con il Banco colloqui e il Terminale candidature, un commerciale trova due candidati in un turno.", w: 3, h: 2, anchors: 2, anchorsExpanded: 2, shell: 45_000, upkeep: 900, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: "selezione", max: 1, role: "commercial", roleLabel: "Selezionatore", need: {} },
  { type: "cafe", name: "Caffetteria", blurb: "Per una pausa breve vicino al lavoro. Con un barista puoi servire una persona a settimana.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 35_000, upkeep: 750, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: "pause", max: 3, role: "operator", roleLabel: "Barista", need: {} },
  { type: "wellness", name: "Centro benessere", blurb: "Chi è stanco può riposare una o due settimane. Installa Postazione recupero e Console appuntamenti, poi organizza la sostituzione.", w: 3, h: 2, anchors: 2, anchorsExpanded: 2, shell: 55_000, upkeep: 1_000, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: "recupero", max: 2, role: null, roleLabel: "", need: {} },
  { type: "arcade", name: "Sala giochi", blurb: "Due colleghi in pausa nello stesso momento possono giocare insieme e recuperare morale.", w: 3, h: 2, anchors: 2, anchorsExpanded: 2, shell: 50_000, upkeep: 900, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: "socialita", max: 2, role: null, roleLabel: "", need: {} },
  { type: "meeting", name: "Sala incontri", blurb: "Un commerciale incontra i clienti per concordare obiettivi e premi. Installa il Tavolo negoziale e il Terminale accordi.", w: 3, h: 2, anchors: 2, anchorsExpanded: 2, shell: 55_000, upkeep: 1_000, parcels: ["fondazione","logistica","produzione","scienza","clinica"], tech: "partnership", max: 1, role: "commercial", roleLabel: "Commerciale", need: {} },
  { type: "verification", name: "Sala verifiche", blurb: "Un analista e una Stazione specialistica controllano gli ordini specialistici. Il laboratorio può ancora dare una mano.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 95_000, upkeep: 1_600, parcels: ["fondazione","scienza","produzione"], tech: "specialistiche", max: 1, role: "qa", roleLabel: "Analista", need: {} },
  { type: "automation", name: "Centro di automazione", blurb: "Un operatore alla console accelera una linea a tua scelta. Servono la Console automatica e il Ripetitore di linea.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 120_000, upkeep: 1_500, parcels: ["fondazione","logistica","produzione"], tech: "automazione", max: 1, role: "operator", roleLabel: "Operatore", need: {} },
  { type: "energycenter", name: "Centro gestione energetica", blurb: "Un tecnico può distribuire la riserva di corrente tra più stanze. Collega anche la Centralina.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 45_000, upkeep: 750, parcels: ["fondazione","logistica","produzione"], tech: "rete-campus", max: 1, role: "operator", roleLabel: "Operatore tecnico", need: {} },
  { type: "workshop", name: "Officina manutenzione", blurb: "Assegna un operatore al Banco riparazioni per prevenire guasti o rimettere in funzione una linea.", w: 3, h: 2, anchors: 3, anchorsExpanded: 3, shell: 55_000, upkeep: 1_200, parcels: ["fondazione","logistica","produzione"], tech: "manutenzione", max: 1, role: "operator", roleLabel: "Operatore tecnico", need: {} },
  { type: "power", name: "Centralina", blurb: "Aumenta la corrente disponibile con il Trasformatore. Puoi anche decidere dove inviarla e conservarne una parte per le emergenze.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 70_000, upkeep: 3_000, parcels: ["fondazione","logistica","produzione"], tech: "utilities", max: 1, role: null, roleLabel: "", need: {} },
  { type: "water", name: "Acque", blurb: "Il circuito di acqua purificata Loop PW alimenta la Suite sterile. Il secondo circuito, Loop WFI, la accelera del 10%.", w: 2, h: 2, anchors: 2, anchorsExpanded: 2, shell: 85_000, upkeep: 4_000, parcels: ["produzione"], tech: "acque", max: 1, role: null, roleLabel: "", need: {} },
];

export const GEAR: GearDef[] = [
  { id: "postazione-tutor", name: "Postazione tutor", kind: "furn", room: "classroom", tech: "tutoraggio", cost: 18_000, upkeep: 250, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-coppie", name: "Banco esercizi a coppie", kind: "furn", room: "classroom", tech: "didattica", cost: 26_000, upkeep: 350, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "docente", name: "Postazione docente", kind: "machine", room: "classroom", tech: "formazione", cost: 16_000, upkeep: 0, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "lavagna-aula", name: "Lavagna didattica", kind: "furn", room: "classroom", tech: "formazione", cost: 8_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "simulatore", name: "Simulatore", kind: "machine", room: "classroom", tech: "formazione", cost: 34_000, upkeep: 400, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "tavolo-mensa", name: "Tavolo con sedute", kind: "furn", room: "canteen", tech: null, cost: 14_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 2 },
  { id: "bancone-mensa", name: "Bancone ristoro", kind: "util", room: "canteen", tech: null, cost: 24_000, upkeep: 800, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "angolo-lettura", name: "Angolo lettura", kind: "furn", room: "lounge", tech: "benessere", cost: 12_000, upkeep: 200, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "poltrona", name: "Poltrona Alba", kind: "furn", room: "lounge", tech: null, cost: 6_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "divano", name: "Divano", kind: "furn", room: "lounge", tech: null, cost: 10_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 2 },
  { id: "caffe", name: "Distributore di caffè", kind: "util", room: "lounge", tech: null, cost: 8_000, upkeep: 0, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "scrivania", name: "Scrivania", kind: "furn", room: "hq", tech: null, cost: 0, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "agenda", name: "Agenda rinnovi", kind: "furn", room: "hq", tech: "rinnovi", cost: 18_000, upkeep: 300, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "sala", name: "Sala contratti", kind: "furn", room: "hq", tech: "commerciale", cost: 30_000, upkeep: 1_000, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "armadietti", name: "Armadietti", kind: "furn", room: "gown", tech: "gmp", cost: 12_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "badge", name: "Monitoraggio accessi", kind: "util", room: "gown", tech: "gmp", cost: 25_000, upkeep: 1_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "scaffale", name: "Scaffale", kind: "furn", room: "warehouse", tech: null, cost: 25_000, upkeep: 1_000, kw: 0, supply: 0, maxLevel: 3, limit: 4, mats: true },
  { id: "transpallet", name: "Transpallet", kind: "furn", room: "warehouse", tech: "acquisti", cost: 18_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "pianificatore", name: "Pianificatore arrivi", kind: "furn", room: "warehouse", tech: "ricevimento", cost: 16_000, upkeep: 250, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "accettazione", name: "Banco accettazione", kind: "furn", room: "warehouse", tech: "acquisti", cost: 22_000, upkeep: 1_000, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "gabbia", name: "Gabbia di quarantena", kind: "machine", room: "quarantine", tech: "analitica", cost: 40_000, upkeep: 1_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "registro", name: "Registro lotti", kind: "furn", room: "quarantine", tech: "analitica", cost: 15_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "freezer", name: "Freezer", kind: "machine", room: "cold", tech: "freddo", cost: 55_000, upkeep: 2_000, kw: 3, supply: 0, maxLevel: 3, limit: 1 },
  { id: "allarme", name: "Allarme temperatura", kind: "util", room: "cold", tech: "freddo", cost: 20_000, upkeep: 1_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "baia", name: "Baia di carico", kind: "machine", room: "shipping", tech: "packaging", cost: 45_000, upkeep: 2_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "gdp", name: "Logger GDP", kind: "util", room: "shipping", tech: "lancio", cost: 35_000, upkeep: 1_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "reattore", name: "Reattore da banco", kind: "machine", room: "pilot", tech: null, cost: 85_000, upkeep: 3_000, kw: 3, supply: 0, maxLevel: 3, limit: 1, levelTech: { 2: "reattore50", 3: "scaleup" } },
  { id: "cappa", name: "Cappa", kind: "furn", room: "pilot", tech: "gmp", cost: 20_000, upkeep: 0, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "colloqui", name: "Banco colloqui", kind: "furn", room: "hr", tech: "selezione", cost: 14000, upkeep: 200, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "candidature", name: "Terminale candidature", kind: "util", room: "hr", tech: "selezione", cost: 18000, upkeep: 350, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "espresso", name: "Macchina espresso", kind: "util", room: "cafe", tech: "pause", cost: 16000, upkeep: 400, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-rapido", name: "Banco servizio rapido", kind: "furn", room: "cafe", tech: "pause", cost: 9000, upkeep: 200, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "postazione-recupero", name: "Postazione recupero", kind: "furn", room: "wellness", tech: "recupero", cost: 22_000, upkeep: 450, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "console-appuntamenti", name: "Console appuntamenti", kind: "util", room: "wellness", tech: "recupero", cost: 15_000, upkeep: 300, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "tavolo-gioco", name: "Tavolo da gioco", kind: "furn", room: "arcade", tech: "socialita", cost: 16_000, upkeep: 250, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "cabinato", name: "Cabinato cooperativo", kind: "util", room: "arcade", tech: "socialita", cost: 24_000, upkeep: 400, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "tavolo-negoziale", name: "Tavolo negoziale", kind: "furn", room: "meeting", tech: "partnership", cost: 20_000, upkeep: 300, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "terminale-accordi", name: "Terminale accordi", kind: "util", room: "meeting", tech: "partnership", cost: 16_000, upkeep: 300, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "tabellone-turni", name: "Tabellone turni", kind: "furn", room: "pilot", tech: "turni", cost: 20_000, upkeep: 250, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-qualifiche", name: "Banco qualifiche", kind: "furn", room: "classroom", tech: "specializzazione", cost: 32_000, upkeep: 450, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "carrello-modulare", name: "Carrello modulare", kind: "machine", room: "pilot", tech: "modulare", cost: 30_000, upkeep: 600, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "filtro-pilota", name: "Filtro in linea", kind: "machine", room: "pilot", tech: "analitica", cost: BALANCE.session.filterCost, upkeep: 2_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "reattore-gmp", name: "Reattore GMP", kind: "machine", room: "plant", tech: "classeC", cost: 420_000, upkeep: 12_000, kw: 6, supply: 0, maxLevel: 3, limit: 1 },
  { id: "selettore-linea", name: "Selettore di linea", kind: "util", room: "plant", tech: "flessibili", cost: 55_000, upkeep: 350, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "filtro", name: "Filtro pressa", kind: "machine", room: "plant", tech: "classeC", cost: 140_000, upkeep: 4_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "riempimento", name: "Linea di riempimento", kind: "machine", room: "plant", tech: "packaging", cost: 180_000, upkeep: 5_000, kw: 3, supply: 0, maxLevel: 1, limit: 1 },
  { id: "cip", name: "CIP", kind: "util", room: "plant", tech: "classeC", cost: 90_000, upkeep: 3_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "hvac", name: "HVAC di sala", kind: "util", room: "plant", tech: "classeC", cost: 110_000, upkeep: 4_000, kw: 3, supply: 0, maxLevel: 1, limit: 1 },
  { id: "ipc", name: "Banco IPC", kind: "furn", room: "plant", tech: "analitica", cost: 25_000, upkeep: 1_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "bioreattore", name: "Bioreattore", kind: "machine", room: "sterile", tech: "asettico", cost: 780_000, upkeep: 18_000, kw: 8, supply: 0, maxLevel: 3, limit: 1 },
  { id: "isolatore", name: "Isolatore", kind: "machine", room: "sterile", tech: "asettico", cost: 260_000, upkeep: 6_000, kw: 4, supply: 0, maxLevel: 1, limit: 1 },
  { id: "fill-sterile", name: "Riempimento asettico", kind: "machine", room: "sterile", tech: "asettico", cost: 220_000, upkeep: 5_000, kw: 3, supply: 0, maxLevel: 1, limit: 1 },
  { id: "hvacb", name: "HVAC classe B", kind: "util", room: "sterile", tech: "asettico", cost: 160_000, upkeep: 5_000, kw: 4, supply: 0, maxLevel: 1, limit: 1 },
  { id: "vestizione", name: "Banco vestizione", kind: "furn", room: "sterile", tech: "asettico", cost: 20_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "blister", name: "Blisteratrice", kind: "machine", room: "pack", tech: "packaging", cost: 120_000, upkeep: 4_000, kw: 3, supply: 0, maxLevel: 3, limit: 1 },
  { id: "astuccio", name: "Astucciatrice", kind: "machine", room: "pack", tech: "packaging", cost: 80_000, upkeep: 2_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "serial", name: "Serializzazione", kind: "util", room: "pack", tech: "lancio", cost: 100_000, upkeep: 2_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "bilancia", name: "Bilancia e pH", kind: "furn", room: "qc", tech: null, cost: 12_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 2, limit: 1 },
  { id: "hplc", name: "HPLC", kind: "machine", room: "qc", tech: "analitica", cost: 160_000, upkeep: 4_000, kw: 2, supply: 0, maxLevel: 3, limit: 1 },
  { id: "smistatore", name: "Smistatore", kind: "machine", room: "qc", tech: "campioni", cost: 32_000, upkeep: 650, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "analizzatore-rapido", name: "Analizzatore rapido", kind: "machine", room: "qc", tech: "rapida", cost: 58_000, upkeep: 1_200, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "autoverifica", name: "Unità di autoverifica", kind: "machine", room: "qc", tech: "affidabilita", cost: 48_000, upkeep: 900, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "carrello-compatto", name: "Carrello compatto", kind: "furn", room: "warehouse", tech: "movimentazione", cost: 16_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "portacampioni", name: "Portacampioni", kind: "furn", room: "qc", tech: "analitica", cost: 18_000, upkeep: 0, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "micro", name: "Microbiologia", kind: "machine", room: "qc", tech: "analitica", cost: 140_000, upkeep: 4_000, kw: 2, supply: 0, maxLevel: 3, limit: 1, needExpand: true },
  { id: "climatica", name: "Camera climatica", kind: "machine", room: "stability", tech: "stabilita", cost: 150_000, upkeep: 4_000, kw: 3, supply: 0, maxLevel: 1, limit: 1 },
  { id: "archivio-stab", name: "Archivio stabilità", kind: "furn", room: "stability", tech: "stabilita", cost: 30_000, upkeep: 1_000, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco", name: "Banco chimico", kind: "furn", room: "discovery", tech: "scoperta", cost: 20_000, upkeep: 0, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "lavagna-idee", name: "Lavagna idee", kind: "furn", room: "discovery", tech: "ideazione", cost: 12_000, upkeep: 200, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-prototipi", name: "Banco prototipi", kind: "machine", room: "proto", tech: "prototipi", cost: 22_000, upkeep: 400, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "comparatore", name: "Comparatore di progetto", kind: "util", room: "proto", tech: "prototipi", cost: 18_000, upkeep: 350, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-prove", name: "Banco prove", kind: "machine", room: "devstudio", tech: "sviluppo-prodotto", cost: 26_000, upkeep: 500, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "simulatore-mercato", name: "Simulatore di mercato", kind: "util", room: "devstudio", tech: "sviluppo-prodotto", cost: 24_000, upkeep: 450, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "proiettore-comparativo", name: "Proiettore comparativo", kind: "machine", room: "devstudio", tech: "scenari-mercato", cost: 42_000, upkeep: 700, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "armadio-campioni", name: "Armadio campioni", kind: "furn", room: "devstudio", tech: "sviluppo-prodotto", cost: 16_000, upkeep: 250, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "archivio-ricerca", name: "Archivio studi", kind: "machine", room: "discovery", tech: "memoria", cost: 35_000, upkeep: 700, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "lcms", name: "LC-MS", kind: "machine", room: "discovery", tech: "scoperta", cost: 210_000, upkeep: 6_000, kw: 3, supply: 0, maxLevel: 3, limit: 1 },
  { id: "sintetizzatore", name: "Sintetizzatore", kind: "machine", room: "discovery", tech: "scaleup", cost: 160_000, upkeep: 4_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "saggi", name: "Piattaforma saggi", kind: "machine", room: "preclinical", tech: "preclinica", cost: 180_000, upkeep: 5_000, kw: 2, supply: 0, maxLevel: 3, limit: 1 },
  { id: "toss", name: "Tossicologia in vitro", kind: "machine", room: "preclinical", tech: "preclinica", cost: 150_000, upkeep: 4_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "freezer-campioni", name: "Freezer campioni", kind: "furn", room: "preclinical", tech: "freddo", cost: 40_000, upkeep: 1_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "pharmacy", name: "Farmacia clinica", kind: "furn", room: "phase1", tech: "clinica1", cost: 40_000, upkeep: 1_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "monitor-1", name: "Monitoraggio", kind: "machine", room: "phase1", tech: "clinica1", cost: 120_000, upkeep: 3_000, kw: 1, supply: 0, maxLevel: 3, limit: 1 },
  { id: "letti", name: "Unità letti", kind: "machine", room: "phase1", tech: "clinica1", cost: 90_000, upkeep: 3_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "unitdose", name: "Dosatore", kind: "machine", room: "phase23", tech: "clinica2", cost: 160_000, upkeep: 4_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "monitor-2", name: "Monitoraggio centrale", kind: "machine", room: "phase23", tech: "clinica2", cost: 140_000, upkeep: 3_000, kw: 2, supply: 0, maxLevel: 3, limit: 1 },
  { id: "biostat", name: "Biostatistica", kind: "furn", room: "phase23", tech: "clinica3", cost: 80_000, upkeep: 2_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "pv", name: "Farmacovigilanza", kind: "furn", room: "phase23", tech: "clinica3", cost: 50_000, upkeep: 2_000, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "imp", name: "Magazzino clinico", kind: "machine", room: "phase23", tech: "clinica2", cost: 70_000, upkeep: 2_000, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "tmf", name: "Archivio TMF", kind: "util", room: "phase23", tech: "clinica3", cost: 60_000, upkeep: 1_000, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "dossier", name: "Archivio dossier", kind: "machine", room: "regulatory", tech: "affari", cost: 70_000, upkeep: 2_000, kw: 1, supply: 0, maxLevel: 3, limit: 1 },
  { id: "brevetti-desk", name: "Banco brevetti", kind: "furn", room: "regulatory", tech: "brevetti", cost: 40_000, upkeep: 1_000, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "quadro-consumi", name: "Quadro consumi", kind: "util", room: "power", tech: "monitoraggio", cost: 18_000, upkeep: 300, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "accumulatore", name: "Accumulatore", kind: "util", room: "power", tech: "riserva", cost: 28_000, upkeep: 450, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "stazione-specialistica", name: "Stazione specialistica", kind: "machine", room: "verification", tech: "specialistiche", cost: 65_000, upkeep: 1_150, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-esiti", name: "Banco esiti", kind: "machine", room: "verification", tech: "specialistiche", cost: 28_000, upkeep: 450, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "console-automatica", name: "Console automatica", kind: "machine", room: "automation", tech: "automazione", cost: 55_000, upkeep: 1_100, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "ripetitore-linea", name: "Ripetitore di linea", kind: "util", room: "automation", tech: "automazione", cost: 18_000, upkeep: 350, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-supervisione", name: "Banco supervisione", kind: "machine", room: "automation", tech: "automazione", cost: 18_000, upkeep: 350, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "console-rete", name: "Console di rete", kind: "machine", room: "energycenter", tech: "rete-campus", cost: 22_000, upkeep: 400, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "ripartitore", name: "Ripartitore", kind: "util", room: "energycenter", tech: "rete-campus", cost: 12_000, upkeep: 150, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "terminale-manutenzioni", name: "Terminale manutenzioni", kind: "util", room: "workshop", tech: "interventi-coordinati", cost: 18_000, upkeep: 350, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "banco-riparazioni", name: "Banco riparazioni", kind: "machine", room: "workshop", tech: "manutenzione", cost: 22_000, upkeep: 400, kw: 1, supply: 0, maxLevel: 1, limit: 1 },
  { id: "armadio-ricambi", name: "Armadio ricambi", kind: "furn", room: "workshop", tech: "manutenzione", cost: 14_000, upkeep: 150, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "carrello-diagnostico", name: "Carrello diagnostico", kind: "util", room: "workshop", tech: "manutenzione", cost: 16_000, upkeep: 200, kw: 0, supply: 0, maxLevel: 1, limit: 1 },
  { id: "trasformatore", name: "Trasformatore", kind: "supply", room: "power", tech: "utilities", cost: 80_000, upkeep: 2_000, kw: 0, supply: 10, maxLevel: 3, limit: 1 },
  { id: "generatore", name: "Gruppo elettrogeno", kind: "supply", room: "power", tech: "utilities", cost: 70_000, upkeep: 2_000, kw: 0, supply: 8, maxLevel: 3, limit: 1 },
  { id: "pw", name: "Loop PW", kind: "machine", room: "water", tech: "acque", cost: 100_000, upkeep: 3_000, kw: 2, supply: 0, maxLevel: 1, limit: 1 },
  { id: "wfi", name: "Loop WFI", kind: "machine", room: "water", tech: "acque", cost: 170_000, upkeep: 4_000, kw: 3, supply: 0, maxLevel: 1, limit: 1 },
];

export const ERA_LABEL: Record<Era, string> = { early: "Inizio", mid: "Crescita", late: "Espansione", oltre: "Oltre" };
export const BRANCH_LABEL: Record<Branch, string> = { casa: "Casa", impianto: "Impianto", qualita: "Qualità", molecole: "Molecole" };
export const INDICATION_BOOK: { name: string; risk: number; pull: number; note: string }[] = [
  { name: "Infezioni", risk: 0.08, pull: 1.05, note: "Domanda buona e rischio contenuto negli studi clinici." },
  { name: "Oncologia", risk: 0.16, pull: 1.28, note: "Grande mercato e forte pressione: si cade più spesso." },
  { name: "Metabolico", risk: 0.1, pull: 1.08, note: "Domanda costante. Verifica i margini prima del lancio." },
  { name: "Malattie rare", risk: 0.06, pull: 0.86, note: "Rischio più basso, ma anche domanda più bassa." },
  { name: "Immunologia", risk: 0.12, pull: 1.16, note: "Buona domanda e rischio intermedio negli studi clinici." },
  { name: "Cardiologia", risk: 0.14, pull: 1.12, note: "Domanda sopra la media, con un rischio maggiore per gli studi." },
  { name: "Neurologia", risk: 0.2, pull: 1.34, note: "La domanda più alta, ma anche il rischio maggiore negli studi." },
  { name: "Respiratorio", risk: 0.09, pull: 1, note: "Domanda di riferimento e rischio contenuto." },
];
export const INDICATIONS = INDICATION_BOOK.map((item) => item.name);
export const AUTHORITIES = [
  { id: "aifa", name: "AIFA", weeks: 6, strict: 0.18, blurb: "Italia · Esame più rapido e meno severo." },
  { id: "ema", name: "EMA", weeks: 10, strict: 0.26, blurb: "Europa · Tempi e severità intermedi." },
  { id: "fda", name: "FDA", weeks: 12, strict: 0.32, blurb: "Stati Uniti · Esame più severo. Se approva, fino a 2 punti di quota in più." },
];
export const STAGE_NEED: Partial<Record<Stage, number>> = { discovery: 4, lead: 5, preclinical: 6, phase1: 6, phase2: 8, phase3: 10, dossier: 4 };
export const STAGE_LABEL: Record<Stage, string> = {
  discovery: "Scoperta",
  lead: "Selezione",
  preclinical: "Preclinica",
  patent: "Brevetto",
  phase1: "Fase I",
  phase2: "Fase II",
  phase3: "Fase III",
  dossier: "Dossier",
  review: "Revisione",
  approved: "Approvato",
  launched: "In commercio",
  licensed: "In licenza",
  failed: "Fermato",
};
export const NEXT_STAGE: Partial<Record<Stage, { stage: Stage; cost: number; label: string }>> = {
  discovery: { stage: "lead", cost: 90_000, label: "Scegli la molecola" },
  lead: { stage: "preclinical", cost: 160_000, label: "Avvia la preclinica" },
  preclinical: { stage: "patent", cost: 0, label: "Prepara il brevetto" },
  patent: { stage: "phase1", cost: 280_000, label: "Deposita il brevetto" },
  phase1: { stage: "phase2", cost: 420_000, label: "Apri la fase II" },
  phase2: { stage: "phase3", cost: 780_000, label: "Apri la fase III" },
  phase3: { stage: "dossier", cost: 220_000, label: "Scrivi il dossier" },
  dossier: { stage: "review", cost: 160_000, label: "Scegli chi valuta" },
};
export const CHAPTER_BLURB: Record<string, string> = {
  Fondazione: "Sulla Riviera basta un reattore da banco, una bilancia e un corridoio asciutto. I primi lotti di Lumen tengono accese le luci.",
  Officina: "I clienti ti affidano più ordini. Prima di firmare, controlla quanto dovranno aspettare.",
  CDMO: "Produci medicinali per altre aziende. Con gli ordini industriali puoi finanziare la ricerca sui tuoi farmaci.",
  Ricerca: "Dalle prime molecole alla preclinica: due stanze diverse, due squadre diverse, e finalmente un nome tutto tuo.",
  Clinica: "Gli studi clinici richiedono tempo e denaro. Puoi proseguire tu o cedere la licenza per finanziare altre idee.",
  "Big Pharma": "Flaconi, spedizioni e prezzi difesi settimana dopo settimana: il brevetto è un orologio che non si ferma.",
  Piattaforma: "Ora puoi seguire due progetti. Scegli a quale dare la precedenza e prepara spazio per il prossimo farmaco.",
};

const FIRST = ["Giulia", "Marco", "Lea", "Davide", "Noor", "Chiara", "Andrea", "Sara", "Luca", "Marta", "Elena", "Pietro"];
const LAST = ["Riva", "Conti", "Greco", "Ferrari", "Sala", "Costa", "Marini", "Gallo", "Leone", "Vitale"];
const BOOK: { id: string; name: string; taste: Tier; note: string; trust: number }[] = [
  { id: "lumen", name: "Lumen", taste: "pilota", note: "Storico cliente della Riviera. Specifiche morbide per la prima fornitura.", trust: 36 },
  { id: "oster", name: "Oster & Vale", taste: "standard", note: "Precisione da orologiai: vogliono la data, non le scuse.", trust: 34 },
  { id: "marrow", name: "Marrow", taste: "premium", note: "Scala clinica ad alta posta: basta uno scarto per raffreddare il rapporto.", trust: 28 },
  { id: "siena", name: "Siena Labs", taste: "standard", note: "Partner di lunga data: se chiudi pulito torna con un nuovo ordine.", trust: 40 },
  { id: "quill", name: "Quill", taste: "pilota", note: "Cede volentieri i propri processi, ma paga poco.", trust: 30 },
  { id: "nord", name: "Nordlicht", taste: "sterile", note: "Flaconi freddi dal Nord: pretende solo la Suite sterile.", trust: 26 },
  { id: "petra", name: "Petra Bio", taste: "sterile", note: "Biologici purissimi: con l’isolatore riduci il rischio di scarti.", trust: 24 },
  { id: "ilex", name: "Ilex", taste: "premium", note: "Urgenze di fine trimestre: paga bene chi sa correre senza rompere nulla.", trust: 32 },
  { id: "monte", name: "Monteluce", taste: "standard", note: "Ospedale di riferimento: qui pesa la reputazione quanto il prezzo.", trust: 38 },
  { id: "nara", name: "Nara", taste: "pilota", note: "Giovane startup: cresce in fretta se il tuo campus regge il passo.", trust: 22 },
];
const BLURB: Record<Shape, string> = {
  campione: "Due lotti piccoli, per vedere se il processo regge.",
  fornitura: "Se chiudi senza scarti, la casa rimette un ordine sul tavolo.",
  urgenza: "Finestra corta. Si paga meglio, ma la data non si sposta.",
  trasferimento: "Poca cassa. A fine lavoro resta il processo, in punti di conoscenza.",
};
export const TIER_LABEL: Record<Tier, string> = { pilota: "Pilota", standard: "Standard", premium: "Scala", sterile: "Sterile" };
export const SHAPE_LABEL: Record<Shape, string> = { campione: "Prova", fornitura: "Campagna", urgenza: "Urgenza", trasferimento: "Processo" };
const MAT_PRICE: Record<MatKey | "vials", number> = { api: 7800, solvent: 2200, eccipient: 1600, vials: 3800 };

export function roomDef(type: RoomType) {
  return ROOMS.find((r) => r.type === type)!;
}
export function gearDef(id: string) {
  return GEAR.find((g) => g.id === id)!;
}
export function techDef(id: TechId) {
  return TECH.find((t) => t.id === id)!;
}
export function parcelAt(c: number, r: number,g?:Pick<Game,"layoutVersion">) {
  if(!Number.isSafeInteger(c)||!Number.isSafeInteger(r))return null;
  return (g?campusParcels(g):PARCELS).find((p) => c >= p.c0 && c < p.c1 && r >= p.r0 && r < p.r1) ?? null;
}
export function hasTech(g: Game, id: TechId) {
  return g.tech.includes(id);
}
export function hasMastery(g: Game, id: TechId) {
  return g.mastered?.includes(id) ?? false;
}
export function euro(n: number) {
  const sign = n < 0 ? "−" : "";
  const v = Math.abs(Math.round(n));
  if (v >= 1_000_000) return `${sign}${(v / 1_000_000).toFixed(2).replace(".", ",")} M€`;
  if (v >= 10_000) return `${sign}${Math.round(v / 1000)} mila €`;
  return `${sign}${v.toLocaleString("it-IT")} €`;
}
export {roll};
export function yearOf(week: number) {
  return Math.floor((Math.max(1, week) - 1) / 52) + 1;
}
export function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}
function nid(g: Game, prefix: string) {
  g.seq += 1;
  return `${prefix}${g.seq}`;
}

export function roomTiles(room: Room) {
  const tiles: { c: number; r: number }[] = [];
  for (let r = room.r; r < room.r + room.h; r++) for (let c = room.c; c < room.c + room.w; c++) tiles.push({ c, r });
  return tiles;
}
export function anchorsOf(room: Room) {
  const def = roomDef(room.type);
  return room.type==="hq"||room.type==="power"||room.type==="devstudio"||room.qcFlexibleStations?room.slots.length:room.expanded ? def.anchorsExpanded : def.anchors;
}
export function anchorTiles(room: Room) {
  return roomTiles(room).slice(0, anchorsOf(room));
}

function traitFor(role: Role, salt: number): Trait {
  const pool = TRAIT_FOR[role];
  return pool[Math.floor(roll(salt) * pool.length)]!;
}
function person(g: Game, role: Role, skill: number, leave = 0): Staff {
  const base: Record<Role, number> = { scientist: 9000, operator: 6200, qa: 7000, clinical: 8500, regulatory: 8000, commercial: 7500 };
  const id = nid(g, "p");
  return {
    id,
    name: `${FIRST[Math.floor(roll(g.seq + 3) * FIRST.length)]} ${LAST[Math.floor(roll(g.seq + 9) * LAST.length)]}`,
    role,
    skill,
    salary: Math.round(base[role] * (0.84 + skill * 0.07)),
    roomId: null,
    trait: traitFor(role, g.seq + skill * 5),
    energy:100,
    resting:false,
    morale:75,
    leave,
  };
}

function blankTiles(version:CampusLayoutVersion): Tile[][] {
  const layout=campusLayout(version),garden=new Set(layout.garden.map(cellKey));
  return Array.from({length:layout.rows},(_,r)=>Array.from({length:layout.cols},(_,c)=>({corridor:false,roomId:null,ground:garden.has(cellKey({c,r}))?"garden" as const:"lot" as const})));
}

function validMarketSeed(value?:number):value is number{
  return typeof value==="number" && Number.isSafeInteger(value) && value>=0 && value<=0xffffffff;
}

export function newGame(name: string, focus: Focus, layoutVersion:CampusLayoutVersion=1, difficulty:Difficulty="standard", marketSeed?:number): Game {
  const safeDifficulty: Difficulty = difficulty === "sfida" || difficulty === "sandbox" ? difficulty : "standard";
  const profile = DIFFICULTY_PROFILES[safeDifficulty];
  const g: Game = {
    v: 3,
    ...(validMarketSeed(marketSeed)?{marketSeed}:{}),
    ...(layoutVersion===2&&validMarketSeed(marketSeed)&&safeDifficulty!=="sandbox"?{adoption:{version:1 as const,queue:[]},candidateRotation:{version:1 as const,recent:[]},demandVersion:1 as const,portfolioVersion:1 as const}:{}),
    ...(safeDifficulty !== "standard" ? { difficulty: safeDifficulty } : {}),
    ...(layoutVersion===2?{layoutVersion}:{}),
    name: name.trim().slice(0, 22) || DEFAULT_COMPANY_NAME,
    focus,
    week: 1,
    cash: profile.cash,
    reputation: profile.reputation,
    quality: BALANCE.foundation.quality,
    seq: 1,
    rngState: seedFromString(safeDifficulty === "standard" ? `${name}:${focus}` : `${name}:${focus}:${safeDifficulty}`),
    pendingCash: [],
    introState:"available",
    navigationVersion:1,
    freeConnectionTiles:[],
    pendingBatchRevenue: 0,
    receivables: [],
    distress: {negativeWeeks:0,bankrupt:false},
    owned: ["fondazione"],
    tiles: blankTiles(layoutVersion),
    rooms: [],
    staff: [],
    candidates: [],
    api: 10,
    solvent: 8,
    eccipient: 8,
    vials: 0,
    science: profile.science,
    tech: focus === "biologici" ? ["gmp"] : [],
    mastered: [],
    autoBuy: true,
    clients: clientBook().map(client=>({...client, memory:newClientMemory(client.id,1)})),
    offers: [],
    jobs: [],
    processes: [],
    pipeline: [],
    products: [],
    rivals: [
      { id: "helix", name: "Helix Nord", share: 31, note: "Veterano del conto terzi: listini regolari e tempi prevedibili." },
      { id: "vanta", name: "Vanta Bio", share: 27, note: "Aggressivo sui biologici e sulle commesse sterili." },
      { id: "kite", name: "Kite & Morrow", share: 24, note: "Colosso dei brevetti: si muove lento, ma pesa sul mercato." },
    ],
    log: [],
    chapter: "Fondazione",
    goals: [],
    market: { apiPrice: 7800, demand: 40 },
    mod: null,
    playerShare: 0,
    refinanced: false,
    nextEvent: 10,
    stats: { batches: 0, revenue: 0, approvals: 0, launches: 0, licenses: 0, highestValuation: 3_800_000, totalWagesPaid: 0, totalInterestPaid: 0 },
    history: [2_400_000],
    lesson: 0,
    ledger: [],
    finance: initialFinanceState(),
    pendingDecision: null,
    eventHistory: [],
    lastEventWeek: 0,
    lastAnnouncementWeek: 0,
    campusTicker: null,
    achievements: [],
    valuation: 3_800_000,
  };
  const hq: Room = { id: "hq", type: "hq", level: 1, c: 1, r: 1, w: 2, h: 2, expanded: false, halt: 0, slots: [{ item: { defId: "scrivania", level: 1 } }, { item: null }] };
  g.rooms.push(hq);
  for (const t of roomTiles(hq)) g.tiles[t.r]![t.c]!.roomId = hq.id;
  for (const [c, r] of [[3, 1], [3, 2], [4, 2], [3, 3], [3, 4], [3, 5]] as const) g.tiles[r]![c]!.corridor = true;
  g.staff.push(person(g, "scientist", 3), person(g, "operator", 3));
  g.candidates.push(person(g, "qa", 3, 7), person(g, "operator", 4, 8), person(g, "commercial", 2, 9));
  pushLog(g, `${g.name} ha solo il lotto fondazione. Costruisci 6 caselle di corridoio, poi magazzino e pilota.`, "info");
  refreshOffers(g, true);
  refreshStaffMotion(g);
  return g;
}

export function normalize(input: unknown): Game | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as { v?: number };
  if (raw.v !== 3) return null;
  const g = input as Game;
  if (!g.tiles || !g.rooms || !g.name) return null;
  if(!validMarketSeed(g.marketSeed))delete g.marketSeed;
  if(g.demandVersion!==1||g.layoutVersion!==2||g.marketSeed===undefined||g.difficulty==="sandbox")delete g.demandVersion;
  if(g.demandVersion!==1||g.portfolioVersion!==1)delete g.portfolioVersion;
  if (g.demandVersion !== 1 || !Array.isArray(g.respiratoryHistory) || !g.respiratoryHistory.length ||
      g.respiratoryHistory.length > 2 || g.respiratoryHistory.some(end => !Number.isSafeInteger(end) || end < 1 ||
        end > g.week || end < g.week-BALANCE.areaDemand.history)) delete g.respiratoryHistory;
  if(g.layoutVersion!==undefined&&g.layoutVersion!==1&&g.layoutVersion!==2)return null;
  if(g.difficulty!==undefined&&g.difficulty!=="standard"&&g.difficulty!=="sfida"&&g.difficulty!=="sandbox")delete g.difficulty;
  if(!Array.isArray(g.tiles)||!matchesLayoutDimensions(campusLayout(g.layoutVersion),g.tiles))return null;
  g.owned ??= ["fondazione"];
  if(!Array.isArray(g.owned)||g.owned.some(id=>!campusParcels(g).some(p=>p.id===id)))return null;
  g.tech ??= [];
  g.mastered ??= [];
  g.pipeline ??= [];
  g.products ??= [];
  g.jobs ??= [];
  g.offers ??= [];
  heal(g);
  for (const client of g.clients) restoreClientMemory(client, g);
  restoreNara(g);
  restoreAdoption(g,id=>techDef(id).need);
  restoreCandidateRotation(g,ROLE_LABEL);
  restoreCampusPriority(g);
  for(const room of g.rooms){
    if(room.controlledAccess!==true||!canControlAccess(g,room))delete room.controlledAccess;
    sanitizeEquipmentPoses(room);
    for(const {item} of room.slots){
      const idea=item?.idea;
      if(idea&&(item.defId!=="lavagna-idee"||room.type!=="discovery"||!g.tech.includes("ideazione")||
        typeof idea.id!=="string"||!idea.id||!INDICATIONS.includes(idea.indication)||
        !["chimica","biologico"].includes(idea.modality)||idea.price!==70000||![0,1,1.5].includes(idea.credit)))delete item.idea;
    }
    if(!Array.isArray(room.decor)){delete room.decor;delete room.decorPoses;}
    else{
      const nextDecor:RoomDecorId[]=[];
      const nextPoses:Record<number,DecorPose>={};
      room.decor.forEach((id,oldIndex)=>{
        if(nextDecor.length>=MAX_ROOM_DECOR||!decorDef(id))return;
        const newIndex=nextDecor.length;
        nextDecor.push(id);
        const pose=room.decorPoses?.[oldIndex];
        if(pose)nextPoses[newIndex]=pose;
      });
      room.decor=nextDecor;
      if(Object.keys(nextPoses).length)room.decorPoses=nextPoses;
      else delete room.decorPoses;
      sanitizeDecorPoses(room);
    }
    if(room.type==="devstudio"&&hasTech(g,"scenari-mercato"))while(room.slots.length<4)room.slots.push({item:null});
    if(room.type!=="verification"||room.verificationPaused!==true||!hasTech(g,"specialistiche"))delete room.verificationPaused;
    if (room.type !== "automation" || !hasTech(g,"automazione") || typeof room.automationTarget !== "string" ||
        !g.rooms.some(r=>r.id===room.automationTarget && isAutomationLine(r))) delete room.automationTarget;
    if (room.type!=="plant" || g.layoutVersion!==2 || !hasTech(g,"flessibili") ||
        (room.linePolicy!=="deadlines" && room.linePolicy!=="rush") ||
        !room.slots.some(s=>s.item?.defId==="selettore-linea")) delete room.linePolicy;
    if (room.type !== "energycenter" || room.networkEnabled !== true || !hasTech(g,"rete-campus")) delete room.networkEnabled;
    if (room.type !== "workshop" || room.coordinated !== true || !hasTech(g,"interventi-coordinati")) delete room.coordinated;
    const networkLog = room.networkLog;
    if (networkLog && (room.type !== "energycenter" || networkLog.week !== g.week ||
        !Array.isArray(networkLog.allocations) || networkLog.allocations.length > g.rooms.length ||
        networkLog.allocations.some(a => !a || typeof a.roomId !== "string" || !Number.isFinite(a.kw) || a.kw <= 0))) {
      delete room.networkLog;
    }
    if(room.reserveCharge!==undefined){
      const maxC=hasMastery(g,"riserva")?BALANCE.reserve.masteryMaxCharge:BALANCE.reserve.baseMaxCharge;
      room.reserveCharge=Number.isFinite(room.reserveCharge)?clamp(room.reserveCharge,0,maxC):0;
    }
    if(room.reserveTarget&&!g.rooms.some(r=>r.id===room.reserveTarget))room.reserveTarget=null;
    if(room.prototypeStudy&&(room.type!=="proto"||!g.tech.includes("prototipi")||!g.pipeline.some(p=>p.id===room.prototypeStudy!.programId)||!Array.isArray(room.prototypeStudy.options)||room.prototypeStudy.options.length!==2)){
      delete room.prototypeStudy;
    }
    if(room.lastPrototypeStudy&&(room.type!=="proto"||!Array.isArray(room.lastPrototypeStudy.options)||room.lastPrototypeStudy.options.length!==2)){
      delete room.lastPrototypeStudy;
    }
    if(room.devStudy&&(room.type!=="devstudio"||!g.tech.includes("sviluppo-prodotto")||!g.pipeline.some(p=>p.id===room.devStudy!.programId))){
      delete room.devStudy;
    }
    if(room.lastDevProfile&&(room.type!=="devstudio"||!["broad","niche"].includes(room.lastDevProfile.profile))){
      delete room.lastDevProfile;
    }
  }
  for(const p of g.pipeline){
    if(p.deferred!==true||p.waiting!==true||!NEXT_STAGE[p.stage])delete p.deferred;
    if(p.prototypeChoice!==undefined&&p.prototypeChoice!=="economico"&&p.prototypeChoice!=="rapido"){
      delete p.prototypeChoice;delete p.prototypeCostMul;delete p.prototypeSpeedMul;
    }
    if(p.productProfile!==undefined&&p.productProfile!=="broad"&&p.productProfile!=="niche"){
      delete p.productProfile;delete p.productProfileMastery;
    }
  }
  for(const prod of g.products){
    if(prod.profile!==undefined&&prod.profile!=="broad"&&prod.profile!=="niche"){
      delete prod.profile;delete prod.profileMastery;
    }
    const hasFreeLine=g.rooms.some(r=>{
      const l=lineOf(g,r);
      return l!==null&&!g.jobs.some(j=>j.status==="active"&&j.roomId===r.id);
    });
    const estDemand=g.demandVersion?productDemandAt(g,prod,prod.price):estimateWeeklyDemand({
      playerShare:g.playerShare,
      marketDemand:demandOf(g),
      price:prod.price,
      profile:prod.profile,
    });
    const isLegacy=prod.stock===undefined||!Number.isFinite(prod.stock);
    if(isLegacy){
      prod.stock=Math.max(BALANCE.ownProduct.minTargetStock,estDemand*BALANCE.ownProduct.legacyBufferWeeks);
      if(prod.productionMode!=="inhouse"&&prod.productionMode!=="outsource"){
        prod.productionMode=hasFreeLine?"inhouse":"outsource";
      }
    }
    prod.stock=clamp(Math.round(prod.stock!),0,BALANCE.ownProduct.maxStock);
    prod.targetStock=clamp(
      Math.round(Number.isFinite(prod.targetStock)?prod.targetStock!:Math.max(BALANCE.ownProduct.unitsPerBatch,estDemand*BALANCE.ownProduct.defaultTargetWeeks)),
      BALANCE.ownProduct.minTargetStock,
      BALANCE.ownProduct.maxTargetStock,
    );
    prod.productionMode=prod.productionMode==="outsource"?"outsource":"inhouse";
    prod.weeklyDemand=Math.max(0,Math.round(Number.isFinite(prod.weeklyDemand)?prod.weeklyDemand!:estDemand));
    prod.lastSold=Math.max(0,Math.round(Number.isFinite(prod.lastSold)?prod.lastSold!:0));
    if(prod.lastSale!==undefined&&!validReceipt(prod,g.week))delete prod.lastSale;
    prod.stockoutWeeks=Math.max(0,Math.round(Number.isFinite(prod.stockoutWeeks)?prod.stockoutWeeks!:0));
    prod.modality=prod.modality==="biologico"?"biologico":"chimica";
  }
  const productIds=new Set(g.products.map(p=>p.id));
  g.jobs=g.jobs.filter(j=>!j.ownProductId||productIds.has(j.ownProductId));
  restoreWinter(g);
  restoreStudies(g);
  if(g.marketCompared!==true||!hasTech(g,"scenari-mercato"))delete g.marketCompared;
  if(g.specialistChecked!==true||!hasTech(g,"specialistiche"))delete g.specialistChecked;
  if(g.supervised!==true||!hasTech(g,"automazione"))delete g.supervised;
  const signal=g.productionReport?.supervision;
  if(signal!==undefined&&(!signal||!g.supervised||g.productionReport?.week!==g.week||
    typeof signal.jobId!=="string"||!Number.isFinite(signal.time)||signal.time<=0||signal.time>1+1e-9||
    (signal.bonus!==BALANCE.automation.base&&signal.bonus!==BALANCE.automation.withBench)||
    !g.rooms.some(r=>r.id===signal.centerId&&r.type==="automation")||
    !g.rooms.some(r=>r.id===signal.lineId&&isAutomationLine(r))||
    !g.staff.some(s=>s.id===signal.staffId&&s.role==="operator")))delete g.productionReport!.supervision;
  if(g.autoSwitched!==true||!hasTech(g,"flessibili"))delete g.autoSwitched;
  restoreLineSwitches(g);
  if(g.partnership&&(!g.rooms.some(r=>r.id===g.partnership!.roomId&&r.type==="meeting")||!["active","completed","failed"].includes(g.partnership.status))){
    g.partnership=null;
  }
  for(const person of g.staff){
    if(!person.course)continue;
    const c=person.course;
    if(!g.rooms.some(r=>r.id===person.roomId&&r.type==="classroom")||!Number.isInteger(c.modules)||c.modules<0||c.modules>2){
      delete person.course;
      if(g.rooms.some(r=>r.id===person.roomId&&r.type==="classroom"))person.roomId=null;
    }
  }
  for(const person of g.staff){
    if(!person.recovery)continue;
    const rec=person.recovery;
    if(!g.rooms.some(r=>r.id===person.roomId&&r.type==="wellness")||!Number.isInteger(rec.left)||rec.left<0||![1,2].includes(rec.total)){
      delete person.recovery;
      if(g.rooms.some(r=>r.id===person.roomId&&r.type==="wellness"))person.roomId=null;
    }
  }
  if (typeof g.lastEventWeek !== "number" || !Number.isFinite(g.lastEventWeek) || g.lastEventWeek < 0) {
    g.lastEventWeek = 0;
  } else {
    g.lastEventWeek = Math.floor(g.lastEventWeek);
  }
  if (typeof g.lastAnnouncementWeek !== "number" || !Number.isFinite(g.lastAnnouncementWeek) || g.lastAnnouncementWeek < 0) {
    g.lastAnnouncementWeek = 0;
  } else {
    g.lastAnnouncementWeek = Math.floor(g.lastAnnouncementWeek);
  }
  if (
    !g.campusTicker ||
    typeof g.campusTicker.text !== "string" ||
    typeof g.campusTicker.week !== "number" ||
    !Number.isFinite(g.campusTicker.week) ||
    !["info", "good", "bad"].includes(g.campusTicker.tone)
  ) {
    g.campusTicker = null;
  }
  migrateNavigation(g);
  refreshStaffMotion(g);
  return g;
}

export function pushLog(g: Game, text: string, tone: Tone) {
  g.log.unshift({ week: g.week, text, tone });
  if (g.log.length > 40) g.log.length = 40;
}

export function ownedBounds(g: Game) {
  const {cols,rows}=campusDimensions(g);
  let c0 = cols;
  let r0 = rows;
  let c1 = 0;
  let r1 = 0;
  for (const id of g.owned) {
    const p = campusParcels(g).find((x) => x.id === id)!;
    c0 = Math.min(c0, p.c0);
    r0 = Math.min(r0, p.r0);
    c1 = Math.max(c1, p.c1);
    r1 = Math.max(r1, p.r1);
  }
  return { c0, r0, c1, r1 };
}

export function gearList(g: Game, defId?: string) {
  const found: { room: Room; index: number; item: Gear }[] = [];
  for (const room of g.rooms) {
    room.slots.forEach((slot, index) => {
      if (!slot.item) return;
      if (!defId || slot.item.defId === defId) found.push({ room, index, item: slot.item });
    });
  }
  return found;
}
export function hasGear(g: Game, defId: string) {
  return gearList(g, defId).length > 0;
}
export function staffIn(g: Game, roomId: string, role?: Role) {
  return g.staff.filter((s) => s.roomId === roomId && (!role || s.role === role));
}
export function slotsFor(room: Room) {
  if(["workshop","hr","cafe","energycenter","automation","verification"].includes(room.type))return 1;
  const tiles = roomTiles(room).length;
  let n = tiles >= 8 ? 2 : 1;
  if (room.type === "hq") n = Math.max(n, 2);
  if (room.level >= 3) n += 1;
  return n;
}

function legacyOnlineSet(g: Game) {
  const seen = new Set<string>();
  const hq = g.rooms.find((r) => r.type === "hq");
  if (!hq) return seen;
  const q: { c: number; r: number }[] = [];
  const step = (c: number, r: number) => {
    const key = `${c},${r}`;
    if (seen.has(key)) return;
    const tile = g.tiles[r]?.[c];
    if (!tile || (!tile.corridor && !tile.roomId)) return;
    seen.add(key);
    q.push({ c, r });
  };
  for (const t of roomTiles(hq)) step(t.c, t.r);
  while (q.length) {
    const p = q.pop()!;
    step(p.c + 1, p.r);
    step(p.c - 1, p.r);
    step(p.c, p.r + 1);
    step(p.c, p.r - 1);
  }
  return seen;
}
/** Only actual HQ-connected corridors, plus terminal room footprints for compatibility. */
export function onlineSet(g:Game){
  const nav=campusNavigation(g),seen=new Set(nav.reachable);
  for(const room of g.rooms)if(nav.rooms.has(room.id))for(const t of roomTiles(room))seen.add(cellKey(t));
  return seen;
}
/** Select an existing reachable entrance without changing time, cash or equipment. */
export function setRoomDoor(g:Game,id:string,preference:DoorPreference|null):Game|string{
 const room=g.rooms.find(r=>r.id===id);
 if(!room||room.type==="hq")return "Ingresso non modificabile.";
 if(preference&&(!["N","E","S","W"].includes(preference.side)||!Number.isSafeInteger(preference.offset)||preference.offset<0))return "Posizione ingresso non valida.";
 if(preference&&!doorCandidates(g,room).some(d=>{const p=doorPreferenceOf(room,d);return p.side===preference.side&&p.offset===preference.offset&&campusNavigation(g).reachable.has(cellKey(d.outside));}))return "Ingresso non collegato.";
 const next=structuredClone(g) as Game;
 const target=next.rooms.find(r=>r.id===id)!;
 if(preference)target.doorPreference={...preference};else delete target.doorPreference;
 if(target.decorPoses){
  const nextDoor=campusNavigation(next).doors.get(id);
  if(nextDoor){
   const nextPoses:Record<number,DecorPose>={};
   for(const [k,v] of Object.entries(target.decorPoses)){
    if(isWallDecorPose(v)&&v.side===nextDoor.side)continue;
    nextPoses[Number(k)]=v;
   }
   if(Object.keys(nextPoses).length)target.decorPoses=nextPoses;
   else delete target.decorPoses;
  }
 }
 const block=manualLayoutBlock(next,id);if(block)return block;
 refreshStaffMotion(next);return next;
}
export function roomOnline(g:Game,room:Room){return campusNavigation(g).rooms.has(room.id);}
function buildableConnection(g:Game,{c,r}:Cell){
  const tile=g.tiles[r]?.[c],parcel=parcelAt(c,r,g);
  return !!tile&&!tile.roomId&&!tile.corridor&&tile.ground!=="garden"&&!!parcel&&g.owned.includes(parcel.id);
}
export function connectionPlan(g:Game,room:Room){return missingConnection(g,room,p=>buildableConnection(g,p));}
export function corridorRefund(g:Game,c:number,r:number){return !g.tiles[r]?.[c]?.corridor||g.freeConnectionTiles?.includes(cellKey({c,r}))?0:4000;}
/** One-time migration: only restore rooms previously reachable, without cash, demolition or resource loss. */
function migrateNavigation(g:Game){
  if(g.navigationVersion===1)return;
  const before=legacyOnlineSet(g);
  g.navigationVersion=1;g.freeConnectionTiles??=[];
  let added=0;
  const targets=g.rooms.filter(r=>roomTiles(r).some(t=>before.has(cellKey(t))));
  for(const room of targets){
    if(roomOnline(g,room))continue;
    const plan=connectionPlan(g,room);
    if(!plan)continue;
    for(const p of plan){g.tiles[p.r]![p.c]!.corridor=true;g.freeConnectionTiles.push(cellKey(p));added++;}
  }
  if(added)pushLog(g,`Campus aggiornato: ${added} collegamenti di servizio ripristinati gratuitamente.`,"info");
  const blocked=targets.filter(r=>!roomOnline(g,r));
  if(blocked.length)pushLog(g,`${blocked.length} stanze richiedono un corridoio o una ricollocazione. Nessuna scorta o attrezzatura è stata rimossa.`,"bad");
}

export type PowerReport = { supply: number; demand: number; off: { roomId: string; index: number }[]; reserveUsed?: number; reserveRoomId?:string|null; sharing?:boolean; allocations?:{roomId:string;kw:number}[] };

function activeSwitchboard(g:Game){
  return g.rooms.find(r=>r.type==="power"&&!r.halt&&!r.fault&&r.slots.some(s=>s.item?.defId==="quadro-consumi")&&roomOnline(g,r));
}
function activeReserve(g:Game){
  return g.rooms.find(r=>r.type==="power"&&!r.halt&&!r.fault&&r.slots.some(s=>s.item?.defId==="accumulatore")&&roomOnline(g,r));
}
export function reserveLimits(g:Game,sharing=false){
  const m=hasMastery(g,"riserva");
  return {
    maxCharge:m?BALANCE.reserve.masteryMaxCharge:BALANCE.reserve.baseMaxCharge,
    chargeRate:(m?BALANCE.reserve.masteryChargeRate:BALANCE.reserve.baseChargeRate) + (sharing&&hasMastery(g,"rete-campus")?BALANCE.reserve.networkMasteryChargeBonus:0),
    drawCap:m?BALANCE.reserve.masteryDrawCap:BALANCE.reserve.baseDrawCap,
  };
}
export function setReserveTarget(g:Game,targetRoomId:string|null):Game|string{
  const bank=activeReserve(g);
  if(!bank)return "Serve un Accumulatore in Centralina collegata.";
  if(targetRoomId!==null){
    const target=g.rooms.find(r=>r.id===targetRoomId);
    if(!target||!target.slots.some(s=>s.item&&gearDef(s.item.defId).kw>0))return "Scegli un reparto con utenze elettriche.";
  }
  return {...g,rooms:g.rooms.map(r=>r.id===bank.id?{...r,reserveTarget:targetRoomId}:r)};
}
export function supplyOrder(g:Game){
  const ids=g.rooms.filter(r=>r.slots.some(s=>s.item&&gearDef(s.item.defId).kw>0)).map(r=>r.id);
  const saved=activeSwitchboard(g)?.priorities??[];
  return [...new Set([...saved.filter(id=>ids.includes(id)),...ids])];
}
export function prioritizeRoom(g:Game,id:string|null):Game|string{
  const panel=activeSwitchboard(g);
  if(!panel)return "Serve un Quadro consumi collegato.";
  const ids=supplyOrder(g);
  if(id!==null&&!ids.includes(id))return "Utenza assente.";
  const priorities=id===null?undefined:[id,...ids.filter(i=>i!==id)];
  return {...g,rooms:g.rooms.map(r=>r===panel?{...r,priorities}:r)};
}
function loadKw(item:{defId:string;level:number},g:Game){
  if(item.defId==="proiettore-comparativo"&&hasMastery(g,"scenari-mercato"))return 0;
  if(item.defId==="stazione-specialistica" && hasMastery(g,"specialistiche"))return 1;
  if(item.defId==="console-automatica" && hasMastery(g,"automazione"))return 1;
  return item.defId==="reattore"?2+item.level:gearDef(item.defId).kw;
}

// Unused grid power cannot run a machine which requires a larger whole load.
export function gridCoverage(g:Game,report:PowerReport){
  const missing=report.off.reduce((sum,hit)=>{
    const item=g.rooms.find(r=>r.id===hit.roomId)?.slots[hit.index]?.item;
    return sum+(item?loadKw(item,g):0);
  },0);
  const reserve=report.reserveUsed??0;
  const served=report.demand-missing;
  return {missing,reserve,served,grid:served-reserve};
}
// These policies survive a temporary loss of staff, equipment or power.
// The actual allocation and route are always recomputed from the campus.
export function isAutomationLine(room:Room){return room.type==="pilot"||room.type==="plant";}

export function setAutomationLine(g:Game,centerId:string,lineId:string|null):Game|string {
  if(g.layoutVersion!==2||!hasTech(g,"automazione"))return "Sblocca Automazione.";
  const room=g.rooms.find(r=>r.type==="automation");
  if(!room || room.id!==centerId)return "Costruisci il Centro di automazione.";
  if(lineId!==null&&!g.rooms.some(r=>r.id===lineId&&isAutomationLine(r)))return "Scegli un Locale pilota o un Impianto GMP.";
  if((room.automationTarget??null)===lineId)return g;
  const updated={...room};
  if(lineId===null)delete updated.automationTarget;
  else updated.automationTarget=lineId;
  return {...g,rooms:g.rooms.map(r=>r===room?updated:r)};
}

// Only the choice is persisted. Losing staff, the signal or power does not
// delete it. All operational requirements are read from the current turn.
export function automationStatus(g:Game){
  const room=g.rooms.find(r=>r.type==="automation")??null;
  const line=room?.automationTarget ? g.rooms.find(r=>r.id===room.automationTarget&&isAutomationLine(r))??null:null;
  const station=(id:string)=>room?.slots.findIndex(s=>s.item?.defId===id)??-1;
  const consoleIndex=station("console-automatica");
  const operator=room?networkTechnician(g,room):undefined;
  const bank=station("banco-supervisione")>=0;
  const kw=hasMastery(g,"automazione")?1:2;
  const issue=g.layoutVersion!==2||!hasTech(g,"automazione")?"Sblocca Automazione."
    :!room?"Costruisci il Centro di automazione."
    :!roomOnline(g,room)?"Collega il Centro ai corridoi."
    :room.fault||room.halt?"Il Centro è fermo."
    :consoleIndex<0?"Installa la Console automatica."
    :station("ripetitore-linea")<0?"Installa il Ripetitore di linea."
    :!staffIn(g,room.id,"operator").length?"Assegna un operatore al Centro."
    :!operator?"Attendi l’operatore alla console."
    :!line?"Scegli una linea da aiutare."
    :!gearOn(g,room.id,consoleIndex)?"Manca corrente alla console. Servono "+kw+" kW."
    :!lineOf(g,line)?"La linea è ferma. Controlla accesso, squadra e macchinari.":null;
  const active=!issue;
  const bonus=active ? (bank?BALANCE.automation.withBench:BALANCE.automation.base) : 0;
  const status=issue??("Supervisione · "+campusRoomName(g,line!)+" · +"+Math.round(100*bonus)+"%");
  return {room,line,operator,active,bonus,status,kw,bank,consoleIndex};
}

export function toggleNetwork(g:Game, id:string):Game|string {
  if(!hasTech(g,"rete-campus"))return "Sblocca Rete campus.";
  const center=g.rooms.find(r=>r.id===id&&r.type==="energycenter");
  if(!center)return "Centro gestione energetica assente.";
  return {...g,rooms:g.rooms.map(r=>r===center?{...r,networkEnabled:!r.networkEnabled}:r)};
}
export function toggleCoordination(g:Game, id:string):Game|string {
  if(!hasTech(g,"interventi-coordinati"))return "Sblocca Interventi coordinati.";
  const shop=g.rooms.find(r=>r.id===id&&r.type==="workshop");
  if(!shop)return "Officina assente.";
  return {...g,rooms:g.rooms.map(r=>r===shop?{...r,coordinated:!r.coordinated}:r)};
}
function networkTechnician(g:Game,center:Room){
  return g.staff.find(s=>{
    if(s.roomId!==center.id||s.role!=="operator"||s.course||s.recovery)return false;
    const motion=g.staffMotion?.[s.id];
    return motion?.state==="arrived"&&staffWorkFraction(g,s.id)>0&&g.tiles[motion.cell.r]?.[motion.cell.c]?.roomId===center.id;
  });
}
// Settle a shared discharge against one allocation for the whole turn. A repair
// must not spend that charge again or make another service lose its last kW.
const turnSupply = new WeakMap<Game,PowerReport>();
export function powerReport(g: Game): PowerReport {
  const running=turnSupply.get(g);
  if(running)return running;
  const panel=activeSwitchboard(g);
  let supply = BALANCE.foundation.power + (hasMastery(g, "utilities") && g.rooms.some((r) => r.type === "power" && r.halt === 0 && roomOnline(g, r)) ? 2 : 0);
  if(panel&&hasMastery(g,"monitoraggio"))supply++;
  const loads: { roomId: string; index: number; kw: number; supply: number; optional:boolean }[] = [];
  for (const room of g.rooms) {
    if (!roomOnline(g, room) || room.halt > 0 || room.fault) continue;
    room.slots.forEach((slot, index) => {
      if (!slot.item) return;
      const def = gearDef(slot.item.defId);
      if (def.supply > 0) supply += def.supply * slot.item.level * (def.id === "trasformatore" ? room.level : 1);
      else if (def.kw > 0) {
        if(room.type==="verification"&&room.verificationPaused)return;
        if(def.id==="console-automatica" && !room.automationTarget)return;
        if(def.id==="selettore-linea" && !room.linePolicy)return;
        const kw = loadKw(slot.item,g);
        loads.push({ roomId: room.id, index, kw, supply: 0, optional:def.id==="proiettore-comparativo"||room.type==="verification"||def.id==="selettore-linea"||def.id==="simulatore"||def.id==="console-automatica" });
      }
    });
  }
  const bank=activeReserve(g);
  const center=g.rooms.find(r=>r.type==="energycenter");
  const plan=planCampusPower({
    supply, loads, priorities:panel?.priorities,
    reserve:bank ? {charge:bank.reserveCharge??0,drawCap:reserveLimits(g).drawCap,targetId:bank.reserveTarget} : undefined,
    network:center?.networkEnabled && hasTech(g,"rete-campus") ? {
      enabled:true,
      roomId:center.id,
      consoleIndex:center.slots.findIndex(s=>s.item?.defId==="console-rete"),
      splitterInstalled:center.slots.some(s=>s.item?.defId==="ripartitore"),
      technicianPresent:!!networkTechnician(g,center),
    }:undefined,
  });
  return plan.sharing ? {...plan.report,sharing:true,allocations:plan.allocations} : plan.report;
}

export function networkStatus(g:Game){
  const room=g.rooms.find(r=>r.type==="energycenter")??null;
  const enabled=!!room?.networkEnabled && hasTech(g,"rete-campus");
  const report=powerReport(g);
  const sharing=!!report.sharing;
  const allocations=report.allocations??[];
  const last=room?.networkLog?.week===g.week?room.networkLog:undefined;
  const status=!room?"Costruisci il Centro gestione energetica."
    :!roomOnline(g,room)?"Collega il Centro ai corridoi."
    :room.halt||room.fault?"Centro fermo. Riattiva il reparto."
    :!room.slots.some(s=>s.item?.defId==="console-rete")?"Installa la Console di rete."
    :!room.slots.some(s=>s.item?.defId==="ripartitore")?"Installa il Ripartitore."
    :!activeReserve(g)?"Collega una Centralina con Accumulatore."
    :!staffIn(g,room.id,"operator").length?"Assegna un operatore tecnico."
    :!networkTechnician(g,room)?"Attendi il tecnico alla console."
    :!enabled?"Riserva locale. Scegli il reparto in Centralina."
    :!sharing?"Serve 1 kW dalla rete ordinaria. Dai priorità al Centro."
    :allocations.length?"La riserva copre "+(allocations.length===1?"un reparto.":allocations.length+" reparti.")
    :report.off.length?"Carica o potenza insufficiente. Libera potenza in Centralina."
    :"Rete pronta. Nessun picco da coprire.";
  return {room,enabled,sharing,status,allocations,lastAllocations:last?.allocations??[],lastWeek:last?.week};
}

export function reserveStatus(g:Game){
  const room=activeReserve(g)??g.rooms.find(r=>r.type==="power"&&r.slots.some(s=>s.item?.defId==="accumulatore"))??null;
  const report=powerReport(g);
  const limits=reserveLimits(g,report.sharing);
  const active=!!activeReserve(g);
  const charge=room?Math.round(Math.max(0,Math.min(limits.maxCharge,room.reserveCharge??0))*10)/10:0;
  const targetId=room?.reserveTarget??null;
  const targetRoom=targetId?g.rooms.find(r=>r.id===targetId)??null:null;
  const coveringKw=report.reserveUsed??0;
  const surplusKw=Math.max(0,report.supply-report.demand);
  const targetDeficitKw=targetId?report.off.filter(h=>h.roomId===targetId).reduce((sum,h)=>{
    const item=targetRoom?.slots[h.index]?.item;
    if(!item)return sum;
    return sum+loadKw(item,g);
  },0):0;
  const weeksAutonomy=coveringKw>0?Math.floor((charge/coveringKw)*10)/10:null;
  return {
    room, active, charge, sharing:!!report.sharing, allocations:report.allocations??[], maxCharge: limits.maxCharge, chargeRate: limits.chargeRate, drawCap: limits.drawCap,
    targetId, targetName: targetRoom?campusRoomName(g,targetRoom):null,
    coveringKw, surplusKw, targetDeficitKw,
    levelRatio: limits.maxCharge>0?charge/limits.maxCharge:0,
    weeksAutonomy,
    hasIndicator: !!room&&roomDecorState(g,room).decor.includes("indicatore-riserva"),
  };
}
function updatePowerReserve(g:Game){
  const bank=activeReserve(g);
  if(!bank)return;
  const report=powerReport(g);
  const {maxCharge,chargeRate}=reserveLimits(g,report.sharing);
  const charge=Math.max(0,Math.min(maxCharge,bank.reserveCharge??0));
  const center=report.sharing && g.rooms.find(r=>r.type==="energycenter");
  if(center && report.allocations?.length){
    center.networkLog={week:g.week,allocations:report.allocations};
    if(report.allocations.length>=2)g.networkShared=true;
    const operator=networkTechnician(g,center);
    if(operator && g.productionReport?.staffWorkTime)
      g.productionReport.staffWorkTime[operator.id]=Math.min(0.25,staffWorkFraction(g,operator.id));
  }
  if((report.reserveUsed??0)>0){
    const nextCharge=Math.max(0,Math.round((charge-(report.reserveUsed??0))*10)/10);
    bank.reserveCharge=nextCharge;
    g.reserveSustained=true;
    const target=g.rooms.find(r=>r.id===report.reserveRoomId);
    const label=target?campusRoomName(g,target):(report.allocations?.length??0)+" reparti";
    if(nextCharge<=0){
      addFloating("Riserva esaurita","bad",bank.c,bank.r);
      pushLog(g,`Accumulatore scarico dopo aver sostenuto ${label}. Libera potenza per ricaricarlo.`,"bad");
    }else{
      addFloating(`Riserva −${report.reserveUsed} kW`,"info",bank.c,bank.r);
    }
  }else if(report.supply>report.demand&&charge<maxCharge){
    const gain=Math.min(maxCharge-charge,chargeRate,report.supply-report.demand);
    bank.reserveCharge=Math.round((charge+gain)*10)/10;
  }else{
    bank.reserveCharge=Math.round(charge*10)/10;
  }
}
export function gearOn(g: Game, roomId: string, index: number) {
  const room = g.rooms.find((item) => item.id === roomId);
  if (!room || room.verificationPaused || room.halt > 0 || room.fault || !room.slots[index]?.item || !roomOnline(g, room)) return false;
  return !powerReport(g).off.some((hit) => hit.roomId === roomId && hit.index === index);
}
/** Powered equipment is not necessarily a staffed service. Keep hasGear for ownership/unlocks. */
export function gearOperational(g:Game,roomId:string,index:number){
  const room=g.rooms.find(r=>r.id===roomId);
  if(!room||!gearOn(g,roomId,index))return false;
  const item=room.slots[index]?.item;
  if(!item)return false;
  if(item.defId==="proiettore-comparativo")return !marketStudyStatus(g,room.id).block;
  if(item.defId==="selettore-linea")return !selectorBlock(g,room);
  if(room.type==="verification")return verificationStatus(g).active;
  if(room.type==="automation")return automationStatus(g).active;
  if(room.type==="energycenter")return !!networkTechnician(g,room);
  if(item.defId==="terminale-manutenzioni"||item.defId==="serial")return staffIn(g,room.id,"operator").some(s=>!s.course&&!s.recovery&&g.staffMotion?.[s.id]?.state==="arrived");
  if(item.defId==="scrivania"||item.defId==="tabellone-turni")return true;
  if(item.defId==="portacampioni"||item.defId==="smistatore"||item.defId==="autoverifica")return qcRoomCapacity(g,room)>0;
  const role=roomDef(room.type).role;
  return !role||staffIn(g,room.id,role).length>0;
}
function operationalLevel(g:Game,id:string,roomId?:string){
  return Math.max(0,...gearList(g,id).filter(h=>(!roomId||h.room.id===roomId)&&gearOperational(g,h.room.id,h.index)).map(h=>h.item.level));
}
function itemOn(g: Game, defId: string) {
  return gearList(g, defId).some((hit) => gearOn(g, hit.room.id, hit.index) && roomOnline(g, hit.room) && hit.room.halt === 0);
}
function itemLevel(g: Game, defId: string) {
  const hits = gearList(g, defId).filter((hit) => gearOn(g, hit.room.id, hit.index));
  if (!hits.length) return 0;
  return Math.max(...hits.map((hit) => hit.item.level));
}

function baseMaterialPrice(g: Game, seasonal=true) {
  const market=g.mod?.apiMul??1;
  const pressure=seasonal?winterMultiplier(g.winter,g.week):1;
  const factor=pressure>1?Math.max(market,pressure):market;
  const mul=factor*(itemOn(g,"accettazione")?0.92:1)*(hasMastery(g,"acquisti")?0.96:1);
  return Math.round(g.market.apiPrice*mul);
}
export function apiPrice(g: Game) {
  return baseMaterialPrice(g);
}
export function matPrice(g: Game, key: MatKey | "vials") {
  if(key==="api")return apiPrice(g);
  const mul = key === "vials" || !g.mod ? 1 : g.mod.apiMul;
  const desk = key !== "vials" && itemOn(g, "accettazione") ? 0.92 : 1;
  const buy = key !== "vials" && hasMastery(g, "acquisti") ? 0.96 : 1;
  return Math.round(MAT_PRICE[key] * mul * desk * buy);
}
function winterExtra(g:Game,units:number){
  return units>0&&winterMultiplier(g.winter,g.week)>1?units*(apiPrice(g)-baseMaterialPrice(g,false)):0;
}
export function winterQuote(g:Game){
  const e=g.winter;
  const reserved=g.rooms.reduce((sum,r)=>sum+(r.inbound?.key==="api"?r.inbound.units:0),0);
  const space=Math.max(0,capOf(g,"api")-g.api-reserved);
  const units=Math.min(BALANCE.winter.reserve,space);
  const price=apiPrice(g);
  const cost=units*price;
  const dates=e&&winterDates(e);
  const estimate=dates?baseMaterialPrice({...g,week:dates.prices,mod:g.mod&&g.mod.until>=dates.prices?g.mod:null}):price;
  const block=!e||winterPhase(e,g.week)!=="notice"?"La finestra per preparare la scorta è chiusa."
    :e.prepared?"Scorta già acquistata."
    :!units?reserved?"Spazio impegnato dagli arrivi prenotati.":"Magazzino pieno."
    :cost>g.cash?"Cassa insufficiente per la scorta. Puoi acquistare meno in Materiali."
    :price>=estimate?"Il prezzo attuale non è più conveniente. Controlla gli arrivi prima di acquistare."
    :null;
  return {units,price,cost,space,reserved,estimate,block};
}
export function prepareWinter(g:Game):Game|string{
  const {block,units,cost}=winterQuote(g);
  if(block)return block;
  const next=orderMat(g,"api",units);
  if(next===g||next.api!==g.api+units||!next.winter)return "Controlla cassa e spazio in magazzino.";
  next.winter.prepared={week:g.week,units,cost};
  pushLog(next,`Scorta invernale · +${units} materiali base per ${euro(cost)}. Già disponibili per i prossimi lotti.`,"info");
  return next;
}
export function demandOf(g: Game) {
  return g.market.demand + (g.mod && !(g.demandVersion && respiratoryEvent(g)) ? g.mod.demandAdd : 0);
}

/** Local contribution before the campus-wide mastery bonus. */
export function freezerCapacity(room:Room,item:Gear) {
  return 18 * item.level * room.level;
}

export function capOf(g: Game, key: MatKey | "vials") {
  if (key === "vials") {
    let n = 0;
    for (const hit of gearList(g, "freezer")) if(gearOn(g,hit.room.id,hit.index))n += freezerCapacity(hit.room,hit.item);
    return hasMastery(g, "freddo") ? Math.round(n * 1.15) : n;
  }
  let n = 12;
  for(const rack of activeRacks(g,key))n+=rack.capacity;
  return n;
}

/** Same powered rack contributions for purchasing limits and campus rendering. */
export function* activeRacks(g:Game,filter?:MatKey){
  for(const room of g.rooms){
    if(room.type!=="warehouse")continue;
    const bonus=room.slots.some((s,i)=>s.item?.defId==="transpallet"&&gearOn(g,room.id,i))?1.1:1;
    for(const [i,{item}] of room.slots.entries()){
      if(item?.defId!=="scaffale"||!item.mat||(filter&&item.mat!==filter)||!gearOn(g,room.id,i))continue;
      yield {item,key:item.mat,capacity:Math.round(25*item.level*room.level*bonus)};
    }
  }
}

function countType(g: Game, type: RoomType) {
  return g.rooms.filter((r) => r.type === type).length;
}
function maxRooms(g: Game, type: RoomType) {
  if (type === "discovery" && hasTech(g, "piattaforma")) return 2;
  return roomDef(type).max;
}

export const corridorCost = 8_000;
export function canCorridor(g: Game, c: number, r: number) {
  const tile = g.tiles[r]?.[c];
  const parcel = parcelAt(c, r,g);
  if (!tile || !parcel) return "Fuori mappa.";
  if (!g.owned.includes(parcel.id)) return "Lotto non tuo.";
  if (tile.ground === "garden") return "Il cortile resta verde.";
  if (tile.roomId) return "C'è già una stanza.";
  if (tile.corridor) return "Corridoio già posato.";
  if (g.cash < corridorCost) return "Cassa insufficiente.";
  if(g.rooms.some(checkedEquipmentLayout)){const next=structuredClone(g);next.tiles[r]![c]!.corridor=true;const block=manualTopologyBlock(g,next);if(block)return block;}
  return null;
}
/** Validate the entire stroke without posting cash, triggering goals or moving staff. */
function corridorPlan(g:Game, cells:readonly Cell[]){
  if(!cells.length)return "Scegli una casella libera.";
  const cost=cells.length*corridorCost;
  if(cost>g.cash)return "Cassa insufficiente.";
  const draft=structuredClone(g),reused=new Set<string>();
  for(const [index,cell] of cells.entries()){
    const {c,r}=cell,prev=cells[index-1];
    if(!Number.isInteger(c)||!Number.isInteger(r))return "Casella non valida.";
    if(prev&&Math.abs(prev.c-c)+Math.abs(prev.r-r)!==1){
      // A room proposes only missing tiles. Cross gaps on the original network,
      // never on other proposed tiles, through buildings or across empty land.
      const link=corridorBridge(g,prev,cell);
      if(!link)return "Le caselle devono essere consecutive.";
      for(const p of link)reused.add(cellKey(p));
    }
    const block=canCorridor(draft,c,r);
    if(block)return block;
    draft.tiles[r]![c]!.corridor=true;
  }
  return {draft,cost,reused};
}
export function placeCorridors(g:Game,cells:readonly Cell[]){
  const plan=corridorPlan(g,cells);
  if(typeof plan==="string")return plan;
  const {draft,cost}=plan;
  postCash(draft,"capex",-cost);
  markGoals(draft);
  refreshStaffMotion(draft);
  return draft;
}
export function placeCorridor(g: Game, c: number, r: number) {
  return placeCorridors(g,[{c,r}]);
}
export function removeCorridor(g: Game, c: number, r: number) {
  const tile = g.tiles[r]?.[c];
  if (!tile?.corridor) return g;
  const next = structuredClone(g) as Game;
  next.tiles[r]![c]!.corridor = false;
  const block=manualTopologyBlock(g,next);if(block)return block;
  const refund=corridorRefund(g,c,r);
  next.freeConnectionTiles=next.freeConnectionTiles?.filter(k=>k!==cellKey({c,r}));
  if(refund)postCash(next, "assetSale", refund);
  refreshStaffMotion(next);
  return next;
}

export type RoomSize={w:number;h:number};
/** First flexible room: pilot only, minimum 6 cells, bounded for mobile and starter land. */
export function pilotSizeAllowed(size:RoomSize){
  return Number.isSafeInteger(size.w)&&Number.isSafeInteger(size.h)&&size.w>=2&&size.h>=2&&size.w<=6&&size.h<=6&&size.w*size.h>=6&&size.w*size.h<=24;
}
/** Rectangular initial shells only; equipment anchors retain their legacy count. */
export function roomSizeLimits(type:RoomType){
 const def=roomDef(type),minArea=def.w*def.h;
 return {minSide:Math.min(def.w,def.h),maxSide:6,minArea,maxArea:Math.min(36,4*minArea)};
}
export function roomSizeAllowed(type:RoomType,size:RoomSize){
 if(type==="pilot")return pilotSizeAllowed(size);
 const def=roomDef(type);
 if(type==="hq")return size.w===def.w&&size.h===def.h;
 const {minSide,maxSide,minArea,maxArea}=roomSizeLimits(type);
 return Number.isSafeInteger(size.w)&&Number.isSafeInteger(size.h)&&size.w>=minSide&&size.h>=minSide&&size.w<=maxSide&&size.h<=maxSide&&size.w*size.h>=minArea&&size.w*size.h<=maxArea;
}
export function flexibleRoomShell(g:Pick<Game,"layoutVersion">,type:RoomType){return type==="pilot"||(g.layoutVersion===2&&type!=="hq");}
function buildSize(g:Game,type:RoomType,size?:RoomSize):RoomSize{
 const def=roomDef(type);
 return flexibleRoomShell(g,type)&&size&&roomSizeAllowed(type,size)?size:{w:def.w,h:def.h};
}
function sizedRoomCost(type:RoomType,area:number,key:"shell"|"upkeep"){
 const def=roomDef(type);
 return Math.round(def[key]*area/(def.w*def.h));
}
function pricedRoomArea(room:Pick<Room,"type"|"w"|"h"|"customArea">){
 const def=roomDef(room.type);
 if(room.type==="pilot"&&pilotSizeAllowed(room))return room.w*room.h;
 // Expansion is still a separate legacy investment; it must not change the
 // recorded original shell valuation or silently charge old saves more upkeep.
 const area=room.customArea,limits=roomSizeLimits(room.type);
 return Number.isSafeInteger(area)&&area!>=limits.minArea&&area!<=limits.maxArea&&area!<=room.w*room.h?area!:def.w*def.h;
}
export function roomShellCost(room:Pick<Room,"type"|"w"|"h"|"customArea">){return sizedRoomCost(room.type,pricedRoomArea(room),"shell");}
export function roomBaseUpkeep(room:Pick<Room,"type"|"w"|"h"|"customArea">){return sizedRoomCost(room.type,pricedRoomArea(room),"upkeep");}
/** The catalog checks ownership limits, budget and unlocks. A blocked origin can still be moved. */
export function roomBuildGate(g:Game,type:RoomType,size?:RoomSize){
  const def = roomDef(type);
  if(type==="verification"&&g.layoutVersion!==2)return "La Sala verifiche richiede il campus esteso.";
  if(type==="automation"&&g.layoutVersion!==2)return "Il Centro richiede il campus esteso.";
  if (type === "hq") return "La direzione c'è già.";
  if((type==="lounge"||type==="canteen"||type==="classroom")&&g.stats.batches===0)return "Disponibile dopo il primo lotto consegnato.";
  if (def.tech && !hasTech(g, def.tech)) return `Prima la tecnica «${techDef(def.tech).name}».`;
  if (countType(g, type) >= maxRooms(g, type)) return "Non puoi averne un'altra.";
  if(size&&(flexibleRoomShell(g,type)?!roomSizeAllowed(type,size):size.w!==def.w||size.h!==def.h))return "Dimensioni non consentite.";
  const dims=buildSize(g,type,size);
  if (g.cash < sizedRoomCost(type,dims.w*dims.h,"shell")) return "Cassa insufficiente.";
  return null;
}
export function canPlace(g: Game, type: RoomType, c: number, r: number,size?:RoomSize) {
  const gate=roomBuildGate(g,type,size);
  if(gate)return gate;
  const def=roomDef(type),dims=buildSize(g,type,size);
  const {cols,rows}=campusDimensions(g);
  const cells=rectangleFootprint(c,r,dims.w,dims.h,cols,rows);
  if(!cells)return "Esce dalla mappa. Tocca l'angolo nord-ovest.";
  for(const {c:cc,r:rr} of cells){
    const tile=g.tiles[rr]?.[cc],parcel=parcelAt(cc,rr,g);
    if(!tile||!parcel)return "Esce dalla mappa. Tocca l'angolo nord-ovest.";
    if(!g.owned.includes(parcel.id))return "Il lotto non è tuo.";
    if(!roomAllowedOnLand(g,def,parcel.id))return `Questa stanza sta sul lotto ${def.parcels.map(id=>PARCELS.find(p=>p.id===id)!.name).join(" o ")}.`;
    if(tile.ground==="garden"||tile.corridor||tile.roomId)return "Spazio occupato.";
  }
  return null;
}
/** Read-only quote; confirmation always recalculates it against the current game. */
export function roomBuildQuote(g:Game,type:RoomType,c:number,r:number,size?:RoomSize){
  const {w,h}=buildSize(g,type,size),block=canPlace(g,type,c,r,size);
  const {cols,rows}=campusDimensions(g);
  const cells=rectangleFootprint(c,r,w,h,cols,rows)??[];
  const connected=!block&&rectanglePerimeter(c,r,w,h).some(p=>campusNavigation(g).reachable.has(cellKey(p)));
  const cost=sizedRoomCost(type,w*h,"shell"),upkeep=sizedRoomCost(type,w*h,"upkeep");
  return {type,c,r,w,h,cells,cost,upkeep,cashAfter:g.cash-cost,block,connected,flexible:flexibleRoomShell(g,type)};
}
export type RoomBuildQuote=ReturnType<typeof roomBuildQuote>;

/** Actual parcel area, independent of room eligibility and ownership. */
export function parcelSpace(g:Game,id:ParcelId){
  const p=campusParcels(g).find(x=>x.id===id);
  if(!p)return {total:0,free:0,rooms:0,corridors:0,garden:0,owned:false};
  let free=0,rooms=0,corridors=0,garden=0;
  for(let r=p.r0;r<p.r1;r++)for(let c=p.c0;c<p.c1;c++){
    const t=g.tiles[r]?.[c];
    if(!t||t.ground==="garden")garden++;
    else if(t.roomId)rooms++;
    else if(t.corridor)corridors++;
    else free++;
  }
  return {total:free+rooms+corridors+garden,free,rooms,corridors,garden,owned:g.owned.includes(id)};
}
export function roomInitialPlaces(g:Game,def:RoomDef){
  if(def.type==="devstudio"&&hasTech(g,"scenari-mercato"))return 4;
  if(def.type==="power"&&hasTech(g,"riserva"))return Math.max(def.anchors,3);
  return def.anchors;
}
export function placeRoom(g: Game, type: RoomType, c: number, r: number,size?:RoomSize) {
  const quote = roomBuildQuote(g,type,c,r,size);
  if (quote.block) return quote.block;
  const def = roomDef(type);
  const next = structuredClone(g) as Game;
  postCash(next, "capex", -quote.cost);
  const room: Room = {
    id: nid(next, "s"),
    type,
    level: 1,
    c,
    r,
    w: quote.w,
    h: quote.h,
    ...(type!=="pilot"&&quote.w*quote.h!==def.w*def.h?{customArea:quote.w*quote.h}:{}),
    expanded: false,
    halt: 0,
    slots: Array.from({ length: roomInitialPlaces(next,def) }, () => ({ item: null })),
  };
  next.rooms.push(room);
  for (const t of quote.cells) next.tiles[t.r]![t.c]!.roomId = room.id;
  pushLog(next, `${def.name} posata. Senza macchine non lavora.`, "good");
  if (!roomOnline(next, room)) pushLog(next, `${def.name} non è collegata alla direzione.`, "bad");
  markGoals(next);
  refreshStaffMotion(next);
  return next;
}

export function roomRemovalBlock(g:Game,room:Room):string|null {
  if(room.type==="hq")return "La direzione non può essere rimossa.";
  if (room.type==="classroom"&&g.staff.some(s=>s.course&&s.roomId===room.id))return "Attendi il rientro del partecipante.";
  if (room.type==="wellness"&&g.staff.some(s=>s.recovery&&s.roomId===room.id))return "Attendi il rientro del dipendente dal recupero.";
  if (room.type==="meeting"&&g.partnership?.status==="active"&&g.partnership.roomId===room.id)return "Attendi la chiusura della partnership attiva.";
  if (room.type==="proto"&&room.prototypeStudy&&!room.prototypeStudy.done)return "Attendi la fine del confronto prototipi.";
  if(g.marketStudy?.roomId===room.id)return "Attendi o annulla lo studio del mercato.";
  if (room.type==="devstudio"&&room.devStudy&&!room.devStudy.done)return "Attendi la fine dell’analisi prodotto.";
  if(g.jobs.some(j=>j.roomId===room.id))return "C'è un lotto in corso. Attendi che la linea sia libera.";
  if(g.jobs.some(j=>j.reservedLine===room.id&&renewalReleaseCost(j)))return "Libera prima la linea nella scheda del rinnovo in Contratti.";
  if(room.slots.some(s=>s.item))return "Rimuovi prima le attrezzature dalle postazioni.";
  return null;
}

export function removeRoom(g: Game, id: string) {
  const room = g.rooms.find(r=>r.id===id);
  if (!room || room.type === "hq") return g;
  const blocked=roomRemovalBlock(g,room);
  if(blocked)return blocked;
  const next = structuredClone(g) as Game;
  if(room.inbound)pushLog(next,"Magazzino rimosso. Scarico annullato senza spese.","info");
  if(room.vacancy)pushLog(next,"Ufficio chiuso, ricerca annullata senza rimborso.","info");
  releaseBookings(next,id);
  for (const r of next.rooms) if (r.reserveTarget === id) r.reserveTarget = null;
  for (const s of next.staff) if (s.roomId === id){
    const home=next.rooms.find(r=>r.id===s.shift?.home&&r.id!==id);
    s.roomId=home&&staffIn(next,home.id).length<slotsFor(home)?home.id:null;
    delete s.shift;
  }
  for (const job of next.jobs) if (job.prefer === id) {job.prefer = null;delete job.reservedLine;}
  for (const t of roomTiles(room)) next.tiles[t.r]![t.c]!.roomId = null;
  for(const center of next.rooms)if(center.automationTarget===id)delete center.automationTarget;
  next.rooms = next.rooms.filter((r) => r.id !== id);
  postCash(next, "assetSale", Math.round(roomShellCost(room) * 0.5) + roomDecorRefund(room));
  refreshStaffMotion(next);
  return next;
}

/** Same reservations for the purchase quote, persisted effects and 3D scene.
 * Navigation selects a physical door independently of the camera. */
const READINGS=["Atlante delle stelle","Giardini segreti","Viaggi in treno"];
function readingIndex(room:Room){
  const i=room.readingIndex??0;
  return Number.isInteger(i)&&i>=0&&i<READINGS.length?i:0;
}
export function magazine(g:Game,room:Room){
  return room.type==="lounge"&&roomDecorState(g,room).decor.includes("leggio-riviste")?READINGS[readingIndex(room)]:undefined;
}
export function cycleMagazine(g:Game,id:string):Game|string{
  const next=structuredClone(g),room=next.rooms.find(r=>r.id===id);
  if(!room||!magazine(next,room))return "Serve un Leggio riviste in Sala relax.";
  room.readingIndex=(readingIndex(room)+1)%READINGS.length;
  return next;
}

export function roomDecorLayout(g: Game, room: Room) {
  const width = room.w * ROOM_TILE_SIZE, depth = room.h * ROOM_TILE_SIZE;
  const entry = campusNavigation(g).doors.get(room.id);
  const door = entry && {
    side: entry.side,
    offset: (entry.side === "N" || entry.side === "S"
      ? entry.inside.c + .5 - room.c - room.w / 2
      : entry.inside.r + .5 - room.r - room.h / 2) * ROOM_TILE_SIZE,
  };
  const studio=room.type==="devstudio"&&room.slots.length===4;
  const occupied = interiorReservations(room.w, room.h,
    studio?[]:anchorTiles(room).map(p=>({c:p.c-room.c, r:p.r-room.r})));
  for (const [index,{item}] of room.slots.entries()) {
    const pose=studio?equipmentPose(room,index,entry):item?.floorPose;
    if (!pose) continue;
    const size = item?equipmentFootprint(item.defId, item.level):{width:1.5,depth:1.5};
    const b = size && rotatedFloorBounds(size, pose);
    if (b) occupied.push({ x:pose.x-width/2, z:pose.z-depth/2,
      width:b.maxX-b.minX, depth:b.maxZ-b.minZ });
  }
  const starter = isStarterInterior(room.type) ? {kind:room.type, width, depth, door, occupied} : null;
  const furniture = starter && planInterior(starter);
  const bench = {x:-width*.22, z:-depth/2+ROOM_WALL_THICKNESS+.19+.02,
    width:Math.min(1.4,width*.45), depth:.38};
  const fixed = starter ? furniture?.bounds : bench;
  const options: RoomDecorOptions = {
    roomType: room.type, width, depth, height: 1.65+(room.level-1)*.32,
    door, occupied: fixed ? [...occupied,fixed] : occupied,
    receiptSlots:room.type==="warehouse"?[1,2].map(n=>g.rooms.some(r=>r.inbound?.due===g.week+n)):undefined,
    partnershipActive:room.type==="meeting"&&g.partnership?.status==="active",
    protoState:room.type==="proto"?room.prototypeStudy?.done?"ready":room.prototypeStudy?"running":room.lastPrototypeStudy?"ready":"idle":undefined,
    marketStudying:room.type==="devstudio"&&g.marketStudy?.roomId===room.id,
    marketArchived:room.type==="devstudio"&&g.products.some(p=>!!p.marketReport),
    devProfile:room.type==="devstudio"?room.devStudy?.selectedProfile??room.lastDevProfile?.profile??null:undefined,
    reserveRatio:room.type==="power"?reserveLimits(g).maxCharge>0?clamp((room.reserveCharge??0)/reserveLimits(g).maxCharge,0,1):0:undefined,
    rapidOrders:room.type==="qc"?g.jobs.filter(j=>rapidEligible(j)).length:undefined,
    recoveryReturnWeek:room.type==="wellness"?wellnessService(g,room).returnWeek??undefined:undefined,
    arcadePairs:room.type==="arcade"?(room.gameLog?.length??0):undefined,
    selfCheckWeeks:room.type==="qc"?(room.selfCheckLeft??0):undefined,
    selfCheckQueued:room.type==="qc"&&!!room.selfCheckQueued,
    renewalDue:room.type==="hq"?g.jobs.filter(j=>j.renewalOf).sort((a,b)=>a.due-b.due)[0]?.due:undefined,
    recruiting:!!room.vacancy, missedCoffee:room.type==="cafe"?g.productionReport?.loungeMisses?.[room.id]??0:0,
    booked:room.type==="pilot"&&g.staff.some(s=>s.booking===room.id),
    lineSelector:room.type==="plant"&&room.linePolicy&&!selectorBlock(g,room)?
      (g.jobs.some(j=>j.roomId===room.id&&j.switchSetup&&j.delegatedSetup)?2:1):0,
    verificationWaiting:room.type==="verification"?g.jobs.filter(j=>j.status==="active"&&j.step==="rilascio"&&!rapidEligible(j)).length:undefined,
    automationSignal:room.type==="automation"&&g.productionReport?.week===g.week&&g.productionReport.supervision?.centerId===room.id&&g.productionReport.supervision.lineId===room.automationTarget&&automationStatus(g).active?(g.rooms.find(r=>r.id===room.automationTarget)?.type==="plant"?2:1):0,
    networkKw:room.networkLog?.week===g.week?room.networkLog.allocations.reduce((sum,a)=>sum+a.kw,0):0,
    serviceStops:room.serviceLog?.week===g.week?room.serviceLog.secondTargetId?2:1:0,
    toolsOut:room.type==="workshop"&&room.serviceLog?.week===g.week,
    shedding:room.type==="power"&&powerReport(g).off.length>0,
    windows:true, readingIndex:readingIndex(room), extraDecor:room.decor, manualPoses:room.decorPoses, ideaStatus:ideaBoard(room)?.idea?.credit?"ready":ideaBoard(room)?.idea?"pending":"empty",
  };
  return {options, starter, furniture, bench};
}

export function roomDecorState(g: Game, room: Room) {
  const placed = room.decor?.length ? placedDecorIndices(roomDecorLayout(g, room).options) : new Set<number>();
  const decor = room.decor?.filter((_,i)=>placed.has(i)) ?? [];
  const comfort = roomComfort({type:room.type,decor});
  return {placed,decor,comfort};
}

export function campusDecorQuality(g: Game) {
  return decorQualityBonus(g.rooms, r => r.halt===0 && roomOnline(g,r) &&
    roomDecorState(g,r).decor.includes("targa-qualita"));
}

export function canBuyRoomDecor(g: Game, roomId: string, decorId: RoomDecorId, pose?: DecorPose): string | null {
  const room = g.rooms.find((r) => r.id === roomId);
  if (!room) return "Stanza non trovata.";
  const def = decorDef(decorId);
  if (!def) return "Decoro non valido.";
  const zoneIssue = decorZoneBlock(room.type, def);
  if (zoneIssue) return zoneIssue;
  if (def.tech && !hasTech(g, def.tech)) return `Richiede: ${techDef(def.tech).name}`;
  if((def.tech==="flessibili"||def.tech==="automazione"||def.tech==="specialistiche"||def.tech==="scenari-mercato"||def.tech==="rete-campus"||def.tech==="interventi-coordinati"||decorId==="cassettiera-modelli"||decorId==="pannello-profili"||def.tech==="partnership"||def.tech==="riserva"||def.tech==="ideazione"||def.tech==="benessere"||def.tech==="recupero"||def.tech==="socialita"||def.tech==="monitoraggio"||def.tech==="manutenzione"||def.tech==="tutoraggio"||def.tech==="didattica"||def.tech==="turni"||def.tech==="specializzazione"||def.tech==="ricevimento"||def.tech==="rapida"||def.tech==="affidabilita"||def.tech==="rinnovi"||def.tech==="selezione"||def.tech==="pause")&&room.decor?.includes(decorId))return "Già presente nella stanza.";
  if ((room.decor?.length ?? 0) >= MAX_ROOM_DECOR) return `Spazio decori pieno (${MAX_ROOM_DECOR}/${MAX_ROOM_DECOR}).`;
  if (g.cash < def.cost) return `Liquidità insufficiente (serve ${euro(def.cost)}).`;
  if (pose !== undefined) {
    if (!manualDecorRoom(g, room)) return "Posizionamento manuale non disponibile.";
    return decorMoveBlock(g, roomId, room.decor?.length ?? 0, pose, decorId);
  }
  if (!decorFitsInRoom(roomDecorLayout(g,room).options, decorId))
    return def.placement === "wall" ? "Nessuno spazio libero sulla parete" : "Manca spazio sul pavimento";
  return null;
}

export function buyRoomDecor(g: Game, roomId: string, decorId: RoomDecorId, pose?: DecorPose): Game | string {
  const issue = canBuyRoomDecor(g, roomId, decorId, pose);
  if (issue) return issue;
  const def = decorDef(decorId)!;
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId)!;
  const index = room.decor?.length ?? 0;
  room.decor = [...(room.decor ?? []), decorId];
  if (pose !== undefined) {
    room.decorPoses = { ...(room.decorPoses ?? {}), [index]: { ...pose } };
  }
  postCash(next, "capex", -def.cost);
  return next;
}

/** Free same-room relocation for floor or wall decor; cash and week remain unchanged. */
export function moveRoomDecor(g: Game, roomId: string, index: number, pose: DecorPose): Game | string {
  const block = decorMoveBlock(g, roomId, index, pose);
  if (block) return block;
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId)!;
  room.decorPoses = { ...(room.decorPoses ?? {}), [index]: { ...pose } };
  if (isFloorDecorPose(pose)) {
    const after = manualLayoutBlock(next, roomId);
    if (after) return after;
  }
  return next;
}

/** Restore automatic placement for all decor items in a room. */
export function resetRoomDecorLayout(g: Game, roomId: string): Game | string {
  const room = g.rooms.find((r) => r.id === roomId);
  if (!room || !manualDecorRoom(g, room)) return "Posizionamento libero non disponibile.";
  if (!hasManualDecor(room)) return g;
  const next = structuredClone(g) as Game;
  delete next.rooms.find((r) => r.id === roomId)!.decorPoses;
  const block = manualLayoutBlock(next, roomId);
  if (block) return "Il ripristino automatico non è sicuro: " + block;
  return next;
}

export function sellRoomDecor(g: Game, roomId: string, index: number): Game | string {
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId);
  if (!room?.decor || !Number.isSafeInteger(index) || index < 0 || index >= room.decor.length) return "Decoro non trovato.";
  const [removed] = room.decor.splice(index, 1);
  if (room.decorPoses) {
    const reindexed: Record<number, DecorPose> = {};
    for (const [k, v] of Object.entries(room.decorPoses)) {
      const idx = Number(k);
      if (!Number.isSafeInteger(idx) || idx === index) continue;
      reindexed[idx > index ? idx - 1 : idx] = v;
    }
    if (Object.keys(reindexed).length > 0) room.decorPoses = reindexed;
    else delete room.decorPoses;
  }
  if(removed==="leggio-riviste")delete room.readingIndex;
  if (room.decor.length === 0) {
    delete room.decor;
    delete room.decorPoses;
  }
  const def = decorDef(removed!);
  if (def) postCash(next, "assetSale", Math.round(def.cost * 0.5));
  return next;
}
export { DECOR_CATALOG, MAX_ROOM_DECOR, decorDef, decorZoneBlock, roomComfort, type RoomDecorId, type DecorPose, type WallDecorPose };

export function canMoveRoom(g: Game, id: string, newC: number, newR: number): string | null {
  const room = g.rooms.find((r) => r.id === id);
  if (!room) return "Stanza non trovata.";
  if (room.c === newC && room.r === newR) return "La stanza si trova già qui.";
  const def = roomDef(room.type);
  const {cols,rows}=campusDimensions(g);
  const cells=rectangleFootprint(newC,newR,room.w,room.h,cols,rows);
  if(!cells)return "Esce dalla mappa.";
  for(const {c:cc,r:rr} of cells){
      const tile = g.tiles[rr]?.[cc];
      const parcel = parcelAt(cc, rr,g);
      if (!tile || !parcel) return "Esce dalla mappa.";
      if (!g.owned.includes(parcel.id)) return "Il lotto non è tuo.";
      if (!roomAllowedOnLand(g,def,parcel.id)) {
        return `Questa stanza richiede il lotto ${def.parcels.map((pid) => PARCELS.find((p) => p.id === pid)?.name ?? pid).join(" o ")}.`;
      }
      if (tile.ground === "garden") return "Non puoi costruire sul giardino.";
      if (tile.corridor) return "Spazio occupato da un corridoio.";
      if (tile.roomId && tile.roomId !== id) return "Spazio occupato da un'altra stanza.";
  }
  if(g.rooms.some(checkedEquipmentLayout)){
    const next=roomRelocationCandidate(g,id,newC,newR);
    const issue=manualLayoutBlock(next,id)??manualTopologyBlock(g,next);
    if(issue)return "Disposizione non valida nella nuova posizione: "+issue;
  }
  return null;
}

/** Geometry only; used by preview and commit, with no economic or time effects. */
function roomRelocationCandidate(g:Game,id:string,newC:number,newR:number):Game{
 const next=structuredClone(g) as Game,room=next.rooms.find(r=>r.id===id)!;
 for(const t of roomTiles(room))if(next.tiles[t.r]?.[t.c]?.roomId===id)next.tiles[t.r]![t.c]!.roomId=null;
 room.c=newC;room.r=newR;
 for(const t of roomTiles(room))next.tiles[t.r]![t.c]!.roomId=id;
 return next;
}

export function moveRoom(g: Game, id: string, newC: number, newR: number): Game | string {
  const err = canMoveRoom(g, id, newC, newR);
  if (err) return err;
  const next=roomRelocationCandidate(g,id,newC,newR);
  const room=next.rooms.find(r=>r.id===id)!;
  const def=roomDef(room.type);
  pushLog(next, `${def.name} ricollocata nella nuova posizione.`, "good");
  if (!roomOnline(next, room)) {
    pushLog(next, `${def.name} non è collegata alla direzione.`, "bad");
  }
  refreshStaffMotion(next);
  return next;
}

/** One geometry and one price for the inspector and the actual purchase.
 * Rebuild the draft at confirmation, since the map or the balance may have changed. */
function planRoomExpansion(g:Game,id:string){
  const room=g.rooms.find(r=>r.id===id);
  if(!room)return "Stanza assente.";
  const def=roomDef(room.type);
  if(!def.expand||room.expanded)return "Non si allarga.";
  const w=room.w+(def.expand==="e"?1:0), h=room.h+(def.expand==="s"?2:0);
  const target=room.qcFlexibleStations?qcStationTarget({...room,w,h,expanded:true}):def.anchorsExpanded;
  const cost=Math.round(def.shell*0.7);
  const quote={w,h,stations:Math.max(room.slots.length,target),cost,cashAfter:g.cash-cost};
  const blocked=(block:string)=>({quote:{...quote,block},draft:null});
  if(room.type==="warehouse"&&!hasTech(g,"acquisti"))return blocked("Prima la tecnica Ufficio acquisti.");
  if(room.type==="qc"&&!hasTech(g,"analitica"))return blocked("Prima la tecnica Analitica.");
  if(g.cash<cost)return blocked("Cassa insufficiente.");
  const {cols,rows}=campusDimensions(g);
  const expanded=rectangleFootprint(room.c,room.r,w,h,cols,rows);
  if(!expanded)return blocked("Oltre non c'è il tuo lotto.");
  for(const box of expanded){
    if(box.c<room.c+room.w&&box.r<room.r+room.h)continue;
    const tile=g.tiles[box.r]?.[box.c],parcel=parcelAt(box.c,box.r,g);
    if(!tile||!parcel||!g.owned.includes(parcel.id)||!roomAllowedOnLand(g,def,parcel.id))return blocked("Oltre non c'è il tuo lotto.");
    if(tile.ground==="garden"||tile.corridor||tile.roomId)return blocked("A fianco non c'è spazio.");
  }
  const draft=structuredClone(g),next=draft.rooms.find(r=>r.id===id)!;
  // Resolve implicit poses against the old door before changing the perimeter.
  if(checkedEquipmentLayout(room)){
    const door=campusNavigation(g).doors.get(id);
    next.slots.forEach((s,i)=>{if(s.item){const pose=equipmentPose(room,i,door);if(pose)s.item.floorPose=pose;}});
  }
  next.w=w;
  next.h=h;
  next.expanded=true;
  while(next.slots.length<quote.stations)next.slots.push({item:null});
  for(const t of expanded)draft.tiles[t.r]![t.c]!.roomId=id;
  if(g.rooms.some(checkedEquipmentLayout)){
    const issue=manualLayoutBlock(draft,id)??manualTopologyBlock(g,draft);
    if(issue)return blocked("Ampliamento incompatibile con la disposizione: "+issue);
  }
  return {quote:{...quote,block:null},draft};
}
export function roomExpansionQuote(g:Game,id:string){
  const plan=planRoomExpansion(g,id);
  return typeof plan==="string"?null:plan.quote;
}
export function canExpand(g:Game,id:string){
  const plan=planRoomExpansion(g,id);
  return typeof plan==="string"?plan:plan.quote.block;
}
export function expandRoom(g:Game,id:string){
  const plan=planRoomExpansion(g,id);
  if(typeof plan==="string")return plan;
  const {quote,draft}=plan;
  if(!draft)return plan.quote.block;
  const room=draft.rooms.find(r=>r.id===id)!;
  postCash(draft,"capex",-quote.cost);
  pushLog(draft,roomDef(room.type).name+" si allarga.","good");
  refreshStaffMotion(draft);
  return draft;
}

/** Four-edge rectangular resize for rooms with a validated physical equipment editor.
 * The legacy technology expansion stays independent (no research or equipment unlock bypass). */
export type RoomResizeTarget=RoomSize&{c:number;r:number};
export type RoomResizeEdge="N"|"E"|"S"|"W";
export type RoomResizeDraft={roomId:string;target:RoomResizeTarget};
export function adjustRoomResize(g:Game,room:Room,previous:RoomResizeTarget,edge:RoomResizeEdge,delta:number):RoomResizeTarget{
 if(!Number.isSafeInteger(delta))return previous;
 const {cols,rows}=campusDimensions(g),next={...previous};
 if(edge==="W"){const end=previous.c+previous.w;next.c=Math.max(0,end-Math.max(6,room.w),Math.min(end-2,previous.c-delta));next.w=end-next.c;}
 if(edge==="E")next.w=Math.max(2,Math.min(cols-previous.c,Math.max(6,room.w),previous.w+delta));
 if(edge==="N"){const end=previous.r+previous.h;next.r=Math.max(0,end-Math.max(6,room.h),Math.min(end-2,previous.r-delta));next.h=end-next.r;}
 if(edge==="S")next.h=Math.max(2,Math.min(rows-previous.r,Math.max(6,room.h),previous.h+delta));
 if(next.c>=room.c+room.w||next.c+next.w<=room.c||next.r>=room.r+room.h||next.r+next.h<=room.r)return previous;
 return next.c===previous.c&&next.r===previous.r&&next.w===previous.w&&next.h===previous.h?previous:next;
}
export function roomResizeAvailable(g:Game,room:Room){return g.layoutVersion===2&&(room.type==="pilot"||room.type==="qc");}
type ResizeQuote={cost:number;upkeep:number;added:number;removed:number;stations:number;block:string|null};
function planRoomResize(g:Game,id:string,target:RoomResizeTarget):{quote:ResizeQuote;candidate:Game|null}{
 const old=g.rooms.find(r=>r.id===id);
 const quote:ResizeQuote={cost:0,upkeep:old?roomBaseUpkeep(old):0,added:0,removed:0,stations:old?.slots.length??0,block:null};
 const fail=(block:string)=>({quote:{...quote,block},candidate:null});
 if(!old||!roomResizeAvailable(g,old))return fail("Ridimensionamento disponibile nel pilota e nel QC del campus esteso.");
 const {c,r,w,h}=target;
 if(!roomSizeAllowed(old.type,target))return fail("Dimensioni non consentite per questa stanza.");
 if(old.qcFlexibleStations&&w*h<8)return fail("Il QC a capacità estesa richiede almeno 8 caselle.");
 if(old.type==="qc"&&old.expanded&&w*h<6)return fail("Il QC ampliato richiede almeno 6 caselle.");
 if(w===old.w&&h===old.h)return fail("Modifica almeno una dimensione; per traslare usa Sposta.");
 const {cols,rows}=campusDimensions(g),cells=rectangleFootprint(c,r,w,h,cols,rows);
 if(!cells)return fail("La stanza esce dalla mappa.");
 const oldKeys=new Set(roomTiles(old).map(cellKey));
 const overlap=cells.filter(p=>oldKeys.has(cellKey(p))).length;
 if(!overlap)return fail("Il nuovo perimetro deve sovrapporsi alla stanza attuale.");
 quote.added=cells.length-overlap;quote.removed=oldKeys.size-overlap;
 quote.cost=sizedRoomCost(old.type,quote.added,"shell");
 const def=roomDef(old.type);
 for(const p of cells){
  const tile=g.tiles[p.r]?.[p.c],parcel=parcelAt(p.c,p.r,g);
  if(!tile||!parcel||!g.owned.includes(parcel.id)||!roomAllowedOnLand(g,def,parcel.id))return fail("Il perimetro supera il terreno edificabile acquistato.");
  if(tile.ground==="garden"||tile.corridor||(tile.roomId&&tile.roomId!==id))return fail("Il perimetro incontra un ostacolo.");
 }
 const next=structuredClone(g) as Game,room=next.rooms.find(x=>x.id===id)!;
 // Maintain world-space positions for all occupied slots, including legacy automatic ones.
 const oldDoor=campusNavigation(g).doors.get(id);
 for(let i=0;i<old.slots.length;i++){
  const item=room.slots[i]?.item;if(!item)continue;
  const pose=equipmentPose(old,i,oldDoor);if(!pose)return fail("Postazione non valida.");
  item.floorPose={...pose,x:pose.x+(old.c-c)*ROOM_TILE_SIZE,z:pose.z+(old.r-r)*ROOM_TILE_SIZE};
 }
 const preferred=room.doorPreference;
 if(preferred){
  const horizontal=preferred.side==="N"||preferred.side==="S";
  const offset=preferred.offset+(horizontal?old.c-c:old.r-r);
  if(offset>=0&&offset<(horizontal?w:h))room.doorPreference={side:preferred.side,offset};
  else delete room.doorPreference;
 }
 for(const p of roomTiles(old))if(next.tiles[p.r]?.[p.c]?.roomId===id)next.tiles[p.r]![p.c]!.roomId=null;
 Object.assign(room,{c,r,w,h});
 for(const p of cells)next.tiles[p.r]![p.c]!.roomId=id;
 if(room.decorPoses&&room.decor){
  const nextDoor=campusNavigation(next).doors.get(id);
  const entry=roomDoorReservation(room,nextDoor);
  const interior={minX:ROOM_WALL_THICKNESS,maxX:w*ROOM_TILE_SIZE-ROOM_WALL_THICKNESS,minZ:ROOM_WALL_THICKNESS,maxZ:h*ROOM_TILE_SIZE-ROOM_WALL_THICKNESS};
  const nextPoses:Record<number,DecorPose>={};
  const dx=(old.c-c)*ROOM_TILE_SIZE,dz=(old.r-r)*ROOM_TILE_SIZE;
  for(const [k,v] of Object.entries(room.decorPoses)){
   const idx=Number(k),decorId=room.decor[idx];
   if(!decorId)continue;
   if(isWallDecorPose(v))continue; // Perimeter changed: re-hang wall decor automatically on valid wall bays.
   if(!isFloorDecorPose(v))continue;
   const shifted:FloorPose={...v,x:Math.round((v.x+dx)*10)/10,z:Math.round((v.z+dz)*10)/10};
   const size=floorDecorSize(decorId),bounds=size&&rotatedFloorBounds(size,shifted);
   if(!bounds||!contains(interior,bounds))continue;
   if(entry&&overlaps(bounds,entry))continue;
   nextPoses[idx]=shifted;
  }
  if(Object.keys(nextPoses).length)room.decorPoses=nextPoses;
  else delete room.decorPoses;
  sanitizeDecorPoses(room);
 }
 // Legacy expansion was a separate purchase; don't revalue its entire footprint for free.
 if(room.type!=="pilot"){
  const min=def.w*def.h;
  room.customArea=Math.max(min,Math.min(w*h,pricedRoomArea(old)+Math.max(0,w*h-old.w*old.h)));
 }
 const stations=room.qcFlexibleStations?qcStationTarget(room):room.expanded?def.anchorsExpanded:def.anchors;
 quote.stations=stations;quote.upkeep=roomBaseUpkeep(room);
 if(room.slots.slice(stations).some(s=>s.item))return fail("Rimuovi prima le attrezzature dalle postazioni eccedenti.");
 room.slots=room.slots.slice(0,stations);
 while(room.slots.length<stations)room.slots.push({item:null});
 // The existing expansion/upgrade/resale economics cannot be bypassed by remodeling.
 quote.cost=Math.max(quote.cost,roomShellCost(room)-roomShellCost(old),0);
 if(g.cash<quote.cost)return fail("Cassa insufficiente.");
 if(roomOnline(g,old)&&!roomOnline(next,room))return fail("Il nuovo perimetro interrompe il collegamento della stanza.");
 const issue=manualLayoutBlock(next,id)??manualTopologyBlock(g,next);
 if(issue)return fail("Disposizione non valida: "+issue);
 return {quote,candidate:next};
}
export function roomResizeQuote(g:Game,id:string,target:RoomResizeTarget):ResizeQuote{return planRoomResize(g,id,target).quote;}
export function resizeRoom(g:Game,id:string,target:RoomResizeTarget):Game|string{
 const {quote,candidate}=planRoomResize(g,id,target);
 if(!candidate)return quote.block??"Ridimensionamento non disponibile.";
 if(quote.cost)postCash(candidate,"capex",-quote.cost);
 pushLog(candidate,roomDef(candidate.rooms.find(r=>r.id===id)!.type).name+" ridimensionata.","good");
 refreshStaffMotion(candidate);
 return candidate;
}

export function upgradeRoomCost(room: Room) {
  return roomShellCost(room) * room.level || 40_000;
}
export function upgradeRoom(g: Game, id: string) {
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === id);
  if (!room || room.level >= 3) return g;
  if (room.type === "energycenter" || room.type === "automation" || room.type === "verification") return roomLevelNote(room.type);
  const need = roomDef(room.type).need[room.level + 1];
  if (need === "wfi-ready") {
    if (!itemOn(next, "wfi")) return "Prima il loop WFI nelle acque.";
  } else if (need && !room.slots.some((s) => s.item?.defId === need)) {
    return `Prima installa ${gearDef(need).name}.`;
  }
  const cost = upgradeRoomCost(room);
  if (next.cash < cost) return "Cassa insufficiente.";
  postCash(next, "capex", -(cost));
  room.level += 1;
  pushLog(next, `${roomDef(room.type).name} sale a livello ${room.level}.`, "good");
  return next;
}

/** Extra QC instruments are opt-in, not a blanket multiplier to production.
 * The existing finite QC service budget still limits throughput by analysts and power. */
export function qcStationTarget(room:Room){
 const base=room.expanded?roomDef(room.type).anchorsExpanded:roomDef(room.type).anchors;
 return room.type==="qc"?Math.max(base,room.w*room.h>=12?4:room.w*room.h>=8?3:base):base;
}
export function equipmentLimit(room:Room,def:GearDef){
 return room.qcFlexibleStations&&room.type==="qc"&&(def.id==="bilancia"||def.id==="hplc")?2:def.limit;
}
export function qcCapacityQuote(g:Game,id:string){
 const room=g.rooms.find(r=>r.id===id),target=room?qcStationTarget(room):0;
 let block:string|null=null;
 if(!room||room.type!=="qc"||g.layoutVersion!==2)block="Disponibile solo nei QC del campus esteso.";
 else if(room.qcFlexibleStations)block="Capacità estesa già attiva.";
 else if(room.w*room.h<8)block="Servono almeno 8 caselle di laboratorio.";
 else if(g.stats.batches<1)block="Consegna prima il primo lotto.";
 else if(!hasTech(g,"analitica"))block="Ricerca prima Analitica.";
 else{
  const next=structuredClone(g),r=next.rooms.find(r=>r.id===id)!;
  r.qcFlexibleStations=true;
  while(r.slots.length<target)r.slots.push({item:null});
  block=manualLayoutBlock(next,id);
  if(!roomOnline(g,room))block="Collega il laboratorio alla direzione.";
  else if(block)block="Sistema prima la disposizione: "+block;
 }
 return {target,current:room?.slots.length??0,block};
}
export function enableQcCapacity(g:Game,id:string):Game|string{
 const quote=qcCapacityQuote(g,id);if(quote.block)return quote.block;
 const next=structuredClone(g),room=next.rooms.find(r=>r.id===id)!;
 room.qcFlexibleStations=true;
 while(room.slots.length<quote.target)room.slots.push({item:null});
 pushLog(next,"Laboratorio QC predisposto per più postazioni.","good");
 return next;
}
/** Financial and unlock requirements independent of the physical destination. */
export function canAcquireGear(g: Game, roomId: string, index: number, defId: string, mat?: MatKey) {
  const room = g.rooms.find((r) => r.id === roomId);
  const def = GEAR.find((item) => item.id === defId);
  if (!room || !def) return "Non si può.";
  if (def.room !== room.type) return "Stanza sbagliata.";
  if (def.tech && !hasTech(g, def.tech) && !(defId==="filtro-pilota"&&g.stats.batches>0)) return `Prima la tecnica «${techDef(def.tech).name}».`;
  if (def.needExpand && !room.expanded) return "Prima allarga la stanza.";
  if (!Number.isSafeInteger(index)||index < 0 || index >= room.slots.length || room.slots[index]!.item) return "Posto occupato.";
  if (room.slots.filter((s) => s.item?.defId === defId).length >= equipmentLimit(room,def)) return "Limite di attrezzature di questo tipo raggiunto.";
  if (def.mats && (!mat||!["api","solvent","eccipient"].includes(mat))) return "Scegli un materiale valido.";
  if (g.cash < def.cost) return "Cassa insufficiente.";
  return null;
}
export function canInstall(g: Game, roomId: string, index: number, defId: string, mat?: MatKey, pose?:FloorPose) {
  const reason=canAcquireGear(g,roomId,index,defId,mat);if(reason)return reason;
  const room=g.rooms.find(r=>r.id===roomId)!;
  if(pose&&!manualEquipmentRoom(g,room))return "Disposizione manuale non disponibile.";
  if(pose||checkedEquipmentLayout(room)){const next=structuredClone(g);next.rooms.find(r=>r.id===roomId)!.slots[index]!.item={defId,level:1,mat,...(pose?{floorPose:{...pose}}:{})};const block=manualLayoutBlock(next,roomId);if(block)return block;}
  return null;
}
export function installGear(g: Game, roomId: string, index: number, defId: string, mat?: MatKey, pose?:FloorPose) {
  const err = canInstall(g, roomId, index, defId, mat,pose);
  if (err) return err;
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId)!;
  const def = gearDef(defId);
  postCash(next, "capex", -(def.cost));
  room.slots[index]!.item = { defId, level: 1, mat: def.mats ? mat : undefined,...(pose?{floorPose:{...pose}}:{}) };
  if(defId==="armadietti")refreshStaffMotion(next);
  if(defId==="filtro-pilota"&&next.stats.batches>0&&!next.firstImprovement)next.firstImprovement="speed";
  pushLog(next, `${roomDef(room.type).name} · Installazione completata · ${def.name}.`, "good");
  markGoals(next);
  return next;
}
/** Free same-room relocation; logical index, jobs, cash and week are unchanged. */
export function moveEquipment(g:Game,roomId:string,index:number,pose:FloorPose):Game|string{
 const block=manualMoveBlock(g,roomId,index,pose);if(block)return block;
 const next=structuredClone(g) as Game;next.rooms.find(r=>r.id===roomId)!.slots[index]!.item!.floorPose={...pose};
 const after=manualLayoutBlock(next,roomId);if(after)return after;
 return next;
}
/** Restore the entire room atomically; avoids partial reset overlap. */
export function resetEquipmentLayout(g:Game,roomId:string):Game|string{
 const room=g.rooms.find(r=>r.id===roomId);if(!room||!manualEquipmentRoom(g,room))return "Disposizione non disponibile.";
 if(!hasManualEquipment(room))return g;
 const next=structuredClone(g) as Game;
 for(const slot of next.rooms.find(r=>r.id===roomId)!.slots)if(slot.item)delete slot.item.floorPose;
 const block=manualLayoutBlock(next,roomId);if(block)return "Il ripristino automatico non è sicuro: "+block;
 return next;
}
export function removeGear(g: Game, roomId: string, index: number,confirmedIdeaId?:string) {
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId);
  const item = room?.slots[index]?.item;
  if (!room || !item || item.defId === "scrivania") return g;
  if(item.defId==="tabellone-turni")releaseBookings(next,roomId);
  if(item.defId==="selettore-linea")delete room.linePolicy;
  if(item.defId==="analizzatore-rapido")delete room.rapidLane;
  if(item.defId==="autoverifica"){delete room.selfCheckQueued;delete room.selfCheckLeft;}
  if(item.defId==="accumulatore"){delete room.reserveCharge;delete room.reserveTarget;}
  if((item.defId==="banco-prototipi"||item.defId==="comparatore")&&room.prototypeStudy&&!room.prototypeStudy.done)delete room.prototypeStudy;
  if((item.defId==="banco-prove"||item.defId==="simulatore-mercato"||item.defId==="armadio-campioni")&&room.devStudy&&!room.devStudy.done)delete room.devStudy;
  if(item.idea&&confirmedIdeaId!==item.idea.id)return g;
  postCash(next, "assetSale", Math.round(gearDef(item.defId).cost * item.level * 0.4));
  room.slots[index]!.item = null;
  if(item.defId==="armadietti")refreshStaffMotion(next);
  return next;
}
export function upgradeGearCost(item:Gear){
  return item.defId==="bilancia"?BALANCE.session.calibrationCost:gearDef(item.defId).cost*item.level;
}
/** Advisory only. Count the higher upkeep from the next week, without
 * assuming any sales, financing or material purchases. */
export function upgradeReserve(g:Game,item:Gear){
  const cashAfter=g.cash-upgradeGearCost(item);
  const weekly=weeklyFixedCost(g).total+gearDef(item.defId).upkeep;
  const weeks=BALANCE.finance.upgradeReserveWeeks;
  return {cashAfter,weekly,weeks,short:cashAfter<weekly*weeks};
}
export function canUpgradeGear(g:Game,roomId:string,index:number){
  const item=g.rooms.find(r=>r.id===roomId)?.slots[index]?.item;
  if(!item)return "Attrezzatura non disponibile.";
  const def=gearDef(item.defId);
  if(item.level>=def.maxLevel)return "È già al massimo.";
  if(item.defId==="bilancia"&&g.stats.batches===0)return "Consegna prima un lotto.";
  const tech=def.levelTech?.[item.level+1];
  if(tech&&!hasTech(g,tech))return `Prima la tecnica «${techDef(tech).name}».`;
  if(g.cash<upgradeGearCost(item))return "Cassa insufficiente.";
  const room=g.rooms.find(r=>r.id===roomId)!;
  if(checkedEquipmentLayout(room)){const next=structuredClone(g);next.rooms.find(r=>r.id===roomId)!.slots[index]!.item!.level++;const block=manualLayoutBlock(next,roomId);if(block)return block;}
  return null;
}
export function upgradeGear(g: Game, roomId: string, index: number) {
  const err=canUpgradeGear(g,roomId,index);
  if(err)return err;
  const next=structuredClone(g) as Game;
  const item=next.rooms.find(r=>r.id===roomId)!.slots[index]!.item!;
  const def=gearDef(item.defId);
  postCash(next,"capex",-upgradeGearCost(item));
  item.level+=1;
  if(item.defId==="bilancia"&&!next.firstImprovement)next.firstImprovement="quality";
  const label=item.defId==="reattore"?(item.level===2?"Reattore 50 L":"Reattore 200 L"):def.name;
  pushLog(next,`${label} sale a livello ${item.level}.`,"good");
  return next;
}

/** Read-only land dossier. Purchase rechecks the same live requirements. */
export function parcelPurchaseQuote(g:Game,id:ParcelId){
  const parcel=campusParcels(g).find(p=>p.id===id);
  if(!parcel)return null;
  const owned=g.owned.includes(id);
  const neighbors=parcel.touch.filter(p=>g.owned.includes(p));
  const requirements=[
    {id:"edge",label:"Confina con un terreno di proprietà",ok:neighbors.length>0,reason:"Deve confinare con un lotto che hai già."},
    ...(parcel.needBatch?[{id:"delivery",label:"Primo lotto consegnato",ok:g.stats.batches>=1,reason:"Consegna prima un lotto."}]:[]),
    ...(parcel.tech?[{id:"tech",label:techDef(parcel.tech).name,ok:hasTech(g,parcel.tech),reason:`Prima la tecnica «${techDef(parcel.tech).name}».`}]:[]),
    {id:"cash",label:"Fondi disponibili",ok:g.cash>=parcel.cost,reason:"Cassa insufficiente."}
  ];
  const block=owned?"Terreno già di proprietà.":requirements.find(x=>!x.ok)?.reason??null;
  return {parcel,owned,neighbors,requirements,space:parcelSpace(g,id),cost:parcel.cost,cashAfter:g.cash-(owned?0:parcel.cost),block};
}
export function buyParcel(g: Game, id: ParcelId) {
  const quote=parcelPurchaseQuote(g,id);
  if (!quote) return "Lotto non presente in questo campus.";
  if (quote.owned) return g;
  if (quote.block) return quote.block;
  const parcel=quote.parcel;
  const next = structuredClone(g) as Game;
  postCash(next, "capex", -(parcel.cost));
  next.owned.push(id);
  pushLog(next, `Lotto ${parcel.name} acquistato.`, "good");
  markGoals(next);
  return next;
}

/** Show the real amount after goals. Simulations must never emit awards on the map. */
export function previewParcel(g:Game,id:ParcelId){
  const quote=parcelPurchaseQuote(g,id);
  if(!quote||quote.block)return null;
  const next=withoutFloating(()=>buyParcel(g,id));
  if(typeof next==="string"||next===g)return null;
  return {balance:next.cash,reward:next.cash-quote.cashAfter,cost:quote.cost,space:quote.space};
}
export function previewCorridors(g:Game,cells:readonly Cell[]){
  const plan=corridorPlan(g,cells);
  if(typeof plan==="string")return plan;
  postCash(plan.draft,"capex",-plan.cost);
  withoutFloating(()=>markGoals(plan.draft));
  return {...plan,balance:plan.draft.cash,reward:plan.draft.cash-g.cash+plan.cost};
}

export function adoptionPlan(g:Game,first?:TechId,add?:TechId) {
  if(!g.adoption||(!g.adoption.queue.length&&!add))return [];
  return forecastProjects(g,researchPlan(g).labs.length>0,first,add);
}

export function prioritizeTech(g:Game,id:TechId):Game|string {
  const queue=g.adoption?.queue;
  const index=queue?.findIndex(p=>p.id===id)??-1;
  if(!queue||index<0)return "Il progetto non è in programma.";
  if(!index)return g;
  const reordered=[...queue];
  reordered.unshift(reordered.splice(index,1)[0]);
  return {...g,adoption:{...g.adoption!,queue:reordered}};
}

function activateTech(next:Game,id:TechId){
  next.tech.push(id);
  if(id==="rinnovi"){
    const hq=next.rooms.find(r=>r.type==="hq");
    if(hq&&hq.slots.length===2)hq.slots.push({item:null});
  }
  if(id==="scenari-mercato"){
    for(const r of next.rooms)if(r.type==="devstudio")while(r.slots.length<4)r.slots.push({item:null});
  }
  if(id==="riserva"){
    for(const p of next.rooms)if(p.type==="power")while(p.slots.length<3)p.slots.push({item:null});
  }
  if (id === "gmp") next.quality = clamp(next.quality + 4, 0, 100);
}

export function buyTech(g: Game, id: TechId) {
  const tech = techDef(id);
  if (hasTech(g, id)) return g;
  const blocked = techGate(g, id);
  if (blocked) return blocked;
  const next = structuredClone(g) as Game;
  heal(next);
  next.science -= tech.sci;
  postCash(next, "research", -(tech.cash));
  const remaining=projectWork(next,id);
  if(remaining&&next.adoption){
    next.adoption.queue.push({id,remaining});
    const due=adoptionPlan(next).at(-1)!.due;
    pushLog(next, `${tech.name} finanziato · fine stimata a S${due}.`, "info");
    return next;
  }
  if(next.adoption&&quickSlots(next,id)!==null)(next.adoption.quick??=[]).push(id);
  activateTech(next,id);
  pushLog(next, `Tecnica firmata: ${tech.name}.`, "good");
  markGoals(next);
  return next;
}
export function masteryCost(id: TechId) {
  const tech = techDef(id);
  return { cash: Math.round(tech.cash * 0.45), sci: Math.max(2, Math.round(tech.sci * 0.45)) };
}
export function techOpens(id: TechId) {
  const out: string[] = [];
  for (const parcel of PARCELS) if (parcel.tech === id) out.push(`Lotto ${parcel.name}`);
  for (const room of ROOMS) if (room.tech === id) out.push(room.name);
  for (const gear of GEAR) {
    if (gear.tech === id) out.push(gear.name);
    const level = gear.levelTech ? Object.entries(gear.levelTech).find(([, tech]) => tech === id) : undefined;
    if (level) out.push(gear.id === "reattore" ? (level[0] === "2" ? "Reattore 50 L" : "Reattore 200 L") : `${gear.name} liv. ${level[0]}`);
  }
  for (const item of DECOR_CATALOG) if (item.tech === id) out.push(item.name);
  return out;
}
function passed(g: Game, stages: Stage[]) {
  return g.pipeline.some((p) => stages.includes(p.stage));
}
function proofOf(g: Game, id: TechId) {
  const batches = g.stats.batches;
  switch (id) {
    case "scenari-mercato":return g.layoutVersion===2?null:"Le previsioni richiedono il campus esteso.";
    case "specialistiche":return g.layoutVersion===2?null:"La Sala verifiche richiede il campus esteso.";
    case "automazione":return g.layoutVersion===2?null:"Il Centro richiede il campus esteso.";
    case "flessibili":return g.layoutVersion===2?null:"Il Selettore richiede il campus esteso.";
    case "movimentazione":
      return g.layoutVersion===2 ? null : "Le tratte del carrello richiedono il campus esteso.";
    case "acquisti":
      return g.rooms.some((r) => r.type === "warehouse") ? null : "Prima posa un magazzino.";
    case "commerciale":
      return batches >= 1 ? null : "Chiudi prima un lotto.";
    case "reattore50":
      return batches >= 3 ? null : "Servono 3 lotti dal banco.";
    case "classeC":
      if (batches < 8) return "Servono 8 lotti consegnati.";
      if (g.quality < 36) return "La qualità deve stare almeno a 36.";
      return null;
    case "analitica":
      return g.rooms.some((r) => r.type === "qc") ? null : "Prima il laboratorio QC.";
    case "scaleup":
      return batches >= 12 ? null : "Servono 12 lotti, poi il 200 L.";
    case "packaging":
      return batches >= 4 ? null : "Consegna 4 lotti, poi confezioni.";
    case "memoria":
      return researchPlan(g).labs.length ? null : "Attiva un laboratorio con banco e scienziato.";
    case "scoperta":
    case "utilities":
      return batches >= 1 ? null : "Consegna il primo lotto per sbloccare questa opportunità.";
    case "acque":
      return g.rooms.some((r) => r.type === "power") ? null : "Prima la centralina, poi il loop.";
    case "asettico":
      if (g.quality < 48) return "La suite vuole qualità almeno 48.";
      if (!g.rooms.some((r) => r.type === "cold") && capOf(g, "vials") < 8) return "Prima la cella frigo, o un freezer che tenga i flaconi.";
      return null;
    case "preclinica":
      return passed(g, ["lead", "preclinical", "patent", "phase1", "phase2", "phase3", "dossier", "review", "approved", "launched", "licensed"]) ? null : "Porta una molecola almeno al lead.";
    case "brevetti":
      return passed(g, ["preclinical", "patent", "phase1", "phase2", "phase3", "dossier", "review", "approved", "launched", "licensed"]) ? null : "Prima una molecola in preclinica.";
    case "clinica1":
      return passed(g, ["patent", "phase1", "phase2", "phase3", "dossier", "review", "approved", "launched", "licensed"]) ? null : "La molecola deve essere pronta per il brevetto.";
    case "clinica2":
      return passed(g, ["phase1", "phase2", "phase3", "dossier", "review", "approved", "launched", "licensed"]) ? null : "Prima entra in fase I.";
    case "clinica3":
      return passed(g, ["phase2", "phase3", "dossier", "review", "approved", "launched"]) ? null : "Prima una fase II.";
    case "affari":
      return passed(g, ["phase1", "phase2", "phase3", "dossier", "review", "approved", "launched", "licensed"]) ? null : "Porta un progetto alla fase I o cedilo in licenza.";
    case "stabilita":
      if (!hasGear(g, "hplc")) return "Installa lo strumento HPLC nel Laboratorio QC.";
      if (g.quality < 42) return "Porta la qualità a 42.";
      return null;
    case "licenze":
      return g.pipeline.some((p) => p.patented) ? null : "Prima un brevetto depositato.";
    case "lancio":
      return g.products.length > 0 || passed(g, ["approved", "launched"]) ? null : "Prima un'approvazione.";
    case "continuo":
      if (!g.rooms.some((r) => r.type === "plant")) return "Prima l'impianto GMP.";
      if (batches < 18) return "Consegna 18 lotti in tutto.";
      return null;
    case "piattaforma":
      return g.stats.launches + g.stats.licenses >= 1 ? null : "Prima un lancio o una cessione.";
    default:
      return null;
  }
}
// Match the technology tree and the dossier, including sub-point deficits.
export function knowledgeGap(missing:number) {
  return missing > 0 && missing < 0.1
    ? "meno di 0,1"
    : missing.toLocaleString("it-IT", { maximumFractionDigits: 1 });
}
export function techGate(g: Game, id: TechId) {
  if (hasTech(g, id)) return null;
  const tech = techDef(id);
  const busy = projectBlock(g,id);
  // A paid project keeps its status even after spending the last funds.
  // Only intermediate installs offer instant delivery next week. Show any
  // missing prerequisite before promising that option.
  if (busy && (tech.era !== "mid" || g.adoption?.queue.some((p) => p.id === id))) return busy;
  const missing = tech.need.find((n) => !hasTech(g, n));
  if (missing) return `Prima ${techDef(missing).name}.`;
  const proof = proofOf(g, id);
  if (proof) return proof;
  if (g.science < tech.sci) {
    const gap = knowledgeGap(tech.sci - g.science);
    return gap === "1" ? "Manca 1 punto di conoscenza." : `Mancano ${gap} punti di conoscenza.`;
  }
  if (g.cash < tech.cash) return "Cassa insufficiente.";
  return busy ?? null;
}
function technologyUseGate(g: Game, id: TechId) {
  switch (id) {
    case "gmp":
      return g.rooms.some((r) => r.type === "gown" && r.slots.some((s) => s.item?.defId === "armadietti")) ? null : "Metti gli armadietti nello spogliatoio.";
    case "ricevimento":
      return g.receivedOrder?null:"Completa un primo scarico programmato.";
    case "acquisti":
      return hasGear(g, "transpallet") || hasGear(g, "accettazione") ? null : "Compra il transpallet o il banco accettazione.";
    case "benessere":
      return loungeSeats(g).some(s=>s.reading) ? null : "Attiva un Angolo lettura in Sala relax.";
    case "recupero":
      return (g.recoverySessions??0)>0 ? null : "Completa una seduta nel Centro benessere.";
    case "socialita":
      return (g.socialMatches??0)>0 ? null : "Completa una partita in coppia nella Sala giochi.";
    case "tutoraggio":
      return operationalLevel(g,"postazione-tutor")?null:"Attiva una Postazione tutor.";
    case "didattica":
      return operationalLevel(g,"banco-coppie")?null:"Attiva un Banco esercizi a coppie.";
    case "formazione":
      return g.staff.some((s) => s.skill >= 4) ? null : "Forma qualcuno almeno ad abilità 4.";
    case "rinnovi":
      return g.renewalDelivered?null:"Consegna tutti i lotti di un rinnovo.";
    case "partnership":
      return (g.partnershipsCompleted??0)>0?null:"Completa un accordo a obiettivi in Sala incontri.";
    case "scenari-mercato":return g.marketCompared?null:"Confronta una previsione con sei settimane di richieste.";
    case "specialistiche":return g.specialistChecked?null:"Fai controllare un lotto specialistico nella Sala verifiche.";
    case "automazione":
      return g.supervised?null:"Aiuta una linea durante la produzione con il Centro di automazione.";
    case "flessibili":return g.autoSwitched?null:"Lascia che il Selettore cambi un ordine dopo una consegna.";
    case "rete-campus":
      return g.networkShared?null:"Sostieni due reparti nello stesso turno con la riserva condivisa.";
    case "interventi-coordinati":
      return g.pairedRepairs?null:"Ripara due linee in una sola uscita.";
    case "riserva":
      return g.reserveSustained?null:"Sostieni un reparto durante un picco con l’Accumulatore.";
    case "commerciale":
      return sellerOn(g) ? null : "Assegna un commerciale alla Direzione con Sala contratti attiva.";
    case "campioni":
      return operationalLevel(g,"smistatore") ? null : "Attiva lo Smistatore con strumento e analista.";
    case "rapida":
      return g.rapidAnalyzed ? null : "Completa un controllo con l’Analizzatore rapido.";
    case "affidabilita":
      return g.selfChecked ? null : "Completa una prima autoverifica in QC.";
    case "movimentazione":
      return operationalLevel(g,"carrello-compatto") ? null : "Installa il Carrello compatto in un magazzino collegato.";
    case "selezione":
      return g.rooms.some(r=>r.type==="hr"&&r.interviewWeek)?null:"Completa una selezione mirata.";
    case "pause":
      return g.rooms.some(r=>r.type==="cafe"&&r.coffeeWeek)?null:"Servi una pausa in Caffetteria.";
    case "turni":
      return g.staff.some(s=>s.shift&&g.rooms.some(r=>r.id===s.shift?.room&&shiftBoard(g,r))&&g.staffMotion?.[s.id]?.state==="arrived")?null:"Completa un turno prenotato nel Locale pilota.";
    case "specializzazione":
      return g.staff.some(s=>s.qualification)?null:"Completa un corso al Banco qualifiche.";
    case "modulare":
      return operationalLevel(g,"carrello-modulare") ? null : "Attiva il Carrello modulare nel Locale pilota con un operatore.";
    case "reattore50":
      return itemLevel(g, "reattore") >= 2 ? null : "Porta il reattore da banco a 50 L.";
    case "classeC":
      return hasGear(g, "reattore-gmp") ? null : "Accendi il reattore GMP.";
    case "analitica":
      return hasGear(g, "hplc") ? null : "Accendi un HPLC.";
    case "scaleup":
      return itemLevel(g, "reattore") >= 3 || hasGear(g, "sintetizzatore") ? null : "Il 200 L, o il sintetizzatore in scoperta.";
    case "freddo":
      return hasGear(g, "freezer") ? null : "Accendi un freezer.";
    case "packaging":
      return hasGear(g, "blister") || hasGear(g, "baia") ? null : "Blisteratrice o baia di carico.";
    case "monitoraggio":
      return activeSwitchboard(g)?null:"Collega un Quadro consumi in Centralina.";
    case "manutenzione":
      return operationalLevel(g,"banco-riparazioni")?null:"Attiva il Banco riparazioni con un operatore.";
    case "utilities":
      return hasGear(g, "trasformatore") || hasGear(g, "generatore") ? null : "Trasformatore o gruppo elettrogeno.";
    case "ideazione":
      return gearList(g,"lavagna-idee").some(h=>h.item.idea?.credit&&operationalLevel(g,"banco",h.room.id)) ? null : "Completa una proposta e tienila sulla lavagna con il laboratorio attivo.";
    case "prototipi":
      return (g.prototypesCompared??0)>0 ? null : "Applica un confronto nel Laboratorio di prototipazione.";
    case "sviluppo-prodotto":
      return (g.productProfilesApplied??0)>0 ? null : "Assegna un profilo prodotto nello Studio sviluppo prodotti.";
    case "memoria":
      return researchPlan(g).labs.some(l=>l.archiveBonus>0) ? null : "Produci conoscenza con un Archivio studi attivo.";
    case "scoperta":
      return hasGear(g, "banco") || hasGear(g, "lcms") ? null : "Banco chimico o LC-MS.";
    case "acque":
      return hasGear(g, "pw") ? null : "Accendi il loop PW.";
    case "asettico":
      return hasGear(g, "bioreattore") ? null : "Accendi il bioreattore.";
    case "preclinica":
      return hasGear(g, "saggi") ? null : "Accendi la piattaforma saggi.";
    case "brevetti":
      return hasGear(g, "brevetti-desk") ? null : "Metti il banco brevetti.";
    case "clinica1":
      return g.rooms.some((r) => r.type === "phase1") ? null : "Posa l'unità di fase I.";
    case "clinica2":
      return g.rooms.some((r) => r.type === "phase23") ? null : "Posa l'unità di fase II e III.";
    case "clinica3":
      return hasGear(g, "tmf") || hasGear(g, "biostat") ? null : "Archivio TMF o biostatistica.";
    case "affari":
      return hasGear(g, "dossier") ? null : "Metti l'archivio dossier.";
    case "stabilita":
      return hasGear(g, "climatica") ? null : "Accendi la camera climatica.";
    case "licenze":
      return g.stats.licenses >= 1 ? null : "Cedi prima una molecola.";
    case "lancio":
      return g.stats.launches >= 1 ? null : "Metti prima un farmaco in commercio.";
    case "continuo":
      return g.stats.batches >= 24 && g.rooms.some((r) => r.type === "plant") ? null : "Servono 24 lotti e l'impianto acceso.";
    case "piattaforma":
      return g.rooms.filter((r) => r.type === "discovery").length >= 2 || g.stats.launches + g.stats.licenses >= 2 ? null : "Il secondo lab, o un secondo farmaco uscito.";
    default:
      return null;
  }
}
export function masteryGate(g: Game, id: TechId) {
  if (!hasTech(g, id)) return "Prima firma la tecnica.";
  if (hasMastery(g, id)) return null;
  const use = technologyUseGate(g, id);
  if (use) return use;
  const cost = masteryCost(id);
  if (g.science < cost.sci) return `Servono ancora ${Math.ceil(cost.sci - g.science)} punti di conoscenza.`;
  if (g.cash < cost.cash) return "Cassa insufficiente.";
  return null;
}
export function masterTech(g: Game, id: TechId) {
  if (hasMastery(g, id)) return g;
  const blocked = masteryGate(g, id);
  if (blocked) return blocked;
  const tech = techDef(id);
  const cost = masteryCost(id);
  const next = structuredClone(g) as Game;
  heal(next);
  next.science -= cost.sci;
  postCash(next, "research", -(cost.cash));
  next.mastered.push(id);
  pushLog(next, `Tecnica approfondita: ${tech.name}.`, "good");
  return next;
}

export function headroom(g: Game) {
  const hq = g.rooms.find((r) => r.type === "hq");
  return 4 + (hq?.level ?? 1) * 3;
}
export function hireCost(skill: number) {
  return 8_000 + skill * 6_000;
}
export function payroll(g: Game) {
  return g.staff.reduce((sum, member) => sum + member.salary, 0);
}
export function hire(g: Game, id: string) {
  const next = structuredClone(g) as Game;
  heal(next);
  const idx = next.candidates.findIndex((c) => c.id === id);
  if (idx < 0) return g;
  const deadline=next.candidates[idx]!.leave;
  if (deadline>0&&deadline<next.week) return "Candidatura scaduta.";
  if (next.staff.length >= headroom(next)) return "La direzione non regge altre persone. Alza il suo livello.";
  const cost = hireCost(next.candidates[idx]!.skill);
  if (next.cash < cost) return "Cassa insufficiente.";
  const hired = next.candidates.splice(idx, 1)[0]!;
  delete hired.shortlist;
  hired.leave = 0;
  postCash(next, "staff", -(cost));
  next.staff.push(hired);
  pushLog(next, `${hired.name} entra. ${TRAIT_LABEL[hired.trait]}.`, "good");
  refreshStaffMotion(next);
  return next;
}
// Shared by resignation and dismissal. The caller owns the cloned game and any severance.
export function removeStaffMember(g:Game, member:Staff) {
  const partner=lessonPartner(g,member);
  if(partner?.course)partner.course.returning=true;
  g.staff = g.staff.filter(s=>s.id!==member.id);
  refreshStaffMotion(g);
}
export function dismiss(g: Game, id: string) {
  const next = structuredClone(g) as Game;
  const gone = next.staff.find((s) => s.id === id);
  if (!gone) return g;
  removeStaffMember(next,gone);
  postCash(next, "staff", -(gone.salary * 2));
  pushLog(next, `${gone.name} esce. Liquidazione ${euro(gone.salary * 2)}.`, "info");
  return next;
}
export function assign(g: Game, staffId: string, roomId: string | null) {
  const next = structuredClone(g) as Game;
  const member = next.staff.find((s) => s.id === staffId);
  if (!member) return g;
  if(member.booking)return "Annulla prima la prenotazione sul Tabellone turni.";
  if(member.course)return "Attendi il rientro dalla formazione o ritira la persona dal corso.";
  if(member.recovery)return "Attendi il rientro dal Centro benessere o annulla la seduta.";
  if (roomId) {
    const room = next.rooms.find((r) => r.id === roomId);
    if (!room) return g;
    const def = roomDef(room.type);
    if (!def.role || def.role !== member.role) return g;
    if (member.roomId!==room.id) {
      if (!roomStaffCapacity(next,room).assignableVacant) return "Non ci sono posti.";
    } else if (room.type==="pilot"&&member.shift&&member.shift.home!==roomId&&shiftOccupancy(next,room)>=slotsFor(room)) {
      // Converting an existing temporary post to a permanent one needs only next week's seat.
      return "Non ci sono posti.";
    }
  }
  delete member.shift;
  member.roomId = roomId;
  markGoals(next);
  refreshStaffMotion(next);
  return next;
}
export function trainCost(g: Game, skill: number) {
  return Math.round((18_000 + skill * 8_000) * (hasMastery(g, "formazione") ? 0.85 : 1));
}
export function train(g: Game, id: string) {
  if (!hasTech(g, "formazione")) return "Prima la tecnica Formazione.";
  const next = structuredClone(g) as Game;
  const member = next.staff.find((s) => s.id === id);
  if (!member) return g;
  if(member.booking||member.shift)return "Operatore impegnato nel piano turni.";
  if(member.course)return "La persona è già in formazione.";
  if(member.recovery)return "La persona è in recupero programmato.";
  if (member.skill >= 6) return "È già al massimo.";
  const cost = trainCost(next, member.skill);
  if (next.cash < cost) return "Cassa insufficiente.";
  postCash(next, "staff", -(cost));
  member.skill += 1;
  member.salary = Math.round(member.salary * 1.08);
  pushLog(next, `${member.name} sale ad abilità ${member.skill}.`, "good");
  return next;
}

export const qualificationTypes=["pilot","plant","sterile","qc","discovery"] as const;
export type Qualification=typeof qualificationTypes[number];
export function qualificationsFor(s:Staff){
  return qualificationTypes.filter(type=>roomDef(type).role===s.role);
}
export function qualificationBonus(g:Game,s:Staff,r:Room){
  return s.qualification===r.type&&s.roomId===r.id&&!s.course&&roomDef(r.type).role===s.role?
    (hasMastery(g,"specializzazione") ? .15 : .10):0;
}
export const qualificationFee=24_000;
export function startQualification(g:Game,roomId:string,id:string,target:Qualification):Game|string{
  const next=structuredClone(g),room=next.rooms.find(r=>r.id===roomId&&r.type==="classroom"),s=next.staff.find(m=>m.id===id);
  if(!room||!s||!qualificationsFor(s).includes(target))return "Qualifica non applicabile a questo ruolo.";
  if(!hasTech(g,"specializzazione")||!g.stats.batches)return "Sblocca Specializzazione dopo il primo lotto.";
  if(s.qualification===target)return "Qualifica già acquisita.";
  if(s.course||s.recovery||s.booking||s.shift)return "Persona già impegnata.";
  const {student,block}=classroomService(next,room);
  if(student)return "Aula già occupata.";
  if(block)return block;
  if(!room.slots.some((slot,i)=>slot.item?.defId==="banco-qualifiche"&&gearOn(next,room.id,i)))return "Installa il Banco qualifiche.";
  if(next.cash<qualificationFee)return "Cassa insufficiente.";
  const home=next.rooms.find(r=>r.id===s.roomId);
  if(home&&!roomOnline(next,home))return "Collega il reparto di partenza.";
  s.course={home:s.roomId,modules:0,target,paid:qualificationFee};
  s.roomId=roomId;
  refreshStaffMotion(next);
  if(next.staffMotion?.[s.id]?.state==="blocked")return "Libera il percorso verso l’aula.";
  postCash(next,"staff",-qualificationFee);
  pushLog(next,s.name+" · corso di qualifica per "+roomDef(target).name+" · "+euro(qualificationFee),"info");
  return next;
}

export function shiftBoard(g:Game,room:Room){
  return room.type==="pilot"&&room.slots.some((slot,i)=>slot.item?.defId==="tabellone-turni"&&gearOn(g,room.id,i));
}
function shiftOccupancy(g:Game,room:Room){
  return g.staff.filter(s=>s.booking===room.id||s.roomId===room.id&&(!s.shift||s.shift.home===room.id)).length;
}
/** A new assignment lasts across the change of shift. A departing substitute
 * and the next booking can use the same seat on two different weeks. */
export function roomStaffCapacity(g:Game,room:Room){
  const used=staffIn(g,room.id).length,capacity=slotsFor(room);
  const next=room.type==="pilot"?shiftOccupancy(g,room):used;
  const vacant=Math.max(0,capacity-used);
  const assignableVacant=Math.max(0,capacity-Math.max(used,next));
  return {used,capacity,vacant,assignableVacant,reserved:vacant-assignableVacant};
}
export function shiftBlock(g:Game,r:Room,s:Staff){
  if(!shiftBoard(g,r)||!hasTech(g,"turni"))return "Attiva il Tabellone turni.";
  if(s.role!=="operator"||s.course||s.recovery||s.booking)return "Operatore non disponibile.";
  if((s.roomId!==r.id||s.shift&&s.shift.home!==r.id)&&shiftOccupancy(g,r)>=slotsFor(r))return "Squadra al completo.";
  const home=g.rooms.find(item=>item.id===s.roomId);
  if(home&&!roomOnline(g,home))return "Collega il reparto di partenza.";
  return null;
}
export function bookShift(g:Game,roomId:string,id:string):Game|string{
  const next=structuredClone(g),room=next.rooms.find(r=>r.id===roomId&&r.type==="pilot"),s=next.staff.find(m=>m.id===id);
  if(!room||!s)return "Scegli un operatore e un Locale pilota.";
  if(s.booking===roomId){delete s.booking;return next;}
  const reason=shiftBlock(next,room,s);
  if(reason)return reason;
  s.booking=roomId;
  return next;
}
function releaseBookings(g:Game,id:string){
  for(const s of g.staff)if(s.booking===id)delete s.booking;
}
function changeShifts(g:Game){
  for(const s of g.staff){
    const shift=s.shift;
    if(!shift)continue;
    delete s.shift;
    if(s.roomId!==shift.room||s.course)continue;
    const home=g.rooms.find(r=>r.id===shift.home&&roomDef(r.type).role===s.role);
    // Returning staff can use spare places after next week's reservations.
    const reserved=s.booking===home?.id;
    s.roomId=home&&(home.id===s.roomId||reserved||shiftOccupancy(g,home)<slotsFor(home))?home.id:null;
    if(!s.roomId&&shift.home)pushLog(g,s.name+" · posto non disponibile al rientro. In direzione.","info");
  }
  for(const s of g.staff){
    if(!s.booking)continue;
    const room=g.rooms.find(r=>r.id===s.booking);
    delete s.booking;
    if(!room||!shiftBoard(g,room)||s.course||s.role!=="operator"||
      (s.roomId!==room.id&&staffIn(g,room.id).length>=slotsFor(room))){
      pushLog(g,s.name+" · turno annullato. Verifica tabellone e posti.","info");
      continue;
    }
    s.shift={room:room.id,home:s.roomId};
    s.roomId=room.id;
    pushLog(g,s.name+" · in turno nel Locale pilota.","good");
  }
}
function operatorFactor(g:Game,s:Staff,room:Room){
  const shift=s.shift?.room===room.id&&shiftBoard(g,room)?(hasMastery(g,"turni") ? .09 : .06):0;
  return 1+shift+qualificationBonus(g,s,room);
}

export type LessonMode="tutor"|"pair";
export const lessonDesk=(mode:LessonMode)=>mode==="tutor"?"postazione-tutor":"banco-coppie";
export function lessonPartner(g:Game,s:Staff){
  const c=s.course;
  if(!c?.mode||!c.partner)return undefined;
  return g.staff.find(p=>p.id!==s.id&&p.id===c.partner&&p.roomId===s.roomId&&p.course?.partner===s.id&&p.course.mode===c.mode);
}
export function classroomService(g:Game,room:Room){
  const active=(id:string)=>room.slots.some((s,i)=>s.item?.defId===id&&gearOn(g,room.id,i));
  const occupants=g.staff.filter(s=>s.roomId===room.id&&s.course);
  const student=occupants.find(s=>!s.course?.second)??occupants[0];
  const mode=student?.course?.mode;
  const partner=student&&lessonPartner(g,student);
  const block=room.type!=="classroom"?"Seleziona un’aula.":
    !roomOnline(g,room)?"Collega l’aula alla direzione.":room.halt>0?"Aula in pausa.":
    !active("docente")?"Installa e alimenta la postazione docente (1 kW).":
    !active("lavagna-aula")?"Installa la lavagna didattica.":
    student?.course?.target&&!active("banco-qualifiche")?"Ripristina il Banco qualifiche.":
    mode&&!active(lessonDesk(mode))?"Ripristina "+gearDef(lessonDesk(mode)).name+".":
    mode&&!partner&&!student.course?.returning?"Manca il secondo partecipante. Interrompi il corso.":null;
  const rate=block?0:mode==="pair"||student?.course?.target?1:mode==="tutor"||active("simulatore")?2:1;
  return {student,partner,mode,occupants,block,rate};
}
export function compatiblePartner(s:Staff,p:Staff,mode:LessonMode){
  if(p.id===s.id||p.course||s.course||p.recovery||s.recovery||p.booking||p.shift||s.booking||s.shift||s.skill>=6)return false;
  return mode==="tutor"?!!p.roomId&&p.skill>=4&&p.skill>s.skill:p.skill<6&&s.role!==p.role;
}
export function jointQuote(g:Game,room:Room,s:Staff,p:Staff,mode:LessonMode){
  const tutor=mode==="tutor",tech=tutor?"tutoraggio":"didattica";
  const share=(tutor ? .60 : .80)-(hasMastery(g,tech) ? .15 : 0);
  const fee=(person:Staff)=>Math.round(trainCost(g,person.skill)*BALANCE.training.feeShare*share);
  const cost=fee(s)+(tutor?0:fee(p));
  const {student,block}=classroomService(g,room);
  const homes=g.rooms.filter(r=>r.id===s.roomId||r.id===p.roomId);
  const absent=homes.map(r=>{
    const people=[s,p].filter(person=>person.roomId===r.id);
    const covered=staffIn(g,r.id).some(worker=>!people.includes(worker)&&!worker.course&&!worker.recovery&&g.staffMotion?.[worker.id]?.state==="arrived");
    return {name:roomDef(r.type).name,count:people.length,empty:!covered};
  });
  const reason=!g.stats.batches||!hasTech(g,"formazione")||!hasTech(g,tech)?"Completa la ricerca e consegna il primo lotto.":
    student?"Aula già occupata.":block||
    (!compatiblePartner(s,p,mode)?tutor?"Serve un tutor in servizio di livello 4 o superiore e più esperto.":"Scegli due ruoli diversi sotto il livello 6.":
    !room.slots.some((slot,i)=>slot.item?.defId===lessonDesk(mode)&&gearOn(g,room.id,i))?"Installa "+gearDef(lessonDesk(mode)).name+".":
    homes.some(r=>!roomOnline(g,r))?"Collega entrambi i reparti.":g.cash<cost?"Cassa insufficiente.":null);
  return {cost,absent,reason};
}
export function startJointCourse(g:Game,roomId:string,id:string,other:string,mode:LessonMode):Game|string{
  const next=structuredClone(g),room=next.rooms.find(r=>r.id===roomId&&r.type==="classroom");
  const s=next.staff.find(m=>m.id===id),p=next.staff.find(m=>m.id===other);
  if(!room||!s||!p||!["tutor","pair"].includes(mode))return "Seleziona aula e partecipanti.";
  const q=jointQuote(next,room,s,p,mode);
  if(q.reason)return q.reason;
  for(const member of [s,p]){
    member.course={home:member.roomId,modules:0,mode,paid:q.cost,partner:member===s?p.id:s.id,second:member===p};
    member.roomId=roomId;
  }
  refreshStaffMotion(next);
  if([s,p].some(m=>next.staffMotion?.[m.id]?.state==="blocked"))return "Libera entrambi i percorsi verso l’aula.";
  postCash(next,"staff",-q.cost);
  pushLog(next,(mode==="tutor"?"Tutoraggio":"Esercitazione")+" · "+s.name+" e "+p.name+" · "+euro(q.cost),"info");
  return next;
}
export function courseQuote(g:Game,room:Room,s:Staff){
  const {student,block,rate}=classroomService(g,room);
  const cost=Math.round(trainCost(g,s.skill)*BALANCE.training.feeShare);
  const home=g.rooms.find(r=>r.id===s.roomId);
  const reason=!hasTech(g,"formazione")?"Ricerca Formazione.":!g.stats.batches?"Consegna il primo lotto.":
    s.booking||s.shift?"Operatore impegnato nel piano turni.":s.recovery?"Persona in recupero programmato.":student||s.course?"Aula già occupata.":s.skill>=6?"Livello massimo.":block||
    (home&&!roomOnline(g,home)?"Collega prima il reparto di partenza.":g.cash<cost?"Cassa insufficiente.":null);
  return {cost,rate,reason,shortfall:g.cash<cost,home,uncovered:!!home&&staffIn(g,home.id,s.role).length===1,
    xp:Math.max(0,xpForSkill(s.skill)-(s.xp??0)),salary:Math.round(s.salary*1.08)};
}
export function startCourse(g:Game,roomId:string,id:string):Game|string{
  const room=g.rooms.find(r=>r.id===roomId&&r.type==="classroom"),person=g.staff.find(s=>s.id===id);
  if(!room||!person)return "Seleziona aula e partecipante.";
  const q=courseQuote(g,room,person);
  if(q.reason)return q.reason;
  const next=structuredClone(g),s=next.staff.find(s=>s.id===id)!;
  s.course={home:s.roomId,modules:0,paid:q.cost};
  s.roomId=roomId;
  refreshStaffMotion(next);
  if(next.staffMotion?.[id]?.state==="blocked")return "Libera il percorso verso l’aula.";
  postCash(next,"staff",-q.cost);
  pushLog(next,s.name+" si dirige in aula. Corso da "+euro(q.cost)+".","info");
  return next;
}
export function withdrawCourse(g:Game,id:string):Game|string{
  const next=structuredClone(g),s=next.staff.find(s=>s.id===id);
  if(!s?.course||s.course.modules>=2||s.course.returning)return "Nessun corso da interrompere.";
  const partner=lessonPartner(next,s);
  if(partner?.course)partner.course.returning=true;
  s.course.returning=true;
  pushLog(next,s.name+" ha interrotto il corso senza rimborso.","info");
  prepareCourseReturns(next);
  refreshStaffMotion(next);
  return next;
}
export function courseStatus(g:Game,s:Staff){
  const c=s.course,room=g.rooms.find(r=>r.id===s.roomId);
  if(!c||!room)return "";
  if(g.staffMotion?.[s.id]?.state==="blocked")return "Percorso interrotto. Ripristina il collegamento.";
  if(c.returning)return "Rientro al reparto in corso.";
  if(c.modules===2)return c.mode==="tutor"&&c.second?"Tutoraggio completato. Rientro la prossima settimana.":"Corso completato. Rientro la prossima settimana.";
  const {block}=classroomService(g,room);
  if(block)return "Corso sospeso. "+block;
  const partner=lessonPartner(g,s);
  if(partner&&g.staffMotion?.[s.id]?.state==="arrived"&&g.staffMotion?.[partner.id]?.state!=="arrived")return "In attesa di "+partner.name+".";
  return g.staffMotion?.[s.id]?.state==="walking"?"In cammino verso l’aula.":"In aula · "+c.modules+"/2 moduli completati.";
}
function prepareCourseReturns(g:Game){
  for(const s of g.staff){
    const c=s.course;
    if(!c||(!c.returning&&c.modules<2))continue;
    const home=g.rooms.find(r=>r.id===c.home&&roomDef(r.type).role===s.role);
    if(!home||staffIn(g,home.id).length>=slotsFor(home)){
      delete s.course;
      s.roomId=null;
      pushLog(g,s.name+" torna disponibile in direzione.","info");
    }else c.returning=true;
  }
}
function finishCourseReturns(g:Game){
  for(const s of g.staff){
    if(s.course?.returning&&g.staffMotion?.[s.id]?.state==="arrived"){
      const home=g.rooms.find(r=>r.id===s.course?.home);
      s.roomId=home&&staffIn(g,home.id).length<slotsFor(home)?home.id:null;
      delete s.course;
      pushLog(g,s.name+(s.roomId?" è di nuovo in servizio.":" torna disponibile in direzione."),"good");
    }
  }
}
function teachCourses(g:Game){
  for(const s of g.staff){
    const c=s.course;
    if(!c||c.returning||c.modules>=2||staffWorkFraction(g,s.id)<0.5)continue;
    const room=g.rooms.find(r=>r.id===s.roomId&&r.type==="classroom");
    if(!room)continue;
    const {rate,partner,student}=classroomService(g,room);
    if(!rate||student!==s)continue;
    if(partner&&(partner.course?.returning||staffWorkFraction(g,partner.id)<0.5))continue;
    for(const member of partner?[s,partner]:[s])teachModule(g,room,member,rate);
  }
}
function teachModule(g:Game,room:Room,s:Staff,rate:number){
  const c=s.course!;
  c.modules=Math.min(2,c.modules+rate);
  g.productionReport!.staffWorkTime![s.id]=0.5;
  if(c.target){
    if(c.modules===2){
      s.qualification=c.target;
      pushLog(g,s.name+" · qualifica acquisita per "+roomDef(c.target).name+".","good");
      addFloating("Qualifica","gold",room.c,room.r);
    }
    return;
  }
  if(c.modules===2&&s.skill<6&&!(c.mode==="tutor"&&c.second)){
    s.xp=Math.max(s.xp??0,xpForSkill(s.skill));
    s.skill++;
    s.salary=Math.round(s.salary*1.08);
    pushLog(g,s.name+" completa il corso. Abilità "+s.skill+".","good");
    addFloating("Livello "+s.skill,"gold",room.c,room.r);
  }
}

export function wellnessService(g:Game,room:Room){
  const active=(id:string)=>room.slots.some((s,i)=>s.item?.defId===id&&gearOn(g,room.id,i));
  const guest=g.staff.find(s=>s.roomId===room.id&&s.recovery);
  const block=room.type!=="wellness"?"Seleziona un Centro benessere.":
    !roomOnline(g,room)?"Collega il Centro benessere alla direzione.":
    room.halt>0?"Centro benessere in pausa.":
    !active("postazione-recupero")?"Installa e alimenta la Postazione recupero (1 kW).":
    !active("console-appuntamenti")?"Installa e alimenta la Console appuntamenti (1 kW).":null;
  const returnWeek=guest?.recovery?(guest.recovery.returning?g.week+1:g.week+guest.recovery.left+1):null;
  return {guest,block,returnWeek};
}
export function recoveryFee(g:Game,weeks:1|2){
  return weeks*(hasMastery(g,"recupero")?BALANCE.welfare.recoveryMasteryCost:BALANCE.welfare.recoveryCost);
}
export function recoveryQuote(g:Game,room:Room,s:Staff,weeks:1|2=1){
  const {guest,block}=wellnessService(g,room);
  const cost=recoveryFee(g,weeks);
  const mastered=hasMastery(g,"recupero");
  const energyTarget=weeks===2?BALANCE.welfare.recoveryLongEnergy:Math.min(100,Math.round(energyOf(s)+BALANCE.welfare.recoveryShortEnergy));
  const moraleGain=weeks===2?(mastered?BALANCE.welfare.recoveryLongMasteryMorale:BALANCE.welfare.recoveryLongMorale):(mastered?BALANCE.welfare.recoveryShortMasteryMorale:BALANCE.welfare.recoveryShortMorale);
  const home=g.rooms.find(r=>r.id===s.roomId);
  const uncovered=!!home&&staffIn(g,home.id,s.role).filter(w=>w.id!==s.id&&!w.course&&!w.recovery).length===0;
  const eligible=s.role==="operator"||s.role==="qa";
  const reason=!hasTech(g,"recupero")?"Ricerca Recupero programmato.":
    !g.stats.batches?"Consegna il primo lotto.":
    !eligible?"Solo per operatori e analisti QC.":
    s.booking||s.shift?"Operatore impegnato nel piano turni.":
    s.course?"Persona già in formazione.":
    s.recovery?"Persona già in recupero.":
    guest?"Centro benessere già occupato.":
    block||
    (energyOf(s)>=85&&moraleOf(s)>=80?"Energia e morale già elevati.":
    home&&!roomOnline(g,home)?"Collega prima il reparto di partenza.":
    g.cash<cost?"Cassa insufficiente.":null);
  return {cost,weeks,energyTarget,moraleGain,home,uncovered,reason};
}
export function bookRecovery(g:Game,roomId:string,staffId:string,weeks:1|2=1):Game|string{
  if(weeks!==1&&weeks!==2)return "Durata non valida.";
  const room=g.rooms.find(r=>r.id===roomId&&r.type==="wellness"),person=g.staff.find(s=>s.id===staffId);
  if(!room||!person)return "Seleziona Centro benessere e dipendente.";
  const q=recoveryQuote(g,room,person,weeks);
  if(q.reason)return q.reason;
  const next=structuredClone(g),s=next.staff.find(m=>m.id===staffId)!;
  s.recovery={home:s.roomId,paid:q.cost,total:weeks,left:weeks,startedWeek:next.week};
  s.roomId=roomId;
  refreshStaffMotion(next);
  if(next.staffMotion?.[staffId]?.state==="blocked")return "Libera il percorso verso il Centro benessere.";
  postCash(next,"staff",-q.cost);
  pushLog(next,s.name+" prenotato al Centro benessere ("+weeks+(weeks===1?" sett.":" sett.")+") · "+euro(q.cost)+".","info");
  return next;
}
export function cancelRecovery(g:Game,staffId:string):Game|string{
  const next=structuredClone(g),s=next.staff.find(m=>m.id===staffId);
  if(!s?.recovery||s.recovery.left<=0||s.recovery.returning)return "Nessuna seduta da annullare.";
  s.recovery.returning=true;
  pushLog(next,s.name+" interrompe il recupero senza rimborso.","info");
  prepareRecoveryReturns(next);
  refreshStaffMotion(next);
  return next;
}
export function recoveryStatus(g:Game,s:Staff){
  const rec=s.recovery,room=g.rooms.find(r=>r.id===s.roomId);
  if(!rec||!room)return "";
  if(g.staffMotion?.[s.id]?.state==="blocked")return "Percorso interrotto. Ripristina il collegamento.";
  if(rec.returning)return "Rientro al reparto dal Centro benessere.";
  if(rec.left<=0)return "Recupero completato. Rientro la prossima settimana.";
  const {block,returnWeek}=wellnessService(g,room);
  if(block)return "Seduta sospesa. "+block;
  return g.staffMotion?.[s.id]?.state==="walking"?"In cammino verso il Centro benessere.":"In recupero · rientro previsto sett. "+returnWeek+".";
}
function prepareRecoveryReturns(g:Game){
  for(const s of g.staff){
    const rec=s.recovery;
    if(!rec||(!rec.returning&&rec.left>0))continue;
    const home=g.rooms.find(r=>r.id===rec.home&&roomDef(r.type).role===s.role);
    if(!home||staffIn(g,home.id).length>=slotsFor(home)){
      delete s.recovery;
      s.roomId=null;
      pushLog(g,s.name+" torna disponibile in direzione.","info");
    }else rec.returning=true;
  }
}
function finishRecoveryReturns(g:Game){
  for(const s of g.staff){
    if(s.recovery?.returning&&g.staffMotion?.[s.id]?.state==="arrived"){
      const home=g.rooms.find(r=>r.id===s.recovery?.home);
      s.roomId=home&&staffIn(g,home.id).length<slotsFor(home)?home.id:null;
      delete s.recovery;
      pushLog(g,s.name+(s.roomId?" è rientrato dal Centro benessere.":" torna disponibile in direzione."),"good");
    }
  }
}
function runRecoverySessions(g:Game){
  const mastered=hasMastery(g,"recupero");
  for(const s of g.staff){
    const rec=s.recovery;
    if(!rec||rec.returning||rec.left<=0||staffWorkFraction(g,s.id)<0.5)continue;
    const room=g.rooms.find(r=>r.id===s.roomId&&r.type==="wellness");
    if(!room||wellnessService(g,room).block)continue;
    rec.left=Math.max(0,rec.left-1);
    const beforeE=energyOf(s),beforeM=moraleOf(s);
    if(rec.total>=2&&rec.left===1){
      const midMorale=Math.round((mastered?BALANCE.welfare.recoveryLongMasteryMorale:BALANCE.welfare.recoveryLongMorale)*0.5);
      s.energy=clamp(Math.round(beforeE+(BALANCE.welfare.recoveryLongEnergy-beforeE)*0.5),0,100);
      s.morale=clamp(beforeM+midMorale,0,100);
      pushLog(g,s.name+" · prima settimana di recupero completata.","info");
      continue;
    }
    const targetEnergy=rec.total>=2?BALANCE.welfare.recoveryLongEnergy:Math.min(100,beforeE+BALANCE.welfare.recoveryShortEnergy);
    const moraleAdd=rec.total>=2
      ?Math.round((mastered?BALANCE.welfare.recoveryLongMasteryMorale:BALANCE.welfare.recoveryLongMorale)*0.5)
      :(mastered?BALANCE.welfare.recoveryShortMasteryMorale:BALANCE.welfare.recoveryShortMorale);
    s.energy=clamp(Math.round(targetEnergy),0,100);
    s.morale=clamp(beforeM+moraleAdd,0,100);
    s.resting=false;
    g.recoverySessions=(g.recoverySessions??0)+1;
    const loggedMorale=rec.total>=2?(mastered?BALANCE.welfare.recoveryLongMasteryMorale:BALANCE.welfare.recoveryLongMorale):moraleAdd;
    room.recoveryLog=[{week:g.week,staffName:s.name,weeks:rec.total,energyGain:Math.max(0,Math.round(s.energy-beforeE)),moraleGain:loggedMorale},...(room.recoveryLog??[])].slice(0,3);
    pushLog(g,s.name+" completa il recupero programmato.","good");
    addFloating("Recupero OK","gold",room.c,room.r);
  }
}

/** Number identical rooms in campus order, before filtering by vacancies or role.
 * The label can change after demolition. Navigation always uses the room id. */
export function campusRoomName(g: Game, room: Room) {
  const siblings = g.rooms.filter(other => other.type === room.type);
  const index = siblings.findIndex(other => other.id === room.id);
  const base = roomDef(room.type).name;
  return siblings.length > 1 && index >= 0 ? base + " " + (index + 1) : base;
}
export function staffAssignBlock(g: Game, member: Staff): { kind: "booking" | "course" | "recovery"; reason: string; roomId?: string; roomName?: string } | null {
  if (member.booking) {
    const room = g.rooms.find((r) => r.id === member.booking);
    const roomName = room ? campusRoomName(g, room) : "Locale pilota";
    return { kind: "booking", reason: "Prenotato sul Tabellone turni (" + roomName + ") per la sett. " + (g.week + 1) + ".", roomId: room?.id, roomName: room ? roomName : undefined };
  }
  if (member.course) {
    const room = g.rooms.find((r) => r.id === member.roomId);
    const roomName = room ? campusRoomName(g, room) : undefined;
    return { kind: "course", reason: "In aula di formazione fino al rientro o ritiro.", roomId: room?.id, roomName };
  }
  if (member.recovery) {
    const room = g.rooms.find((r) => r.id === member.roomId);
    const roomName = room ? campusRoomName(g, room) : undefined;
    return { kind: "recovery", reason: "In recupero al Centro benessere fino al rientro o annullamento.", roomId: room?.id, roomName };
  }
  return null;
}
export function seatsFor(g: Game, member: Staff) {
  const blocked = !!staffAssignBlock(g, member);
  const rooms = g.rooms.filter((room) => roomDef(room.type).role === member.role);
  return rooms.map((room) => {
    const name = campusRoomName(g, room);
    const {used,capacity:cap,reserved,assignableVacant}=roomStaffCapacity(g,room);
    const here = member.roomId === room.id;
    return { id: room.id, name, open: here || (!blocked && assignableVacant>0), here, used:used+reserved, cap, reserved };
  });
}
export function dutyOf(g: Game, member: Staff) {
  if(member.booking){
    const booked=g.rooms.find(r=>r.id===member.booking);
    return "Prenotazione · "+(booked?campusRoomName(g,booked):"Locale pilota")+", settimana "+(g.week+1)+".";
  }
  if(member.shift){
    const shifted=g.rooms.find(r=>r.id===member.shift?.room);
    return "In turno in "+(shifted?campusRoomName(g,shifted):"Locale pilota")+". Rientro al prossimo cambio.";
  }
  if(member.course)return courseStatus(g,member);
  if(member.recovery)return recoveryStatus(g,member);
  if (!member.roomId) {
    const trip=g.staffMotion?.[member.id];
    const visitId=trip?.state==="idle"?g.tiles[trip.cell.r]?.[trip.cell.c]?.roomId:undefined;
    const visit=visitId&&g.rooms.find(r=>r.id===visitId&&["lounge","arcade","cafe","canteen"].includes(r.type));
    if(visit)return "Disponibile · "+campusRoomName(g,visit)+". Puoi assegnare un incarico.";
    const bench: Record<Role, string> = {
      operator: "In panchina. Senza un operatore la linea non parte.",
      scientist: "In panchina. Genera poca conoscenza, il laboratorio è fermo.",
      qa: "In panchina. Il QC non alza la qualità.",
      commercial: "In panchina. I contratti non prendono il premio.",
      clinical: "In panchina. Le fasi cliniche non avanzano.",
      regulatory: "In panchina. Il dossier non si scrive.",
    };
    return bench[member.role];
  }
  const room = g.rooms.find((item) => item.id === member.roomId);
  if (!room) return "In panchina.";
  const name = campusRoomName(g, room);
  if(!roomOnline(g,room))return "Collega il reparto alla Direzione con un corridoio.";
  if(room.halt>0)return "Reparto in pausa. Riparte tra "+(room.halt===1?"1 settimana.":room.halt+" settimane.");
  const motion=g.staffMotion?.[member.id];
  if(motion?.access?.phase==="queue")return "In coda allo spogliatoio. Entrerà al prossimo posto libero.";
  if(motion?.access?.phase==="approach")return "Verso lo spogliatoio prima di entrare in "+name+".";
  if(room.controlledAccess&&!changingStation(g))return "Ripristina gli armadietti e il collegamento dello spogliatoio.";
  if(motion?.state==="walking")return "In cammino verso "+name+". Lavorerà dopo l’arrivo.";
  if(motion?.state==="blocked")return "Percorso interrotto. Collega la stanza e libera il passaggio.";
  if(room.fault)return "Linea ferma per guasto. Puoi aspettare la riparazione gratuita.";
  const rest=g.productionReport?.week===g.week?g.productionReport.staffRestTime?.[member.id]??0:0;
  const visit=g.productionReport?.week===g.week?g.productionReport.staffLoungeVisits?.[member.id]:undefined;
  if(room.type==="hr")return room.vacancy?"Selezione · "+ROLE_LABEL[room.vacancy]:"Ufficio personale · colloqui";
  if(room.type==="cafe")return "Caffetteria · servizio rapido";
  if(room.type==="automation")return automationStatus(g).status;
  if(room.type==="energycenter")return "Rete campus · "+networkStatus(g).status;
  if(room.type==="workshop")return room.serviceLog?.week===g.week&&room.serviceLog.worker===member.id?"Intervento completato · "+[room.serviceLog.target,room.serviceLog.secondTarget].filter(Boolean).join(" e "):"Tecnico in Officina · "+workshopPlan(g,room).status;
  if(visit?.reading)return `Lettura · ${visit.reading} · ${Math.round(rest*100)}% del turno. Recupero lordo ${Math.round(visit.recovery*rest)} energia e +${visit.readingBonus} morale (massimo 100).`;
  if(visit)return `Ultima settimana: pausa in ${visit.quick?"caffetteria":g.rooms.find(r=>r.id===visit.roomId)?.type==="canteen"?"mensa":"sala relax"}. Recupero ${Math.round(visit.recovery*rest)} energia prima degli altri effetti.`;
  if(rest>0)return `Ultima settimana: pausa di recupero (${Math.round(rest*100)}% del tempo). ${member.resting?"Sta recuperando energia.":"Pronto a riprendere."}`;
  const actual=g.productionReport?.week===g.week?g.productionReport.work?.filter(w=>w.roomId===room.id&&(w.staffId===member.id||w.supportIds.includes(member.id))):undefined;
  if(actual?.length){
    const kinds=new Set(actual.map(w=>w.phase));
    const last=kinds.has("rilascio")?"controllo dei lotti":kinds.has("filtro")?"produzione e filtrazione":"produzione";
    return `Ultima settimana: ha lavorato al ${last}. ${name}.`;
  }
  if(room.type==="verification")return verificationStatus(g).block??"Pronto per il prossimo lotto specialistico.";
  if(member.role==="qa"&&room.type==="qc"&&g.productionReport?.work){
    if(qcRoomCapacity(g,room)<=0)return "Fermo: serve uno strumento acceso e disponibile.";
    return g.jobs.some(j=>j.status==="active"&&j.step==="rilascio")?"In attesa del prossimo controllo.":"Pronto: nessun lotto da controllare.";
  }
  if (member.role === "operator") {
    const only = staffIn(g, room.id, "operator").length === 1;
    const job = g.jobs.find((item) => item.roomId === room.id && item.status === "active");
    if (only && job) return `Tiene ${name}. Se esce, il lotto di ${job.client} si ferma.`;
    return `Tiene ${name}. L'abilità muove i lotti: al 3 è normale, al 6 è più svelta.`;
  }
  if(member.role==="scientist"){
    if(room.type==="proto")return "Confronta i prototipi quando avvii una prova.";
    if(g.marketStudy?.roomId===room.id)return marketStudyStatus(g).block??"Confronta tre prezzi nello Studio.";
    if(room.type==="devstudio")return "Studia a chi vendere il prodotto quando avvii una valutazione.";
    return "Lavora in "+name+". Con più esperienza fa avanzare prima i progetti.";
  }
  if (member.role === "qa") return room.type === "qc" || room.type === "stability" ? `In ${name}. L’analista più esperto aiuta a mantenere alta la qualità.` : `È in ${name}.`;
  if(member.role==="commercial"&&room.type==="meeting")return "In Sala incontri. Puoi negoziare un accordo con un cliente.";
  if(member.role==="commercial")return hasGear(g,"sala")?"In Direzione. L’abilità migliora le offerte future.":"In Direzione. Manca la Sala contratti.";
  if (member.role === "clinical") return `In ${name}. L'abilità accorcia la fase.`;
  return `In ${name}. Aiuta il dossier e la lettura dell'autorità.`;
}
export function peopleWaiting(g: Game) {
  const seatOpen = (role: Role) => g.rooms.some((room) => roomDef(room.type).role === role && roomStaffCapacity(g,room).assignableVacant>0);
  if (g.staff.some((member) => !member.roomId && !staffAssignBlock(g,member) && seatOpen(member.role))) return true;
  if (g.staff.length >= headroom(g)) return false;
  return g.candidates.some((member) => g.rooms.some((room) => {
    if (room.type === "hq" && !hasGear(g, "sala")) return false;
    return roomDef(room.type).role === member.role && staffIn(g, room.id, member.role).length === 0 && roomStaffCapacity(g,room).assignableVacant>0;
  }));
}

export type ReceiptSlot={key:MatKey;units:number;due:number;cost:number;discount:number;winterCost?:number};
export function receiptBlock(g:Game,room:Room){
  if(room.type!=="warehouse"||!hasTech(g,"ricevimento"))return "Sblocca Ricevimento in Magazzino.";
  for(const key of ["accettazione","pianificatore"]){
    if(!room.slots.some((s,i)=>s.item?.defId===key&&gearOn(g,room.id,i)))return "Attiva "+gearDef(key).name+" in questo magazzino.";
  }
  return null;
}
export function receiptQuote(g:Game,id:string,key:MatKey,units:number,delay:1|2):ReceiptSlot|string{
  const room=g.rooms.find(r=>r.id===id);
  if(!room||!["api","solvent","eccipient"].includes(key)||![1,2].includes(delay)||
     !Number.isSafeInteger(units)||units<1||units>8)return "Scegli materiale, quantità e settimana.";
  const blocked=receiptBlock(g,room);
  if(blocked)return blocked;
  if(room.inbound)return "Hai già una prenotazione in questo magazzino.";
  const due=g.week+delay;
  if(g.rooms.some(r=>r.inbound?.due===due))return "Finestra occupata.";
  const pending=g.rooms.reduce((n,r)=>n+(r.inbound?.key===key?r.inbound.units:0),0);
  if(have(g,key)+pending+units>capOf(g,key))return "Spazio insufficiente per gli arrivi previsti.";
  const discount=(delay===1?8:15)+(hasMastery(g,"ricevimento")?4:0);
  const cost=Math.round(matPrice(g,key)*units*(100-discount)/100);
  const extra=key==="api"?cost-Math.round(baseMaterialPrice(g,false)*units*(100-discount)/100):0;
  return {key,units,due,cost,discount,...(extra>0?{winterCost:extra}:{})};
}
export function bookReceipt(g:Game,id:string,key:MatKey,units:number,delay:1|2):Game|string{
  const slot=receiptQuote(g,id,key,units,delay);
  if(typeof slot==="string")return slot;
  const next=structuredClone(g);
  next.rooms.find(r=>r.id===id)!.inbound=slot;
  pushLog(next,"Scarico prenotato · "+units+" "+MAT_LABEL[key]+" · sett. "+slot.due+" · "+euro(slot.cost),"info");
  return next;
}
export function cancelReceipt(g:Game,id:string){
  const next=structuredClone(g),room=next.rooms.find(r=>r.id===id);
  if(!room?.inbound)return g;
  delete room.inbound;
  pushLog(next,"Finestra di scarico liberata senza spese.","info");
  return next;
}
function receiveOrders(g:Game){
  for(const room of g.rooms){
    const slot=room.inbound;
    if(!slot||slot.due>g.week)continue;
    delete room.inbound;
    const {key,units,cost}=slot;
    const issue=receiptBlock(g,room)??(have(g,key)+units>capOf(g,key)?"Spazio insufficiente.":g.cash<cost?"Cassa insufficiente.":null);
    room.receipt={...slot,week:g.week,issue};
    if(issue){
      pushLog(g,"Scarico "+MAT_LABEL[key]+" saltato senza spese. "+issue,"bad");
      continue;
    }
    postCash(g,"materials",-cost);
    if(key==="api"&&slot.winterCost&&slot.winterCost<=cost)countPurchase(g,units,slot.winterCost);
    add(g,key,units);
    g.receivedOrder=true;
    pushLog(g,"Scarico completato · +"+units+" "+MAT_LABEL[key]+" · "+euro(cost),"good");
  }
}

export function orderMat(g: Game, key: MatKey | "vials", units: number) {
  if (!Number.isSafeInteger(units) || units <= 0) return g;
  const next = structuredClone(g) as Game;
  const have = key === "api" ? next.api : key === "solvent" ? next.solvent : key === "eccipient" ? next.eccipient : next.vials;
  const room = capOf(next, key) - have;
  const n = Math.max(0, Math.min(units, room));
  const cost = n * matPrice(next, key);
  if (n <= 0 || next.cash < cost) return g;
  postCash(next, "materials", -(cost));
  if (key === "api") {
    countPurchase(next,n,winterExtra(next,n));
    next.api += n;
  }
  else if (key === "solvent") next.solvent += n;
  else if (key === "eccipient") next.eccipient += n;
  else next.vials += n;
  return next;
}
export function setAutoBuy(g: Game, on: boolean) {
  const next = structuredClone(g) as Game;
  next.autoBuy = on;
  return next;
}
export function audit(g: Game) {
  if (!releaseReady(g)) return "Attiva il laboratorio di controllo qualità e assegna un analista.";
  if (g.lastAuditWeek!==undefined && g.week-g.lastAuditWeek<BALANCE.quality.auditCooldownWeeks) return "Puoi ripetere la verifica ogni 12 settimane.";
  if (g.cash < 40_000) return "Cassa insufficiente.";
  const next = structuredClone(g) as Game;
  postCash(next, "event", -(40_000));
  next.lastAuditWeek=next.week;
  next.quality = clamp(next.quality + BALANCE.quality.auditGain, 0, 100);
  pushLog(next, "Verifica completata. La qualità sale.", "good");
  return next;
}

export function canControlAccess(g:Game,room:Room){
  return g.layoutVersion===2&&(room.type==="plant"||room.type==="sterile");
}
export function changingStation(g:Game){
  const room=g.rooms.find(r=>r.type==="gown");
  if(!room)return undefined;
  const on=(id:string)=>room.slots.some((slot,i)=>slot.item?.defId===id&&gearOn(g,room.id,i));
  const limits=BALANCE.production.controlledAccess;
  return on("armadietti")?{room,capacity:on("badge")?limits.monitoredEntries:limits.weeklyEntries}:undefined;
}
function refreshStaffMotion(g:Game,advance=false){
  planStaffMotion(g,advance,g.rooms.some(r=>r.controlledAccess)?changingStation(g):undefined);
}
export function accessPlan(g:Game,room:Room){
  const station=changingStation(g);
  const path=station?doorRoute(campusNavigation(g),station.room.id,room.id):[];
  let block="";
  if(!canControlAccess(g,room))block="Accesso controllato non disponibile in questa stanza.";
  else if(!roomOnline(g,room)||room.halt>0)block="Rimetti in servizio il reparto e collegalo alla direzione.";
  else if(!station)block="Collega uno spogliatoio e installa gli armadietti.";
  else if(!path.length)block="Collega le due porte con un corridoio.";
  else if(!room.controlledAccess&&g.jobs.some(j=>j.roomId===room.id&&j.status==="active"))block="Attendi la fine del contratto in corso.";
  return {station,block,steps:path.length?path.length+1:0};
}
export function setControlledAccess(g:Game,roomId:string,enabled:boolean):Game|string{
  const room=g.rooms.find(r=>r.id===roomId);
  if(!room||!canControlAccess(g,room))return "Accesso controllato non disponibile.";
  if(!!room.controlledAccess===enabled)return g;
  if(enabled){
    const {block}=accessPlan(g,room);
    if(block)return block;
  }
  const next=structuredClone(g),target=next.rooms.find(r=>r.id===roomId)!;
  if(enabled)target.controlledAccess=true;
  else delete target.controlledAccess;
  refreshStaffMotion(next);
  return next;
}

export function gownOk(g: Game) {
  return itemOn(g,"armadietti");
}

// Conditions are shared by the staff card, forecasts and simulation. Identical
// perks apply once per affected line, laboratory, phase or company.
export function veteranStatus(g: Game, s: Staff) {
  const perk = veteranPerk(s);
  if (!perk) return null;
  const room = g.rooms.find(r => r.id === s.roomId);
  function ready(r:Room) {
    if (s.course || s.recovery || s.leave || r.halt > 0 || r.fault || !roomOnline(g,r)) return false;
    if (["scientist","clinical","regulatory"].includes(s.role) && !researchAvailable(g,s,"now")) return false;
    const on = (id:string) => operationalLevel(g,id,r.id) > 0;
    switch(s.role) {
      case "operator": return (r.type==="pilot" && on("reattore"))
        || (r.type==="plant" && on("reattore-gmp") && gownOk(g))
        || (r.type==="sterile" && on("bioreattore") && gownOk(g) && itemOn(g,"pw"));
      case "qa": return qcServiceBudget(g,r).capacity>0;
      case "scientist": return r.type==="discovery" && on("banco");
      case "clinical": return (r.type==="phase1" && on("pharmacy") && on("letti"))
        || (r.type==="phase23" && on("unitdose"));
      case "regulatory": return r.type==="regulatory" && on("dossier");
      case "commercial": return r.type==="hq" && on("sala");
    }
  }
  return { ...perk, active: !!room && ready(room) };
}
function hasVeteran(g:Game, id:VeteranId, team:Staff[]=g.staff){
  return team.some(s=>s.veteran?.id===id && veteranStatus(g,s)?.active);
}
function crewSpeed(g:Game,ops:Staff[],skill:number){
  const standard=BALANCE.production.crewBase+BALANCE.production.crewSkill*skill;
  return standard*(ops.some(s=>s.trait==="svelto")?BALANCE.production.fastTrait:1)
    *(hasVeteran(g,"op_turbo",ops)?1.02:1);
}

function crewMul(g: Game, room: Room) {
  const ops = staffIn(g, room.id, "operator");
  if (!ops.length) return 1;
  const skill = ops.reduce((sum, member) => sum + member.skill, 0) / ops.length;
  const mul = crewSpeed(g,ops,skill);
  return mul*ops.reduce((n,s)=>n+operatorFactor(g,s,room),0)/ops.length;
}
function lineOf(g: Game, room: Room) {
  if (!roomOnline(g, room) || room.halt > 0) return null;
  if (staffIn(g, room.id, "operator").length === 0) return null;
  const on = (id: string) => room.slots.some((slot, index) => slot.item?.defId === id && gearOn(g, room.id, index));
  const lv = (id: string) => room.slots.find((s) => s.item?.defId === id)?.item?.level ?? 0;
  if (room.type === "pilot" && on("reattore")) {
    const m = lv("reattore");
    let vel = baseLineSpeed("pilot", m, room.level);
    if (on("filtro-pilota")) vel *= 1.08;
    if (hasMastery(g, "reattore50")) vel *= 1.06;
    vel *= crewMul(g, room);
    return { room, kind: "pilot" as const, vel, m };
  }
  if (room.type === "plant" && on("reattore-gmp")) {
    if (!gownOk(g)) return null;
    const m = lv("reattore-gmp");
    let vel = baseLineSpeed("plant", m, room.level);
    if (on("filtro")) vel *= 1.12;
    if (on("riempimento")) vel *= 1.15;
    if (hasTech(g, "continuo")) vel += hasMastery(g, "continuo") ? 0.36 : 0.25;
    if (hasMastery(g, "classeC")) vel *= 1.05;
    vel *= crewMul(g, room);
    return { room, kind: "plant" as const, vel, m, fill: on("riempimento") };
  }
  if (room.type === "sterile" && on("bioreattore")) {
    if (!gownOk(g) || !itemOn(g, "pw")) return null;
    const m = lv("bioreattore");
    let vel = baseLineSpeed("sterile", m, room.level);
    vel *= on("isolatore") ? 1 : 0.5;
    if (itemOn(g, "wfi")) vel *= 1.1;
    if (hasMastery(g, "acque") && itemOn(g, "wfi")) vel *= 1.05;
    vel *= crewMul(g, room);
    return { room, kind: "sterile" as const, vel, m };
  }
  return null;
}

function clientBook(): Client[] {
  return BOOK.map((b) => ({ id: b.id, name: b.name, trust: b.trust, taste: b.taste, note: b.note, last: 0 }));
}
function spanWeeks(shape: Shape, batches: number, rush: boolean) {
  const base = shape === "urgenza" ? batches * 2 + 2 : shape === "trasferimento" ? batches * 4 + 3 : shape === "fornitura" ? batches * 3 + 4 : batches * 3 + 3;
  return Math.max(batches + 1, base - (rush ? 2 : 0));
}
function priced(base: number, clauses: Clauses) {
  let m = 1;
  if (clauses.rush) m *= 1.14;
  if (clauses.tight) m *= 1.1;
  if (clauses.penalty) m *= 1.08;
  return Math.round(base * m);
}
const ROUTES = ["sale sodica", "estere metilico", "intermedio clorurato", "base libera", "sale mesilato", "forma idrata", "nanosuspensione", "frammento anticorpale", "proteina fusa", "peptide corto"];

function ensureProcess(g: Game, clientId: string, clientName: string, tier: Tier) {
  g.processes ??= [];
  const open = g.processes.find((item) => item.clientId === clientId && item.tier === tier && !item.house);
  if (open) return open;
  const n = g.processes.filter((item) => item.clientId === clientId).length;
  const salt = clientName.charCodeAt(0) + clientId.charCodeAt(0) * 3 + n * 4 + tier.length;
  const route = ROUTES[salt % ROUTES.length]!;
  const created: Process = { id: nid(g, "k"), clientId, name: `${clientName} · ${route}`, tier, known: 0, runs: 0, scrap: 0, house: false };
  g.processes.push(created);
  return created;
}
function learnProcess(g: Game, job: Job, clean: boolean) {
  const proc = g.processes.find((item) => item.id === job.processId);
  if (!proc || proc.house) return;
  if (clean) {
    proc.runs += 1;
    proc.known = clamp(proc.known + 8, 0, 100);
  } else {
    proc.scrap += 1;
    proc.known = clamp(proc.known + 3, 0, 100);
  }
  if (proc.known >= 50 && proc.known - (clean ? 8 : 3) < 50) pushLog(g, `${proc.name} è maturo. Puoi portarlo in casa.`, "good");
}
function patchOffer(g: Game, o: Offer) {
  o.shape ??= o.tier === "pilota" ? "campione" : "fornitura";
  o.clauses ??= { rush: false, tight: false, penalty: false };
  o.basePay ??= o.pay;
  o.baseQuality ??= o.quality;
  o.dueWeeks ??= spanWeeks(o.shape, o.batches, o.clauses.rush);
  o.science ??= 0;
  if(o.intro || !validDeal(o.clientId,o.clientDeal))delete o.clientDeal;
  o.blurb ??= BLURB[o.shape];
  o.clientId ??= BOOK.find((b) => b.name === o.client)?.id ?? "lumen";
  if(!o.contractKind){
    o.quality ??= o.baseQuality+(o.clauses.tight?8:0);
    o.pay ??= priced(o.basePay,o.clauses);
  }
  g.processes ??= [];
  if (!o.processId) o.processId = ensureProcess(g, o.clientId, o.client, o.tier).id;
}
function patchJob(g: Game, j: Job) {
  patchOffer(g, j);
  if (j.ownProductId || j.promise !== promiseFor(j)) delete j.promise;
  j.due ??= g.week + j.dueWeeks;
  j.scrap ??= 0;
  j.prefer ??= null;
  j.lateHit ??= false;
  j.penalScrap ??= false;
  j.progress ??= 0;
  j.done ??= 0;
  j.step ??= "reazione";
  // Old saves already consumed materials when entering filtration.
  j.materialsReserved ??= j.step !== "reazione";
}
function patchPerson(s: Staff, hired: boolean, week: number) {
  s.trait ??= traitFor(s.role, s.name.length * 3 + s.skill);
  s.xp ??= 0;
  const perk = veteranPerk(s);
  if (perk) s.veteran = { ...perk };
  normalizeNeeds(s);
  if (hired) s.leave = 0;
  else s.leave ??= week + 5;
}
function heal(g: Game) {
  g.pendingCash ??= [];
  g.pendingBatchRevenue ??= 0;
  g.receivables ??= [];
  g.distress ??= {negativeWeeks:0,bankrupt:false};
  g.rngState ??= seedFromString(`${g.name}:${g.focus}:${g.week}:${g.seq}`);
  g.mastered ??= [];
  g.mastered = g.mastered.filter((id) => g.tech.includes(id));
  g.staff ??= [];
  g.candidates ??= [];
  for (const member of g.staff) patchPerson(member, true, g.week);
  for (const member of g.candidates) patchPerson(member, false, g.week);
  if (!Array.isArray(g.clients) || g.clients.length === 0) g.clients = clientBook();
  else for (const seed of clientBook()) if (!g.clients.some((c) => c.id === seed.id)) g.clients.push(seed);
  g.processes ??= [];
  g.introState ??= "legacy";
  for (const offer of g.offers) patchOffer(g, offer);
  for (const job of g.jobs) patchJob(g, job);
  g.pipeline ??= [];
  g.lesson ??= 0;
  g.guideHidden ??= false;
  g.researchPriority ??= "projects";
  if(g.preferredStudyId!==undefined&&!g.pipeline.some(p=>p.id===g.preferredStudyId&&usesDiscoveryLab(p)))delete g.preferredStudyId;
  if(!g.firstImprovement&&g.stats.batches>0){
    if(g.rooms.some(r=>r.slots.some(s=>s.item?.defId==="filtro-pilota")))g.firstImprovement="speed";
    else if(g.rooms.some(r=>r.slots.some(s=>s.item?.defId==="bilancia"&&s.item.level>=2)))g.firstImprovement="quality";
    else if(g.stats.batches>3)g.firstImprovement="legacy";
  }
  for (const program of g.pipeline) {
    program.modality ??= "chimica";
    program.heat ??= 0;
    program.rivalId ??= null;
  }
  g.rivals ??= [];
  clearRetiredCompetition(g);
  g.ledger ??= [];
  g.finance ??= initialFinanceState();
  g.achievements ??= [];
  g.eventHistory ??= [];
  g.stats.highestValuation ??= g.valuation ?? 3_500_000;
  g.valuation ??= 3_500_000;
}
export function sellerOn(g: Game) {
  return operationalLevel(g,"sala")>0;
}
export function sellerCut(g: Game, newOffer = true) {
  if (!sellerOn(g)) return 1;
  const sellers = g.staff.filter((s) => s.role === "commercial" && g.rooms.find((r) => r.id === s.roomId)?.type === "hq");
  const skill = Math.max(...sellers.map((s) => s.skill));
  let bonus = 0.05 + 0.01 * skill;
  if (hasMastery(g, "commerciale")) bonus += 0.03;
  if (sellers.some((s) => s.trait === "negoziatore")) bonus += 0.02;
  if (newOffer && hasVeteran(g,"com_closer")) bonus += 0.04;
  return 1 + bonus;
}
export function deskCap(g: Game) {
  const publicLimit=!sellerOn(g)?3:hasVeteran(g,"com_network")?5:4;
  return publicLimit+Number(g.offers.some(o=>o.story&&o.expires>=g.week));
}
function fitsTier(tier: Tier, kind: "pilot" | "plant" | "sterile", m: number) {
  if (tier === "sterile") return kind === "sterile";
  if (tier === "premium") return kind === "plant" && m >= 2;
  if (tier === "standard") return (kind === "pilot" && m >= 2) || kind === "plant";
  return kind === "pilot" || kind === "plant";
}
function trustMul(trust: number) {
  return 0.94 + trust / 500;
}
export function deskMood(g: Game) {
  const rival = leadingRival(g)?.share ?? 20;
  const rep = 0.92 + g.reputation / 550;
  const press = 1 - clamp((rival - 24) / 450, 0, 0.07);
  const qual = g.quality >= 62 ? 1.04 : g.quality < 34 ? 0.93 : 1;
  return clamp(rep * press * qual, 0.86, 1.12);
}
export function siteRead(g: Game) {
  const pay = Math.round((deskMood(g) - 1) * 100);
  const money = Math.abs(pay) < 2 ? "le buste pagano il prezzo pieno" : pay > 0 ? `le buste pagano il ${pay}% in più` : `le buste pagano il ${-pay}% in meno`;
  const qa = g.staff.some((member) => member.role === "qa" && g.rooms.find((room) => room.id === member.roomId)?.type === "qc");
  const watch = qa ? "Il QC tiene la qualità." : "Senza un analista in QC la qualità scende, e le buste peggiorano.";
  const pressure = activeRivals(g).some((r) => r.share > 8) ? " e può togliere quota a un rivale" : "";
  return `Oggi ${money}. Un lotto pulito genera conoscenza${pressure}. ${watch}`;
}
function nudgeRival(g: Game, delta: number) {
  const rivals = activeRivals(g);
  if (!rivals.length) return false;
  const rival = rivals[Math.floor(roll(g.week * 5 + g.seq) * rivals.length)]!;
  const before = rival.share;
  rival.share = delta > 0 ? Math.max(before, Math.min(before + delta, 46))
    : Math.min(before, Math.max(before + delta, 8));
  return rival.share !== before;
}
export function setCampusPriority(g: Game, kind: CampusChoice): Game|string {
  const reason=priorityGate(g,kind);
  if(reason)return reason;
  const next=structuredClone(g);
  const fee=kind==="normal"?0:BALANCE.campusPriority.fee;
  if(fee)postCash(next,"staff",-fee);
  next.campusPriority={kind,since:g.week,prep:g.campusPriority?.prep??0};
  pushLog(next,fee ? priorityNames[kind]+" · "+euro(fee)+" di personale. Puoi cambiare da S"+(g.week+BALANCE.campusPriority.weeks)+"." : "La squadra torna a lavorare senza priorità.", "info");
  return next;
}
export function contractKind(offer:Offer):ContractKind{
  return offer.contractKind??(offer.clauses?.rush?"rush":offer.clauses?.tight?"specialist":"routine");
}
/** New urgent orders risk only their quoted premium; old agreements retain their original 8%. */
export function latePenaltyFor(offer:Offer, g?:Pick<Game,"difficulty">){
  if(!offer.clauses.penalty)return 0;
  const base=Number.isSafeInteger(offer.latePenaltyAmount)&&offer.latePenaltyAmount!>=0
    ?Math.min(offer.pay,offer.latePenaltyAmount!)
    :Math.round(offer.pay*BALANCE.production.latePenalty);
  return g?Math.min(offer.pay,Math.round(base*difficultyProfile(g).penaltyMultiplier)):base;
}
function specialistReady(g:Game,tier:Tier){
  return g.stats.batches>0&&qcCapacity(g,{contractKind:"specialist",clauses:{rush:false,tight:true,penalty:false}})>0&&coverage(g)>=BALANCE.contracts.quality[tier]+BALANCE.contracts.specialistQuality-BALANCE.contracts.specialistEntryGap;
}
// Apply perks at quotation only. Signed prices and dates remain fixed, even
// when a machine is later removed. Negotiated partnership terms are separate.
export function offerTerms(g: Game, tier: Tier) {
  const scale = tier==="premium" && hasTech(g,"stabilita");
  const extraWeeks = scale ? (hasMastery(g,"stabilita")?3:2) : 0;
  const packagingPercent = tier==="standard" || tier==="premium"
    ? 2*operationalLevel(g,"blister") + (operationalLevel(g,"astuccio")?2:0)
    : 0;
  return {extraWeeks,packagingPercent};
}
function pushOffer(g: Game, fixed?: { client: Client; tier: Tier; shape: Shape; payMul?: number; channel:"renewal"|"return"|"recovery"|"invitation"; story?:Invitation }, forced?:{kind:ContractKind;tier?:Tier;intro?:boolean}) {
  const canStd = gearList(g, "reattore").some((h) => h.item.level >= 2) || hasGear(g, "reattore-gmp");
  const canPrem = hasGear(g, "climatica") || (itemLevel(g, "reattore-gmp") >= 2 && hasGear(g, "hplc"));
  const canBio = hasGear(g, "bioreattore");
  // Never consume the production RNG while comparing offers. Leave the
  // entire starting desk alone until the first lot has been delivered.
  const marketSalt=g.stats.batches>0 && g.marketSeed!==undefined
    ? seedFromString("offers:"+g.marketSeed)%1000003 : 0;
  const draw=(n:number)=>roll(n+marketSalt);
  const dice = draw(g.week * 13 + g.seq);
  let tier: Tier = forced?.tier??fixed?.tier??"pilota";
  if(!fixed&&!forced?.tier){
    if(canBio&&dice>0.74&&g.reputation>=50)tier="sterile";
    else if(canPrem&&dice>0.56&&g.reputation>=40)tier="premium";
    else if(canStd&&dice>0.34&&g.reputation>=36)tier="standard";
  }
  const b=BALANCE.contracts;
  let kind:ContractKind=forced?.kind??(fixed?"routine":g.stats.batches>0&&dice>0.7&&specialistReady(g,tier)?"specialist":g.stats.batches>0&&dice>0.42?"rush":"routine");
  const intro=forced?.intro===true;
  const pick=(level:Tier,work:ContractKind)=>selectClient(g,level,work,draw,()=>releaseReady(g)&&deskLines(g,level).some(l=>l.operational));
  let client=fixed?.client??pick(tier,kind);
  if(!client&&!fixed&&!forced?.tier&&tier!=="pilota"){
    // Never use a generalist for a sterile order, even when both specialists are busy.
    tier="pilota";
    kind="routine";
    client=pick(tier,kind);
  }
  if(!client||!compatibleClient(client.id,tier))return false;
  const channel:ClientChannel=fixed?.channel??"offer";
  const story=fixed?.story;
  const recovery=channel==="recovery";
  const clientDeal=intro||recovery||(story&&story!=="bridge")?undefined:clientDealFor(client,kind,channel);
  if(trialDeal(clientDeal)){
    if(fixed)return false;
    kind="routine";
  }
  const shape:Shape=kind==="rush"?"urgenza":fixed?.shape??(intro||tier==="pilota"?"campione":"fornitura");
  const count=intro||recovery?1:kind==="rush"?1+Number(dice>0.75):tier==="premium"||shape==="fornitura"?3:2;
  const deal=dealTerms(clientDeal,kind,count,channel);
  const batches=story==="expansion"?BALANCE.nara.volume:story==="return"?1:story==="bridge"?2:deal.batches;
  const reward=kind==="rush"?b.rushReward:kind==="specialist"?b.specialistReward:1;
  const terms=offerTerms(g,tier);
  const basePay=Math.round(batches*b.pay[tier]*trustMul(client.trust)*deskMood(g)*(fixed?.payMul??1)*deal.multiplier*sellerCut(g)*(1+terms.packagingPercent/100));
  const baseQuality=b.quality[tier];
  const clauses:Clauses={rush:kind==="rush",tight:kind==="specialist",penalty:kind==="rush"};
  const offer:Offer={
    id:nid(g,"o"),...(clientDeal?{clientDeal}:{}),...(recovery?{recoveryOrder:true}:{}),client:client.name,clientId:client.id,title:client.name,tier,shape,batches,basePay,
    contractKind:kind,intro,pay:Math.round(basePay*reward),...(kind==="rush"?{latePenaltyAmount:Math.round(basePay*reward)-basePay}:{}),api:tier==="pilota"?1:2,
    solvent:tier==="sterile"?0:1,eccipient:tier==="sterile"?0:1,vials:tier==="sterile"?2:0,
    baseQuality,quality:baseQuality+(kind==="specialist"?b.specialistQuality:0),
    expires:intro?Number.MAX_SAFE_INTEGER:g.week+(kind==="rush"?4:6),
    dueWeeks:intro?b.introMinWeeks:spanWeeks(shape,batches,kind==="rush"),
    clauses,blurb:intro?"Prepara, controlla e consegna il primo lotto.":kind==="rush"?"Il premio è incluso nel compenso. Se sei in ritardo paghi una penale.":kind==="specialist"?"Un cliente cerca lotti particolarmente affidabili.":"Un ordine regolare per far lavorare il campus.",
    science:deal.science,processId:ensureProcess(g,client.id,client.name,tier).id,
  };
  if(story) {
    const premium=story==="expansion"?BALANCE.nara.fundingPremium:story==="bridge"?BALANCE.nara.bridgePremium:0;
    offer.story=story;
    offer.expires=g.week+BALANCE.nara.signWeeks-1;
    offer.pay=Math.round(basePay*(100+premium)/100);
    if(story==="expansion"){
      offer.clauses.penalty=true;
      offer.latePenaltyAmount=offer.pay-basePay;
    }
  }
  const estimate=contractForecast(neutralCalendar(g),offer);
  const buffer=kind==="rush"?b.rushBuffer:kind==="specialist"?b.specialistBuffer:b.routineBuffer;
  if(estimate.expectedWeeks!==null){
    offer.dueWeeks=Math.max(kind==="rush"?2:offer.dueWeeks,estimate.expectedWeeks+buffer);
  }
  offer.dueWeeks+=terms.extraWeeks+deal.extraWeeks;
  if(story==="expansion")offer.dueWeeks=BALANCE.nara.duration;
  if(channel==="offer")quoteFlex(offer,client);
  g.offers.push(offer);
  return true;
}
function followOn(g: Game, job: Job) {
  const siena=job.clientDeal==="recurring";
  if (job.story || (job.promise && g.week > job.due) || job.renewed || job.scrap || job.partnershipId ||
      (!siena && job.shape!=="fornitura") || trialDeal(job.clientDeal) || job.clientDeal==="return") return false;
  const client=g.clients.find(c=>c.id===job.clientId);
  if(siena)g.offers=g.offers.filter(o=>o.expires>=g.week);
  if (!client || newProject(g,client) || naraBlock(g,client.id) || client.memory?.relationship?.suspended || job.recoveryOrder || client.trust<36 || g.offers.length>=deskCap(g) || customerBusy(g,client.id))return false;
  if(!pushOffer(g,{client,tier:job.tier,shape:"fornitura",payMul:1.05,channel:"return"}))return false;
  pushLog(g, client.name+" propone una nuova fornitura.", "info");
  return true;
}

// Keep the previous offer if no eligible replacement exists.
function replaceOffer(g:Game,index:number,tier:Tier,intro=false){
  const old=index>=0?g.offers.splice(index,1)[0]:undefined;
  const added=pushOffer(g,undefined,{kind:"routine",tier,intro});
  if(!added&&old)g.offers.splice(index,0,old);
  return added;
}

function refreshOffers(g: Game, force: boolean) {
  heal(g);
  g.offers=g.offers.filter(o=>o.expires>=g.week);
  if(!force)advanceNara(g,(client,story)=>{
    const added=pushOffer(g,{client,tier:"pilota",shape:story==="expansion"?"fornitura":"campione",channel:"invitation",story});
    return added?g.offers.at(-1):undefined;
  },text=>pushLog(g,text,"info"));
  const cap=deskCap(g);
  if(g.introState==="available"&&g.stats.batches===0&&!g.offers.some(o=>o.intro)){
    replaceOffer(g,g.offers.length>=cap?g.offers.length-1:-1,"pilota",true);
  }
  // An achievable routine remains available even if other offers require new equipment.
  if(releaseReady(g)){
    const liveTier=(["pilota","standard","premium","sterile"] as Tier[]).find(t=>deskLines(g,t).some(l=>l.fit&&!!lineOf(g,g.rooms.find(r=>r.id===l.id)!)));
    if(liveTier&&!g.offers.some(o=>contractKind(o)==="routine"&&contractForecast(g,o).feasible)){
      let replace=g.offers.findIndex(o=>!o.intro&&!o.story&&!contractForecast(g,o).feasible);
      if(replace<0)replace=g.offers.findIndex(o=>!o.intro&&!o.story&&contractKind(o)!=="routine");
      if(g.offers.length<cap||replace>=0){
        replaceOffer(g,g.offers.length>=cap?replace:-1,liveTier);
      }
    }
  }
  if(!force&&g.offers.length>=cap)return;
  let target=cap;
  if(!force&&g.week%3!==1)target=g.offers.length===0?Math.min(2,cap):Math.min(cap,g.offers.length+(g.week%2===0?1:0));
  while(g.offers.length<target)if(!pushOffer(g))break;
}
 
export function workingCapital(g: Game) {
  return { receivables:(g.receivables??[]).reduce((sum,i)=>sum+i.amount,0),
    advances:g.jobs.reduce((sum,j)=>sum+(j.payment?.advanceRemaining??0),0),
    dueNextWeek:(g.receivables??[]).filter(i=>i.dueWeek<=g.week+1).reduce((sum,i)=>sum+i.amount,0) };
}

function newOrder(g:Game,offer:Offer):Job{
  const promise=promiseFor(offer);
  return { ...offer, ...(promise ? {promise} : {}),
    ...(usesQcRouting(g,offer)?{qcRouting:1 as const}:{}),
    ...(usesSupplyRoutes(g,offer)?{supplyRouting:1 as const}:{}),
    status: "queued", done: 0, roomId: null, progress: 0, due: g.week + offer.dueWeeks, scrap: 0, prefer: null, lateHit: false, penalScrap: false, step: "reazione" };
}
export type RenewalQuote={
  offer:Offer;
  start:number;
  due:number;
  lineId:string;
  affected:string[];
  premium:number;
  releaseFee:number;
  relationshipWeeks:number;
};

function prepareRenewal(next:Game,id:string):RenewalQuote|string{
  if(!hasTech(next,"rinnovi"))return "Sblocca Clienti ricorrenti.";
  const job=next.jobs.find(j=>j.id===id);
  if(!job||job.status!=="active"||!job.roomId)return "Scegli un ordine già in produzione.";
  if(job.renewed||next.jobs.some(j=>j.renewalOf===id))return "Rinnovo già firmato.";
  if(job.handoff)return "Annulla il cambio dopo il lotto prima di riservare la linea.";
  if(!sellerOn(next)||!operationalLevel(next,"agenda"))return "Attiva Sala contratti e Agenda rinnovi con un commerciale in Direzione.";
  if(!next.staff.some(s=>s.role==="commercial"&&s.roomId==="hq"&&next.staffMotion?.[s.id]?.state==="arrived"))return "Attendi il commerciale in Direzione.";
  const client=next.clients.find(c=>c.id===job.clientId);
  if(!client)return "Cliente non disponibile.";
  if(job.recoveryOrder)return "Il lotto di prova non si rinnova.";
  if(job.story==="return")return "Per ora Nara ha chiesto un solo lotto.";
  const pause=naraBlock(next,client.id);
  if(pause)return pause;
  if(client.memory?.relationship?.suspended)return "Nuovi ordini sospesi. Concludi il lavoro come promesso.";
  if(!compatibleClient(client.id,job.tier))return "Per il prossimo ordine serve una linea compatibile con il cliente.";
  if(needsTrial(client)||trialDeal(job.clientDeal))return trialBlock;
  const room=next.rooms.find(r=>r.id===job.roomId);
  const line=room&&lineOf(next,room);
  if(!line||!fitsTier(job.tier,line.kind,line.m)||!releaseReady(next,job))return "Ripristina linea e controllo qualità.";
  const premium=hasMastery(next,"rinnovi")?10:5;
  const before=productionQueuePlan(next);
  const affected=next.jobs.filter(j=>before.assignments[j.id]===room.id).map(j=>j.client);
  // Generate on the quote's private copy, preserving the public offer desk.
  if(!pushOffer(next,{client,tier:job.tier,shape:job.tier==="pilota"?"campione":"fornitura",payMul:1+premium/100,channel:"renewal"}))return "Rinnovo non disponibile.";
  const offer=next.offers.pop()!;
  const wait=Math.max(1,Math.ceil(remainingLineWeeks(next,job,line)));
  const standard=neutralCalendar(next);
  const quotedWait=Math.max(1,Math.ceil(remainingLineWeeks(standard,job,line)));
  const work=Math.ceil(orderWeeks(standard,offer,line,quotedWait));
  if(!Number.isFinite(wait+work))return "Ripristina il percorso verso il controllo qualità.";
  const relationshipWeeks=renewalWeeks(client);
  offer.dueWeeks=quotedWait+work+relationshipWeeks+BALANCE.contracts.routineBuffer+offerTerms(next,offer.tier).extraWeeks+dealTerms(offer.clientDeal,"routine",offer.batches,"renewal").extraWeeks;
  const releaseFee=Math.round(offer.pay*premium/(100+premium));
  return {offer,start:next.week+wait+1,due:next.week+offer.dueWeeks,lineId:room.id,affected,premium,releaseFee,relationshipWeeks};
}
export function renewalQuote(g:Game,id:string){
  return prepareRenewal(structuredClone(g),id);
}
export function signRenewal(g:Game,id:string):Game|string{
  const next=structuredClone(g);
  const quote=prepareRenewal(next,id);
  if(typeof quote==="string")return quote;
  const {offer,lineId,due}=quote;
  next.jobs.find(j=>j.id===id)!.renewed=true;
  next.jobs.push({...newOrder(next,offer),renewalOf:id,reservedLine:lineId,prefer:lineId,releaseFee:quote.releaseFee});
  pushLog(next,offer.client+" · rinnovo firmato fino alla sett. "+due+" · "+euro(offer.pay),"good");
  markGoals(next);
  return next;
}
export function reservedRenewal(j:Job){return !!j.renewalOf&&j.status==="queued"&&!!j.prefer&&j.prefer===j.reservedLine;}

export function renewalReleaseCost(job:Job){
  const fee=job.releaseFee;
  if(!reservedRenewal(job)||job.done||job.roomId||!fee||fee<0||!Number.isSafeInteger(fee)||job.pay<=0||!Number.isSafeInteger(job.pay))return;
  return [5,10].some(p=>Math.round(job.pay*p/(100+p))===fee)?fee:undefined;
}
export function releaseRenewal(g:Game,id:string):Game|string{
  const job=g.jobs.find(j=>j.id===id);
  const cost=job&&renewalReleaseCost(job);
  if(!job||!cost||g.distress?.bankrupt)return "Non puoi togliere la precedenza a questo ordine.";
  if(g.cash<cost)return "Cassa insufficiente per liberare la linea.";
  const next=structuredClone(g);
  const renewed=next.jobs.find(j=>j.id===id)!;
  renewed.prefer=null;
  delete renewed.reservedLine;
  delete renewed.releaseFee;
  postCash(next,"penalties",-cost);
  pushLog(next,job.client+" · Linea liberata per "+euro(cost)+". Consegna confermata entro S"+job.due+".","info");
  return next;
}

// A paused client is contacted directly. The public desk and pending offers
// stay intact. Quote and signature use the same private generator.
function prepareRecovery(next:Game,id:string){
  const client=next.clients.find(c=>c.id===id);
  if(!client?.memory?.relationship?.suspended || next.distress?.bankrupt)return "Prova non disponibile.";
  if(customerBusy(next,id))return "Rispetta prima l’impegno in corso o rispondi all’offerta aperta.";
  const tier=suiteOnly(id)?"sterile":"pilota";
  if(!pushOffer(next,{client,tier,shape:"campione",channel:"recovery",payMul:BALANCE.clientBusiness.trialRate}))return "Prova non disponibile.";
  const offer=next.offers.pop()!;
  const estimate=contractForecast(next,offer);
  if(!estimate.feasible)return estimate.blockedReason??"Prepara la linea prima di proporre la prova.";
  return {offer,estimate,due:next.week+offer.dueWeeks};
}
export function clientRecoveryQuote(g:Game,id:string){
  return prepareRecovery(structuredClone(g),id);
}
export function signRecovery(g:Game,id:string):Game|string{
  const next=structuredClone(g);
  const quote=prepareRecovery(next,id);
  if(typeof quote==="string")return quote;
  const {offer,due}=quote;
  next.jobs.push(newOrder(next,offer));
  pushLog(next,offer.client+" · Prova di un lotto concordata per S"+due+".","info");
  return next;
}

export const PARTNERSHIP_CLAUSE_LABEL:Record<PartnershipClause,string>={
  zeroScrap:"Zero scarti (+8%)",
  fastTrack:"Consegna accelerata (−3 sett., +10%)",
  volume:"Volume esteso (+1 lotto, +12%)",
};
function partnershipTierFor(g:Game,client:Client):Tier{
  if(suiteOnly(client.id))return "sterile";
  const taste=client.taste;
  const order:Tier[]=[taste,"premium","standard","pilota"];
  for(const tier of order){
    if(compatibleClient(client.id,tier)&&deskLines(g,tier).some(line=>line.fit))return tier;
  }
  return "pilota";
}
export function meetingService(g:Game,room:Room){
  const hasTable=room.slots.some(s=>s.item?.defId==="tavolo-negoziale");
  const hasTerminal=room.slots.some((s,i)=>s.item?.defId==="terminale-accordi"&&gearOn(g,room.id,i));
  const commercial=staffIn(g,room.id,"commercial").find(s=>!s.course&&!s.recovery&&g.staffMotion?.[s.id]?.state==="arrived")??null;
  const hasDossierRack=roomDecorState(g,room).decor.includes("portafascicoli-clienti");
  let reason:string|null=null;
  if(room.type!=="meeting")reason="Seleziona una Sala incontri.";
  else if(!roomOnline(g,room))reason="Collega la Sala incontri alla Direzione.";
  else if(room.halt>0)reason="Sala in pausa.";
  else if(!hasTable&&!hasTerminal)reason="Installa Tavolo negoziale e Terminale accordi.";
  else if(!hasTable)reason="Installa il Tavolo negoziale.";
  else if(!hasTerminal)reason="Installa o alimenta il Terminale accordi (1 kW).";
  else if(!staffIn(g,room.id,"commercial").length)reason="Assegna un commerciale alla Sala incontri.";
  else if(!commercial)reason="Attendi l’arrivo del commerciale in Sala incontri.";
  return {
    ready:!reason,
    reason,
    commercial,
    hasTable,
    hasTerminal,
    hasDossierRack,
    active:g.partnership?.status==="active"?g.partnership:null,
    last:g.partnership??null,
  };
}
export function partnershipProposals(g:Game,roomId:string){
  const room=g.rooms.find(r=>r.id===roomId);
  if(!room||room.type!=="meeting")return [];
  const suite=deskLines(g,"sterile").some(line=>line.fit);
  return g.clients.filter(c=>!suiteOnly(c.id)||suite).sort((a,b)=>b.trust-a.trust||a.name.localeCompare(b.name)).map(client=>({
    client,
    tier:partnershipTierFor(g,client),
  }));
}
export type PartnershipQuote={
  relationshipWeeks:number;
  client:Client;
  tier:Tier;
  targetBatches:number;
  dueWeeks:number;
  dueWeek:number;
  baseOrderPay:number;
  milestoneBonus:number;
  latePenalty:number;
  meetingCost:number;
  clauses:PartnershipClause[];
  bonusPct:number;
  block:string|null;
};
export function quotePartnership(g:Game,roomId:string,clientId:string,rawClauses:readonly PartnershipClause[]=[]):PartnershipQuote|string{
  if(!hasTech(g,"partnership"))return "Sblocca Partnership.";
  const room=g.rooms.find(r=>r.id===roomId&&r.type==="meeting");
  if(!room)return "Seleziona una Sala incontri.";
  const client=g.clients.find(c=>c.id===clientId);
  if(!client)return "Cliente partner non trovato.";
  const svc=meetingService(g,room);
  const b=BALANCE.partnership;
  const clauses=[...new Set(rawClauses.filter((c):c is PartnershipClause=>c==="zeroScrap"||c==="fastTrack"||c==="volume"))];
  const tier=partnershipTierFor(g,client);
  const targetBatches=b.baseBatches+(clauses.includes("volume")?b.volumeExtraBatches:0);
  const relationshipWeeks=agreementWeeks(client);
  const dueWeeks=relationshipWeeks+Math.max(5,b.baseDueWeeks+(client.id==="lumen"?BALANCE.clientBusiness.lumenBuffer:0)-(clauses.includes("fastTrack")?b.fastTrackCutWeeks:0)+(tier==="sterile"?2:tier==="premium"?1:0));
  const clientDeal=clientDealFor(client,"routine","agreement");
  const baseOrderPay=Math.round(BALANCE.contracts.pay[tier]*targetBatches*dealTerms(clientDeal,"routine",targetBatches,"agreement").multiplier);
  const bonusPct=(hasMastery(g,"partnership")?b.masteryBonusPct:b.baseBonusPct)
    +(clauses.includes("zeroScrap")?b.zeroScrapBonusPct:0)
    +(clauses.includes("fastTrack")?b.fastTrackBonusPct+(client.id==="ilex"?BALANCE.clientBusiness.urgentPoints:0):0)
    +(clauses.includes("volume")?b.volumeBonusPct:0);
  const milestoneBonus=Math.round(baseOrderPay*(bonusPct/100));
  const latePenalty=clauses.includes("fastTrack")?b.fastTrackLatePenalty:b.baseLatePenalty;
  const pause=naraBlock(g,client.id);
  const block=!svc.ready?svc.reason:svc.active?"C’è già un accordo di partnership attivo.":
    suiteOnly(client.id)&&!deskLines(g,tier).some(l=>l.operational)?"Attiva la Suite sterile con un bioreattore e un operatore.":
    suiteOnly(client.id)&&!releaseReady(g)?"Attiva i controlli prima di firmare.":
    client.memory?.relationship?.suspended?"Nuovi ordini sospesi. Apri la scheda cliente in Contratti per riprendere i contatti.":
    pause?pause:needsTrial(client)?trialBlock:
    client.id==="nara"&&clauses.includes("volume")&&!client.memory?.onTime?"Consegna prima un ordine puntuale per Nara." :
    suiteOnly(client.id)&&customerBusy(g,client.id)?"Concludi l’ordine in corso o rispondi all’offerta del cliente.":
    !deskLines(g,tier).some(line=>line.fit)?"Installa un reattore nel Locale pilota o nell’Impianto GMP per accettare questo lavoro.":
    g.cash<b.meetingCost?"Liquidità insufficiente per avviare l’incontro.":null;
  return {
    client, tier, targetBatches, dueWeeks, relationshipWeeks, dueWeek:g.week+dueWeeks,
    baseOrderPay, milestoneBonus, latePenalty, meetingCost:b.meetingCost,
    clauses, bonusPct, block,
  };
}
export function signPartnership(g:Game,roomId:string,clientId:string,rawClauses:readonly PartnershipClause[]=[]):Game|string{
  const quote=quotePartnership(g,roomId,clientId,rawClauses);
  if(typeof quote==="string")return quote;
  if(quote.block)return quote.block;
  const next=structuredClone(g) as Game;
  const id=nid(next,"prt");
  const {client,tier,targetBatches,dueWeeks,dueWeek,baseOrderPay,milestoneBonus,latePenalty,meetingCost,clauses}=quote;
  const clientDeal=clientDealFor(client,"routine","agreement");
  const mat=tier==="sterile"?{api:3,solvent:2,eccipient:2}:tier==="premium"?{api:3,solvent:2,eccipient:1}:{api:2,solvent:1,eccipient:1};
  const offer:Offer={
    id:nid(next,"o"),
    contractKind:"routine",
    client:client.name,
    clientId:client.id,
    title:"Partnership · "+client.name,
    tier,
    shape:"fornitura",
    batches:targetBatches,
    pay:baseOrderPay,
    basePay:baseOrderPay,
    api:mat.api,
    solvent:mat.solvent,
    eccipient:mat.eccipient,
    vials:tier==="sterile"?4:0,
    quality:BALANCE.contracts.quality[tier],
    baseQuality:BALANCE.contracts.quality[tier],
    expires:dueWeek,
    dueWeeks,
    clauses:{rush:clauses.includes("fastTrack"),tight:clauses.includes("zeroScrap"),penalty:false},
    blurb:"Accordo a obiettivi firmato in Sala incontri.",
    ...(clientDeal?{clientDeal}:{}),
    science:dealTerms(clientDeal,"routine",targetBatches,"agreement").science,
    processId:ensureProcess(next,client.id,client.name,tier).id,
  };
  postCash(next,"event",-meetingCost);
  next.partnership={
    id, roomId, clientId:client.id, clientName:client.name, tier,
    targetBatches, delivered:0, scrapped:0, startWeek:next.week, dueWeek,
    clauses:[...clauses], milestoneBonus, latePenalty, meetingCost, status:"active",
  };
  next.jobs.push({...newOrder(next,offer),partnershipId:id});
  pushLog(next,`Partnership firmata con ${client.name}: ${targetBatches} lotti entro sett. ${dueWeek} (premio ${euro(milestoneBonus)}).`,"good");
  markGoals(next);
  return next;
}
export function dismissPartnershipSummary(g:Game):Game{
  if(!g.partnership||g.partnership.status==="active")return g;
  return {...g,partnership:null};
}
function settlePartnershipDeadline(g:Game){
  const p=g.partnership;
  if(!p||p.status!=="active")return;
  const room=g.rooms.find(r=>r.id===p.roomId);
  if(p.delivered>=p.targetBatches&&g.week<=p.dueWeek){
    const zeroMiss=p.clauses.includes("zeroScrap")&&p.scrapped>0;
    const bonus=zeroMiss?Math.round(p.milestoneBonus*BALANCE.partnership.zeroScrapFailKeep):p.milestoneBonus;
    postCash(g,"batches",bonus);
    g.stats.revenue+=bonus;
    const client=g.clients.find(c=>c.id===p.clientId);
    const before = client?.trust ?? 0;
    if(client)client.trust=clamp(before+(hasMastery(g,"partnership")?BALANCE.partnership.masteryTrustGain:BALANCE.partnership.trustGain),0,100);
    if(client)attachAgreement(g.productionReport,p.id,client.trust-before);
    const result=g.productionReport?.deliveries.find(d=>d.promise?.agreementId===p.id)?.promise;
    if(zeroMiss&&result)result.clauseMissed=true;
    p.status="completed";
    p.completedWeek=g.week;
    g.partnershipsCompleted=(g.partnershipsCompleted??0)+1;
    if(room)addFloating(`+${euro(bonus)} partnership`,"gold",room.c,room.r);
    pushLog(g,`Partnership con ${p.clientName} completata! Premio obiettivi: ${euro(bonus)}${zeroMiss?" (ridotto per scarto)":""}.`,"good");
    return;
  }
  if(g.week>p.dueWeek){
    postCash(g,"penalties",-p.latePenalty);
    const client=g.clients.find(c=>c.id===p.clientId);
    const before = client?.trust ?? 0;
    if(client)client.trust=clamp(before-BALANCE.partnership.trustLoss,0,100);
    if(client)attachAgreement(g.productionReport,p.id,client.trust-before);
    p.status="failed";
    p.completedWeek=g.week;
    if(room)addFloating(`Scadenza partnership`,"bad",room.c,room.r);
    pushLog(g,`Partnership con ${p.clientName} scaduta: penale ${euro(p.latePenalty)}.` + (client ? " " + trustText(client.trust-before) + "." : ""),"bad");
  }
}

export function acceptOffer(g: Game, id: string, extraWeek=false) {
  const next = structuredClone(g) as Game;
  heal(next);
  const idx = next.offers.findIndex((o) => o.id === id);
  if (idx < 0 || next.offers[idx]!.expires<next.week || next.jobs.some(j=>j.id===id)) return g;
  const original = next.offers.splice(idx, 1)[0]!;
  const offer=extraWeek?flexTerms(original):original;
  if(!offer)return g;
  delete offer.flexPay;
  if(offer.intro){if(next.introState!=="available")return g;next.introState="accepted";}
  else if(next.introState==="available"){next.introState="declined";next.offers=next.offers.filter(o=>!o.intro);}
  // Standard gameplay: immediate payment on release. Previously signed contracts retain their terms.
  next.jobs.push(newOrder(next,offer));
  pushLog(next, `Ordine di ${offer.client} · ${offer.batches===1?"1 lotto":offer.batches+" lotti"} entro la settimana ${next.week + offer.dueWeeks}.`, "info");
  markGoals(next);
  return next;
}

export function tuneOffer(g: Game, id: string, key: keyof Clauses) {
  const next = structuredClone(g) as Game;
  heal(next);
  const offer = next.offers.find((o) => o.id === id);
  if (!offer || offer.contractKind) return g;
  offer.clauses[key] = !offer.clauses[key];
  offer.pay = priced(offer.basePay, offer.clauses);
  offer.quality = offer.baseQuality + (offer.clauses.tight ? 8 : 0);
  offer.dueWeeks = spanWeeks(offer.shape, offer.batches, offer.clauses.rush) + offerTerms(next,offer.tier).extraWeeks;
  return next;
}

export function declineOffer(g: Game, id: string) {
  const next = structuredClone(g) as Game;
  heal(next);
  const idx = next.offers.findIndex((o) => o.id === id);
  if (idx < 0) return g;
  const offer = next.offers.splice(idx, 1)[0]!;
  if(offer.intro&&next.introState==="available")next.introState="declined";
  pushLog(next, `Ordine di ${offer.client} rifiutato, nessuna penalità.`, "info");
  return next;
}

export type DeskLine = { id: string; name: string; ready: boolean; operational:boolean; fit: boolean; why: string };
export function deskLines(g: Game, tier: Tier): DeskLine[] {
  const rooms = g.rooms.filter((r) => r.type === "pilot" || r.type === "plant" || r.type === "sterile");
  return rooms.map((room) => {
    const siblings = rooms.filter((r) => r.type === room.type);
    const index = siblings.findIndex((r) => r.id === room.id);
    const base = roomDef(room.type).name;
    const name = siblings.length > 1 ? `${base} ${index + 1}` : base;
    const machine = room.type === "sterile" ? "bioreattore" : room.type === "plant" ? "reattore-gmp" : "reattore";
    const m = room.slots.find((s) => s.item?.defId === machine)?.item?.level ?? 0;
    const kind = room.type === "sterile" ? "sterile" : room.type === "plant" ? "plant" : "pilot";
    const fit = m > 0 && fitsTier(tier, kind, m);
    const live = lineOf(g, room);
    const busy = g.jobs.some((j) => j.roomId === room.id && j.status === "active");
    let why = "Pronta";
    if (!m) why = room.type === "sterile" ? "Manca il bioreattore" : "Manca il reattore";
    else if (!fit) why = tier === "premium" ? "Porta il Reattore GMP al livello 2" : "Linea non adatta";
    else if (!roomOnline(g, room)) why = "Stanza scollegata";
    else if (room.fault) why = "Guasto tecnico";
    else if (room.halt > 0) why = "In pausa";
    else if (!staffIn(g, room.id, "operator").length) why = "Senza operatore";
    else if ((kind === "plant" || kind === "sterile") && !gownOk(g)) why = "Manca lo spogliatoio";
    else if (kind === "sterile" && !itemOn(g, "pw")) why = "Manca l'acqua purificata";
    else if (!live) why = "Spenta";
    else if (busy) why = "Occupata";
    const ready = Boolean(live && fit && !busy && fitsTier(tier, live.kind, live.m));
    return { id: room.id, name, ready, operational:!!live&&fit, fit, why: ready ? "Pronta" : why };
  });
}

export function pinJob(g: Game, id: string, roomId: string | null) {
  const next = structuredClone(g) as Game;
  heal(next);
  const job = next.jobs.find((j) => j.id === id);
  if (!job || job.status !== "queued") return g;
  if(reservedRenewal(job))return "La linea è riservata al rinnovo.";
  if(lineSwitchSource(next,id))return "Annulla prima il cambio dopo il lotto.";
  if (roomId && !deskLines(next, job.tier).some((line) => line.id === roomId && line.fit)) return "Quella linea non regge questo contratto.";
  job.prefer = roomId;
  return next;
}

/** A single queued job can be held for exactly one working line. */
export function lineSwitchSource(g: Game, targetId: string) {
  return g.jobs.find(j => j.status === "active" && j.handoff?.jobId === targetId);
}

function switchPairBlock(g: Game, active: Job, next: Job, delivered = false) {
  const room = g.rooms.find(r => r.id === active.roomId);
  if (g.layoutVersion !== 2 || !room || (room.type !== "pilot" && room.type !== "plant"))
    return "Scegli un Locale pilota o un Impianto GMP.";
  if (active.status !== "active" || active.batches - active.done < (delivered ? 1 : 2))
    return "Resta solo l’ultimo lotto.";
  if (active.intro || next.intro || active.ownProductId || next.ownProductId)
    return "Servono due ordini dei clienti dopo la guida.";
  if (next.status !== "queued" || next.roomId || next.materialsReserved || next.progress ||
      next.step !== "reazione" || next.done >= next.batches || next.id === active.id)
    return "Scegli un ordine in attesa.";
  if (active.reservedLine || reservedRenewal(next) ||
      g.jobs.some(j => reservedRenewal(j) && j.prefer === room.id))
    return "La linea è riservata a un rinnovo.";
  if (next.prefer && next.prefer !== room.id) return "Hai scelto un’altra linea per questo ordine.";
  // A sold or temporarily unavailable machine can be replaced. Only an
  // impossible room/tier combination invalidates the booking on import.
  if (!fitsTier(next.tier, room.type, 3)) return "Questa linea non è adatta all’ordine.";
  return null;
}

function restoreLineSwitches(g: Game) {
  const taken = new Set<string>();
  for (const job of g.jobs) {
    if (job.switchSetup !== undefined && (job.switchSetup !== true || g.layoutVersion !== 2 ||
        job.status !== "active" || job.step !== "reazione" || job.progress || job.materialsReserved ||
        job.intro || job.ownProductId || !g.rooms.some(r => r.id === job.roomId && (r.type === "pilot" || r.type === "plant"))))
      delete job.switchSetup;
    if (!job.switchSetup || !g.autoSwitched || job.delegatedSetup!==true ||
        !g.rooms.some(r=>r.id===job.roomId&&r.type==="plant"))delete job.delegatedSetup;
    if (job.handoff === undefined) continue;
    const target = g.jobs.find(j => j.id === job.handoff?.jobId);
    if (!target || taken.has(target.id) || switchPairBlock(g, job, target)) delete job.handoff;
    else {
      taken.add(target.id);
      job.handoff = { jobId: target.id };
    }
  }
}

export function switchReadiness(g: Game, active: Job, next: Job) {
  const room = g.rooms.find(r => r.id === active.roomId);
  const line = room && lineOf(g, room);
  if (!room || !line) return "Ripristina prima la linea e il suo operatore.";
  if (!fitsTier(next.tier,line.kind,line.m)) return "Questa linea non è adatta all’ordine.";
  if (!availableQcRoutes(g, room.id, next).length) return "Serve un controllo adatto a questo ordine.";
  const materials = materialReadiness(g, next);
  return materials.ready ? null : materials.detail;
}

export function lineSwitchBlock(g: Game, active: Job, next: Job) {
  if (g.distress?.bankrupt) return "Il campus è chiuso.";
  if (active.handoff || lineSwitchSource(g, next.id)) return "Annulla prima il cambio già previsto.";
  return switchPairBlock(g,active,next) ?? switchReadiness(g,active,next);
}

export function planLineSwitch(g: Game, activeId: string, nextId: string | null): Game | string {
  const active = g.jobs.find(j => j.id === activeId && j.status === "active");
  if (!active) return "La linea ha già cambiato ordine.";
  if (nextId === null) {
    if (!active.handoff) return g;
    return { ...g, jobs: g.jobs.map(j => {
      if (j !== active) return j;
      const copy = { ...j };
      delete copy.handoff;
      return copy;
    }) };
  }
  const target = g.jobs.find(j => j.id === nextId);
  if (!target) return "L’ordine non è più in coda.";
  const block = lineSwitchBlock(g,active,target);
  if (block) return block;
  return { ...g, jobs: g.jobs.map(j => j === active ? { ...j, handoff: { jobId: target.id } } : j) };
}

export type ContractForecast = {
  sharedLines:number; feasible: boolean; blockedReason:string|null; expectedWeeks: number | null; backlogWeeks: number;
  materialCost: number; overhead: number | null; expectedCost: number | null;
  profit: number | null; margin: number | null; contribution: number; risk: number;
  riskRoomId?: string;
  serviceRisk?: {roomId:string; workTurns:number; downtime:number};
  deadlineRisk: boolean; tightDeadline: boolean; expectedPenalty: number; recommendedPrice: number | null;
};

type ProductionLine=NonNullable<ReturnType<typeof lineOf>>;
export function rapidEligible(order:Pick<Offer,"contractKind"|"clauses">){
  return contractKind(order as Offer)!=="specialist";
}
/** Delegation changes routing, never a lot, its progress or its deadline. */
export function toggleVerification(g:Game,roomId:string):Game|string{
  const room=g.rooms.find(r=>r.id===roomId);
  if(room?.type!=="verification"||g.layoutVersion!==2||!hasTech(g,"specialistiche"))return "Serve la Sala verifiche.";
  const next=structuredClone(g);
  const updated=next.rooms.find(r=>r.id===roomId)!;
  if(room.verificationPaused)delete updated.verificationPaused;
  else updated.verificationPaused=true;
  return next;
}

function verificationTeam(g:Game,room:Room|undefined){
  const station=room?.slots.findIndex(s=>s.item?.defId==="stazione-specialistica")??-1;
  const desk=!!room?.slots.some((s,i)=>s.item?.defId==="banco-esiti"&&gearOn(g,room.id,i));
  const analyst=room?staffIn(g,room.id,"qa")[0]:undefined;
  const motion=analyst&&g.staffMotion?.[analyst.id];
  const enabled=!!room&&!room.verificationPaused;
  const block=g.layoutVersion!==2||!hasTech(g,"specialistiche")?"Sblocca Controlli specialistici."
    :!room?"Costruisci la Sala verifiche."
    :!enabled?"Delega sospesa. La sala non consuma corrente."
    :!roomOnline(g,room)?"Collega la sala ai corridoi."
    :room.fault||room.halt>0?"La sala è ferma."
    :station<0?"Installa la Stazione specialistica."
    :!gearOn(g,room.id,station)?"Manca corrente alla stazione."
    :!analyst?"Assegna un analista alla sala."
    :analyst.course?"L’analista è in formazione."
    :analyst.recovery?"L’analista sta recuperando."
    :motion?.state==="blocked"?"Libera il percorso dell’analista."
    :motion?.state!=="arrived"||g.tiles[motion.cell.r]?.[motion.cell.c]?.roomId!==room.id?"Analista in arrivo.":null;
  const speed=block?1:desk?BALANCE.verification.withDesk:BALANCE.verification.speed;
  return {room,station,desk,analyst,enabled,block,active:!block,speed};
}
export function verificationStatus(g:Game){
  const room=g.rooms.find(r=>r.type==="verification");
  const team=verificationTeam(g,room);
  const capacity=room?qcServiceBudget(g,room).capacity:0;
  const orders=g.jobs.filter(j=>!rapidEligible(j));
  const waiting=orders.filter(j=>j.status==="active"&&j.step==="rilascio");
  const used=room&&g.productionReport?.week===g.week?g.productionReport.qcByRoom?.[room.id]??0:0;
  return {...team,capacity,orders,waiting,used};
}

export function toggleRapidLane(g:Game,roomId:string):Game|string{
  const room=g.rooms.find(r=>r.id===roomId);
  if(!room||room.type!=="qc"||!room.slots.some((s,i)=>s.item?.defId==="analizzatore-rapido"&&gearOperational(g,room.id,i)))
    return "Attiva l’Analizzatore rapido in questo QC.";
  const next=structuredClone(g);
  const target=next.rooms.find(r=>r.id===roomId)!;
  target.rapidLane=!target.rapidLane;
  return next;
}
export function selfCheckBlock(g:Game,room:Room):string|null{
  if(room.type!=="qc"||!hasTech(g,"affidabilita"))return "Sblocca Affidabilità nel Laboratorio QC.";
  if(!roomOnline(g,room))return "Collega il Laboratorio QC.";
  if(room.halt>0)return "Laboratorio QC fermo.";
  if(!room.slots.some((s,i)=>s.item?.defId==="autoverifica"&&gearOn(g,room.id,i)))return "Attiva l’Unità di autoverifica in questo QC.";
  if(qcRoomCapacity(g,room)<=0)return "Servono almeno uno strumento di analisi attivo e un analista.";
  return null;
}
export function selfCheckActive(g:Game,room:Room){
  return (room.selfCheckLeft??0)>0&&selfCheckBlock(g,room)===null;
}
export function selfCheckRiskBonus(g:Game){
  return hasMastery(g,"affidabilita")?BALANCE.production.qcSelfCheckMasteryRiskReduction:BALANCE.production.qcSelfCheckRiskReduction;
}
export function selfCheckDuration(g:Game){
  return hasMastery(g,"affidabilita")?BALANCE.production.qcSelfCheckMasteryWeeks:BALANCE.production.qcSelfCheckWeeks;
}
export function scheduleSelfCheck(g:Game,roomId:string):Game|string{
  const room=g.rooms.find(r=>r.id===roomId);
  const block=!room?"Laboratorio QC assente.":selfCheckBlock(g,room);
  if(block)return block;
  if(room!.selfCheckQueued)return "Autoverifica già programmata.";
  const next=structuredClone(g);
  next.rooms.find(r=>r.id===roomId)!.selfCheckQueued=true;
  pushLog(next,"Autoverifica QC programmata per la sett. "+(next.week+1)+".","info");
  return next;
}
export function cancelSelfCheck(g:Game,roomId:string):Game{
  const next=structuredClone(g),room=next.rooms.find(r=>r.id===roomId);
  if(!room?.selfCheckQueued)return g;
  delete room.selfCheckQueued;
  pushLog(next,"Autoverifica QC annullata senza spese.","info");
  return next;
}
function riskForLine(g:Game,offer:Offer,line?:ProductionLine,releaseLab?:Room){
  if(offer.intro)return 0;
  let modifiers=0;
  const room=line?.room;
  if(offer.tier==="sterile"&&!(room?operationalLevel(g,"isolatore",room.id):operationalLevel(g,"isolatore")))modifiers+=0.1;
  if(offer.tier==="sterile"&&!operationalLevel(g,"micro"))modifiers+=0.06;
  if(room?.slots.some((s,k)=>s.item?.defId==="cip"&&gearOn(g,room.id,k)))modifiers-=0.04;
  if(room?.controlledAccess)modifiers-=BALANCE.production.controlledAccess.riskReduction;
  if(hasMastery(g,"gmp")&&gownOk(g))modifiers-=0.01;
  if(line?.kind==="plant"&&hasMastery(g,"scaleup"))modifiers-=0.01;
  if(line?.kind==="sterile"&&hasMastery(g,"asettico"))modifiers-=0.02;
  if(room){
    const ops=staffIn(g,room.id,"operator");
    if(ops.some(s=>s.trait==="preciso"))modifiers-=0.012;
    if(hasVeteran(g,"op_zero_waste",ops))modifiers-=0.02;
  }
  if(g.staff.some(s=>s.trait==="preciso"&&s.role==="qa"&&!s.course&&!s.recovery&&g.rooms.some(r=>r.id===s.roomId&&qcServiceBudget(g,r).capacity>0)))modifiers-=0.008;
  const qcLab=releaseLab??(line?availableQcRoutes(g,line.room.id,offer)[0]?.lab:g.rooms.find(r=>selfCheckActive(g,r)));
  if(qcLab&&selfCheckActive(g,qcLab))modifiers-=selfCheckRiskBonus(g);
  return productionRisk(offer.quality,coverage(g,room?.id),g.processes.find(p=>p.id===offer.processId)?.known??0,modifiers);
}
function usesQcRouting(g:Game,order:Offer|Job){
  return g.layoutVersion===2&&!order.intro&&(!("status" in order)||order.qcRouting===1);
}
// Stable partition keeps distance and tie-breaking within each compatible group.
function preferVerification<T>(routes:{lab:T;steps:number}[],dedicated:(lab:T)=>boolean){
  return routes.sort((a,b)=>Number(dedicated(b.lab))-Number(dedicated(a.lab)));
}
function availableQcRoutes(g:Game,roomId:string,order?:Pick<Offer,"contractKind"|"clauses">){
  const routes=qcRoutes(campusNavigation(g),roomId,g.rooms.filter(r=>qcRoomCapacity(g,r,order)>0));
  return preferVerification(routes,lab=>lab.type==="verification");
}
/** The forecast assumes the preferred compatible room has free capacity. */
export function qcTransferPreview(g:Game,room:Room,order?:Offer|Job){
  if(g.layoutVersion!==2||!["pilot","plant","sterile"].includes(room.type))return null;
  const route=availableQcRoutes(g,room.id,order)[0];
  if(!route)return null;
  const enabled=!order||usesQcRouting(g,order);
  return {labId:route.lab.id,steps:route.steps,enabled,weeks:enabled?transferWeeks(route.steps):0};
}
export function cartReduction(g:Game,room:Room){
  if(room.type!=="pilot"||!operationalLevel(g,"carrello-modulare",room.id))return 0;
  return hasMastery(g,"modulare") ? .30 : .20;
}
function changeoverShare(g:Game,room:Room,job:Partial<Job>,afterQueue=false){
  if(!(room.changeoverReady||afterQueue)||job.done||job.scrap||(job.step&&job.step!=="reazione"))return 0;
  return cartReduction(g,room);
}
function phaseTimes(g:Game,offer:Offer,line:ProductionLine){
  const knowledge=g.processes.find(p=>p.id===offer.processId)?.known??0;
  const rate=line.vel*BALANCE.production.workRate*(1+knowledge/100*BALANCE.production.learningSpeed);
  const route=usesQcRouting(g,offer)||!rapidEligible(offer)?qcTransferPreview(g,line.room,offer):null;
  const travel=route?.weeks??0;
  const verification=g.rooms.find(r=>r.type==="verification"&&r.id===route?.labId);
  const check=verification?verificationTeam(g,verification).speed:1;
  const supply=supplyPlan(g,line.room,offer);
  const support=g.rooms.some(r=>r.automationTarget===line.room.id)?automationStatus(g).bonus:0;
  const focus=priorityRate(g,offer)*(1+support);
  return STEPS.map(step=>(step==="reazione"?1-supply.saving:1)/(rate*stepMul(g,line.room,line.kind,step,offer)*(step==="rilascio"?check:focus))+(step==="rilascio"?travel:0));
}
/** Read-only layout contribution; shares the production phase rule. */
export function roomTransferPerformance(g:Game,room:Room){
  return room.type==="pilot"&&g.layoutVersion===2&&filterOn(g,room,"pilot")?pilotTransfer(room):null;
}
/** Read-only nominal production rates for the inspector. Full service week,
 * current configuration, excluding learning, travel, rest, shortages and QC. */
export function roomProductionCapacity(g:Game,room:Room){
  const line=lineOf(g,room);
  if(!line)return {reaction:0,filtration:0,upstream:0};
  const reaction=line.vel*BALANCE.production.workRate;
  const filtration=reaction*stepMul(g,room,line.kind,"filtro");
  return {reaction,filtration,upstream:reaction>0&&filtration>0?1/(1/reaction+1/filtration):0};
}
export function sorterStatus(g:Game,room:Room){
  const index=room.slots.findIndex(s=>s.item?.defId==="smistatore");
  if(room.type!=="qc"||index<0)return null;
  const item=room.slots[index]!.item!;
  const active=gearOperational(g,room.id,index);
  const jobs=active?g.jobs.filter(j=>j.status==="active"&&j.roomId&&availableQcRoutes(g,j.roomId,j)[0]?.lab.id===room.id):[];
  return {active,jobs,item};
}
export function setQcPriority(g:Game,roomId:string,jobId:string|null):Game|string{
  const room=g.rooms.find(r=>r.id===roomId);
  const status=room&&sorterStatus(g,room);
  if(!status)return "Installa uno Smistatore in questo QC.";
  const job=status.jobs.find(j=>j.id===jobId);
  if(jobId!==null&&!job)return "Scegli una commessa attiva diretta a questo QC.";
  const next=structuredClone(g);
  for(const {item,room:r} of gearList(next,"smistatore")){
    if(job&&r.id===roomId)item.priority={jobId:job.id,lotId:lotId(job)};
    else if(r.id===roomId||(job&&item.priority?.jobId===job.id))delete item.priority;
  }
  return next;
}
export function qcRack(room:Room){
  return room.type==="qc"?room.slots.find(s=>s.item?.defId==="portacampioni")?.item:undefined;
}
// A rack only shifts already spent line time. QC work, travel and dispatch order stay unchanged.
function rackCredit(prep:RackPrep|undefined,job:Job,week:number,baseWeeks:number){
  if(!prep||prep.week!==week||prep.lotId!==lotId(job)||job.intro||job.step!=="rilascio"||
     !Number.isFinite(prep.weeks)||prep.weeks<=0||!Number.isFinite(prep.share)||prep.share<=0)return 0;
  const {maxWeeks,maxShare}=BALANCE.production.qcRack;
  const remaining=Math.max(0,1-job.progress);
  const fraction=Math.min(1,remaining/prep.share);
  return Math.min(Math.min(prep.weeks,maxWeeks)*fraction,remaining*baseWeeks*maxShare);
}
function orderWeeks(g:Game,offer:Offer,line:ProductionLine,queue:number,dispatch=false){
  const times=phaseTimes(g,offer,line);
  const attempts=offer.batches/(1-riskForLine(g,offer,line));
  // Dispatch can start before QC is online. Forecasting still requires QC.
  const baseline=(dispatch?times.filter(Number.isFinite):times).reduce((a,b)=>a+b,0)*attempts;
  const credit=Number.isFinite(times[0])?times[0]!*changeoverShare(g,line.room,offer,queue>0):0;
  return baseline-credit;
}
function remainingLineWeeks(g:Game,job:Job,line:ProductionLine,afterQueue=false){
  const times=phaseTimes(g,job,line),total=times.reduce((a,b)=>a+b,0);
  const lots=Math.max(0,job.batches-job.done);
  if(!lots)return 0;
  const at=job.status==="active"?Math.max(0,STEPS.indexOf(job.step)):0;
  const progress=job.status==="active"?clamp(job.progress,0,1):0;
  const spent=times.slice(0,at).reduce((a,b)=>a+b,0)+(times[at]??0)*progress;
  let prepared=0;
  if(job.status==="active"&&job.step==="rilascio"&&g.rooms.some(r=>qcRack(r)?.prep)){
    const route=availableQcRoutes(g,line.room.id)[0];
    if(route){
      const travel=usesQcRouting(g,job)?transferWeeks(route.steps):0;
      prepared=rackCredit(qcRack(route.lab)?.prep,job,g.week,times[at]!-travel);
    }
  }
  const credit=times[0]!*(1-progress)*changeoverShare(g,line.room,job,afterQueue);
  const setup = job.switchSetup ? switchShare(g,job) : 0;
  return setup+Math.max(0,total*lots/(1-riskForLine(g,job,line))-spent-prepared-credit);
}
 
// Keep the initial order of simultaneous restocks even when IDs cross own99 → own100.
const restockIds = new Intl.Collator("en", { numeric: true });
export function compareJobDeadline(a:Job,b:Job) {
  return a.due-b.due || (a.ownProductId && b.ownProductId
    ? restockIds.compare(a.id,b.id)
    : a.id.localeCompare(b.id));
}

/** Reserved renewals, then pinned orders, then earliest deadline. */
export function orderedQueue(g:Game){
  return g.jobs.filter(j=>j.status==="queued").slice().sort((a,b)=>Number(reservedRenewal(b))-Number(reservedRenewal(a))||Number(!!b.prefer)-Number(!!a.prefer)||compareJobDeadline(a,b));
}
function selectLine(g:Game,job:Offer,lines:ProductionLine[],loads:Map<string,number>,prefer?:string|null){
  return lines.filter(l=>(!prefer||l.room.id===prefer)&&fitsTier(job.tier,l.kind,l.m))
    .map(line=>({line,finish:(loads.get(line.room.id)??0)+orderWeeks(g,job,line,loads.get(line.room.id)??0,true)}))
    .sort((a,b)=>a.finish-b.finish||a.line.room.id.localeCompare(b.line.room.id))[0]?.line;
}
/** Single dispatch round at current availability. Unlike the multi-week
 * forecast, this can allocate a line before materials and QC are ready. */
export function dispatchQueue(g:Game){
  const lines=g.rooms.map(r=>lineOf(g,r)).filter((l):l is ProductionLine=>l!==null);
  const occupied=new Set(g.jobs.filter(j=>j.status==="active").map(j=>j.roomId));
  const queue=orderedQueue(g);
  const starts=new Map<string,string>();
  for(const job of queue){
    if(lineSwitchSource(g,job.id))continue;
    const free=lines.filter(l=>!occupied.has(l.room.id));
    const line=selectLine(g,job,free,new Map(),job.prefer);
    if(!line)continue;
    starts.set(job.id,line.room.id);occupied.add(line.room.id);
  }
  return {queue,starts};
}

export type LinePolicy = "deadlines" | "rush";
export function setLinePolicy(g:Game,roomId:string,policy:LinePolicy|null):Game|string{
  const room=g.rooms.find(r=>r.type==="plant"&&r.id===roomId);
  if(!room||g.layoutVersion!==2||g.distress?.bankrupt)return "Scegli un Impianto GMP operativo.";
  if(policy!==null){
    if(policy!=="deadlines"&&policy!=="rush")return "Scegli una regola per i cambi.";
    if(!hasTech(g,"flessibili"))return "Sblocca Linee flessibili.";
    if(!room.slots.some(s=>s.item?.defId==="selettore-linea"))return "Installa il Selettore di linea.";
  }
  if((room.linePolicy??null)===policy)return g;
  const updated={...room};
  if(policy===null)delete updated.linePolicy;
  else updated.linePolicy=policy;
  return {...g,rooms:g.rooms.map(r=>r===room?updated:r)};
}

function selectorBlock(g:Game,room:Room){
  if(room.type!=="plant"||!hasTech(g,"flessibili")||g.layoutVersion!==2)return "Sblocca Linee flessibili.";
  const slot=room.slots.findIndex(s=>s.item?.defId==="selettore-linea");
  if(slot<0)return "Installa il Selettore di linea.";
  if(!room.linePolicy)return "Cambi manuali.";
  if(room.fault||room.halt||!roomOnline(g,room))return "Ripristina l’impianto.";
  if(!gearOn(g,room.id,slot))return "Serve 1 kW libero. La regola ripartirà da sola.";
  if(!lineOf(g,room))return "Controlla operatore, spogliatoio e macchinari.";
  return null;
}

export function switchShare(g:Game,job:Job) {
  const room=job.delegatedSetup&&g.rooms.find(r=>r.id===job.roomId);
  return room&&hasMastery(g,"flessibili")&&!selectorBlock(g,room)
    ? BALANCE.production.masteredSelectorShare : BALANCE.production.manualSwitchShare;
}

type Selection={current:Job;target:Job;before:number;after:number;resume:number;ordinary:number};

// A forecast never writes an automatic reservation. Let free lines start first.
// Rehearse each switch with the same queue used for a manual booking, including
// setup and the return of the interrupted order. Protect other promises too.
function selectedChanges(g:Game,week=g.week){
  const choices=new Map<string,Selection>();
  let plan=manualQueuePlan(g);
  if(!g.jobs.some(j=>j.status==="queued"))return {choices,plan};
  const starts=dispatchQueue(g).starts;
  const delegated=new Set<string>();
  let view=g;
  for(const room of g.rooms){
    if(!room.linePolicy||selectorBlock(g,room))continue;
    const current=g.jobs.find(j=>j.roomId===room.id&&j.status==="active");
    if(!current||current.handoff||current.batches-current.done<2)continue;
    const ordinary=plan.activeFinish[current.id];
    if(!ordinary||!Number.isFinite(ordinary)||week+ordinary>current.due)continue;
    for(const target of orderedQueue(view).sort(compareJobDeadline)){
      if(starts.has(target.id)||target.due>=current.due||
         (room.linePolicy==="rush"&&!target.clauses.rush))continue;
      const before=plan.finish[target.id];
      if(!before||!Number.isFinite(before)||week+before<=target.due)continue;
      const proposed=planLineSwitch(view,current.id,target.id);
      if(typeof proposed==="string")continue;
      const next=manualQueuePlan(proposed,new Set([...delegated,current.id]));
      const after=next.finish[target.id],resume=next.activeFinish[current.id];
      if(!after||!resume||!Number.isFinite(resume)||after>=before||week+resume>current.due)continue;
      const hurtsOther=g.jobs.some(j=>{
        if(j===current||j===target)return false;
        const a=plan.finish[j.id]??plan.activeFinish[j.id];
        const b=next.finish[j.id]??next.activeFinish[j.id];
        return a!==undefined&&Number.isFinite(a)&&(b===undefined||!Number.isFinite(b)||(b>a&&week+b>j.due));
      });
      if(hurtsOther)continue;
      choices.set(room.id,{current,target,before:week+before,after:week+after,resume:week+resume,ordinary:week+ordinary});
      delegated.add(current.id);
      plan=next;
      view=proposed;
      break;
    }
  }
  return {choices,plan};
}

export function selectorStatus(g:Game,roomId:string){
  const room=g.rooms.find(r=>r.id===roomId&&r.type==="plant");
  if(!room)return null;
  const active=g.jobs.find(j=>j.status==="active"&&j.roomId===roomId);
  const manual=g.jobs.find(j=>j.id===active?.handoff?.jobId);
  const issue=selectorBlock(g,room);
  const choice=!issue&&!manual?selectedChanges(g).choices.get(roomId):undefined;
  const status=manual?"Hai scelto "+manual.client+". La tua scelta ha la precedenza."
    :issue??(active?.switchSetup?"Cambio in corso. Ora tocca a "+active.client+"."
    :!active?"Linea libera. In attesa di un ordine."
    :choice?"Dopo il lotto di "+active.client+" passa "+choice.target.client+"."
    :active.batches-active.done<2?"Ultimo lotto di "+active.client+"."
    :"Prosegue "+active.client+". Nessun cambio utile per ora.");
  return {room,active,manual,issue,choice,status};
}

export function productionQueuePlan(g:Game){
  return g.rooms.some(r=>r.linePolicy)?selectedChanges(g).plan:manualQueuePlan(g);
}

function manualQueuePlan(g:Game,delegated?:Set<string>){
  const lines=g.rooms.map(r=>lineOf(g,r)).filter((l):l is ProductionLine=>l!==null);
  const loads=new Map(lines.map(l=>[l.room.id,0]));
  const assignments:Record<string,string>={};
  const finish:Record<string,number>={};
  const activeFinish:Record<string,number>={};
  if(!releaseReady(g)&&!g.jobs.some(j=>!rapidEligible(j)&&releaseReady(g,j)))return {lines,loads,assignments,finish,activeFinish};
  const resumes = new Map<string,{job:Job,ready:number}>();
  for(const job of g.jobs.filter(j=>j.status==="active")){
    const line=lines.find(l=>l.room.id===job.roomId);
    if(line){
      if(job.switchSetup&&!fitsTier(job.tier,line.kind,line.m)){
        loads.set(line.room.id,Infinity);
        continue;
      }
      const target=job.handoff && g.jobs.find(j=>j.id===job.handoff!.jobId);
      if(target && !switchReadiness(g,job,target)){
        const first = Math.max(1, Math.ceil(remainingLineWeeks(g,{...job,batches:job.done+1},line)));
        const following = Math.ceil(remainingLineWeeks(g,{...target,roomId:line.room.id,switchSetup:true,delegatedSetup:delegated?.has(job.id)||undefined},line));
        assignments[target.id]=line.room.id;
        finish[target.id]=first+following;
        loads.set(line.room.id,first+following);
        resumes.set(job.id,{ready:first,job:{...job,status:"queued",roomId:null,done:job.done+1,
          progress:0,step:"reazione",materialsReserved:false,switchSetup:undefined,handoff:undefined}});
        continue;
      }else activeFinish[job.id]=(loads.get(line.room.id)??0)+Math.ceil(remainingLineWeeks(g,job,line));
      loads.set(line.room.id,activeFinish[job.id]!);
    }
  }
  if(resumes.size){
    // The interrupted order returns to the real priority queue only after
    // delivery. Earlier free lines can already have taken other orders.
    const waiting = orderedQueue({...g,jobs:g.jobs.map(j=>resumes.get(j.id)?.job??j)})
      .filter(j=>!lineSwitchSource(g,j.id));
    while(waiting.length){
      let earliest=Infinity;
      for(const job of waiting){
        const ready=resumes.get(job.id)?.ready??0;
        for(const l of lines){
          if((!job.prefer||job.prefer===l.room.id)&&fitsTier(job.tier,l.kind,l.m))
            earliest=Math.min(earliest,Math.max(ready,loads.get(l.room.id)??0));
        }
      }
      if(!Number.isFinite(earliest))break;
      const free=lines.filter(l=>(loads.get(l.room.id)??0)<=earliest);
      let assigned=false;
      for(const [index,job] of waiting.entries()){
        if((resumes.get(job.id)?.ready??0)>earliest)continue;
        const l=selectLine(g,job,free,new Map(),job.prefer);
        if(!l)continue;
        const end=earliest+Math.ceil(remainingLineWeeks(g,job,l,earliest>0));
        loads.set(l.room.id,end);
        if(resumes.has(job.id))activeFinish[job.id]=end;
        else{
          assignments[job.id]=l.room.id;
          finish[job.id]=end;
        }
        waiting.splice(index,1);
        assigned=true;
        break;
      }
      if(!assigned)break;
    }
    return {lines,loads,assignments,finish,activeFinish};
  }
  for(const job of orderedQueue(g)){
    if(lineSwitchSource(g,job.id))continue;
    const line=selectLine(g,job,lines,loads,job.prefer);
    if(!line)continue;
    assignments[job.id]=line.room.id;
    const queue=loads.get(line.room.id)??0;
    const end=queue+Math.ceil(remainingLineWeeks(g,job,line,queue>0));
    finish[job.id]=end;
    loads.set(line.room.id,end);
  }
  return {lines,loads,assignments,finish,activeFinish};
}

/** Conservative planning estimate, not a guarantee: current capacity, shared QC, risk and queue. */
// Separate demand before estimating contention. The dedicated analyst can never
// shorten an ordinary queue that has no specialist orders. Only overflow competes.
function forecastCheckWeeks(g:Game,offer:Offer,attempts:number,qc:number){
  let ordinary=0,special=0;
  for(const j of g.jobs){
    const lots=Math.max(0,(j.batches-j.done)/(1-riskForLine(g,j))-(j.status==="active"&&j.step==="rilascio"?clamp(j.progress,0,1):0));
    if(rapidEligible(j))ordinary+=lots;
    else special+=lots;
  }
  const room=g.rooms.find(r=>r.type==="verification");
  const extra=room?qcServiceBudget(g,room).capacity:0;
  if(!extra)return (ordinary+special+attempts)/qc;
  if(rapidEligible(offer)){
    ordinary+=attempts;
    return Math.max(ordinary/qc,(ordinary+special)/(qc+extra));
  }
  special+=attempts;
  return Math.min(special/extra,Math.max(special/qc,(ordinary+special)/(qcCapacity(g)+extra)));
}

export function contractForecast(g: Game, offer: Offer, reservedLineId?:string): ContractForecast {
  const qc=qcCapacity(g,offer),plan=materialPlan(g,offer);
  const schedule=productionQueuePlan(g);
  const compatible=schedule.lines.filter(l=>fitsTier(offer.tier,l.kind,l.m));
  const usable=reservedLineId?compatible.filter(line=>line.room.id===reservedLineId):compatible;
  const candidates=qc>0?usable.map(line=>{
    const risk=riskForLine(g,offer,line),attempts=offer.batches/(1-risk);
    const queue=schedule.loads.get(line.room.id)??0;
    const processing=orderWeeks(g,offer,line,queue);
    const controls=forecastCheckWeeks(g,offer,attempts,qc);
    return {risk,processing,queue,line,controls,total:Math.max(processing+queue,controls)};
  }).filter(c=>Number.isFinite(c.total)).sort((a,b)=>a.total-b.total):[];
  const best=candidates[0],risk=best?.risk??riskForLine(g,offer);
  const attempts=offer.batches/(1-risk);
  const materialCost=Math.round(attempts*(offer.api*apiPrice(g)+offer.solvent*matPrice(g,"solvent")+offer.eccipient*matPrice(g,"eccipient")+offer.vials*matPrice(g,"vials")));
  const feasible=!!best&&plan.ready;
  const blockedReason=reservedLineId&&!usable.length?"La linea scelta non è compatibile con questo ordine.":!compatible.length?"Prepara una linea compatibile e un operatore.":qc<=0?(!rapidEligible(offer)&&qcCapacity(g)>0?"I contratti specialistici richiedono Bilancia o HPLC in QC.":"Prepara il controllo qualità e un analista."):!plan.ready?plan.detail:!best?"La linea non è operativa.":null;
  const expectedWeeks=feasible?Math.max(1,Math.ceil(best!.total)):null;
  const deadlineRisk=expectedWeeks===null||expectedWeeks>offer.dueWeeks;
  // The estimate fits exactly. Warn about the lack of slack without pricing a missed deadline.
  const tightDeadline=!offer.intro && expectedWeeks!==null && expectedWeeks===offer.dueWeeks;
  const expectedPenalty=offer.clauses.penalty?Math.round((deadlineRisk?latePenaltyFor(offer,g):0)+(!offer.contractKind?(1-Math.pow(1-risk,offer.batches))*offer.pay/offer.batches*BALANCE.production.scrapPenalty*difficultyProfile(g).penaltyMultiplier:0)):0;
  // Spread site-wide fixed costs over operational lines. Two concurrent
  // orders must not each carry the entire site's weekly bill.
  const sharedLines=schedule.lines.length;
  const overhead=feasible?Math.round(best!.processing*weeklyFixedCost(g).total/Math.max(1,sharedLines)):null;
  const expectedCost=overhead===null?null:materialCost+overhead+expectedPenalty;
  const profit=expectedCost===null?null:offer.pay-expectedCost;
  // Reuse the same winning line and estimated bottleneck as the quote.
  const riskRoomId=(deadlineRisk||tightDeadline) && feasible && best
    ? (best.controls > best.processing+best.queue
      ? availableQcRoutes(g,best.line.room.id,offer)[0]?.lab.id ?? g.rooms.find(r=>qcRoomCapacity(g,r,offer)>0)?.id
      : best.line.room.id)
    : undefined;
  // Keep the original price and duration estimate. Wear advances only in
  // working turns and a planned visit can prevent a stoppage altogether.
  const serviceRisk=best && !offer.intro && expectedWeeks!==null
    ? lineServiceRisk(g,best.line.room,expectedWeeks) : undefined;
  return {sharedLines,feasible,blockedReason,expectedWeeks,...(serviceRisk?{serviceRisk}:{}),...(riskRoomId ? {riskRoomId} : {}),backlogWeeks:best?Math.ceil(best.queue):0,materialCost,overhead,expectedCost,profit,
    margin:profit===null?null:100*profit/Math.max(1,offer.pay),contribution:offer.pay-materialCost-expectedPenalty,risk,deadlineRisk,tightDeadline,expectedPenalty,
    recommendedPrice:expectedCost===null?null:Math.ceil(expectedCost/(1-BALANCE.finance.contractTargetMargin))};
}

export function jobPace(g:Game,job:Job){
  const status=productionStatus(g,job);
  if(status.blocked||job.status!=="active")return status.detail;
  if(!releaseReady(g,job))return "Serve il controllo qualità per completare il lotto.";
  const room=g.rooms.find(r=>r.id===job.roomId),line=room?lineOf(g,room):null;
  if(!line)return status.detail;
  if(room?.linePolicy&&!job.handoff){
    const pick=selectorStatus(g,room.id)?.choice;
    if(pick?.current.id===job.id)return "Dopo il lotto passa "+pick.target.client+". Fine stimata per "+job.client+" a S"+pick.resume+".";
  }
  if(job.handoff){
    const target=g.jobs.find(j=>j.id===job.handoff!.jobId);
    if(!target)return status.detail;
    const issue=switchReadiness(g,job,target);
    if(issue)return "Cambio a rischio. "+issue;
    const weeks=productionQueuePlan(g).activeFinish[job.id];
    if(weeks===undefined||!Number.isFinite(weeks))return status.detail;
    return "Dopo questo lotto passa "+target.client+". Fine stimata per "+job.client+" a S"+(g.week+weeks)+".";
  }
  const weeks=Math.max(1,Math.ceil(remainingLineWeeks(g,job,line)));
  return `${status.detail} Circa ${weeks} sett. di lavoro sulla linea, oltre a eventuali attese del controllo.`;
}

/** Campus reliability uses live QC/support; line-specific instruments only affect that line. */
export function coverage(g: Game, roomId?:string) {
  let score = 20 + g.quality * 0.45;
  const basic=operationalLevel(g,"bilancia");
  if(basic>0)score+=4+Math.max(0,basic-1)*BALANCE.session.calibrationCoverage;
  score+=7*operationalLevel(g,"hplc");
  score+=5*operationalLevel(g,"micro");
  if(operationalLevel(g,"climatica"))score+=6;
  if(hasTech(g,"analitica"))score+=8;
  if(hasMastery(g,"analitica"))score+=5;
  if(roomId&&operationalLevel(g,"ipc",roomId))score+=3;
  if(itemOn(g,"registro"))score+=2;
  if(!itemOn(g,"gabbia"))score-=4;
  if(hasVeteran(g,"qa_falcon"))score+=2;
  if(g.staff.some(s=>s.trait==="calmo"&&s.role==="qa"&&!s.course&&!s.recovery&&g.rooms.some(r=>r.id===s.roomId&&qcServiceBudget(g,r).capacity>0)))score+=1;
  return clamp(score,0,100);
}

function have(g: Game, key: MatKey | "vials") {
  return key === "api" ? g.api : key === "solvent" ? g.solvent : key === "eccipient" ? g.eccipient : g.vials;
}
function add(g: Game, key: MatKey | "vials", n: number) {
  if (key === "api") g.api += n;
  else if (key === "solvent") g.solvent += n;
  else if (key === "eccipient") g.eccipient += n;
  else g.vials += n;
}
const LOT_MATERIALS = ["api", "solvent", "eccipient", "vials"] as const;
export type MaterialBlock="storage"|"manual"|"cash";
export function materialReadiness(g:Game,job:Offer){
  const shortages=LOT_MATERIALS.map(key=>({key,need:Math.max(0,job[key]-have(g,key)),stock:have(g,key),required:job[key],capacity:capOf(g,key)}));
  const storage=shortages.find(s=>s.need>0&&s.capacity<s.required);
  const manual=shortages.find(s=>s.need>0&&!g.autoBuy);
  const cost=shortages.reduce((sum,{key,need})=>sum+need*(key==="api"?apiPrice(g):matPrice(g,key)),0);
  const reason:MaterialBlock|null=storage?"storage":manual?"manual":cost>0&&g.cash<cost?"cash":null;
  const missing=storage??manual??(reason==="cash"?shortages.find(s=>s.need>0):undefined);
  const label={api:"Materiali base",solvent:"Solvente",eccipient:"Eccipiente",vials:"Flaconi"} as const;
  const detail=reason==="storage"&&missing?.key==="vials"?
    `Flaconi · ${missing.required} richiesti, ${missing.capacity} posti attivi. Controlla il freezer e la corrente nella Cella frigo.`:
    reason==="storage"&&missing?`${label[missing.key]}: servono ${missing.required}, spazio disponibile ${missing.capacity}. Amplia il magazzino.`:reason==="manual"&&missing?`${label[missing.key]}: ${missing.stock}/${missing.required}. Riattiva il riordino o acquista le scorte.`:reason==="cash"?`Servono ${euro(cost)} per il prossimo lotto. Controlla la cassa.`:cost>0?`Riordino automatico per il prossimo lotto: ${euro(cost)}.`:"Materiali disponibili.";
  return {shortages,cost,missing,reason,detail,ready:reason===null};
}
const materialPlan=materialReadiness;
function reserveLotMaterials(g:Game,job:Job,preview?:LineTurn){
  if(job.materialsReserved)return true;
  const plan=materialPlan(g,job);
  // A fast line may reach a second batch. Only show the current lot on its ticket.
  if(preview&&!preview.materials.has(job.id)){
    const missing=plan.missing;
    if(missing&&plan.reason==="manual"){
      const usedBy=[...preview.materials].filter(([,prior])=>prior.ready&&prior.shortages.some(s=>s.key===missing.key&&s.required>s.need));
      const first=usedBy.length===1?g.jobs.find(j=>j.id===usedBy[0]![0]):undefined;
      const label=missing.key==="api"?"Materiali base":MAT_LABEL[missing.key];
      const shortage=missing.need===1?"manca 1 unità":"mancano "+missing.need+" unità";
      const other=first&&first.client!==job.client?first.client:"gli altri ordini";
      const item=label.toLocaleLowerCase("it");
      plan.detail=usedBy.length?
        "Dopo "+other+" "+shortage+" di "+item+" per "+job.client+".":
        "Per questo lotto "+shortage+" di "+item+".";
    }
    preview.materials.set(job.id,plan);
  }
  if(!plan.ready)return false;
  if(plan.cost>0){
    postCash(g,"materials",-plan.cost);
    const units=plan.shortages.find(s=>s.key==="api")?.need??0;
    if(!preview)countPurchase(g,units,winterExtra(g,units));
  }
  for(const {key,need} of plan.shortages)add(g,key,need-job[key]);
  job.materialsReserved=true;
  return true;
}

/** Completed work during the reported week, not a simultaneous station reservation. */
export type ProductionWork = {
  lotId:string;jobId:string;sourceRoomId:string;roomId:string;phase:Step;
  stationIndex:number;staffId:string;supportIds:string[];amount:number;
};
export type ProductionReport = {
  week:number; qcCapacity:number; qcUsed:number; waitingQC:number;
  deliveries:{jobId:string; lotId:string; lotNumber?:number; client:string; roomId:string; amount:number; paidNow:boolean; amountDue?:number; clientId?:string; onTime?:boolean; intro?:boolean; promise?:PromiseResult; legacyTrustDelta?:number}[];
  scrapped:number;
  qcByRoom?:Record<string,number>;
  rapidByRoom?:Record<string,number>;
  selfChecks?:Record<string,{staffId:string;stationIndex:number;weeks:number}>;
  qcTravelByLine?:Record<string,number>;
  changeoverSavings?:Record<string,number>;
  supervision?:{centerId:string;lineId:string;jobId:string;staffId:string;time:number;bonus:number};
  switchTime?:Record<string,number>;
  lineChanges?:{roomId:string;from:string;to:string;delegated?:true}[];
  rackSavings?:Record<string,number>;
  supplies?:{lotId:string;fromRoomId:string;toRoomId:string;materials:MatKey[];steps:number}[];
  work?:ProductionWork[];
  staffWorkTime?:Record<string,number>;
  staffRestTime?:Record<string,number>;
  staffLoungeVisits?:Record<string,LoungeVisit>;
  loungeMisses?:Record<string,number>;
  handoffs?:{lotId:string;fromRoomId:string;toRoomId:string}[];
};
export function lotProgress(job:Job){
  if(job.status!=="active")return 0;
  const index=Math.max(0,STEPS.indexOf(job.step??"reazione"));
  return (index+clamp(job.progress??0,0,1))/STEPS.length;
}
export function lotId(job:Job){
  return job.id+":L"+String(job.done+job.scrap+1).padStart(3,"0");
}
const STEPS: Step[] = ["reazione", "filtro", "rilascio"];

function filterOn(g: Game, room: Room, kind: "pilot" | "plant" | "sterile") {
  if (kind === "sterile") return room.slots.some((slot, index) => slot.item?.defId === "isolatore" && gearOn(g, room.id, index));
  const id = kind === "pilot" ? "filtro-pilota" : "filtro";
  return room.slots.some((slot, index) => slot.item?.defId === id && gearOn(g, room.id, index));
}

export function productionStationIndex(g:Game,room:Room,phase:Step):number|null{
  const reactor=room.type==="pilot"?"reattore":room.type==="plant"?"reattore-gmp":room.type==="sterile"?"bioreattore":null;
  if(!reactor||phase==="rilascio")return null;
  const filter=room.type==="pilot"?"filtro-pilota":room.type==="plant"?"filtro":"isolatore";
  const find=(id:string)=>room.slots.findIndex((s,i)=>s.item?.defId===id&&gearOn(g,room.id,i));
  const preferred=phase==="filtro"?find(filter):-1;
  const index=preferred>=0?preferred:find(reactor);
  return index>=0?index:null;
}
function budgetCapacity(
  stations:readonly {left:number;rapid:boolean}[],
  analysts:readonly {left:number}[],
  preferRapid:boolean,
  eligible:boolean,
){
  const factor=BALANCE.production.qcRapidAnalystFactor;
  const analystLeft=analysts.reduce((n,a)=>n+Math.max(0,a.left),0);
  const univLeft=stations.reduce((n,s)=>n+(!s.rapid?Math.max(0,s.left):0),0);
  if(!eligible)return Math.min(univLeft,analystLeft);
  const rapidLeft=stations.reduce((n,s)=>n+(s.rapid?Math.max(0,s.left):0),0);
  if(preferRapid){
    const rapidShare=Math.min(rapidLeft,analystLeft/factor);
    const restAnalyst=Math.max(0,analystLeft-rapidShare*factor);
    return rapidShare+Math.min(univLeft,restAnalyst);
  }
  const univShare=Math.min(univLeft,analystLeft);
  const restAnalyst=Math.max(0,analystLeft-univShare);
  return univShare+Math.min(rapidLeft,restAnalyst/factor);
}
export function qcServiceBudget(g:Game,room:Room,actualWeek=false,rest:RestPlan={},needsEnabled=false){
  const stations:{index:number;left:number;rapid:boolean}[]=[];
  const analysts:{id:string;left:number;rate:number}[]=[];
  const preferRapid=room.type==="qc"&&!!room.rapidLane;
  const dedicated=room.type==="verification"?verificationTeam(g,room):null;
  if(dedicated?!dedicated.active:room.type!=="qc"||!roomOnline(g,room)||room.halt>0)return {stations,analysts,capacity:0,universalCapacity:0,rapidCapacity:0,preferRapid};
  const b=BALANCE.production;
  const speed=dedicated?.speed??1;
  if(dedicated)stations.push({index:dedicated.station,left:BALANCE.verification.capacity*speed,rapid:false});
  else
  room.slots.forEach((slot,index)=>{
    if(!slot.item||!gearOn(g,room.id,index))return;
    const rapid=slot.item.defId==="analizzatore-rapido";
    const left=slot.item.defId==="bilancia"?b.qcBasicCapacity+Math.max(0,slot.item.level-1)*BALANCE.session.calibrationCapacity:slot.item.defId==="hplc"?b.qcHplcCapacityPerLevel*slot.item.level:rapid?(hasMastery(g,"rapida")?b.qcRapidMasteryCapacity:b.qcRapidCapacity):0;
    if(left>0)stations.push({index,left,rapid});
  });
  const crew=dedicated?.analyst?[dedicated.analyst]:staffIn(g,room.id,"qa");
  for(const s of crew){
    const rate=speed*b.qcAnalystCapacity*(0.85+0.05*s.skill)*(1+qualificationBonus(g,s,room))*(actualWeek?serviceEfficiency(s,needsEnabled):1);
    const left=rate*(actualWeek?serviceTime(g,s.id,rest):1);
    if(left>0)analysts.push({id:s.id,left,rate});
  }
  const capacity=budgetCapacity(stations,analysts,preferRapid,true);
  const universalCapacity=budgetCapacity(stations,analysts,preferRapid,false);
  const rapidCapacity=stations.reduce((n,s)=>n+(s.rapid?s.left:0),0);
  analysts.sort((a,b)=>a.id.localeCompare(b.id));
  return {stations,analysts,capacity,universalCapacity,rapidCapacity,preferRapid};
}
/** Connected seats are reserved once per week. Coffee changes recovery, never capacity. */
export function loungeSeats(g:Game):LoungeSeat[]{
  const seats:LoungeSeat[]=[];
  for(const room of g.rooms.filter(r=>(r.type==="lounge"||r.type==="canteen"||r.type==="cafe"||r.type==="arcade")&&roomOnline(g,r)&&r.halt<=0)){
    if(room.type==="cafe"){
      if(!serviceBlock(g,room))seats.push({roomId:room.id,stationIndex:room.slots.findIndex(s=>s.item?.defId==="banco-rapido"),seat:0,quick:true,recovery:hasMastery(g,"pause")?ESPRESSO_RECOVERY.mastered:ESPRESSO_RECOVERY.base,moraleBonus:3+roomDecorState(g,room).comfort.moraleLift});
      continue;
    }
    if(room.type==="arcade"){
      const comfortBonus=roomDecorState(g,room).comfort.moraleLift;
      const mastered=hasMastery(g,"socialita");
      const recovery=mastered?BALANCE.welfare.socialMasteryRecovery:BALANCE.welfare.socialBaseRecovery;
      const socialBonus=mastered?BALANCE.welfare.socialMasteryMorale:BALANCE.welfare.socialBaseMorale;
      room.slots.forEach((s,i)=>{
        const id=s.item?.defId;
        if((id!=="tavolo-gioco"&&id!=="cabinato")||!gearOn(g,room.id,i))return;
        for(let seat=0;seat<2;seat++){
          seats.push({roomId:room.id,stationIndex:i,seat,social:true,socialBonus,recovery,moraleBonus:8+comfortBonus});
        }
      });
      continue;
    }
    const coffee=room.slots.some((s,i)=>s.item?.defId==="caffe"&&gearOn(g,room.id,i));
    const food=room.slots.some((s,i)=>s.item?.defId==="bancone-mensa"&&gearOn(g,room.id,i));
    const comfortBonus=roomDecorState(g,room).comfort.moraleLift;
    room.slots.forEach((s,i)=>{
      const id=s.item?.defId,capacity=welfareCapacity(id);
      const meal=id==="tavolo-mensa";
      if(!capacity||(meal?!food||room.type!=="canteen":room.type!=="lounge")||!gearOn(g,room.id,i))return;
      const reading=id==="angolo-lettura"?{reading:magazine(g,room)??READINGS[0],readingBonus:hasMastery(g,"benessere")?5:3}:{};
      const recovery=reading.reading?80:meal||coffee?120:id==="poltrona"?115:100;
      for(let seat=0;seat<capacity;seat++){
        seats.push({roomId:room.id,stationIndex:i,seat,recovery,...reading,moraleBonus:(meal?4:8)+comfortBonus});
      }
    });
  }
  return seats;
}
export function qcRoomCapacity(g:Game,room:Room,order?:Pick<Offer,"contractKind"|"clauses">){
  if(room.type==="verification"&&(!order||rapidEligible(order)))return 0;
  const budget=qcServiceBudget(g,room);
  return order&&!rapidEligible(order)?budget.universalCapacity:budget.capacity;
}
/** Consume both finite resources for each actual QC share. All entries are sequential work, not parallel locks. */
function recordQCWork(
  budget:ReturnType<typeof qcServiceBudget>,
  amount:number,
  eligible:boolean,
  preferRapid:boolean,
  base:Omit<ProductionWork,"stationIndex"|"staffId"|"amount">,
  out:ProductionWork[],
  staffWorkTime:Record<string,number>,
){
  const factor=BALANCE.production.qcRapidAnalystFactor;
  let left=amount,rapidUsed=0;
  while(left>1e-10){
    const pick=(rapid:boolean)=>budget.stations.find(s=>s.rapid===rapid&&s.left>1e-10);
    const station=eligible?(preferRapid?(pick(true)??pick(false)):(pick(false)??pick(true))):pick(false);
    const analyst=budget.analysts.find(a=>a.left>1e-10);
    if(!station||!analyst)break;
    const rateFactor=station.rapid?factor:1;
    const share=Math.min(left,station.left,analyst.left/rateFactor);
    const spend=share*rateFactor;
    out.push({...base,stationIndex:station.index,staffId:analyst.id,amount:share});
    staffWorkTime[analyst.id]=(staffWorkTime[analyst.id]??0)+spend/analyst.rate;
    if(station.rapid)rapidUsed+=share;
    station.left-=share;analyst.left-=spend;left-=share;
  }
  return rapidUsed;
}
export function qcCapacity(g:Game,order?:Pick<Offer,"contractKind"|"clauses">){return g.rooms.reduce((sum,room)=>sum+qcRoomCapacity(g,room,order),0);}
export function releaseReady(g:Game,order?:Pick<Offer,"contractKind"|"clauses">){return qcCapacity(g,order)>0;}

export type ProductionIssue="line"|"storage"|"manual"|"cash"|"qc"|"queue"|null;
export function productionStatus(g:Game,job:Job,turn?:LineTurn):{label:string;detail:string;blocked:boolean;roomId:string|null;progress:number;issue:ProductionIssue}{
  const progress=lotProgress(job);
  const room=g.rooms.find(r=>r.id===job.roomId);
  const result=(label:string,detail:string,blocked=false,roomId:string|null=room?.id??null,issue:ProductionIssue=null)=>({label,detail,blocked,roomId,progress,issue});
  const material=()=>{const p=turn?.materials.get(job.id)??materialReadiness(g,job);if(p.ready)return null;const target=p.reason==="storage"?g.rooms.find(r=>r.type===(p.missing?.key==="vials"?"cold":"warehouse"))?.id:null;return result(p.reason==="cash"?"Cassa insufficiente":p.reason==="storage"?(p.missing?.key==="vials"?"Cella frigo insufficiente":"Magazzino insufficiente"):"Mancano materiali",p.detail,true,target??null,p.reason);};
  if(job.status!=="active"){
    const source=lineSwitchSource(g,job.id);
    if(source){
      const issue=switchReadiness(g,source,job);
      if(issue)return material()??result("Cambio a rischio",issue,true,source.roomId,"line");
      return result("Cambio programmato","Dopo la consegna del lotto di "+source.client+".",false,source.roomId,"queue");
    }
    const lines=deskLines(g,job.tier).filter(l=>!job.prefer||l.id===job.prefer);
    const live=lines.filter(l=>l.operational);
    if(!live.length){const target=lines.find(l=>l.fit)??lines[0];return result("In attesa di una linea",target?.why??"Costruisci e prepara una linea adatta.",true,target?.id??null,"line");}
    const block=material();if(block)return block;
    const projected=productionQueuePlan(g).assignments[job.id];
    const target=live.find(l=>l.id===projected)??live.find(l=>l.ready)??live[0]!;
    return result("In coda",target.ready?"Attende il prossimo turno di produzione.":"La linea è occupata. Parte quando si libera.",false,target.id,"queue");
  }
  const running=room&&lineOf(g,room);
  if(!room||!running||(job.switchSetup&&!fitsTier(job.tier,running.kind,running.m))){
    const line=deskLines(g,job.tier).find(l=>l.id===room?.id);
    return result("Produzione ferma",line?.why??"Controlla personale, macchinari e collegamenti.",true,room?.id??null,"line");
  }
  const operators=staffIn(g,room.id,"operator");
  if(operators.every(s=>g.staffMotion?.[s.id]?.state==="blocked"))return result("Operatore bloccato","Ripristina un percorso dalla posizione del dipendente alla linea.",true,room.id,"line");
  if(job.step!=="rilascio"&&operators.every(s=>g.staffMotion?.[s.id]?.access?.phase==="queue"))return result("Coda allo spogliatoio","Il monitoraggio accessi alimentato permette due ingressi a settimana.",false,g.rooms.find(r=>r.type==="gown")?.id??room.id,"queue");
  if(job.step!=="rilascio"&&operators.every(s=>["walking","blocked"].includes(g.staffMotion?.[s.id]?.state??"")))return result("Operatore in arrivo","La linea parte quando l'operatore raggiunge la stanza.",false,room.id,"queue");
  if(job.step==="reazione"&&!job.materialsReserved){const block=material();if(block)return block;}
  if(job.switchSetup)return result("Cambio ordine",switchShare(g,job)<.25?"La squadra dedica un ottavo del turno al cambio, poi avvia il lotto.":"La squadra dedica un quarto del turno al cambio, poi avvia il lotto.");
  if(job.step==="rilascio"){
    const qc=availableQcRoutes(g,room.id,job)[0]?.lab;
    if(!qc){
      if(!rapidEligible(job)&&qcCapacity(g)>0)return result("Richiede postazione universale","L’Analizzatore rapido rifiuta i contratti specialistici. Attiva una Bilancia o un HPLC.",true,g.rooms.find(r=>r.type==="qc")?.id??null,"qc");
      return result("In attesa del controllo","Prepara un laboratorio con attrezzatura e analista.",true,g.rooms.find(r=>r.type==="qc")?.id??null,"qc");
    }
    const analysts=g.rooms.filter(r=>qcRoomCapacity(g,r,job)>0).flatMap(r=>staffIn(g,r.id,"qa"));
    if(analysts.every(s=>g.staffMotion?.[s.id]?.state==="blocked"))return result("Analisti bloccati","Ripristina il percorso verso il laboratorio.",true,qc.id,"qc");
    if(analysts.every(s=>["walking","blocked"].includes(g.staffMotion?.[s.id]?.state??"")))return result("Analista in arrivo","Il controllo parte quando arriva un analista.",false,qc.id,"queue");
    const report=g.productionReport,capacity=qcCapacity(g,job);
    const used=report?.qcByRoom?g.rooms.reduce((n,r)=>n+(qcRoomCapacity(g,r,job)>0?report.qcByRoom?.[r.id]??0:0),0):report?.qcUsed??0;
    if(report?.week===g.week&&used>=capacity-1e-8&&report.waitingQC>0)return result("Controllo occupato","Il QC sta smaltendo la coda. Amplialo se necessario.",false,qc.id,"queue");
    if(qc.type==="verification")return result("Sala verifiche","Controllo specialistico affidato alla sala.",false,qc.id);
    return result("Controllo","Il lotto attende o sta ricevendo la verifica finale.",false,qc.id);
  }
  return result("Produzione",job.step==="filtro"&&!filterOn(g,room,lineOf(g,room)!.kind)?"Filtrazione lenta: un filtro in linea riduce l’attesa.":"Il lotto è in lavorazione.");
}
export function productionOverview(g:Game,turn?:LineTurn){
  const statuses=g.jobs.map(job=>({job,status:productionStatus(g,job,turn)}));
  const capacity=qcCapacity(g);
  return {active:g.jobs.filter(j=>j.status==="active").length,queued:g.jobs.filter(j=>j.status==="queued").length,waitingQC:g.jobs.filter(j=>j.status==="active"&&j.step==="rilascio").length,capacity,blocked:statuses.filter(x=>x.status.blocked),busy:g.rooms.filter(r=>g.jobs.some(j=>j.status==="active"&&j.roomId===r.id)).length,lines:g.rooms.filter(r=>lineOf(g,r)!==null).length};
}

function stepMul(g: Game, room: Room, kind: "pilot" | "plant" | "sterile", step: Step, order?:Offer) {
  if (step === "reazione") return 1;
  if (step === "filtro") {
    const equipped=filterOn(g,room,kind);
    const layoutFactor=equipped&&kind==="pilot"&&g.layoutVersion===2?pilotTransfer(room).factor:1;
    return equipped?BALANCE.production.filterWithEquipment*layoutFactor:BALANCE.production.filterWithoutEquipment;
  }
  return releaseReady(g,order) ? BALANCE.production.releaseRate : 0;
}

export function chainNote(g: Game, job: Job) {
  const step = job.step ?? "reazione";
  if (job.status !== "active" || !job.roomId) return null;
  const room = g.rooms.find((item) => item.id === job.roomId);
  const line = room ? lineOf(g, room) : null;
  if (!room || !line) return "La linea è spenta. La data scorre lo stesso.";
  if (step === "reazione") return "In reazione. Il materiale si consuma qui.";
  if (step === "filtro") return filterOn(g, room, line.kind) ? "Nel filtro." : "Nel filtro, lento: manca il filtro in linea.";
  return releaseReady(g,job) ? "Controllo finale in corso." : "Lotto in attesa. Collega il laboratorio di controllo qualità e assegna un analista.";
}

function produce(g: Game, preview?:LineTurn) {
  heal(g);
  const needsEnabled=g.stats.batches>0;
  const staffLoungeVisits:Record<string,LoungeVisit>={};
  const seats=loungeSeats(g);
  const loungeMisses:Record<string,number>={};
  const staffRestTime=planStaffRest(g,seats,staffLoungeVisits,loungeMisses);
  const labs=g.rooms.map(room=>{
    const rack=qcRack(room),prior=rack?.prep;
    if(rack)delete rack.prep;
    const selfCheckIndex=room.slots.findIndex((s,i)=>s.item?.defId==="autoverifica"&&gearOn(g,room.id,i));
    return {id:room.id,room,rack,prior,selfCheckIndex,...qcServiceBudget(g,room,true,staffRestTime,needsEnabled)};
  }).filter(l=>l.capacity>0);
  const nav=campusNavigation(g);
  const labOrder=new Map<string,{lab:typeof labs[number];steps:number}[]>();
  const labsFor=(roomId:string,ordinary:boolean)=>{
    const key=(ordinary?"standard:":"specialist:")+roomId;
    const cached=labOrder.get(key);if(cached)return cached;
    const compatible=labs.filter(l=>ordinary?l.room.type!=="verification":l.universalCapacity>0);
    const ordered=preferVerification(qcRoutes(nav,roomId,compatible),l=>l.room.type==="verification");
    labOrder.set(key,ordered);return ordered;
  };
  const qcByRoom:Record<string,number>={};
  const handoffs:NonNullable<ProductionReport['handoffs']>=[];
  const actualWork:ProductionWork[]=[];
  const staffWorkTime:Record<string,number>={};
  const report:ProductionReport={week:g.week,qcCapacity:0,qcUsed:0,waitingQC:0,deliveries:[],scrapped:0,qcByRoom,handoffs,work:actualWork,staffWorkTime,staffRestTime,staffLoungeVisits,loungeMisses};
  g.productionReport=report;
  // Execute queued QC self-checks BEFORE lot release so analyst cost is real and report.qcCapacity stays exact.
  const checkedNow=new Set<string>();
  for(const room of g.rooms){
    if(room.type!=="qc"||!room.selfCheckQueued)continue;
    delete room.selfCheckQueued;
    const block=selfCheckBlock(g,room);
    const lab=labs.find(l=>l.id===room.id);
    const analyst=!block&&lab?lab.analysts.find(a=>a.left>=BALANCE.production.qcSelfCheckWork-1e-9):undefined;
    if(block||!lab||!analyst||lab.selfCheckIndex<0){
      const issue=block??"Capacità analista insufficiente nel turno.";
      room.selfCheckLog={week:g.week,issue,weeks:0};
      pushLog(g,"Autoverifica QC saltata. "+issue,"bad");
      continue;
    }
    const cost=BALANCE.production.qcSelfCheckWork;
    analyst.left=Math.max(0,analyst.left-cost);
    staffWorkTime[analyst.id]=(staffWorkTime[analyst.id]??0)+cost/analyst.rate;
    lab.capacity=budgetCapacity(lab.stations,lab.analysts,lab.preferRapid,true);
    lab.universalCapacity=budgetCapacity(lab.stations,lab.analysts,lab.preferRapid,false);
    const weeks=selfCheckDuration(g);
    room.selfCheckLeft=weeks;
    g.selfChecked=true;
    checkedNow.add(room.id);
    room.selfCheckLog={week:g.week,issue:null,weeks,worker:analyst.id};
    (report.selfChecks??={})[room.id]={staffId:analyst.id,stationIndex:lab.selfCheckIndex,weeks};
    pushLog(g,"Autoverifica QC completata · −"+Math.round(selfCheckRiskBonus(g)*100)+"% rischio scarti per "+weeks+" sett.","good");
  }
  report.qcCapacity=labs.reduce((sum,l)=>sum+l.capacity,0);
  for (const job of g.jobs) {
    if (job.ownProductId || job.done >= job.batches || g.week <= job.due) continue;
    if (g.week <= job.due + 4) g.reputation = clamp(g.reputation - 1, 0, 100);
    if (job.clauses.penalty && !job.lateHit) {
      const hit = latePenaltyFor(job, g);
      postCash(g, "penalties", -(hit));
      job.lateHit = true;
      pushLog(g, `${job.client}: penale di ritardo ${euro(hit)}.`, "bad");
    } else if (g.week === job.due + 1) pushLog(g, `${job.client} è oltre la data.`, "bad");
  }
  const dispatch=dispatchQueue(g);
  if(preview)preview.starts=dispatch.starts;
  for(const job of dispatch.queue){
    const roomId=dispatch.starts.get(job.id);
    if(roomId){job.roomId=roomId;job.status="active";}
  }
  const blister = operationalLevel(g, "blister");
  const commercial = sellerOn(g);
  // Give existing QC work priority; then earlier deadlines, stable order.
  const ordered=[...g.jobs].sort((a,b)=>Number(b.step==="rilascio")-Number(a.step==="rilascio")||compareJobDeadline(a,b));
  // Rapid lane policy: when enabled on a QC with an active rapid analyzer, serve standard lots ahead of specialist lots.
  for(const lab of labs){
    if(!lab.preferRapid||lab.rapidCapacity<=0)continue;
    const slots:number[]=[];
    ordered.forEach((j,i)=>{
      if(j.status==="active"&&j.step==="rilascio"&&j.roomId&&labsFor(j.roomId,rapidEligible(j))[0]?.lab.id===lab.id)slots.push(i);
    });
    if(slots.length<2)continue;
    const jobs=slots.map(i=>ordered[i]!);
    const reordered=[...jobs.filter(rapidEligible),...jobs.filter(j=>!rapidEligible(j))];
    slots.forEach((idx,k)=>{ordered[idx]=reordered[k]!;});
  }
  // Reorder only the release slots sharing this first available QC (explicit pin still overrides rapid lane).
  const sorters=gearList(g,"smistatore");
  for(const {room,item,index} of sorters){
    const target=item.priority;
    if(!target||!gearOn(g,room.id,index))continue;
    const slots:number[]=[];
    ordered.forEach((j,i)=>{
      if(j.status==="active"&&j.step==="rilascio"&&j.roomId&&labsFor(j.roomId,rapidEligible(j))[0]?.lab.id===room.id)slots.push(i);
    });
    const pos=slots.findIndex(i=>ordered[i]!.id===target.jobId&&(target.lotId===lotId(ordered[i]!)||hasMastery(g,"campioni")));
    if(pos<1)continue;
    const chosen=ordered[slots[pos]!]!;
    for(let k=pos;k>0;k--)ordered[slots[k]!]=ordered[slots[k-1]!]!;
    ordered[slots[0]!]=chosen;
  }
  const watch=g.rooms.some(r=>r.automationTarget)?automationStatus(g):null;
  // startProductionWeek already advanced the week. Compare deadlines from
  // the start of the shift, then commit only after a real delivery.
  const picked=g.rooms.some(r=>r.linePolicy)?selectedChanges(g,g.week-1).choices:null;
  const switches: {active:Job;next:Job;roomId:string;delegated?:true}[]=[];
  for (const job of ordered) {
    if (job.status !== "active" || !job.roomId) continue;
    const room = g.rooms.find((r) => r.id === job.roomId);
    const line = room ? lineOf(g, room) : null;
    if (!room || !line) continue;
    // A replacement between delivery and starting the new lot can be weaker.
    if (job.switchSetup && !fitsTier(job.tier,line.kind,line.m)) continue;
    const proc = g.processes.find((item) => item.id === job.processId);
    const practiced = 1 + ((proc?.known ?? 0) / 100) * BALANCE.production.learningSpeed;
    // Each phase consumes actual time and rechecks its own prerequisites.
    // Legacy saves may contain excess progress from the former carry-over model.
    job.progress = clamp(job.progress, 0, 1);
    const arrived=staffIn(g,room.id,"operator").map(member=>({member,fraction:serviceTime(g,member.id,staffRestTime)})).filter(x=>x.fraction>0).sort((a,b)=>b.fraction-a.fraction||a.member.id.localeCompare(b.member.id));
    if(!arrived.length)continue;
    let remaining=arrived[0]!.fraction;
    const crew=arrived.map(x=>x.member);
    const total=arrived.reduce((n,x)=>n+x.fraction,0);
    const skill=arrived.reduce((n,x)=>n+x.member.skill*x.fraction,0)/total;
    const effectiveCrew=crewSpeed(g,crew,skill);
    const efficiency=arrived.reduce((n,x)=>n+x.fraction*serviceEfficiency(x.member,needsEnabled)*operatorFactor(g,x.member,room),0)/total;
    const effectiveVelocity=line.vel*effectiveCrew/crewMul(g,room)*efficiency;
    const supply=supplyPlan(g,room,job);
    let warned = false;
    while (remaining > 1e-9 && job.done < job.batches) {
      if(job.step==="reazione"&&!job.materialsReserved){
        if(!reserveLotMaterials(g,job,preview)){
          if(!warned&&g.week%3===0)pushLog(g,`${job.client}: ${materialReadiness(g,job).detail}`,"bad");
          warned=true;
          break;
        }
        // Exactly one trip per source on successful reservation, never on a replan.
        for(const route of supply.routes){
          (report.supplies??=[]).push({lotId:lotId(job),fromRoomId:route.sourceId,toRoomId:room.id,materials:route.materials,steps:route.steps});
        }
      }
      const mul = stepMul(g, room, line.kind, job.step ?? "reazione",job);
      if (mul <= 0) {
        if (g.week % 2 === 0) {
          const gain = nudgeRival(g, 0.35);
          pushLog(g, `Lotto per ${job.client} in quarantena.${gain ? " Un rivale prende quota." : ""}`, "bad");
        }
        break;
      }
      if(job.switchSetup){
        // Only the first productive shift pays, after travel and supplies.
        const spent=remaining*switchShare(g,job);
        for(const entry of arrived){
          const time=arrivedWorkTime(remaining,spent,entry.fraction);
          if(time>0)staffWorkTime[entry.member.id]=(staffWorkTime[entry.member.id]??0)+time;
        }
        (report.switchTime??={})[room.id]=spent;
        remaining-=spent;
        delete job.switchSetup;
        delete job.delegatedSetup;
      }
      const reduction=changeoverShare(g,room,job);
      const setup=job.step==="reazione"?(1-supply.saving)*(1-reduction):1;
      // Supervision can begin part way through a shift. Split at the
      // operator's arrival instead of crediting their time spent walking.
      const support=watch?.active&&watch.line===room&&job.step!=="rilascio" ? watch : null;
      const beforeArrival=support?.operator ? Math.max(0,remaining-staffWorkFraction(g,support.operator.id)):0;
      const bonus=beforeArrival>1e-9?0:(support?.bonus??0);
      const baseRate=effectiveVelocity*BALANCE.production.workRate*mul*practiced/setup*(job.step==="rilascio"?1:priorityRate(g,job)*(1+bonus));
      const checking=job.step==="rilascio";
      const eligible=rapidEligible(job);
      // Charge only the part of the lot actually handled by this lab. When it
      // fills up, the next iteration spends the remaining time on the next route.
      const route=checking?labsFor(room.id,eligible).find(({lab})=>budgetCapacity(lab.stations,lab.analysts,lab.preferRapid,eligible)>1e-9):undefined;
      if(checking&&!route){
        // Only a saturated reachable lab compatible with this job can take a sample. A rapid-only QC never stages a specialist lot.
        const rack=!job.intro&&labsFor(room.id,eligible).find(({lab})=>lab.rack&&!lab.rack.prep&&(eligible||lab.universalCapacity>0))?.lab.rack;
        if(rack){
          const {maxWeeks,maxShare}=BALANCE.production.qcRack;
          const weeks=Math.min(remaining,maxWeeks,(1-job.progress)*maxShare/baseRate);
          if(weeks>1e-9){
            rack.prep={lotId:lotId(job),week:g.week,weeks,share:1-job.progress};
            for(const entry of arrived){
              const time=arrivedWorkTime(remaining,weeks,entry.fraction);
              if(time>0)staffWorkTime[entry.member.id]=(staffWorkTime[entry.member.id]??0)+time;
            }
          }
        }
        break;
      }
      const travel=route&&usesQcRouting(g,job)?transferWeeks(route.steps):0;
      const credit=route?rackCredit(route.lab.prior,job,g.week-1,1/baseRate):0;
      const saving=credit>0?credit/(1-job.progress):0;
      const checkRate=route?.lab.room.type==="verification"?baseRate*verificationTeam(g,route.lab.room).speed:baseRate;
      const rate=travel||saving?1/(1/checkRate+travel-saving):checkRate;
      const labLeft=route?budgetCapacity(route.lab.stations,route.lab.analysts,route.lab.preferRapid,eligible):0;
      const available=route?Math.min(remaining,labLeft/rate):beforeArrival>1e-9?beforeArrival:remaining;
      if(available<=1e-9)break;
      const before=job.progress;
      const work=spendPhaseTime(before,rate,available);
      if(route){
        const {lab}=route;
        const share=Math.max(0,work.progress-before);
        if(share<=0&&!work.completed)break;
        if(saving>0){
          const savings=report.rackSavings??={};
          savings[lab.id]=(savings[lab.id]??0)+saving*share;
          lab.prior=undefined;
        }
        if(lab.room.type==="verification"&&share>1e-9)g.specialistChecked=true;
        report.qcUsed+=share;
        if(travel>0){
          const times=report.qcTravelByLine??={};
          times[room.id]=(times[room.id]??0)+travel*share;
        }
        if(share>0&&before<=1e-9&&!handoffs.some(h=>h.lotId===lotId(job)))handoffs.push({lotId:lotId(job),fromRoomId:room.id,toRoomId:lab.id});
        qcByRoom[lab.id]=(qcByRoom[lab.id]??0)+share;
        const rapidUsed=recordQCWork(lab,share,eligible,lab.preferRapid,{lotId:lotId(job),jobId:job.id,sourceRoomId:room.id,roomId:lab.id,phase:"rilascio",supportIds:[]},actualWork,staffWorkTime);
        if(rapidUsed>1e-9){
          g.rapidAnalyzed=true;
          const rapid=report.rapidByRoom??={};
          rapid[lab.id]=(rapid[lab.id]??0)+rapidUsed;
        }
      }else if(work.progress>before&&crew[0]){
        const spent=available-work.remaining;
        if(bonus>0&&support?.operator&&support.room&&spent>0){
          const staffId=support.operator.id;
          staffWorkTime[staffId]=(staffWorkTime[staffId]??0)+spent;
          const log=report.supervision??={centerId:support.room.id,lineId:room.id,jobId:job.id,staffId,time:0,bonus};
          log.time+=spent;
          g.supervised=true;
        }
        if(reduction>0){
          const saved=report.changeoverSavings??={};
          saved[room.id]=(saved[room.id]??0)+spent*reduction/(1-reduction);
        }
        for(const entry of arrived){
          const time=arrivedWorkTime(remaining,spent,entry.fraction);
          if(time>0)staffWorkTime[entry.member.id]=(staffWorkTime[entry.member.id]??0)+time;
        }
        const stationIndex=productionStationIndex(g,room,job.step);
        if(stationIndex!==null)actualWork.push({lotId:lotId(job),jobId:job.id,sourceRoomId:room.id,roomId:room.id,phase:job.step,stationIndex,staffId:crew[0].id,supportIds:arrived.slice(1).filter(x=>arrivedWorkTime(remaining,spent,x.fraction)>0).map(x=>x.member.id),amount:work.progress-before});
      }
      job.progress=work.progress;
      remaining=Math.max(0,remaining-(available-work.remaining));
      if (!work.completed) {
        if((route||beforeArrival>1e-9)&&remaining>1e-9)continue;
        break;
      }
      if (job.step === "reazione") {
        delete room.changeoverReady;
        job.progress = 0;
        job.step = "filtro";
        continue;
      }
      if (job.step === "filtro") {
        job.progress = 0;
        job.step = "rilascio";
        continue;
      }
      job.progress = 0;
      const fail=riskForLine(g,job,line,route?.lab.room);
      const completedLotId=lotId(job);
      job.materialsReserved=false;
      if (nextRandom(g, g.seq) < fail) {
        report.scrapped++;
        job.scrap += 1;
        if (job.ownProductId) {
          job.step = "reazione";
          g.quality = clamp(g.quality - 1, 0, 100);
          addFloating("Scarto!", "bad", room.c, room.r);
          pushLog(g, `${job.client}: lotto scartato, nessuna unità aggiunta alle scorte.`, "bad");
        } else {
          if (job.partnershipId && g.partnership?.id === job.partnershipId && g.partnership.status === "active") {
            g.partnership.scrapped += 1;
          }
          job.step = "reazione";
          learnProcess(g, job, false);
          g.quality = clamp(g.quality - 2, 0, 100);
          g.reputation = clamp(g.reputation - 2, 0, 100);
          const client = g.clients.find((c) => c.id === job.clientId);
          const beforeScrap = client?.trust;
          if (client) client.trust = clamp(client.trust - BALANCE.clientTrust.scrapLoss, 0, 100);
          const effect = job.promise && client && beforeScrap !== undefined ? " " + trustText(client.trust - beforeScrap) + "." : "";
          nudgeRival(g, 0.5);
          addFloating("Scarto!", "bad", room.c, room.r);
          if (!job.contractKind && job.clauses.penalty && !job.penalScrap) {
            const hit = Math.round((job.pay / job.batches) * BALANCE.production.scrapPenalty * difficultyProfile(g).penaltyMultiplier);
            postCash(g, "penalties", -(hit));
            job.penalScrap = true;
            pushLog(g, `${job.client}: scarto con penale ${euro(hit)}.` + effect, "bad");
          } else pushLog(g, `${job.client} · Lotto scartato ai controlli. Va rifatto.` + effect, "bad");
        }
      } else if (job.ownProductId) {
        job.done += 1;
        job.step = "reazione";
        const ownProd = g.products.find((p) => p.id === job.ownProductId);
        if (ownProd) {
          const added = BALANCE.ownProduct.unitsPerBatch;
          ownProd.stock = clamp((ownProd.stock ?? 0) + added, 0, BALANCE.ownProduct.maxStock);
          ownProd.stockoutWeeks = 0;
          addFloating(`+${added} scorte ${ownProd.code}`, "good", room.c, room.r);
          pushLog(g, `Lotto interno ${ownProd.code} rilasciato: +${added} unità in scorta.`, "good");
        }
        report.deliveries.push({ jobId: job.id, lotId: completedLotId, client: job.client, roomId: room.id, amount: 0, paidNow: false });
        for (const op of staffIn(g, room.id, "operator")) {
          const res = grantStaffWorkXP(op, true);
          if (res.leveledUp) {
            pushLog(g, `${op.name} raggiunge il livello ${res.newSkill}.${res.veteranPerk?" Specializzazione · "+res.veteranPerk.name:""}`, "good");
            addFloating(`▲ ${op.name} L${res.newSkill}`, "gold", room.c, room.r);
          }
        }
        g.quality = clamp(g.quality + BALANCE.quality.cleanLotGain * Math.max(0, 1 - g.quality / 100), 0, 100);
      } else {
        job.done += 1;
        if (job.partnershipId && g.partnership?.id === job.partnershipId && g.partnership.status === "active") {
          g.partnership.delivered += 1;
        }
        job.step = "reazione";
        learnProcess(g, job, true);
        g.stats.batches += 1;
        if(prepareFromDelivery(g,job))pushLog(g,"Il prossimo progetto partirà con il "+preparedPercent(g)+"% della Scoperta già pronto.","good");
        const perLot=Math.floor(job.pay/job.batches);
        let slice=job.contractKind?(job.done===job.batches?job.pay-perLot*(job.batches-1):perLot):Math.round(job.pay/job.batches);
        if(job.intro)g.introState="completed";
        // New signed offers have fixed quoted payout; packaging will become a separate service.
        // Old signed orders retain the legacy bonus rules (only if equipment is operational).
        if(!job.contractKind){
          if (blister) slice = Math.round(slice * (1 + 0.05 * blister));
          if (operationalLevel(g,"astuccio")) slice = Math.round(slice * 1.06);
          if (commercial) slice = Math.round(slice * sellerCut(g,false));
          if (line.kind === "plant" && !line.fill) slice = Math.round(slice * BALANCE.production.unfilledGmpMultiplier);
        }
        const invoice=job.payment ? deliverMilestone(g,job.payment,job.id+":"+job.done,job.client,slice,job.batches-job.done+1) : null;
        if(!invoice)postCash(g,"batches",slice);
        report.deliveries.push({jobId:job.id,lotId:completedLotId,client:job.client,roomId:room.id,
          clientId:job.clientId,lotNumber:job.done,onTime:g.week<=job.due,intro:job.intro,amount:slice,paidNow:!invoice,...(invoice?{amountDue:invoice.amount}:{})});
        g.stats.revenue += slice;
        addFloating(invoice?(invoice.amount?"Da incassare "+euro(invoice.amount):"Già pagato"):"+"+euro(slice), "good", room.c, room.r);

        for (const op of staffIn(g, room.id, "operator")) {
          const res = grantStaffWorkXP(op, true);
          if (res.leveledUp) {
            pushLog(g, `${op.name} raggiunge il livello ${res.newSkill}.${res.veteranPerk?" Specializzazione · "+res.veteranPerk.name:""}`, "good");
            addFloating(`▲ ${op.name} L${res.newSkill}`, "gold", room.c, room.r);
          }
        }

        g.reputation = clamp(g.reputation + 0.5, 0, 100);
        g.quality = clamp(g.quality + BALANCE.quality.cleanLotGain * Math.max(0,1-g.quality/100), 0, 100);
        if (job.done >= job.batches) {
          if(room.type==="pilot")room.changeoverReady=true;
          const client = g.clients.find((c) => c.id === job.clientId);
          if (client) {
            const warm = job.scrap === 0 && g.staff.some((member) => member.trait === "negoziatore" && member.role === "commercial" && !member.course && member.roomId);
            const explained = job.scrap > 0 && g.staff.some(s=>s.role==="commercial"&&s.trait==="chiaro"&&!s.course&&!s.recovery&&!!s.roomId&&operationalLevel(g,"sala",s.roomId)>0);
            const before = client.trust;
            client.trust = clamp(before + closingTrust(job, g.week, warm || explained), 0, 100);
            if (job.promise) {
              report.deliveries[report.deliveries.length - 1]!.promise = {
                priority: job.promise, weeksLate: Math.max(0, g.week - job.due),
                repeated: job.scrap > 0, delta: client.trust - before,
                ...(job.partnershipId ? {agreementId:job.partnershipId} : {}),
              };
            } else {
              report.deliveries[report.deliveries.length - 1]!.legacyTrustDelta = client.trust - before;
            }
            client.last = g.week;
          }
          if (job.science > 0) {
            g.science += job.science;
            pushLog(g, `${job.client}: il processo resta, +${job.science.toLocaleString("it-IT")} punti di conoscenza.`, "good");
          }
          const clean = job.done;
          if (clean > 0) {
            const learned = Math.round(clean * BALANCE.research.productionExperience * 10) / 10;
            g.science += learned;
            pushLog(g, `Dal lavoro di ${job.client} il sito impara +${learned.toFixed(1).replace(".", ",")} punti di conoscenza.`, "good");
          }
          nudgeRival(g, job.scrap > 0 ? 0.4 : -0.8);
          pushLog(g, `Contratto ${job.client} chiuso.`, "good");
          if(job.renewalOf)g.renewalDelivered=true;
          const followed=followOn(g,job);
          const outcome=report.deliveries[report.deliveries.length-1]!.promise;
          if(client&&outcome){
            const standing=g.reputation;
            if(job.clientDeal==="regular"&&g.week<=job.due)g.reputation=clamp(standing+1,0,100);
            const reaction=closingReaction(job,client,g.week<=job.due,followed,g.reputation-standing);
            if(reaction && !(reaction==="larger"&&newProject(g,client)))outcome.reaction=reaction;
          }
        }
      }
      // A failed control stays on this order until a successful delivery.
      const choice=picked?.get(room.id);
      const delegated=choice?.current===job&&!job.handoff;
      if ((job.handoff || delegated) && report.deliveries.at(-1)?.lotId === completedLotId) {
        const target = delegated ? choice.target : g.jobs.find(j => j.id === job.handoff!.jobId);
        delete job.handoff;
        const block = target ? switchPairBlock(g,job,target,true) ?? switchReadiness(g,job,target) : "Ordine assente.";
        if (target && !block) {
          switches.push({active:job,next:target,roomId:room.id,...(delegated?{delegated:true as const}:{})});
          break;
        }
        if(!delegated)pushLog(g,"Cambio annullato. "+block,"bad");
      }
    }
  }
  // Commit after all work. Even a later entry in 'ordered' cannot get a
  // second shift or draw supplies from this week's remaining capacity.
  for(const {active,next,roomId,delegated} of switches){
    active.status="queued";
    active.roomId=null;
    next.status="active";
    next.roomId=roomId;
    next.switchSetup=true;
    if(delegated){next.delegatedSetup=true;g.autoSwitched=true;}
    (report.lineChanges??=[]).push({roomId,from:active.id,to:next.id,...(delegated?{delegated}:{})});
    pushLog(g,"Consegnato il lotto di "+active.client+". Ora tocca a "+next.client+".","info");
  }
  g.jobs = g.jobs.filter((j) => j.done < j.batches);
  for(const {item} of sorters){
    if(!item.priority)continue;
    const job=g.jobs.find(j=>j.id===item.priority!.jobId);
    if(!job||(!hasMastery(g,"campioni")&&item.priority.lotId!==lotId(job)))delete item.priority;
  }
  report.waitingQC=g.jobs.filter(j=>j.status==="active"&&j.step==="rilascio").length;
  if(needsEnabled)planIdleLoungeVisits(g,seats,staffRestTime,staffLoungeVisits,staffWorkTime,loungeMisses);
  for(const visit of Object.values(staffLoungeVisits)){
    if(!visit.quick)continue;
    const cafe=g.rooms.find(r=>r.id===visit.roomId);
    if(cafe)cafe.coffeeWeek=g.week;
    const barista=staffIn(g,visit.roomId,"operator")[0];
    if(barista)staffWorkTime[barista.id]=Math.min(staffWorkFraction(g,barista.id),visit.rest);
  }
  const seenPairs=new Set<string>();
  for(const [staffId,visit] of Object.entries(staffLoungeVisits)){
    if(!visit.social||!visit.partnerId)continue;
    const pairKey=[staffId,visit.partnerId].sort().join("|")+":"+visit.roomId+":"+visit.stationIndex;
    if(seenPairs.has(pairKey))continue;
    seenPairs.add(pairKey);
    const arcade=g.rooms.find(r=>r.id===visit.roomId&&r.type==="arcade");
    const first=g.staff.find(s=>s.id===staffId),second=g.staff.find(s=>s.id===visit.partnerId);
    if(!arcade||!first||!second)continue;
    const gearId=arcade.slots[visit.stationIndex]?.item?.defId??"tavolo-gioco";
    arcade.gameLog=[{week:g.week,names:[first.name,second.name] as [string,string],gear:gearId},...(arcade.gameLog??[])].slice(0,4);
    g.socialMatches=(g.socialMatches??0)+1;
  }
  for(const room of g.rooms){
    if(room.type!=="qc"||!room.selfCheckLeft||checkedNow.has(room.id))continue;
    room.selfCheckLeft-=1;
    if(room.selfCheckLeft<=0)delete room.selfCheckLeft;
  }
}

// A reservation can be forecast for next week. Only an arrival can earn work this week.
type ResearchTiming = "next" | "now";
function researchAvailable(g:Game, member:Staff, timing:ResearchTiming) {
  if(member.course || member.recovery || member.leave || !member.roomId)return false;
  const motion=g.staffMotion?.[member.id];
  if(timing==="now")return motion?.state==="arrived";
  return motion?.state!=="blocked" && (motion?.remaining.length??0)<=STEPS_PER_WEEK;
}
export function researchArrival(g:Game,room:Room) {
  if(!["discovery","preclinical","phase1","phase23","regulatory"].includes(room.type))return;
  const people=staffIn(g,room.id,roomDef(room.type).role??undefined).filter(s=>!s.course&&!s.recovery&&!s.leave);
  if(!people.length || people.some(s=>researchAvailable(g,s,"now")))return;
  const enRoute=people.filter(s=>g.staffMotion?.[s.id]?.state==="walking")
    .sort((a,b)=>g.staffMotion![a.id]!.remaining.length-g.staffMotion![b.id]!.remaining.length)[0];
  if(enRoute) {
    const steps=g.staffMotion![enRoute.id]!.remaining.length;
    return {blocked:false,title:"Personale in arrivo",detail:enRoute.name+" · "+steps+(steps===1?" passo":" passi")+" per raggiungere il reparto."};
  }
  if(people.every(s=>g.staffMotion?.[s.id]?.state==="blocked"))
    return {blocked:true,title:"Percorso bloccato",detail:"Controlla il corridoio verso il reparto."};
}
function staffSkill(g:Game,role:Role,type:RoomType,timing:ResearchTiming) {
  const list=g.staff.filter(s=>s.role===role && researchAvailable(g,s,timing) && g.rooms.some(r=>r.id===s.roomId&&r.type===type));
  if(!list.length)return 0;
  return list.reduce((sum,s)=>sum+s.skill,0)/list.length;
}
export type ResearchLab={roomId:string;ideating?:boolean;scientistId:string;science:number;archiveBonus:number;projectId:string|null;projectWork:number};
export type ResearchPlan={labs:ResearchLab[];science:number;projects:Record<string,{roomId:string;speed:number}>};
function usesDiscoveryLab(p:Program){return p.stage==="discovery"||p.stage==="lead";}

// Only sort the allocation copy. Pipeline order also determines the default after a reset.
export function studyDemand(g:Game){
  const demand=g.pipeline.filter(p=>usesDiscoveryLab(p)&&!p.waiting);
  const index=demand.findIndex(p=>p.id===g.preferredStudyId);
  if(index>0)demand.unshift(...demand.splice(index,1));
  return demand;
}

export function setStudyPreference(g:Game,id:string|null):Game|string{
  if(id!==null&&!studyDemand(g).some(p=>p.id===id))return "Scegli un progetto in Scoperta o Selezione pronto a partire.";
  const next={...g};
  if(id===null)delete next.preferredStudyId;
  else next.preferredStudyId=id;
  return next;
}

export function researchPlan(g:Game,timing:ResearchTiming="next"):ResearchPlan{
  const b=BALANCE.research;
  const labs:ResearchLab[]=[];
  const projects:ResearchPlan["projects"]={};
  const queued=g.researchPriority==="knowledge"?[]:studyDemand(g);
  for(const room of g.rooms.filter(r=>r.type==="discovery")){
    if(!operationalLevel(g,"banco",room.id))continue;
    const score=(s:Staff)=>s.skill*(1+qualificationBonus(g,s,room));
    const team=staffIn(g,room.id,"scientist").filter(s=>researchAvailable(g,s,timing));
    const staff=team.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id))[0];
    if(!staff)continue;
    if(ideaBoard(room)?.idea?.credit===0&&operationalLevel(g,"lavagna-idee",room.id)){
      labs.push({roomId:room.id,scientistId:staff.id,ideating:true,science:0,archiveBonus:0,projectId:null,projectWork:0});
      continue;
    }
    const level=operationalLevel(g,"lcms",room.id);
    const program=queued.shift();
    let science=(b.baseScience+b.analyzerSciencePerLevel*level)*(score(staff)/3)*(staff.trait==="curioso"?b.curiousScience:1);
    if(hasMastery(g,"scoperta"))science*=b.discoveryMastery;
    if(hasMastery(g,"piattaforma"))science+=b.platformScience;
    if(!program&&hasVeteran(g,"sci_breakthrough",team))science*=1.10;
    let projectWork=0;
    if(program){
      projectWork=b.baseProjectWork*(0.7+b.analyzerProjectPerLevel*level)*(score(staff)/3);
      if(program.stage==="lead"&&operationalLevel(g,"sintetizzatore",room.id))projectWork*=1.2;
      projectWork*=program.modality==="biologico"?(g.focus==="biologici"?1.12:0.9):g.focus==="biologici"?0.92:1;
      if(staff.trait==="curioso")projectWork*=b.curiousProject;
      if(staff.trait==="preciso")projectWork*=1.04;
      if(g.campusPriority?.kind==="product"&&canPlanCampus(g))projectWork*=BALANCE.campusPriority.project;
      projects[program.id]={roomId:room.id,speed:projectWork};
      science=0;
    }
    const archiveBonus=!program&&operationalLevel(g,"archivio-ricerca",room.id)
      ? science*(hasMastery(g,"memoria")?.30:.20) : 0;
    science+=archiveBonus;
    labs.push({roomId:room.id,scientistId:staff.id,science,archiveBonus,projectId:program?.id??null,projectWork});
  }
  return {labs,science:labs.reduce((sum,l)=>sum+l.science,0),projects};
}
export function scienceRate(g:Game){return researchPlan(g).science;}
export function setResearchPriority(g:Game,priority:"knowledge"|"projects"):Game{
  if(priority!=="knowledge"&&priority!=="projects")return g;
  return {...g,researchPriority:priority};
}
function indicationOf(name: string) {
  return INDICATION_BOOK.find((item) => item.name === name) ?? INDICATION_BOOK[0]!;
}
function marketMul(program: Program) {
  return 0.92 + (indicationOf(program.indication).pull - 1) * 0.35;
}
function clinicalVeteran(g:Game,stage:Stage,id:"clin_fast_track"|"clin_patient_care"){
  if(stage!=="phase1"&&stage!=="phase2"&&stage!=="phase3")return false;
  const type=stage==="phase1"?"phase1":"phase23";
  return hasVeteran(g,id,g.staff.filter(s=>s.veteran?.id===id&&g.rooms.some(r=>r.id===s.roomId&&r.type===type)));
}
export function trialRisk(g: Game, program: Program) {
  const base = program.stage === "phase1" || program.stage === "phase2" || program.stage === "phase3" ? BALANCE.clinical[program.stage] : 0;
  if (!base) return 0;
  let chance = base + indicationOf(program.indication).risk * 0.45 - g.quality / 500;
  if (hasGear(g, "biostat")) chance -= 0.06;
  if (competitiveHeat(program, g) >= 3) chance += 0.04;
  if (hasMastery(g, "clinica3")) chance -= 0.03;
  if(g.staff.some(member=>member.role==="clinical" && member.trait==="calmo" && researchAvailable(g,member,"now") &&
    g.rooms.some(r=>r.id===member.roomId && (r.type==="phase1"||r.type==="phase23") && roomOnline(g,r) && !r.halt && !r.fault)))chance-=0.015;
  if (program.productProfile === "broad") chance += BALANCE.productDev.broadRiskDelta;
  else if (program.productProfile === "niche") chance += program.productProfileMastery ? BALANCE.productDev.nicheMasteryRiskDelta : BALANCE.productDev.nicheRiskDelta;
  if (clinicalVeteran(g,program.stage,"clin_patient_care")) chance -= 0.02;
  if (hasVeteran(g,"sci_de_risk")) chance *= 0.90;
  return clamp(chance, BALANCE.clinical.minRisk, BALANCE.clinical.maxRisk);
}
export function licenseValue(program: Program, g?: Game) {
  // Completing phase III preserves the premium while the application is being reviewed.
  const bonus = ["phase3", "dossier", "review"].includes(program.stage) ? 700_000 : program.stage === "phase2" ? 380_000 : program.stage === "phase1" ? 180_000 : 0;
  const rare = program.indication === "Malattie rare" ? 1.2 : 1;
  const bio = (program.modality ?? "chimica") === "biologico" ? 1.12 : 1;
  const heat = 1 - 0.08 * competitiveHeat(program, g);
  const deep = g && hasMastery(g, "licenze") ? 1.08 : 1;
  const profileMul = program.productProfile === "broad" ? BALANCE.productDev.broadLicenseMul : program.productProfile === "niche" ? BALANCE.productDev.nicheLicenseMul : 1;
  return Math.round((420_000 + bonus) * marketMul(program) * rare * bio * heat * deep * profileMul);
}
export function researchCost(g: Game, program: Program) {
  const step = NEXT_STAGE[program.stage];
  if (!step) return 0;
  let cost = step.cost;
  if (program.stage === "patent" && hasGear(g, "brevetti-desk")) cost = Math.round(cost * 0.75);
  if (program.stage === "patent" && hasMastery(g, "brevetti")) cost = Math.round(cost * 0.88);
  if (program.prototypeCostMul && program.prototypeCostMul !== 1) cost = Math.round(cost * program.prototypeCostMul);
  return cost;
}
export function authorityBlock(g:Game,id:string) {
  return id==="fda"&&!hasGear(g,"serial")
    ? `Per la FDA installa ${gearDef("serial").name} in Confezionamento per tracciare le confezioni.`
    : null;
}
export function researchGate(g: Game, program: Program): string | null {
  if (!program.waiting) return null;
  if (program.stage === "dossier") {
    if (!hasGear(g, "dossier")) return "Serve l'archivio dossier, negli affari regolatori.";
    if (g.cash < researchCost(g, program)) return "Cassa insufficiente.";
    return null;
  }
  if (program.stage === "patent" && !g.rooms.some((r) => r.type === "phase1" && hasGear(g, "pharmacy"))) return "Installa la Farmacia clinica nell’Unità fase I.";
  if (program.stage === "phase1" && !g.rooms.some((r) => r.type === "phase23" && hasGear(g, "unitdose"))) return "Installa il Dosatore nell’Unità fase II/III.";
  if (program.stage === "phase2" && !hasGear(g, "tmf")) return "Installa l’Archivio TMF nell’Unità fase II/III.";
  if (g.cash < researchCost(g, program)) return "Cassa insufficiente.";
  if ((program.modality ?? "chimica") === "biologico" && (program.stage === "phase1" || program.stage === "phase2")) {
    const missing = Math.max(0, 4 - g.vials);
    if (missing && !g.autoBuy) return "Porta le scorte a 4 flaconi o attiva il riordino automatico.";
    if (missing && capOf(g,"vials")<4) return "Aumenta lo spazio per i flaconi. Ne servono 4.";
    if (missing && g.cash < researchCost(g, program) + missing * matPrice(g, "vials")) return "Cassa insufficiente per passaggio e flaconi.";
  }
  return null;
}
function takeVials(g: Game, n: number): string | null {
  if (g.vials >= n) {
    g.vials -= n;
    return null;
  }
  const missing = n - g.vials;
  if (!g.autoBuy) return "Servono 4 flaconi. Comprali o attiva il riordino automatico.";
  if (capOf(g, "vials") < n) return "Aumenta lo spazio per i flaconi. Ne servono 4.";
  const cost = missing * matPrice(g, "vials");
  if (g.cash < cost) return "Non hai abbastanza denaro per i flaconi.";
  postCash(g, "materials", -(cost));
  g.vials -= n - missing;
  return null;
}
// Allocate the same units in the same order for previews and the whole turn.
// Projects that cannot run, or await a decision, never hold stock.
function clinicalSupply(g:Game) {
  if(g.api<1||!operationalLevel(g,"imp")||!itemOn(g,"unitdose"))return new Set<string>();
  const eligible=g.pipeline.filter(p=>!p.waiting&&(p.stage==="phase2"||(p.stage==="phase3"&&itemOn(g,"tmf"))));
  return new Set(eligible.slice(0,g.api).map(p=>p.id));
}
export function labPace(g: Game, program: Program, plan=researchPlan(g), allocation?:ReadonlySet<string>, timing:ResearchTiming="next"): { speed: number; need: number; text: string; usesSupply?:boolean } {
  const need = STAGE_NEED[program.stage] ?? 4;
  if (program.stage === "review") return { speed: 0, need: Math.max(program.reviewLeft, 0), text: program.authority ? `${program.authority} sta leggendo.` : "In lettura." };
  if (program.stage === "patent") return { speed: 0, need: 1, text: "Deposita il brevetto per passare alla fase I." };
  if (["failed", "launched", "licensed", "approved"].includes(program.stage)) return { speed: 0, need: 1, text: STAGE_LABEL[program.stage] };
  if (program.waiting) return { speed: 0, need, text: "Fase completata. Scegli come proseguire." };
  let speed = 0;
  let block = "Fermo.";
  if (program.stage === "discovery" || program.stage === "lead") {
    speed=plan.projects[program.id]?.speed??0;
    if(!plan.labs.length)block="Serve un laboratorio operativo con banco e scienziato.";
    else if(g.researchPriority==="knowledge")block="È attiva la priorità Tecnologie. Scegli Progetti per riprendere il lavoro.";
    else if(!speed)block=plan.labs.every(l=>l.ideating)?"In coda per questo turno. I laboratori preparano idee.":"In coda. I laboratori disponibili lavorano su altri progetti.";
  } else if (program.stage === "preclinical") {
    const s = staffSkill(g, "scientist", "preclinical", timing);
    if (!g.rooms.some((r) => r.type === "preclinical")) block = "Manca la preclinica.";
    else if (!s) block = "Metti uno scienziato in preclinica.";
    else if (!itemOn(g, "saggi")) block = "Attiva la Piattaforma saggi nel Lab preclinico.";
    else speed = 0.4 * (0.6 + 0.2 * itemLevel(g, "saggi")) * (itemOn(g, "toss") ? 1.25 : 0.8) * (s / 3);
    if (speed > 0 && g.staff.some((member) => member.trait === "curioso" && member.role === "scientist" && researchAvailable(g,member,timing) && g.rooms.find((r) => r.id === member.roomId)?.type === "preclinical")) speed *= 1.08;
    if (speed > 0 && hasMastery(g, "preclinica")) speed *= 1.12;
  } else if (program.stage === "phase1") {
    const home = g.rooms.find((r) => r.type === "phase1");
    const s = staffSkill(g, "clinical", "phase1", timing);
    if (!home) block = "Manca l'unità di fase I.";
    else if (!s) block = "Metti un clinico in fase I.";
    else if (!itemOn(g, "pharmacy") || !itemOn(g, "letti")) block = "Attiva la Farmacia clinica e l’Unità letti.";
    else speed = (0.5 + 0.15 * itemLevel(g, "monitor-1") + 0.1 * home.level) * (s / 4);
    if (speed > 0 && g.staff.some((member) => member.trait === "chiaro" && member.role === "clinical" && researchAvailable(g,member,timing) && g.rooms.find((r) => r.id === member.roomId)?.type === "phase1")) speed *= 1.06;
    if (speed > 0 && hasMastery(g, "clinica1")) speed *= 1.12;
  } else if (program.stage === "phase2" || program.stage === "phase3") {
    const home = g.rooms.find((r) => r.type === "phase23");
    const s = staffSkill(g, "clinical", "phase23", timing);
    if (!home) block = "Manca l'unità di fase II e III.";
    else if (!s) block = "Metti un clinico nell'unità clinica.";
    else if (!itemOn(g, "unitdose")) block = "Attiva il Dosatore nell’Unità fase II/III.";
    else if (program.stage === "phase3" && !itemOn(g, "tmf")) block = "Attiva l’Archivio TMF per la fase III.";
    else speed = (0.5 + 0.15 * itemLevel(g, "monitor-2") + 0.1 * home.level) * (s / 4);
    if (speed > 0 && program.stage === "phase2" && g.staff.some((member) => member.trait === "chiaro" && member.role === "clinical" && researchAvailable(g,member,timing) && g.rooms.find((r) => r.id === member.roomId)?.type === "phase23")) speed *= 1.06;
    if (speed > 0 && program.stage === "phase2" && hasMastery(g, "clinica2")) speed *= 1.1;
  } else if (program.stage === "dossier") {
    const s = staffSkill(g, "regulatory", "regulatory", timing);
    if (!g.rooms.some((r) => r.type === "regulatory")) block = "Mancano gli affari regolatori.";
    else if (!s) block = "Assegna una persona ad Affari regolatori.";
    else if (!itemOn(g, "dossier")) block = "Attiva l’Archivio dossier in Affari regolatori.";
    else speed = 0.7 * (s / 3) * (itemOn(g, "archivio-stab") ? 1.1 : 1);
    if (speed > 0 && g.staff.some((member) => member.trait === "chiaro" && member.role === "regulatory" && researchAvailable(g,member,timing) && g.rooms.find((r) => r.id === member.roomId)?.type === "regulatory")) speed *= 1.1;
  }
  if (speed <= 0) {
    const type=usesDiscoveryLab(program)?"discovery":program.stage==="phase2"||program.stage==="phase3"?"phase23":program.stage==="dossier"?"regulatory":program.stage;
    const arrival=g.rooms.filter(r=>r.type===type).map(r=>researchArrival(g,r)).find(a=>a);
    if(arrival && (type!=="discovery"||!plan.labs.length))block=arrival.detail;
    return { speed: 0, need, text: block };
  }
  if(clinicalVeteran(g,program.stage,"clin_fast_track"))speed*=1.10;
  if(program.stage==="dossier"&&hasVeteran(g,"reg_ironclad"))speed*=1.12;
  if (program.prototypeSpeedMul && program.prototypeSpeedMul !== 1) speed *= program.prototypeSpeedMul;
  // Charge only for a running study that actually benefits. The first active
  // project has priority if two studies share a single unit of stock.
  const usesSupply=(program.stage==="phase2"||program.stage==="phase3")&&g.api>0
    && (allocation??clinicalSupply(g)).has(program.id);
  if(usesSupply)speed*=1.12;
  const weeks = Math.max(1, Math.ceil(Math.max(0, need - program.progress) / speed));
  const supply=usesSupply?" Magazzino clinico attivo · +12% di avanzamento per 1 materiale base.":"";
  return { speed, need, text: `Ancora circa ${weeks} ${weeks === 1 ? "settimana" : "settimane"}.${supply}`, usesSupply };
}
function research(g: Game) {
  updatePrototypeStudies(g);
  updateProductDev(g);
  const plan=researchPlan(g,"now");
  const allocation=clinicalSupply(g);
  g.science+=plan.science;
  for(const lab of plan.labs){
    if(!lab.ideating)continue;
    const idea=ideaBoard(g.rooms.find(r=>r.id===lab.roomId)!)?.idea;
    if(idea&&idea.credit===0){
      idea.credit=hasMastery(g,"ideazione")?1.5:1;
      pushLog(g,"Lavagna idee · "+idea.indication+" è pronta. Confrontala in Ricerca.","good");
    }
  }
  for (const program of g.pipeline) {
    if (["failed", "launched", "licensed", "approved"].includes(program.stage)) continue;
    if (program.stage === "review") {
      program.reviewLeft -= 1;
      if (program.reviewLeft <= 0) {
        const authority = AUTHORITIES.find((a) => a.name === program.authority) ?? AUTHORITIES[0]!;
        const preciso = g.staff.some((member) => member.role === "regulatory" && member.trait === "preciso" && researchAvailable(g,member,"now") && g.rooms.find((r) => r.id === member.roomId)?.type === "regulatory");
        const bonus = (staffSkill(g, "regulatory", "regulatory","now") ? 0.1 : 0) + g.quality / 320 + (hasGear(g, "dossier") ? 0.06 : 0) + (preciso ? 0.03 : 0);
        if (nextRandom(g, g.seq) > authority.strict - bonus) {
          program.stage = "approved";
          program.approvalWeek = g.week;
          g.stats.approvals += 1;
          g.reputation = clamp(g.reputation + 8, 0, 100);
          if (program.authority === "FDA") g.playerShare = clamp(g.playerShare + 2, 0, shareCap(g));
          pushLog(g, `${authority.name} approva ${program.code}.`, "good");
        } else {
          program.stage = "dossier";
          program.waiting = true;
          g.reputation = clamp(g.reputation - 4, 0, 100);
          pushLog(g, `${authority.name} rimanda ${program.code}.`, "bad");
        }
      }
      continue;
    }
    if (program.waiting || program.stage === "patent") {
      if (program.stage === "patent") program.waiting = true;
      continue;
    }
    const rival = activeRival(g, program.rivalId);
    if (rival && (program.heat ?? 0) < 3 && ["discovery", "lead", "preclinical"].includes(program.stage)) {
      if (roll(g.week * 19 + (program.heat ?? 0) * 3 + g.seq) < 0.04) {
        program.heat = (program.heat ?? 0) + 1;
        const name = rival.name;
        pushLog(g, program.heat >= 3 ? `${name} pubblica un analogo di ${program.code}.` : `${name} stringe su ${program.code}.`, program.heat >= 3 ? "bad" : "info");
      }
    }
    const pace = labPace(g, program,plan,allocation,"now");
    if (pace.speed <= 0) continue;
    if (pace.usesSupply) g.api -= 1;
    program.workWeek = g.week;
    program.progress += pace.speed;
    if (program.progress >= pace.need) {
      program.progress = pace.need;
      program.waiting = true;
      pushLog(g, `${program.code} attende una decisione: ${STAGE_LABEL[program.stage]}.`, "info");
    }
  }
}

export function pushScience(g: Game, id: string) {
  const next = structuredClone(g) as Game;
  heal(next);
  const program = next.pipeline.find((p) => p.id === id);
  if (!program || program.waiting || !["discovery", "lead", "preclinical", "dossier"].includes(program.stage)) return "Non puoi accelerare questa fase.";
  if (labPace(next, program).speed <= 0) return labPace(next, program).text;
  if (next.science < 4) return "Servono 4 punti di conoscenza.";
  next.science -= 4;
  const need = STAGE_NEED[program.stage] ?? 4;
  program.progress += 1.2;
  if (program.progress >= need) {
    program.progress = need;
    program.waiting = true;
    pushLog(next, `${program.code} è pronto per una decisione.`, "good");
  } else pushLog(next, `Hai speso 4 punti conoscenza per accelerare ${program.code}.`, "info");
  return next;
}

export function houseGate(g: Game, id: string): string | null {
  const proc = g.processes.find((item) => item.id === id);
  if (!proc || proc.house) return proc ? "Già in casa." : "Processo assente.";
  if (proc.known < 50) return `Conosci il ${Math.floor(proc.known)}% del processo. Raggiungi il 50% per farne un tuo progetto.`;
  if (!researchPlan(g).labs.length) return "Serve un Banco chimico attivo con uno scienziato nel Laboratorio di ricerca.";
  const active = g.pipeline.filter((item) => !["failed", "launched", "licensed"].includes(item.stage)).length;
  if (active >= 1 + (hasTech(g, "piattaforma") ? 1 : 0)) return "Hai raggiunto il limite di progetti in corso.";
  if (g.science < 6) return "Servono 6 punti di conoscenza.";
  if (g.cash < 80_000) return "Servono 80 mila €.";
  return null;
}

export function takeProcess(g: Game, id: string) {
  const blocked = houseGate(g, id);
  if (blocked) return blocked;
  const next = structuredClone(g) as Game;
  heal(next);
  const proc = next.processes.find((item) => item.id === id);
  if (!proc) return g;
  postCash(next, "research", -(80_000));
  next.science -= 6;
  proc.house = true;
  const modality: Modality = proc.tier === "sterile" ? "biologico" : "chimica";
  const indication = proc.tier === "sterile" ? "Immunologia" : proc.tier === "premium" ? "Oncologia" : proc.tier === "standard" ? "Metabolico" : "Infezioni";
  const code = `AUR-${140 + next.pipeline.length}`;
  next.pipeline.push({
    id: nid(next, "r"),
    code,
    indication,
    stage: "lead",
    progress: 1,
    waiting: false,
    reviewLeft: 0,
    authority: null,
    patented: false,
    modality,
    heat: 0,
    rivalId: null,
  });
  pushLog(next, `${proc.name} entra in casa come ${code}. Salti la Scoperta e parti dalla Selezione.`, "good");
  markGoals(next);
  refreshChapter(next);
  return next;
}

export function ideaBoard(room:Room){
  return room.type==="discovery"?room.slots.find(s=>s.item?.defId==="lavagna-idee")?.item:undefined;
}
export function prepareIdea(g:Game,roomId:string,indication:string,modality:Modality):Game|string{
  const room=g.rooms.find(r=>r.id===roomId);
  if(!room||!hasTech(g,"ideazione")||!ideaBoard(room))return "Serve una Lavagna idee.";
  if(ideaBoard(room)?.idea)return "La lavagna è occupata.";
  if(!INDICATIONS.includes(indication)||!["chimica","biologico"].includes(modality))return "Proposta non valida.";
  if(!researchPlan(g).labs.some(l=>l.roomId===roomId))return "Attiva il banco e assegna uno scienziato.";
  const next=structuredClone(g);
  ideaBoard(next.rooms.find(r=>r.id===roomId)!)!.idea={id:nid(next,"idea"),indication,modality,price:70000,credit:0};
  return next;
}
export function resolveIdea(g:Game,roomId:string,id:string,action:"start"|"discard"):Game|string{
  const room=g.rooms.find(r=>r.id===roomId);
  const idea=room&&ideaBoard(room)?.idea;
  if(!idea||idea.id!==id)return "Questa proposta non è più disponibile.";
  if(action==="start"&&(!idea.credit||!researchPlan(g).labs.some(l=>l.roomId===roomId)))return "Serve una proposta pronta nel laboratorio operativo.";
  const next=action==="start"?startProgram(g,idea.indication,idea.modality):structuredClone(g);
  if(typeof next==="string")return next;
  if(action==="start")next.pipeline.at(-1)!.progress+=idea.credit;
  delete ideaBoard(next.rooms.find(r=>r.id===roomId)!)!.idea;
  return next;
}

const ACTIVE_EXCLUDED = new Set<Stage>(["failed", "launched", "licensed"]);
function activeProgram(p: Program) { return !ACTIVE_EXCLUDED.has(p.stage); }
function estimateRemainingResearch(g: Game, program: Program) {
  const stages: Stage[] = ["discovery", "lead", "preclinical", "patent", "phase1", "phase2", "phase3", "dossier"];
  const idx = stages.indexOf(program.stage);
  const tail = idx >= 0 ? stages.slice(idx) : [];
  let cost = 0;
  let weeks = 0;
  for (const s of tail) {
    const step = NEXT_STAGE[s];
    if (step) cost += step.cost;
    weeks += Math.max(2, Math.round((STAGE_NEED[s] ?? 4) * 2.2));
  }
  if (!cost) cost = 120_000;
  return { cost, weeks: Math.max(4, weeks) };
}
export function prototypeService(g: Game, room: Room) {
  const hasBench = room.slots.some((s, i) => s.item?.defId === "banco-prototipi" && gearOn(g, room.id, i));
  const hasComparator = room.slots.some((s, i) => s.item?.defId === "comparatore" && gearOn(g, room.id, i));
  const scientist = staffIn(g, room.id, "scientist").find((s) => !s.course && !s.recovery && g.staffMotion?.[s.id]?.state === "arrived") ?? null;
  const hasDrawer = roomDecorState(g, room).decor.includes("cassettiera-modelli");
  let reason: string | null = null;
  if (room.type !== "proto") reason = "Seleziona un Laboratorio di prototipazione.";
  else if (!roomOnline(g, room)) reason = "Collega il laboratorio alla Direzione.";
  else if (room.halt > 0) reason = "Laboratorio in pausa.";
  else if (!hasBench && !hasComparator) reason = "Installa Banco prototipi e Comparatore di progetto.";
  else if (!hasBench) reason = "Installa o alimenta il Banco prototipi (1 kW).";
  else if (!hasComparator) reason = "Installa o alimenta il Comparatore di progetto (1 kW).";
  else if (!staffIn(g, room.id, "scientist").length) reason = "Assegna uno scienziato al laboratorio.";
  else if (!scientist) reason = "Attendi l’arrivo dello scienziato in laboratorio.";
  return {
    ready: !reason,
    reason,
    scientist,
    hasBench,
    hasComparator,
    hasDrawer,
    study: room.prototypeStudy ?? null,
    lastStudy: room.lastPrototypeStudy ?? null,
  };
}
export function prototypeCandidates(g: Game) {
  return g.pipeline.filter((p) => ["discovery", "lead", "preclinical"].includes(p.stage) && !p.prototypeChoice);
}
export function startPrototypeStudy(g: Game, roomId: string, programId: string): Game | string {
  if (!hasTech(g, "prototipi")) return "Sblocca Prototipi.";
  const room = g.rooms.find((r) => r.id === roomId && r.type === "proto");
  if (!room) return "Seleziona un Laboratorio di prototipazione.";
  const svc = prototypeService(g, room);
  if (!svc.ready) return svc.reason ?? "Laboratorio non pronto.";
  if (room.prototypeStudy) return "C’è già un confronto prototipi attivo o in attesa.";
  const program = g.pipeline.find((p) => p.id === programId && ["discovery", "lead", "preclinical"].includes(p.stage) && !p.prototypeChoice);
  if (!program) return "Scegli un progetto in Scoperta, Selezione o Preclinica senza prototipo.";
  const b = BALANCE.prototyping;
  if (g.cash < b.studyCost) return `Liquidità insufficiente (serve ${euro(b.studyCost)}).`;
  const next = structuredClone(g) as Game;
  const nRoom = next.rooms.find((r) => r.id === roomId)!;
  const nProg = next.pipeline.find((p) => p.id === programId)!;
  postCash(next, "research", -b.studyCost);
  const mastery = hasMastery(next, "prototipi");
  const est = estimateRemainingResearch(next, nProg);
  const ecoCostMul = mastery ? b.economicoMasteryCostMul : b.economicoCostMul;
  const fastSpeedMul = mastery ? b.rapidoMasterySpeedMul : b.rapidoSpeedMul;
  nRoom.prototypeStudy = {
    id: nid(next, "proto"),
    programId: nProg.id,
    programCode: nProg.code,
    indication: nProg.indication,
    startWeek: next.week,
    done: false,
    options: [
      {
        choice: "economico",
        label: "Economico",
        costMul: ecoCostMul,
        speedMul: b.economicoSpeedMul,
        estPhaseCost: Math.round(est.cost * ecoCostMul),
        estWeeks: Math.max(1, Math.round(est.weeks / b.economicoSpeedMul)),
        summary: `Costi fasi al ${Math.round(ecoCostMul * 100)}%, velocità al ${Math.round(b.economicoSpeedMul * 100)}%.`,
      },
      {
        choice: "rapido",
        label: "Rapido",
        costMul: b.rapidoCostMul,
        speedMul: fastSpeedMul,
        estPhaseCost: Math.round(est.cost * b.rapidoCostMul),
        estWeeks: Math.max(1, Math.round(est.weeks / fastSpeedMul)),
        summary: `Velocità al ${Math.round(fastSpeedMul * 100)}%, costi fasi al ${Math.round(b.rapidoCostMul * 100)}%.`,
      },
    ],
  };
  pushLog(next, `Confronto prototipi avviato per ${nProg.code} (${euro(b.studyCost)}, 1 settimana).`, "info");
  return next;
}
export function applyPrototypeChoice(g: Game, roomId: string, choice: PrototypeChoice): Game | string {
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId && r.type === "proto");
  const study = room?.prototypeStudy;
  if (!room || !study) return "Nessun confronto prototipi disponibile.";
  if (!study.done) return "Attendi la fine della settimana di analisi.";
  const opt = study.options.find((o) => o.choice === choice);
  const program = next.pipeline.find((p) => p.id === study.programId && activeProgram(p));
  if (!opt || !program) return "Progetto non più attivo.";
  program.prototypeChoice = opt.choice;
  program.prototypeCostMul = opt.costMul;
  program.prototypeSpeedMul = opt.speedMul;
  room.lastPrototypeStudy = { ...study, appliedChoice: opt.choice };
  delete room.prototypeStudy;
  next.prototypesCompared = (next.prototypesCompared ?? 0) + 1;
  pushLog(next, `${program.code}: scelto preventivo ${opt.label} (${opt.summary})`, "good");
  markGoals(next);
  return next;
}
export function discardPrototypeStudy(g: Game, roomId: string): Game {
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId && r.type === "proto");
  if (!room?.prototypeStudy) return g;
  delete room.prototypeStudy;
  pushLog(next, "Confronto prototipi scartato (nessun rimborso).", "info");
  return next;
}
function updatePrototypeStudies(g: Game) {
  for (const room of g.rooms) {
    if (room.type !== "proto" || !room.prototypeStudy) continue;
    const study = room.prototypeStudy;
    if (!g.pipeline.some((p) => p.id === study.programId && activeProgram(p))) {
      delete room.prototypeStudy;
      continue;
    }
    if (!study.done && prototypeService(g, room).ready) {
      study.done = true;
      study.completedWeek = g.week;
      pushLog(g, `Confronto prototipi pronto per ${study.programCode}. Scegli Economico o Rapido.`, "good");
    }
  }
}

export function devStudioService(g: Game, room: Room) {
  const hasBench = room.slots.some((s, i) => s.item?.defId === "banco-prove" && gearOn(g, room.id, i));
  const hasSimulator = room.slots.some((s, i) => s.item?.defId === "simulatore-mercato" && gearOn(g, room.id, i));
  const hasCabinet = room.slots.some((s) => s.item?.defId === "armadio-campioni");
  const scientist = staffIn(g, room.id, "scientist").find((s) => !s.course && !s.recovery && g.staffMotion?.[s.id]?.state === "arrived") ?? null;
  const hasProfileBoard = roomDecorState(g, room).decor.includes("pannello-profili");
  let reason: string | null = null;
  if (room.type !== "devstudio") reason = "Seleziona uno Studio sviluppo prodotti.";
  else if (!roomOnline(g, room)) reason = "Collega lo studio alla Direzione.";
  else if (room.halt > 0) reason = "Studio in pausa.";
  else if (!hasBench || !hasSimulator || !hasCabinet) {
    const missing: string[] = [];
    if (!hasBench) missing.push("Banco prove");
    if (!hasSimulator) missing.push("Simulatore di mercato");
    if (!hasCabinet) missing.push("Armadio campioni");
    reason = `Installa o alimenta: ${missing.join(", ")}.`;
  } else if (!staffIn(g, room.id, "scientist").length) reason = "Assegna uno scienziato allo studio.";
  else if (!scientist) reason = "Attendi l’arrivo dello scienziato nello studio.";
  return {
    ready: !reason,
    reason,
    scientist,
    hasBench,
    hasSimulator,
    hasCabinet,
    hasProfileBoard,
    study: room.devStudy ?? null,
    lastProfile: room.lastDevProfile ?? null,
  };
}
export function marketStudyStatus(g:Game,roomId=g.marketStudy?.roomId){
  const room=g.rooms.find(r=>r.type==="devstudio"&&(!roomId||r.id===roomId));
  const svc=room&&devStudioService(g,room);
  const scientist=svc?.scientist;
  const motion=scientist&&g.staffMotion?.[scientist.id];
  const index=room?.slots.findIndex(s=>s.item?.defId==="proiettore-comparativo")??-1;
  const block=g.layoutVersion!==2||!hasTech(g,"scenari-mercato")?"Sblocca Scenari di mercato."
    :!room?"Costruisci lo Studio sviluppo prodotti."
    :room.devStudy?"Concludi prima la scelta del profilo nello Studio."
    :room.fault?"Lo Studio è fermo per un guasto."
    :svc?.reason?svc.reason
    :index<0?"Installa il Proiettore comparativo nello Studio."
    :!gearOn(g,room.id,index)?"Manca corrente al Proiettore comparativo."
    :!scientist||scientist.leave||!motion||g.tiles[motion.cell.r]?.[motion.cell.c]?.roomId!==room.id?"Attendi lo scienziato nello Studio."
    :null;
  return {room,scientist,block,task:g.marketStudy};
}
export function marketStudyBlock(g:Game,productId:string){
  if(g.marketStudy)return "Lo Studio sta già confrontando i prezzi.";
  const product=g.products.find(p=>p.id===productId);
  if(!product)return "Scegli un prodotto già in vendita.";
  if(product.marketReport&&!reportResult(product.marketReport).complete)return "Attendi la fine delle sei settimane di confronto.";
  return marketStudyStatus(g).block;
}
export function startMarketStudy(g:Game,productId:string):Game|string {
  const block=marketStudyBlock(g,productId);
  if(block)return block;
  const next=structuredClone(g);
  next.marketStudy={roomId:marketStudyStatus(g).room!.id,productId,ordered:g.week};
  return next;
}
export function cancelMarketStudy(g:Game):Game|string {
  if(!g.marketStudy)return "Nessuno studio in corso.";
  const next=structuredClone(g);
  delete next.marketStudy;
  return next;
}
export function marketForecast(g:Game,product:Product,detailed=true){
  return forecast({
    week:g.week,price:product.price,profile:product.profile,share:g.playerShare,portfolio:g.products.length,
    shared:g.portfolioVersion===1&&g.demandVersion===1,cap:shareCap(g),
    signal:marketPulse(g,product.indication,g.week),demand:g.market.demand,
    announcedEnd:product.indication==="Respiratorio"?(respiratoryEvent(g)??g.respiratoryHistory?.find(n=>n===g.week)):undefined,
    extra:g.mod?.demandAdd??0,expires:g.mod?.until??0,
    pandemic:!g.demandVersion&&!!g.mod?.label.includes("Pandemia")&&product.indication==="Respiratorio",
    products:g.products.map(p=>({selected:p.id===product.id,price:p.price,limit:productPriceLimit(g,p),patent:p.patentLeft})),
  }, detailed);
}
function completeMarketStudy(next:Game,g:Game){
  const task=g.marketStudy;
  if(!task||task.ordered>=next.week||marketStudyStatus(g).block||marketStudyStatus(next).block)return;
  const product=g.products.find(p=>p.id===task.productId);
  const target=next.products.find(p=>p.id===task.productId);
  delete next.marketStudy;
  if(!product||!target)return;
  // Freeze the information available at the start of the productive week.
  target.marketReport=marketForecast(g,product);
  pushLog(next,`${product.code} · Tre prezzi a confronto. Apri Mercato per pianificare le scorte.`,"info");
}

export function productDevCandidates(g: Game) {
  return g.pipeline.filter((p) => ["preclinical", "patent", "phase1", "phase2", "phase3", "dossier", "approved"].includes(p.stage) && !p.productProfile);
}
export function startProductDev(g: Game, roomId: string, programId: string): Game | string {
  if (!hasTech(g, "sviluppo-prodotto")) return "Sblocca Sviluppo prodotto.";
  const room = g.rooms.find((r) => r.id === roomId && r.type === "devstudio");
  if (!room) return "Seleziona uno Studio sviluppo prodotti.";
  const svc = devStudioService(g, room);
  if (!svc.ready) return svc.reason ?? "Studio non pronto.";
  if(g.marketStudy?.roomId===roomId)return "Lo Studio sta confrontando i prezzi.";
  if (room.devStudy) return "C’è già un’analisi prodotto in corso o pronta.";
  const program = productDevCandidates(g).find((p) => p.id === programId);
  if (!program) return "Scegli una molecola dalla preclinica in avanti senza profilo assegnato.";
  const cost = BALANCE.productDev.studyCost;
  if (g.cash < cost) return `Liquidità insufficiente (serve ${euro(cost)}).`;
  const next = structuredClone(g) as Game;
  const nRoom = next.rooms.find((r) => r.id === roomId)!;
  const nProg = next.pipeline.find((p) => p.id === programId)!;
  postCash(next, "research", -cost);
  nRoom.devStudy = {
    programId: nProg.id,
    programCode: nProg.code,
    indication: nProg.indication,
    startWeek: next.week,
    done: false,
  };
  pushLog(next, `Studio sviluppo prodotti avviato per ${nProg.code} (${euro(cost)}, 1 settimana).`, "info");
  return next;
}
export function applyProductProfile(g: Game, roomId: string, profile: ProductProfile): Game | string {
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId && r.type === "devstudio");
  const study = room?.devStudy;
  if (!room || !study) return "Nessun’analisi prodotto disponibile.";
  if (!study.done) return "Attendi la fine della settimana di valutazione.";
  const program = next.pipeline.find((p) => p.id === study.programId && activeProgram(p));
  if (!program) return "Progetto non più attivo.";
  program.productProfile = profile;
  program.productProfileMastery = hasMastery(next, "sviluppo-prodotto");
  room.lastDevProfile = { programCode: program.code, profile };
  delete room.devStudy;
  next.productProfilesApplied = (next.productProfilesApplied ?? 0) + 1;
  pushLog(next, `${program.code}: profilo impostato su ${PRODUCT_PROFILE_LABEL[profile]}.`, "good");
  markGoals(next);
  return next;
}
export function cancelProductDev(g: Game, roomId: string): Game {
  const next = structuredClone(g) as Game;
  const room = next.rooms.find((r) => r.id === roomId && r.type === "devstudio");
  if (!room?.devStudy) return g;
  delete room.devStudy;
  pushLog(next, "Analisi profilo prodotto annullata (nessun rimborso).", "info");
  return next;
}
function updateProductDev(g: Game) {
  for (const room of g.rooms) {
    if (room.type !== "devstudio" || !room.devStudy) continue;
    const study = room.devStudy;
    if (!g.pipeline.some((p) => p.id === study.programId && activeProgram(p))) {
      delete room.devStudy;
      continue;
    }
    if (!study.done && devStudioService(g, room).ready) {
      study.done = true;
      study.completedWeek = g.week;
      pushLog(g, `Valutazione prodotto pronta per ${study.programCode}. Scegli Mercato ampio o Nicchia.`, "good");
    }
  }
}
export function startProgram(g: Game, indication: string, modality: Modality = "chimica") {
  if(!researchPlan(g).labs.length){
    const arrival=g.rooms.filter(r=>r.type==="discovery").map(r=>researchArrival(g,r)).find(a=>a);
    return arrival?.detail??"Assegna uno scienziato a un laboratorio con il Banco chimico attivo.";
  }
  const active = g.pipeline.filter((p) => !["failed", "launched", "licensed"].includes(p.stage)).length;
  const slots = 1 + (hasTech(g, "piattaforma") ? 1 : 0);
  if (active >= slots) return "Hai raggiunto il limite di progetti in corso.";
  if (g.cash < 70_000) return "Cassa insufficiente.";
  const next = structuredClone(g) as Game;
  heal(next);
  postCash(next, "research", -(70_000));
  const prep=preparedPercent(next);
  if(next.campusPriority)next.campusPriority.prep=0;
  const code = `AUR-${140 + next.pipeline.length}`;
  const rivals = activeRivals(next);
  const rival = rivals.length && roll(next.seq + next.week) > 0.62 ? rivals[Math.floor(roll(next.seq * 5 + next.week) * rivals.length)] : null;
  next.pipeline.push({
    id: nid(next, "r"),
    code,
    indication,
    stage: "discovery",
    progress: prep*STAGE_NEED.discovery!/100,
    waiting: false,
    reviewLeft: 0,
    authority: null,
    patented: false,
    modality,
    heat: 0,
    rivalId: rival?.id ?? null,
  });
  pushLog(next, `${code} parte in ${indication}.`+(prep?" Scoperta già al "+prep+"% grazie ai lotti consegnati.":""), "good");
  if (rival) pushLog(next, `${rival.name} guarda anche ${indication}.`, "info");
  markGoals(next);
  refreshChapter(next);
  return next;
}

export function reviewDuration(g:Game,baseWeeks:number){
    const team=g.staff.filter(s=>s.role==="regulatory"&&researchAvailable(g,s,"now")&&
      g.rooms.some(r=>r.id===s.roomId&&r.type==="regulatory"&&roomOnline(g,r)&&!r.halt&&!r.fault));
    const staffed=team.length>0;
    const cut = (staffed ? 2 : 0) + (itemLevel(g, "dossier") >= 2 ? 2 : 0) + (hasMastery(g, "affari") ? 1 : 0)
      + (hasVeteran(g,"reg_direct_line",team) ? 1 : 0);
    return Math.max(3, baseWeeks - cut);
}

export function deferProgram(g: Game, id: string): Game {
  const study = g.pipeline.find(p => p.id === id);
  if (!study?.waiting || study.deferred || !NEXT_STAGE[study.stage] || g.distress?.bankrupt || g.pendingDecision) return g;
  return { ...g, pipeline: g.pipeline.map(p => p === study ? { ...p, deferred: true } : p) };
}

export function advanceProgram(g: Game, id: string, authorityId?: string) {
  const next = structuredClone(g) as Game;
  heal(next);
  const program = next.pipeline.find((p) => p.id === id);
  if (!program?.waiting) return g;
  const step = NEXT_STAGE[program.stage];
  if (!step) return g;
  const cost = researchCost(next, program);
  const blocked = researchGate(next, program);
  if (blocked) return blocked;
  // Only the clone can leave this decision. Any later error discards it.
  delete program.deferred;
  if (program.stage === "dossier") {
    const authority = AUTHORITIES.find((a) => a.id === authorityId) ?? AUTHORITIES[0]!;
    const issue=authorityBlock(next,authority.id);
    if(issue)return issue;
    if (next.cash < cost) return "Cassa insufficiente.";
    postCash(next, "research", -(cost));
    program.stage = "review";
    program.waiting = false;
    program.progress = 0;
    program.authority = authority.name;
    program.reviewLeft = reviewDuration(next,authority.weeks);
    pushLog(next, `${program.code} è da ${authority.name}.`, "info");
    return next;
  }
  if ((program.modality ?? "chimica") === "biologico" && (program.stage === "phase1" || program.stage === "phase2")) {
    const vialErr = takeVials(next, 4);
    if (vialErr) return vialErr;
  }
  if (next.cash < cost) return "Cassa insufficiente.";
  const chance = trialRisk(next, program);
  if (chance && nextRandom(next, next.seq) < chance) {
    postCash(next, "research", -(Math.round(cost * 0.35)));
    program.stage = "failed";
    program.waiting = false;
    const hit = hasGear(next, "pv") ? 2 : 4;
    next.reputation = clamp(next.reputation - hit, 0, 100);
    pushLog(next, `${program.code} si ferma in ${STAGE_LABEL[step.stage]}.`, "bad");
    return next;
  }
  postCash(next, "research", -(cost));
  if (program.stage === "patent") {
    program.patented = true;
    const office = next.rooms.find(r => r.type === "regulatory" && r.slots.some(s => s.item?.defId === "brevetti-desk"));
    if (office) office.patentWeek = next.week;
  }
  program.stage = step.stage;
  if(next.preferredStudyId===id&&!usesDiscoveryLab(program))delete next.preferredStudyId;
  program.waiting = step.stage === "patent";
  program.progress = 0;
  pushLog(next, `${program.code}: ${STAGE_LABEL[program.stage]}.`, "good");
  markGoals(next);
  refreshChapter(next);
  return next;
}

export function licenseOut(g: Game, id: string) {
  if (!hasTech(g, "licenze")) return "Sblocca la tecnologia Licenze.";
  const next = structuredClone(g) as Game;
  const program = next.pipeline.find((p) => p.id === id);
  if (!program?.patented || ["failed", "launched", "licensed", "approved"].includes(program.stage)) return "Si cede solo una molecola brevettata ancora in sviluppo.";
  const pay = licenseValue(program, next);
  program.stage = "licensed";
  delete program.deferred;
  if(next.preferredStudyId===id&&!usesDiscoveryLab(program))delete next.preferredStudyId;
  program.waiting = false;
  postCash(next, "licenses", pay);
  next.stats.licenses += 1;
  next.stats.revenue += pay;
  next.reputation = clamp(next.reputation + 3, 0, 100);
  addFloating(`+${euro(pay)}`, "gold", 1, 1);
  pushLog(next, `${program.code} ceduta per ${euro(pay)}.`, "good");
  markGoals(next);
  return next;
}

export function launchProduct(g: Game, id: string) {
  const next = structuredClone(g) as Game;
  const program = next.pipeline.find((p) => p.id === id);
  if (!program || program.stage !== "approved") return g;
  program.stage = "launched";
  const bump = Math.max(4, Math.round((hasTech(next, "lancio") ? 10 : 7) * marketMul(program)))
    + (program.productProfile === "broad" ? BALANCE.productDev.broadShareBonus : 0);
  next.playerShare = clamp(next.playerShare + bump, 0, shareCap(next));
  // Include this launch in the split before sizing its opening stock.
  const estDemand = demandQuote(next,{ indication:program.indication,profile:program.productProfile },
    100,next.week+1,next.products.length+1).weeklyDemand;
  const hasLine = next.rooms.some((r) => lineOf(next, r) !== null);
  const b = BALANCE.ownProduct;
  next.products.push({
    id: nid(next, "d"),
    code: program.code,
    indication: program.indication,
    price: 100,
    patented: program.patented,
    patentLeft: program.patented ? (hasMastery(next, "lancio") ? 60 : 48) : 0,
    ...(program.productProfile ? { profile: program.productProfile, profileMastery: program.productProfileMastery } : {}),
    modality: program.modality ?? "chimica",
    stock: Math.max(b.minTargetStock, estDemand * b.launchBufferWeeks),
    targetStock: clamp(Math.max(b.unitsPerBatch, estDemand * b.defaultTargetWeeks), b.minTargetStock, b.maxTargetStock),
    productionMode: hasLine ? "inhouse" : "outsource",
    weeklyDemand: estDemand,
    lastSold: 0,
    stockoutWeeks: 0,
  });
  next.stats.launches += 1;
  addFloating(`Lancio ${program.code}!`, "gold", 1, 1);
  pushLog(
    next,
    `${program.code} entra in commercio (${hasLine ? "Produzione interna" : "Terzista esterno al 62%"}).`,
    "good",
  );
  markGoals(next);
  refreshChapter(next);
  return next;
}
export function shareCap(g: Game) {
  if (!hasTech(g, "lancio")) return 34;
  return hasMastery(g, "lancio") ? 54 : 48;
}
// UI forecasts the next sale. Inside a turn the week has already advanced.
export function marketPulse(g:Game,indication:string,week=g.week+1){
  return areaHistory(g,indication,indicationOf(indication).pull,week);
}
type ProductMarket=Pick<Product,"indication"|"profile">;
function portfolioSize(g:Game, count=g.products.length){
  return g.portfolioVersion===1 && g.demandVersion===1 ? Math.max(1,count) : 1;
}
export function productShare(g:Game, count=g.products.length){
  return g.playerShare/portfolioSize(g,count);
}
function demandQuote(g:Game,product:ProductMarket,price:number,week:number,count=g.products.length){
  const name=product.indication;
  const area=areaReading(g,name,indicationOf(name).pull,week);
  const marketDemand=area?.marketDemand??demandOf(g);
  const pandemicBoost=!g.demandVersion&&!!g.mod?.label.includes("Pandemia")&&name==="Respiratorio";
  const input={playerShare:g.playerShare,products:portfolioSize(g,count),marketDemand,price,profile:product.profile,pandemicBoost,areaDelta:area?.delta};
  return {marketDemand,pandemicBoost,...quoteVolume(input)};
}
export function productDemandAt(g:Game,product:ProductMarket,price:number,week=g.week+1){
  return demandQuote(g,product,price,week).weeklyDemand;
}
export function listPrice(price:number){return clamp(Math.round(price),70,160);}
export function setPrice(g: Game, id: string, price: number) {
  const next = structuredClone(g) as Game;
  const product = next.products.find((p) => p.id === id);
  if (!product) return g;
  product.price = listPrice(price);
  return next;
}
export function setProductProductionMode(g: Game, productId: string, mode: ProductProductionMode): Game {
  const next = structuredClone(g) as Game;
  const product = next.products.find((p) => p.id === productId);
  if (!product || product.productionMode === mode) return g;
  product.productionMode = mode;
  if (mode === "outsource") {
    // Cancel only queued replenishment lots; active lots finish cleanly into physical stock.
    next.jobs = next.jobs.filter((j) => !(j.ownProductId === productId && j.status === "queued"));
    pushLog(next, `${product.code}: vendi prima le scorte. Sulle unità fornite da altri incassi il 62% del ricavo.`, "info");
  } else {
    pushLog(next, `${product.code}: produci in casa. Incassi il ricavo intero e paghi i costi di produzione.`, "info");
  }
  return next;
}
export function setProductTargetStock(g: Game, productId: string, targetStock: number): Game {
  const next = structuredClone(g) as Game;
  const product = next.products.find((p) => p.id === productId);
  if (!product) return g;
  product.targetStock = clamp(Math.round(targetStock), BALANCE.ownProduct.minTargetStock, BALANCE.ownProduct.maxTargetStock);
  return next;
}
export function productSupplyOverview(g: Game, productId: string) {
  const product = g.products.find((p) => p.id === productId);
  const stock = product?.stock ?? 0;
  const targetStock = product?.targetStock ?? BALANCE.ownProduct.unitsPerBatch;
  // The card forecasts current coverage. The saved demand and sales belong to the previous turn.
  const weeklyDemand = product ? productDemandAt(g,product,product.price) : 0;
  const lastSold = product?.lastSold ?? 0;
  const mode: ProductProductionMode = product?.productionMode === "outsource" ? "outsource" : "inhouse";
  const stockoutWeeks = product?.stockoutWeeks ?? 0;
  const weeksCover = weeklyDemand > 0 ? Math.floor(stock / weeklyDemand) : 0;
  const activeJob = g.jobs.find((j) => j.ownProductId === productId && j.status === "active") ?? null;
  const queuedJob = g.jobs.find((j) => j.ownProductId === productId && j.status === "queued") ?? null;
  return {
    stock,
    targetStock,
    weeklyDemand,
    lastSold,
    mode,
    stockoutWeeks,
    weeksCover,
    inProduction: !!activeJob,
    inQueue: !!queuedJob,
    lowStock: mode === "inhouse" && stock < weeklyDemand * 2,
    activeRoomId: activeJob?.roomId ?? null,
  };
}
function ensureHouseProcess(g: Game, product: Product, tier: Tier) {
  g.processes ??= [];
  const pid = `house-${product.id}`;
  const found = g.processes.find((p) => p.id === pid);
  if (found) return found;
  const created: Process = {
    id: pid,
    clientId: "house",
    name: `${product.code} (Produzione interna)`,
    tier,
    known: 100,
    runs: 0,
    scrap: 0,
    house: true,
  };
  g.processes.push(created);
  return created;
}
export function hasSupplyLine(g: Game, product: Product) {
  return g.rooms.some(room => (
    room.type === "pilot" || room.type === "plant" ||
    (product.modality === "biologico" && room.type === "sterile")
  ) && lineOf(g, room) !== null);
}
function enqueueOwnProductLots(g: Game) {
  if (!g.products.length) return;
  if (g.playerShare < 0.005) {
    // Cancel automatic requests only. A lot already using materials can still finish.
    g.jobs = g.jobs.filter(j => !j.ownProductId || j.status !== "queued");
    return;
  }
  const lines = g.rooms.map((r) => lineOf(g, r)).filter((l): l is ProductionLine => l !== null);
  const b = BALANCE.ownProduct;
  // Rank only NEW automatic requests, never rearrange the player's products or active lots.
  const pending = new Set(g.jobs.map(j=>j.ownProductId));
  const requests = g.products
    .filter(p=>{
      if(g.winter?.pharmacy?.productId!==p.id)return needsReplenishment(p,pending.has(p.id));
      const targetStock=pharmacyTarget(g,p,productDemandAt(g,p,p.price,g.week));
      return needsReplenishment({...p,targetStock},pending.has(p.id));
    })
    .map(product=>({
      product,
      cover:(product.stock ?? 0) / Math.max(1,productDemandAt(g,product,product.price,g.week)),
    }))
    .sort((a,b)=>a.cover-b.cover || restockIds.compare(a.product.id,b.product.id));
  for (const {product:prod} of requests) {
    const isBio = (prod.modality ?? "chimica") === "biologico";
    const tier: Tier | null = isBio && lines.some((l) => l.kind === "sterile")
      ? "sterile"
      : lines.some((l) => l.kind === "plant")
        ? "standard"
        : lines.some((l) => l.kind === "pilot")
          ? "pilota"
          : null;
    if (!tier) {
      if ((prod.stock ?? 0) === 0 && g.week % 4 === 0) {
        pushLog(g, `${prod.code}: nessuna linea operativa per produrre scorte. Costruisci una linea o passa a Terzista esterno.`, "bad");
      }
      continue;
    }
    const proc = ensureHouseProcess(g, prod, tier);
    const quality = isBio ? BALANCE.contracts.quality.sterile : tier === "pilota" ? BALANCE.contracts.quality.pilota : BALANCE.contracts.quality.standard;
    g.jobs.push({
      id: nid(g, "own"),
      ownProductId: prod.id,
      client: `${prod.code} (Proprio)`,
      clientId: "house",
      title: `Rifornimento ${prod.code}`,
      tier,
      shape: "fornitura",
      batches: 1,
      pay: 0,
      basePay: 0,
      api: b.apiPerBatch,
      solvent: b.solventPerBatch,
      eccipient: b.eccipientPerBatch,
      vials: isBio ? b.vialsBioPerBatch : 0,
      quality,
      baseQuality: quality,
      expires: g.week + 12,
      due: g.week + 6,
      dueWeeks: 6,
      clauses: { rush: false, tight: false, penalty: false },
      blurb: `Lotto interno di rifornimento (+${b.unitsPerBatch} unità in scorta).`,
      science: 0,
      processId: proc.id,
      status: "queued",
      done: 0,
      roomId: null,
      progress: 0,
      scrap: 0,
      prefer: null,
      lateHit: false,
      penalScrap: false,
      step: "reazione",
      qcRouting: 1,
      supplyRouting: 1,
    });
  }
}

export function productPriceLimit(g:Game,product:Product){
  const base = operationalLevel(g, "gdp") ? 130 : 120;
  return base + (product.profile === "broad" ? BALANCE.productDev.broadPriceToleranceDelta
    : product.profile === "niche" ? BALANCE.productDev.nichePriceToleranceDelta : 0);
}
export function productSaleAt(g:Game,product:Product,price:number,week=g.week+1){
  const ship = (operationalLevel(g, "baia") ? 1 : 0.75) * (hasMastery(g, "packaging") ? 1.05 : 1);
  const serialOk = operationalLevel(g, "serial") ? 1 : 0.9;
  const {weeklyDemand,marketDemand,pandemicBoost,revenueVolume}=demandQuote(g,product,price,week);
  const pandemic=pandemicBoost?1.35:1;
  const profileRevMul = product.profile === "broad"
    ? (product.profileMastery ? BALANCE.productDev.broadMasteryRevenueMul : BALANCE.productDev.broadRevenueMul)
    : product.profile === "niche" ? BALANCE.productDev.nicheRevenueMul : 1;
  const grossRevenue=Math.round(productShare(g) * marketDemand * (price / 100) * 1100 * ship * serialOk * pandemic * profileRevMul * revenueVolume);
  const sale=calculateProductSale({
    stock:product.stock??0, weeklyDemand, grossRevenue,
    mode:product.productionMode==="outsource"?"outsource":"inhouse",
    outsourceMarginMul:BALANCE.ownProduct.outsourceMarginMul,
  });
  return {weeklyDemand,grossRevenue,...sale};
}
function commerce(g: Game, previous: Game) {
  if (!g.products.length) return;
  const cap = shareCap(g);
  let drift = 0;
  let expired = 0;
  for (const product of g.products) {
    const tol = productPriceLimit(g,product);
    const sale=productSaleAt(g,product,product.price,g.week);
    // A promotion attracts new customers only for fulfilled demand. At zero
    // share there are no orders to fulfil yet, so the recovery action still works.
    const fulfilled=g.portfolioVersion && g.demandVersion && sale.weeklyDemand
      ? sale.soldTotal/sale.weeklyDemand : sale.stockout ? 0 : 1;
    if (product.price > tol) drift -= BALANCE.ownProduct.markupLoss;
    else if (product.price < 90)
      drift += BALANCE.ownProduct.discountGain * (g.portfolioVersion && g.demandVersion ? fulfilled : 1);
    drift += BALANCE.ownProduct.stockoutShareDrift * (1-fulfilled);
    const reference=product.price===100?sale.weeklyDemand:productDemandAt(g,product,100,g.week);
    product.lastSale=saleReceipt(g,previous,product,sale,reference,productShare(g));
    const report=product.marketReport;
    if(report&&g.week>=report.from&&g.week<=report.until){
      const atPrice=product.price===report.price?sale.weeklyDemand:productDemandAt(g,product,report.price,g.week);
      recordMarketWeek(report,{week:g.week,price:product.price,share:g.playerShare,portfolio:g.products.length,
        requested:sale.weeklyDemand,sold:sale.soldTotal,atPrice});
      if(g.week===report.until){
        const result=reportResult(report);
        if(result.complete)g.marketCompared=true;
        pushLog(g,`${product.code} · Al prezzo ${report.price}%: ${result.observed} richieste contro ${result.expected} previste. Vendite effettive: ${result.sold} su ${result.requested}.`,"info");
      }
    }
    product.weeklyDemand=sale.weeklyDemand;
    product.stock = sale.nextStock;
    product.lastSold = sale.soldTotal;
    product.salesWeek = g.week;
    if (sale.stockout) {
      product.stockoutWeeks = (product.stockoutWeeks ?? 0) + 1;
      if (product.stockoutWeeks === 1 || g.week % 2 === 0) {
        pushLog(g, `${product.code}: scorte esaurite! Nessun ricavo questa settimana. Avvia produzione o passa a Terzista esterno.`, "bad");
      }
    } else {
      product.stockoutWeeks = 0;
      if(sale.revenue>0)postCash(g, "commerce", sale.revenue);
      g.stats.revenue += sale.revenue;
      const hq = g.rooms.find((r) => r.type === "hq") || g.rooms[0];
      if (hq && sale.revenue > 0 && g.week % 3 === 0) {
        addFloating(`+${euro(sale.revenue)}`, "good", hq.c, hq.r);
      }
    }
    if (product.patentLeft > 0) {
      product.patentLeft -= 1;
      if (product.patentLeft === 0) {
        expired++;
        pushLog(g, `Il brevetto di ${product.code} scade: arrivano i generici sul mercato.`, "bad");
      }
    }
  }
  // Price and shortage affect each product's fraction of the audience. Each
  // patent still expires once, just as each launch adds share once.
  drift /= portfolioSize(g);
  // Apply expiries once sales close,
  // before price and shortage changes. Hundredths avoid phantom near-zero demand.
  const share = Math.max(0, g.playerShare - expired * 3);
  const closing = clamp(Math.round((share + drift) * 100) / 100, 0, cap);
  if (closing===0 && g.playerShare>0) {
    pushLog(g,"La quota di mercato è scesa a zero. Riduci il prezzo sotto il 90% per ritrovare clienti.","bad");
  }
  g.playerShare = closing;
}

export function weeklyFixedCost(g: Game) {
  let facilityBurn = 0;
  let payrollBurn = 0;
  for (const room of g.rooms) {
    facilityBurn += roomBaseUpkeep(room) * (1 + 0.2 * (room.level - 1));
    for (const slot of room.slots) if (slot.item) facilityBurn += gearDef(slot.item.defId).upkeep * slot.item.level;
  }
  for (const tile of g.tiles.flat()) if (tile.corridor) facilityBurn += 400;
  for (const s of g.staff) payrollBurn += s.salary;
  return {facility: Math.round(facilityBurn), payroll: Math.round(payrollBurn), total: Math.round(facilityBurn)+Math.round(payrollBurn)};
}

export function qualityTarget(g: Game) {
  const b=BALANCE.quality;
  const qa=g.staff.filter(s=>s.role==="qa" && g.rooms.some(r=>r.id===s.roomId &&
    (qcServiceBudget(g,r).capacity>0 || (r.type==="stability"&&operationalLevel(g,"climatica",r.id)>0))));
  const skill=qa.length?Math.max(...qa.map(s=>s.skill)):0;
  const activeLevel=(id:string)=>operationalLevel(g,id);
  const value=b.basicTarget+b.skillFactor*skill+(hasTech(g,"gmp")?b.gmp:0)
    +(hasTech(g,"analitica")?b.analytics:0)+activeLevel("hplc")*b.hplc
    +(activeLevel("climatica")?b.stability:0)+(activeLevel("gabbia")?b.quarantine:0)
    +(hasMastery(g,"gmp")?b.mastery:0)
    +campusDecorQuality(g);
  return Math.min(b.maxTarget,value);
}

function upkeep(g: Game) {
  const {facility: facilityBurn, payroll: payrollBurn} = weeklyFixedCost(g);
  postCash(g, "payroll", -Math.round(payrollBurn));
  postCash(g, "upkeep", -Math.round(facilityBurn));
  g.stats.totalWagesPaid = (g.stats.totalWagesPaid ?? 0) + Math.round(payrollBurn);

  // Interest on loans
  if (g.finance && g.finance.loan > 0) {
    const interest = Math.round(g.finance.loan * g.finance.weeklyInterestRate);
    postCash(g, "interest", -(interest));
    g.stats.totalInterestPaid = (g.stats.totalInterestPaid ?? 0) + interest;
  }

  // Work experience & morale progression for assigned staff
  for (const s of g.staff) {
    if (s.roomId && !s.course && !s.recovery) {
      const room = g.rooms.find((r) => r.id === s.roomId);
      if (room && roomOnline(g, room) && room.halt === 0) {
        const res = grantStaffWorkXP(s, true);
        const lift = roomDecorState(g,room).comfort.workMoraleLift;
        if (lift > 0) s.morale = clamp((s.morale ?? 75) + lift, 0, 100);
        if (res.leveledUp) {
          pushLog(g, `${s.name} raggiunge il livello ${res.newSkill}.${res.veteranPerk?" Specializzazione · "+res.veteranPerk.name:""}`, "good");
          addFloating(`▲ ${s.name} Liv.${res.newSkill}`, "gold", room.c, room.r);
        }
      }
    }
  }

  const target=qualityTarget(g);
  g.quality=clamp(g.quality+(target-g.quality)*BALANCE.quality.convergence,0,100);
  if (hasGear(g, "freezer") && !hasGear(g, "allarme") && g.vials > 0 && roll(g.week * 9) < 0.02) {
    g.vials = Math.round(g.vials * 0.8);
    pushLog(g, "Un freezer va fuori range. Perdi flaconi.", "bad");
  }
}

function worldEvent(g: Game) {
  // Decision events trigger check with explicit cooldown between dilemmas.
  const sinceLastDecision = g.week - (g.lastEventWeek ?? 0);
  if (
    !g.pendingDecision &&
    g.week > BALANCE.events.minDecisionWeek &&
    sinceLastDecision >= BALANCE.events.decisionCooldownWeeks &&
    roll(g.week * 23 + g.seq + (g.rngState??0)%65521) > 0.45
  ) {
    const eligible = DECISION_EVENTS.filter((e) => !g.eventHistory?.includes(e.id) && e.canTrigger(g) && decisionAffordable(e.choices,g.cash));
    if (eligible.length > 0) {
      // Favour a passing opportunity over standing offers without drawing from
      // production RNG. Same save, same invitation. Different careers can vary.
      const current=eligible.filter(e=>e.transient);
      const pool=current.length ? current : eligible;
      const picked=pool[Math.floor(roll(g.week * 13 + g.seq + (g.rngState??0)%100003) * pool.length)]!;
      const anchor=decisionContext(g,picked.id);
      g.pendingDecision = {
        id: picked.id,
        ...(anchor?{target:{key:anchor.key,week:g.week}}:{}),
        title: picked.title,
        category: picked.category,
        description: picked.description,
        choices: picked.choices.map((c) => ({
          id: c.id,
          label: c.label,
          cost: c.cost,
          blurb: c.blurb,
        })),
      };
      g.eventHistory ??= [];
      g.eventHistory.push(picked.id);
      g.lastEventWeek = g.week;
      return;
    }
  }

  // Non-modal Two Point-style campus PA announcements.
  if (
    !g.pendingDecision &&
    g.week >= BALANCE.events.minDecisionWeek &&
    g.week - (g.lastAnnouncementWeek ?? 0) >= BALANCE.events.announcementIntervalWeeks
  ) {
    const announcement = pickCampusAnnouncement(g, roll(g.week * 31 + g.seq), g.campusTicker?.text);
    g.campusTicker = { week: g.week, text: announcement.text, tone: announcement.tone };
    g.lastAnnouncementWeek = g.week;
    pushLog(g, announcement.text, announcement.tone);
    g.log[0]!.news={kind:"radio",announcementId:announcement.id};
  }

  if (g.week < g.nextEvent) return;
  g.nextEvent = g.week + 8 + Math.floor(roll(g.week * 11) * 5);
  const n = Math.floor(roll(g.week * 29) * 8);
  if (n === 0 && g.week > 36) {
    g.mod = { label: "Pandemia respiratoria", apiMul: 1.55, demandAdd: g.demandVersion?0:24, until: g.week + 8 };
    pushLog(g, g.demandVersion?"Per 8 settimane cresce la richiesta in Respiratorio. Materiali più cari per tutti.":"Pandemia. Domanda su, materie care.", "bad");
  } else if (n === 1 && g.week > 16) {
    const lines=g.rooms.filter(room=>equippedLine(g,room));
    if(!lines.length || !(g.stats.batches || g.productionReport?.work?.some(w=>w.amount>0)))return;
    if (g.quality < 60) {
      const weeks = hasGear(g, "generatore") ? 1 : 2;
      for (const room of lines) room.halt = Math.max(room.halt, weeks);
      const fine=hasVeteran(g,"qa_bulletproof")?40_000:80_000;
      postCash(g, "penalties", -fine);
      pushLog(g, `Ispezione per qualità sotto 60. Linee ferme per ${weeks===1?"una settimana":"2 settimane"}. Multa di ${euro(fine)}.`, "bad");
    } else pushLog(g, "Ispezione superata.", "good");
  } else if (n === 2) {
    g.mod = { label: "Caro materiali", apiMul: 1.35, demandAdd: 0, until: g.week + 5 };
    pushLog(g, "Principio attivo, solvente ed eccipiente costano il 35% in più.", "bad");
  } else if (n === 3) {
    if (!researchPlan(g,"now").labs.length) return;
    postCash(g, "grants", 160_000);
    g.science += 3;
    pushLog(g, "Bando di ricerca vinto. Ricevi 160.000 € e 3 punti di conoscenza.", "good");
  } else if (n === 4) {
    g.candidates.push(person(g, "operator", 4, g.week + 4));
    pushLog(g, "Un operatore bussa.", "good");
  } else if (n === 5) {
    const rivals = activeRivals(g);
    if (!rivals.length) return;
    const rival = rivals[Math.floor(roll(g.week) * rivals.length)]!;
    if (rival.share <= 4) return;
    rival.share = Math.max(4, rival.share - 4);
    pushLog(g, `Scandalo in ${rival.name}.`, "good");
  } else {
    const before=g.reputation;
    g.reputation = clamp(g.reputation + 3, 0, 100);
    if(g.reputation>before)pushLog(g, "Al congresso si parla del campus. Reputazione +"+(g.reputation-before).toLocaleString("it-IT")+".", "info");
  }
}

export function serviceBlock(g:Game,r:Room){
  if(r.type!=="hr"&&r.type!=="cafe")return "Servizio non disponibile.";
  if(!roomOnline(g,r)||r.halt>0)return "Collega la stanza e verifica il servizio.";
  for(const id of r.type==="hr"?["colloqui","candidature"]:["espresso","banco-rapido"]){
    if(!r.slots.some((s,i)=>s.item?.defId===id&&gearOn(g,r.id,i)))return "Attiva "+gearDef(id).name+".";
  }
  const worker=staffIn(g,r.id,r.type==="hr"?"commercial":"operator")[0];
  if(!worker)return r.type==="hr"?"Assegna un commerciale.":"Assegna un operatore.";
  return g.staffMotion?.[worker.id]?.state==="arrived"?null:"In attesa dell’addetto.";
}
export function searchFee(g:Game){return hasMastery(g,"selezione")?5000:8000;}
export function requestCandidates(g:Game,id:string,role:Role):Game|string{
  const next=structuredClone(g),r=next.rooms.find(r=>r.id===id&&r.type==="hr");
  if(!r||!hasTech(g,"selezione")||!Object.hasOwn(ROLE_LABEL,role))return "Scegli un ruolo in Ufficio personale.";
  if(r.vacancy||next.candidates.some(c=>c.shortlist))return "Concludi la selezione in corso.";
  const blocked=serviceBlock(next,r);
  if(blocked)return blocked;
  const fee=searchFee(next);
  if(g.cash<fee)return "Cassa insufficiente.";
  r.vacancy=role;
  postCash(next,"staff",-fee);
  pushLog(next,"Selezione aperta · "+ROLE_LABEL[role]+" · "+euro(fee),"info");
  return next;
}
function interview(g:Game){
  const r=g.rooms.find(r=>r.type==="hr"&&r.vacancy);
  if(!r?.vacancy||serviceBlock(g,r))return;
  const role=r.vacancy;
  for(const level of [2,4])g.candidates.push({...person(g,role,level+Math.floor(roll(g.seq+g.week)*2),g.week+2),shortlist:true});
  delete r.vacancy;
  r.interviewWeek=g.week;
  pushLog(g,"Due candidati · "+ROLE_LABEL[role]+" · confrontali in Ufficio personale o in Staff.","good");
}

export function candidatePool(g:Game){
  const pool: Role[] = ["operator", "qa", "scientist"];
  if (hasTech(g, "clinica1")) pool.push("clinical", "regulatory");
  if (g.stats.batches > 2) pool.push("commercial");
  return pool;
}
export function nextApplicant(g:Game,role:Role) {
  return nextCandidateWeek(g,candidatePool(g),role);
}

function candidates(g: Game) {
  const gone = g.candidates.filter((member) => member.leave > 0 && member.leave < g.week);
  if (gone.length) {
    pushLog(g, gone.length === 1 ? `${gone[0]!.name} ha ritirato la candidatura.` : `${gone.length} persone hanno ritirato la candidatura.`, "info");
    g.candidates = g.candidates.filter((member) => !(member.leave > 0 && member.leave < g.week));
  }
  if (g.week % 5 !== 0) return;
  const role = spontaneousRole(g,candidatePool(g));
  g.candidates.push(person(g, role, 2 + Math.floor(roll(g.week + g.seq) * 4), g.week + 5));
  if (g.candidates.filter(c=>!c.shortlist).length > 5) g.candidates.splice(g.candidates.findIndex(c=>!c.shortlist),1);
}

export function canRestructure(g: Game): boolean {
  return !g.distress?.bankrupt && !g.refinanced && g.cash<0 && (g.distress?.negativeWeeks??0)>=BALANCE.finance.rescueAfterWeeks;
}

export function restructureCompany(g: Game): Game | string {
  if(!canRestructure(g)) return "Ricapitalizzazione di emergenza non disponibile.";
  const next=structuredClone(g) as Game;
  heal(next);
  const amount=BALANCE.finance.rescueCashTarget-next.cash;
  postCash(next,"rescue",amount);
  next.finance!.equityOwned=dilutedFounderOwnership(next.finance!.equityOwned,BALANCE.finance.rescueDilution);
  next.reputation=clamp(next.reputation-10,0,100);
  next.refinanced=true;
  next.distress!.negativeWeeks=0;
  pushLog(next,"Ricapitalizzazione di emergenza: "+euro(amount)+". Ceduto il 25% post-money, reputazione -10.","bad");
  return next;
}

function updateDistress(g: Game) {
  const profile=difficultyProfile(g);
  const state=g.distress??={negativeWeeks:0,bankrupt:false};
  state.negativeWeeks=g.cash<0?state.negativeWeeks+1:0;
  if(!profile.allowBankruptcy){
    state.bankrupt=false;
    return;
  }
  if(state.negativeWeeks===BALANCE.finance.rescueAfterWeeks) pushLog(g,"Crisi di liquidità: serve una ristrutturazione immediata.","bad");
  if(state.negativeWeeks>=profile.bankruptcyWeeks){
    state.bankrupt=true;
    state.bankruptcyWeek=g.week;
    pushLog(g,"Insolvenza: attività cessata. La partita è terminata.","bad");
  }
}

function rivalPress(g: Game) {
  if (g.week % 7 !== 0) return;
  const top = leadingRival(g);
  if (!top) return;
  if (top.share > g.reputation * 0.65) {
    const client = [...g.clients].sort((a, b) => b.trust - a.trust)[0];
    if (client && client.trust > 36) {
      const before = client.trust;
      client.trust = clamp(before - 2, 0, 100);
      pushLog(g, `${top.name} parla con ${client.name}. ${trustText(client.trust - before)}.`, "bad");
    }
    return;
  }
  if (g.reputation >= 62 && g.stats.batches >= 4 && top.share > 8) {
    top.share = Math.max(top.share - 1, 8);
    pushLog(g, `${top.name} perde un pezzo di mercato.`, "good");
  }
}

function markGoals(g: Game) {
  const done = new Set(g.goals);
  const give = (id: string, text: string, cash: number) => {
    if (done.has(id)) return;
    g.goals.push(id);
    postCash(g, "goals", cash);
    addFloating(`+${euro(cash)}`, "gold", 1, 1);
    pushLog(g, `${text} Premio ${euro(cash)}.`, "good");
  };
  if (g.tiles.flat().filter((t) => t.corridor).length >= 6) give("corr", "Hai costruito almeno 6 caselle di corridoio.", 15_000);
  if (hasGear(g, "scaffale")) give("wh", "Primo scaffale installato.", 25_000);
  if (hasGear(g, "reattore")) give("line", "Primo reattore installato.", 30_000);
  if (g.staff.some((s) => s.role === "operator" && !s.course && s.roomId)) give("op", "Operatore in stanza.", 20_000);
  if (g.jobs.length || g.stats.batches) give("job", "Contratto firmato.", 20_000);
  if (g.stats.batches > 0) give("batch", "Primo lotto consegnato.", 40_000);
  if (hasGear(g, "bilancia")) give("qc", "Bilancia installata. Ora puoi assegnare un analista.", 15_000);
  if (g.tech.length) give("tech", "Prima tecnologia sbloccata.", 15_000);
  if (g.owned.includes("logistica")) give("lotto", "Hai acquistato il terreno Logistica.", 25_000);
  if (hasGear(g, "reattore-gmp")) give("gmp", "Hai installato il Reattore GMP.", 50_000);
  if (g.pipeline.length) give("pipe", "Hai avviato il primo progetto di ricerca.", 40_000);
  if (g.pipeline.some((p) => p.patented)) give("pat", "Brevetto depositato.", 60_000);
  if (g.stats.approvals) give("ok", "Prima approvazione.", 150_000);
  if (g.stats.launches) give("go", "Farmaco in commercio.", 120_000);

  markAchievements(g);
}
function markAchievements(g: Game) {
  g.achievements ??= [];
  for (const ach of ACHIEVEMENTS_LIST) {
    if (!g.achievements.includes(ach.id) && ach.isUnlocked(g)) {
      g.achievements.push(ach.id);
      if (ach.rewardCash) {
        postCash(g, "goals", ach.rewardCash);
      }
      if (ach.rewardSci) {
        g.science += ach.rewardSci;
      }
      pushLog(g, `Traguardo sbloccato: ${ach.icon} ${ach.title}!`, "good");
      addFloating(`${ach.icon} ${ach.title}`, "gold", 1, 1);
    }
  }
}

function refreshChapter(g: Game) {
  const phase = g.pipeline.some((p) => ["phase1", "phase2", "phase3", "dossier", "review", "approved"].includes(p.stage));
  if (g.stats.launches >= 2 || g.playerShare >= 18) g.chapter = "Piattaforma";
  else if (g.stats.launches > 0) g.chapter = "Big Pharma";
  else if (phase) g.chapter = "Clinica";
  else if (g.pipeline.length) g.chapter = "Ricerca";
  else if (g.stats.batches >= 6) g.chapter = "CDMO";
  else if (g.stats.batches > 0) g.chapter = "Officina";
  else g.chapter = "Fondazione";
}

export const SERVICE={start:12,prevent:20,limit:24,delay:3,external:18000} as const;
const isLine=(room:Room)=>["pilot","plant","sterile"].includes(room.type);
export function externalService(g:Game,id:string):Game|string{
  const next=structuredClone(g),room=next.rooms.find(r=>r.id===id);
  if(!room||!isLine(room)||!room.fault)return "Nessun guasto tecnico.";
  if(!roomOnline(next,room))return "Ricollega la linea per ricevere assistenza.";
  if(next.cash<SERVICE.external)return "Fondi insufficienti.";
  postCash(next,"upkeep",-SERVICE.external);
  delete room.fault;delete room.wear;
  pushLog(next,campusRoomName(next,room)+" · Riparazione completata per "+SERVICE.external.toLocaleString("it-IT")+" €.","good");
  return next;
}
export function toggleMaintenance(g:Game,id:string):Game|string{
  const next=structuredClone(g),room=next.rooms.find(r=>r.type==="workshop"&&r.id===id);
  if(!room)return "Officina assente.";
  room.preventiveFirst=!room.preventiveFirst;
  return next;
}
export function workshopPlan(g:Game,shop:Room,dispatch=false){
  const installed=(id:string)=>shop.slots.some((s,i)=>s.item?.defId===id&&gearOn(g,shop.id,i));
  const spares=installed("armadio-ricambi"),cost=spares?2000:4000,cart=installed("carrello-diagnostico");
  const steps=cart?4:8,threshold=hasMastery(g,"manutenzione")?16:SERVICE.prevent;
  const worker=staffIn(g,shop.id,"operator").find(s=>!s.course&&!s.recovery);
  const coordinationReady=hasTech(g,"interventi-coordinati")&&installed("terminale-manutenzioni")&&installed("banco-riparazioni")&&!!worker&&g.staffMotion?.[worker.id]?.state==="arrived";
  const base={cost,cart,spares,threshold,steps,coordinationReady};
  const idle=(status:string)=>({...base,status,trip:null});
  if(shop.type!=="workshop"||!installed("banco-riparazioni"))return idle("Collega e alimenta il Banco riparazioni.");
  if(!worker)return idle("Assegna un operatore come tecnico.");
  if(g.staffMotion?.[worker.id]?.state!=="arrived")return idle("In attesa del tecnico. Verifica il percorso.");
  const queue=g.rooms.filter(r=>isLine(r)&&!r.halt&&(r.fault?r.fault>1:(r.wear??0)>=threshold))
    .sort((a,b)=>(shop.preventiveFirst?1:-1)*(Number(!!a.fault)-Number(!!b.fault))||(b.wear??0)-(a.wear??0));
  if(!queue.length)return idle("Nessuna linea da servire.");
  if(g.cash<cost)return idle("Fondi insufficienti per i ricambi.");
  const limits=BALANCE.coordinatedMaintenance;
  const trip=planMaintenanceTrip(g,{
    shop, worker, queue, cost, steps, dispatch,
    coordination:{
      enabled:!!shop.coordinated, terminalPowered:coordinationReady,
      maxTransferSteps:hasMastery(g,"interventi-coordinati")?limits.masteryTransferSteps:limits.transferSteps,
    },
  });
  if(!trip)return idle("Percorso interrotto o troppo lungo per il turno.");
  const route=trip.secondTarget?"Due riparazioni":(trip.target.fault?"Riparazione":"Prevenzione")+" · "+campusRoomName(g,trip.target);
  return {...base,status:route+" · "+trip.path.length+" passi A/R",trip,cost:trip.cost,steps:trip.steps};
}
function lineServiceRisk(g:Game,room:Room,expectedWeeks:number){
  const wear=room.wear??0;
  const workTurns=SERVICE.limit-wear;
  if(g.stats.batches<SERVICE.start || wear<SERVICE.prevent || room.fault || workTurns<1 || workTurns>=expectedWeeks)return;
  const shop=g.rooms.find(r=>r.type==="workshop");
  const visit=shop&&workshopPlan(g,shop).trip;
  if(visit?.target.id===room.id || visit?.secondTarget?.id===room.id)return;
  return {roomId:room.id,workTurns,downtime:SERVICE.delay};
}
function maintainLines(g:Game){
  const report=g.productionReport!;
  const shop=g.rooms.find(r=>r.type==="workshop");
  if(shop){
    const {trip,cost,cart,spares,steps}=workshopPlan(g,shop,true);
    if(trip&&recordStaffRestTrip(g,trip.worker.id,trip.path)){
      const {worker,target,secondTarget,savedSteps}=trip;
      const first=campusRoomName(g,target);
      const second=secondTarget?campusRoomName(g,secondTarget):undefined;
      shop.serviceLog={week:g.week,worker:worker.id,target:first,targetId:target.id,cost,cart,spares,preventive:!target.fault,
        ...(secondTarget?{secondTarget:second,secondTargetId:secondTarget.id,savedSteps}:{})};
      if(secondTarget)g.pairedRepairs=true;
      postCash(g,"upkeep",-cost);
      report.staffWorkTime![worker.id]=steps/STEPS_PER_WEEK;
      for(const line of secondTarget?[target,secondTarget]:[target]){
        addFloating(line.fault?"Riparata":"Revisionata","gold",line.c,line.r);
        delete line.fault;
        delete line.wear;
      }
      pushLog(g,worker.name+" · intervento in "+[first,second].filter(Boolean).join(" e ")+" · "+euro(cost),"good");
    }
  }
  const busy=new Set(report.work?.filter(w=>w.amount>0).map(w=>w.roomId));
  for(const r of g.rooms.filter(isLine)){
    if(r.fault){
      if(--r.fault<=0){delete r.fault;delete r.wear;pushLog(g,campusRoomName(g,r)+" · ripristino gratuito completato.","good");}
    }else if(g.stats.batches>=SERVICE.start&&busy.has(r.id)){
      r.wear=(r.wear??0)+1;
      if(r.wear===SERVICE.prevent)pushLog(g,roomDef(r.type).name+" · restano 4 turni di lavoro prima del fermo. Puoi intervenire in Officina.","info");
      if(r.wear>=SERVICE.limit){
        r.fault=SERVICE.delay;
        pushLog(g,campusRoomName(g,r)+" · Guasto dopo "+SERVICE.limit+" turni di lavoro.","bad");
        g.log[0]!.news={kind:"fault",roomId:r.id,detail:"Fermo previsto di "+SERVICE.delay+" settimane senza intervento."};
        addFloating("Guasto","gold",r.c,r.r);
      }
    }
  }
}

// Shared by the real turn and the read-only line forecast. Keep receipts, shifts,
// production costs and reservations in exactly the same order in both paths.
function startProductionWeek(next:Game,preview?:LineTurn) {
  heal(next);
  next.week += 1;
  if(next.adoption)delete next.adoption.quick;
  const openingCash = next.ledger?.at(-1)?.cashFlow ? next.ledger.at(-1)!.cashEnd : next.cash - (next.pendingCash ?? []).reduce((sum, entry) => sum + entry.amount, 0);

  if (next.mod && next.week > next.mod.until) next.mod = null;
  const collected=collectReceivables(next);
  if(collected) pushLog(next,"Incassate fatture: "+euro(collected)+".","good");
  upkeep(next);
  receiveOrders(next);
  changeShifts(next);
  prepareCourseReturns(next);
  prepareRecoveryReturns(next);
  refreshStaffMotion(next,true);
  finishCourseReturns(next);
  finishRecoveryReturns(next);
  enqueueOwnProductLots(next);
  if(next.rooms.some(r=>r.type==="energycenter"&&r.networkEnabled)){
    const allocation=powerReport(next);
    if(allocation.sharing)turnSupply.set(next,allocation);
  }
  produce(next,preview);
  return openingCash;
}

/** Compare identical weeks on demand. Count finished checks including rejected
 * lots, without promising deliveries or revealing future quality outcomes. */
export function verificationPreview(game:Game){
  const room=game.rooms.find(r=>r.type==="verification");
  if(!room||game.distress?.bankrupt||!game.jobs.some(j=>!rapidEligible(j)))return null;
  return withoutFloating(()=>{
    const run=(delegate:boolean)=>{
      const draft=structuredClone({...game,ledger:game.ledger?.slice(-1)});
      const target=draft.rooms.find(r=>r.id===room.id)!;
      if(delegate)delete target.verificationPaused;
      else target.verificationPaused=true;
      try{
        startProductionWeek(draft);
        const report=draft.productionReport!;
        return {checks:report.deliveries.length+report.scrapped,used:report.qcByRoom?.[target.id]??0,waiting:report.waitingQC};
      }finally{turnSupply.delete(draft);}
    };
    return {lab:run(false),delegated:run(true)};
  });
}

export type LineTurn = {
  starts: Map<string,string>;
  materials: Map<string,ReturnType<typeof materialReadiness>>;
  working: Set<string>;
};

/** Simulate only through production on an isolated copy. No calendar, notification
 * or random state escapes. Run on demand in Contracts, never on a render frame. */
export function previewLineTurn(game:Game):LineTurn{
  const result:LineTurn={starts:new Map(),materials:new Map(),working:new Set()};
  if(!game.jobs.length||game.distress?.bankrupt)return result;
  return withoutFloating(()=>{
    // Older ledgers are only used during end-of-week accounting. The production
    // phase reads the last closing balance, even in a long-running campaign.
    const draft=structuredClone({...game,ledger:game.ledger?.slice(-1)});
    try {
      startProductionWeek(draft,result);
      for(const work of draft.productionReport?.work??[]){
        if(work.amount>0)result.working.add(work.jobId);
      }
      for(const job of game.jobs){
        // A later withdrawal on a job already in progress belongs to the next lot.
        if(job.materialsReserved||(job.step&&job.step!=="reazione"))result.materials.delete(job.id);
      }
      return result;
    } finally { turnSupply.delete(draft); }
  });
}

/** A short production-only comparison for the selected offer. The two copies
 * start with the same work and supplies. No new signatures or world events.
 * Never run this for every candidate when the simulation refills the desk. */
export function orderQueueRisk(g:Game,offer:Offer) {
  if(offer.intro || !g.jobs.length || g.distress?.bankrupt || g.rooms.filter(r=>lineOf(g,r)||g.jobs.some(j=>j.status==="active"&&j.step==="rilascio"&&j.roomId===r.id)).length<2)return;
  return withoutFloating(()=>{
    const base={...g,ledger:g.ledger?.slice(-1)};
    const signed=acceptOffer(base,offer.id,offer.extraWeek===true);
    if(signed===base)return;
    const current=structuredClone(base);
    const step=(draft:Game)=>{
      try{
        startProductionWeek(draft);
        maintainLines(draft);
        return draft.productionReport?.waitingQC??0;
      }finally{turnSupply.delete(draft);}
    };
    for(let i=0;i<4;i++){
      const first=step(current),waiting=step(signed);
      if(waiting>=2&&waiting>first){
        const waitingJobs=signed.jobs.filter(j=>j.status==="active"&&j.step==="rilascio"&&j.roomId);
        const waitingJob=waitingJobs.find(j=>j.id===offer.id)??waitingJobs[0];
        const roomId=waitingJob?.roomId&&availableQcRoutes(signed,waitingJob.roomId,waitingJob)[0]?.lab.id;
        if(roomId)return {week:signed.week,waiting,roomId};
      }
      if(!signed.jobs.some(j=>j.id===offer.id))break;
    }
  });
}

export function tick(g: Game) {
  if(g.distress?.bankrupt) return g;
  const next = structuredClone(g) as Game;
  const openingCash=startProductionWeek(next);
  settlePartnershipDeadline(next);
  const relationshipWarning=recordClientWeek(g,next);
  if(relationshipWarning)pushLog(next,relationshipWarning,"bad");
  updatePowerReserve(next);
  maintainLines(next);
  teachCourses(next);
  runRecoverySessions(next);
  updateStaffNeeds(next);
  announceWinter(next);
  completeMarketStudy(next,g);
  research(next);
  commerce(next,g);
  collectPharmacy(next);
  const deliveryNotice=pharmacyNews(next);
  if(deliveryNotice){
    const delivered=deliveryNotice.tone==="success";
    pushLog(next,deliveryNotice.title+" · "+deliveryNotice.detail,delivered?"good":deliveryNotice.tone==="warning"?"bad":"info");
    const depot=next.rooms.find(r=>r.type==="warehouse");
    if(depot&&delivered)addFloating("Farmacie ✓","good",depot.c,depot.r);
  }
  closeWinterWeek(next,g);
  turnSupply.delete(next);
  // An inspection closes the following full turns, including production.
  for (const room of next.rooms) if (room.halt > 0) room.halt -= 1;
  archiveDemandEvent(next);
  worldEvent(next);
  rivalPress(next);
  candidates(next);
  interview(next);
  refreshOffers(next, false);
  const season=winterNews(next);
  if(season)pushLog(next,season.title+" · "+season.detail,"info");
  if(g.adoption?.queue.length){
    const finished=workOnProject(next,researchPlan(g).labs.length>0);
    if(finished&&!hasTech(next,finished)){
      activateTech(next,finished);
      pushLog(next,`Progetto completato · ${techDef(finished).name} è disponibile.`,"good");
    }
  }
  markGoals(next);
  refreshChapter(next);

  // Enterprise valuation & credit check
  const val = calculateEnterpriseValuation(next);
  const previousPeak = next.stats.highestValuation ?? next.valuation ?? 0;
  next.valuation = val.total;
  next.stats.highestValuation = Math.max(previousPeak, val.total);

  const cRank = currentRank(val.total);
  const previousRank = currentRank(previousPeak);
  // Only award once when exceeding the historical high-water rank.
  if (cRank.minValuation > previousRank.minValuation) {
    const bonusCash = Math.min(BALANCE.finance.rankRewardCap, Math.round(cRank.minValuation * BALANCE.finance.rankRewardRate));
    if (bonusCash > 0) {
      postCash(next, "goals", bonusCash);
      next.reputation = clamp(next.reputation + 5, 0, 100);
      pushLog(next, `PROMOZIONE AZIENDALE: ${next.name} sale a '${cRank.title}'! Premio crescita +${euro(bonusCash)}. (${cRank.perk})`, "good");
      addFloating(`GRADO: ${cRank.title}`, "gold", 1, 1);
    }
  }

  // Both of these milestones become known at closing. Pay them in this
  // ledger, before checking insolvency, even if next week changes the rating.
  if (next.finance) {
    const currentLedger = summarizeCash(next, openingCash);
    const annualRevenue = [...(next.ledger ?? []).slice(-(BALANCE.finance.ledgerWeeks - 1)), currentLedger]
      .reduce((sum, entry) => sum + operationalRevenue(entry), 0);
    const cred = calculateCreditRating(annualRevenue, next.cash, next.finance.loan, next.reputation);
    next.finance.creditRating = cred.rating;
    next.finance.weeklyInterestRate = cred.interestRate;
    next.finance.maxLoan = cred.maxLoan;
  }

  markAchievements(next);
  updateDistress(next);
  // Record the choice once, at settlement. A closing campus has no next choice.
  if (!g.pendingDecision && next.pendingDecision && next.distress?.bankrupt) {
    next.pendingDecision=null;
    next.eventHistory=[...(g.eventHistory??[])];
    next.lastEventWeek=g.lastEventWeek;
  }
  const currentLedger = summarizeCash(next, openingCash);
  next.pendingCash = [];
  next.pendingBatchRevenue = 0;
  next.lastWeekSummary = currentLedger;
  next.ledger ??= [];
  next.ledger.push(currentLedger);
  if (next.ledger.length > BALANCE.finance.ledgerWeeks) next.ledger.shift();

  next.history.push(Math.round(next.cash));
  if (next.history.length > 52) next.history.shift();
  return next;
}

export function decisionAffordable(choices:ReadonlyArray<{cost?:number}>,cash:number){
  return choices.some(choice=>!choice.cost||choice.cost<=cash);
}

// Saved choices can predate cost or catalogue changes. The same current
// definition drives both presentation and resolution.
export function currentDecisionChoices(g:Game){
  const d=g.pendingDecision;
  if (!d || !decisionRelevant(g,d.id,d.target))return [];
  return DECISION_EVENTS.find(event=>event.id===d.id)?.choices??[];
}

export function deferUnavailableDecision(g:Game):Game{
  if(!g.pendingDecision||decisionAffordable(currentDecisionChoices(g),g.cash))return g;
  const next=structuredClone(g) as Game;
  next.eventHistory=next.eventHistory?.filter(id=>id!==g.pendingDecision!.id)??[];
  next.pendingDecision=null;
  next.lastEventWeek=g.week;
  pushLog(next,"Decisione rinviata · "+decisionStory(g.pendingDecision).title,"info");
  return next;
}

export function resolveDecision(g: Game, choiceId: string): Game {
  const decisionId = g.pendingDecision?.id;
  if (!decisionId) return g;
  const eventDef = DECISION_EVENTS.find((e) => e.id === decisionId);
  const choice = currentDecisionChoices(g).find((c) => c.id === choiceId);
  if (!choice) return g;

  // Keep the original target through apply, even if the market leader changed.
  const next = structuredClone(g) as Game;
  if (choice.cost && next.cash < choice.cost) return g;

  const res = choice.apply(next);
  pushLog(next, res.log, res.tone);
  const anchor=decisionContext(g,decisionId);
  next.log[0]!.decision={title:eventDef!.title,choice:choice.label,detail:
    (anchor?anchor.label+" · ":"")+decisionReceipt(g,next).detail};
  next.pendingDecision = null;
  next.lastEventWeek = next.week;
  return next;
}

export function creditOffer(g: Game) {
  const annual = (g.ledger ?? []).slice(-BALANCE.finance.ledgerWeeks).reduce((sum,l)=>sum+operationalRevenue(l),0);
  return calculateCreditRating(annual,g.cash,g.finance?.loan??0,g.reputation);
}

export function investmentGate(g: Game, round: InvestmentRound): string | null {
  if (round.completed) return "Investimento già ricevuto.";
  const rounds = g.finance?.rounds ?? initialFinanceState().rounds;
  const index = rounds.findIndex(r=>r.id===round.id);
  if (index>0 && !rounds.slice(0,index).every(r=>r.completed)) return "Completa prima gli investimenti precedenti.";
  if (g.stats.batches < (round.needBatches??0)) return "Servono "+round.needBatches+" lotti consegnati.";
  if (round.needTech && !g.tech.includes(round.needTech as TechId)) return "Sblocca "+techDef(round.needTech as TechId).name+".";
  if (round.needDrugPhase && !g.pipeline.some(p=>p.stage===round.needDrugPhase)) return "Porta un progetto alla fase "+STAGE_LABEL[round.needDrugPhase as Stage]+".";
  if (index>0 && calculateEnterpriseValuation(g).total < round.valuationPre*BALANCE.finance.roundValuationGate)
    return "Valutazione minima: "+euro(round.valuationPre*BALANCE.finance.roundValuationGate)+".";
  if (round.id==="ipo" && !g.products.length && g.stats.licenses<2) return "Serve un prodotto lanciato o due licenze concluse.";
  if (dilutedFounderOwnership(g.finance?.equityOwned??100,roundEquityPercent(round)) < 100*(1-BALANCE.finance.maxFounderDilution)-0.0001)
    return "Quota fondatore insufficiente.";
  return null;
}

export function borrowMoney(g: Game, amount: number): Game | string {
  if (!validMoney(amount)) return "Importo non valido.";
  const next = structuredClone(g) as Game;
  next.finance ??= initialFinanceState();
  const credit = creditOffer(next);
  next.finance.maxLoan = credit.maxLoan;
  next.finance.creditRating = credit.rating;
  next.finance.weeklyInterestRate = credit.interestRate;
  if (next.finance.loan + amount > next.finance.maxLoan) {
    return `La banca può prestarti in tutto ${euro(next.finance.maxLoan)}. Giudizio attuale · ${next.finance.creditRating}.`;
  }
  next.finance.loan += amount;
  postCash(next, "loanDraw", amount);
  pushLog(next, `Hai ricevuto ${euro(amount)}. Puoi ancora chiedere ${euro(next.finance.maxLoan - next.finance.loan)}.`, "good");
  addFloating(`+${euro(amount)}`, "good", 1, 1);
  return next;
}

export function repayMoney(g: Game, amount: number): Game | string {
  if (!validMoney(amount)) return "Importo non valido.";
  const next = structuredClone(g) as Game;
  next.finance ??= initialFinanceState();
  if (next.finance.loan <= 0) return "Nessun debito in essere.";
  const pay = Math.min(amount, next.finance.loan);
  if (next.cash < pay) return "Cassa insufficiente per rimborsare il prestito.";
  postCash(next, "loanRepayment", -(pay));
  next.finance.loan -= pay;
  pushLog(next, `Hai restituito ${euro(pay)} alla banca. Debito residuo ${euro(next.finance.loan)}.`, "good");
  addFloating(`-${euro(pay)}`, "info", 1, 1);
  return next;
}

export function acceptInvestmentRound(g: Game, roundId: string): Game | string {
  const next = structuredClone(g) as Game;
  next.finance ??= initialFinanceState();
  const round = next.finance.rounds.find((r) => r.id === roundId);
  if (!round) return "Investimento non disponibile.";
  const gate = investmentGate(next,round);
  if (gate) return gate;
  round.equityPercent = Math.round(roundEquityPercent(round)*100)/100;
  round.completed = true;
  postCash(next, "equity", round.cashRaised);
  next.finance.equityOwned = dilutedFounderOwnership(next.finance.equityOwned, roundEquityPercent(round));
  if (round.id === "ipo") {
    next.finance.ipoDone = true;
    pushLog(next, `Sei in Borsa! Hai raccolto ${euro(round.cashRaised)}.`, "good");
  } else {
    pushLog(next, `${investmentCopy(round).name} · ${round.investor} investe ${euro(round.cashRaised)} per il ${round.equityPercent.toLocaleString("it-IT")}% dell’azienda.`, "good");
  }
  addFloating(`+${euro(round.cashRaised)}`, "gold", 1, 1);
  return next;
}

export function acquireRival(g: Game, rivalId: string): Game | string {
  const next = structuredClone(g) as Game;
  heal(next);
  const rival = next.rivals.find((r) => r.id === rivalId);
  if (!rival) return "Concorrente non trovato.";
  if (rival.acquired) return "Azienda concorrente già acquisita.";

  const estVal = Math.round(rival.share * 1_500_000);
  const cost = Math.round(estVal * 0.45);
  const myVal = calculateEnterpriseValuation(next).total;

  if (myVal < estVal * 1.5) {
    return `La tua valutazione (${euro(myVal)}) deve essere almeno 1.5x quella del rivale (${euro(estVal)}).`;
  }
  if (next.cash < cost) {
    return `Fondi insufficienti per l'acquisizione: servono ${euro(cost)}.`;
  }

  postCash(next, "capex", -(cost));
  rival.acquired = true;
  clearRetiredCompetition(next);
  const absorbedShare = Math.round(rival.share * 0.75);
  rival.share = Math.max(0, rival.share - absorbedShare);
  const cap = shareCap(next);
  const beforeShare = next.playerShare;
  const beforeRep = next.reputation;
  next.playerShare = Math.max(beforeShare, clamp(beforeShare + absorbedShare, 0, cap));
  next.reputation = clamp(next.reputation + 8, 0, 100);
  const actualGain = Math.max(0, Math.round((next.playerShare - beforeShare) * 10) / 10);
  const repGain = next.reputation - beforeRep;

  const share = actualGain > 0 ? `Quota di mercato +${actualGain}% (tetto attuale ${cap}%)`
    : beforeShare >= cap ? `Quota già al tetto del campus (${cap}%)` : "Quota invariata";
  const reputation = repGain > 0 ? `reputazione +${repGain}` : "reputazione invariata";
  pushLog(next, `Acquisizione completata: ${next.name} ha rilevato ${rival.name}. ${share}, ${reputation}.`, "good");
  if (actualGain > 0) addFloating(`Acquisizione: +${actualGain}% quota`, "gold", 1, 1);
  else if (repGain > 0) addFloating(`Acquisizione: +${repGain} reputazione`, "gold", 1, 1);
  return next;
}

export const FORMULATION={cash:75_000,science:3,weeks:120,increase:10,maxPrice:BALANCE.ownProduct.formulationMaxPrice} as const;
export function formulationPrice(price:number){return clamp(price+FORMULATION.increase,70,FORMULATION.maxPrice);}
export function extendPatent(g: Game, productId: string): Game | string {
  const next = structuredClone(g) as Game;
  heal(next);
  const product = next.products.find((p) => p.id === productId);
  if (!product) return "Farmaco non trovato.";
  const {cash:cost,science:sciCost}=FORMULATION;

  if (next.cash < cost) return `Servono ${euro(cost)} per gli studi sulla nuova formulazione.`;
  if (next.science < sciCost) return `Servono almeno ${sciCost} punti di conoscenza per la nuova formulazione.`;

  postCash(next, "research", -(cost));
  next.science -= sciCost;
  product.patentLeft = (product.patentLeft ?? 0) + FORMULATION.weeks;
  product.price = formulationPrice(product.price);

  pushLog(next, `Nuova formulazione registrata per ${product.code}: brevetto esteso di ${FORMULATION.weeks} settimane, prezzo al ${product.price}% del valore base.`, "good");
  addFloating(`Brevetto +120 sett.`, "gold", 1, 1);
  return next;
}

export const LESSONS: { title: string; text: string }[] = [
  { title: "Il campus", text: "Tocca un terreno libero per costruire. Collega la porta alla Direzione con un corridoio per far arrivare persone e corrente." },
  { title: "Il primo lotto", text: "Un lotto è una parte dell’ordine. Lo preparano un operatore e un reattore nel Locale pilota. Poi un analista lo controlla nel Laboratorio QC." },
  { title: "I contratti", text: "In Contratti confronta il tempo stimato con la scadenza. Il tempo inizia a scorrere appena firmi, anche se la linea è occupata." },
  { title: "Conoscenza e tecnologie", text: "Assegna uno scienziato al Laboratorio di ricerca con un Banco chimico attivo. Scegli la priorità Tecnologie per accumulare punti conoscenza." },
  { title: "Le persone", text: "Scegli le persone in base al lavoro. Un operatore Preciso riduce gli scarti, uno Svelto accelera la linea. Tocca il nome per leggere il suo vantaggio." },
];

export function advanceLesson(g: Game) {
  const next = structuredClone(g) as Game;
  heal(next);
  next.lesson = Math.min(LESSONS.length, (next.lesson ?? 0) + 1);
  return next;
}

export function skipLesson(g: Game) {
  const next = structuredClone(g) as Game;
  heal(next);
  next.lesson = LESSONS.length;
  return next;
}

export function gearNote(id: string) {
  const notes: Record<string, string> = {
    docente:"Videolezioni per una persona alla volta (1 kW). Richiede anche la Lavagna didattica.",
    "lavagna-aula":"Richiesta insieme alla Postazione docente (0 kW). Il corso standard dura 2 lezioni.",
    "tabellone-turni":"Riserva gli operatori per la settimana successiva nel Locale pilota (+6% contributo, +9% con padronanza; 0 kW).",
    "banco-qualifiche":"Forma uno specialista di reparto in 2 lezioni (+10% contributo, +15% con padronanza; 0 kW). La nuova qualifica sostituisce la precedente solo a fine corso.",
    "postazione-tutor":"Una lezione con un esperto in servizio di livello ≥4 e superiore all’allievo (60% costo interno, 45% con padronanza; 0 kW). Solo l’allievo avanza.",
    "banco-coppie":"Due persone di ruoli diversi crescono insieme in 2 lezioni (−20% sul costo, −35% con padronanza; 0 kW).",
    simulatore:"Con 2 kW svolge entrambi i moduli del corso in 1 sola lezione. Senza corrente il corso prosegue al ritmo normale.",
    "tavolo-mensa":"Quattro posti per le pause automatiche (0 kW). Richiede un Bancone ristoro operativo nella stessa mensa.",
    "bancone-mensa":"Rende utilizzabili i tavoli della mensa (1 kW): recupero energia rapido (120%) e +4 morale.",
    "angolo-lettura":"Un posto di Alba Design (0 kW): +3 morale (+5 con padronanza), recupero energia all’80% del divano. Il caffè non accelera la lettura.",
    "postazione-recupero":"Lettino ergonomico per recuperi programmati (1 kW). Richiede la Console appuntamenti nella stessa stanza.",
    "console-appuntamenti":"Gestisce prenotazioni e durata delle sedute (1 kW). Richiede la Postazione recupero nella stessa stanza.",
    "tavolo-gioco":"Due posti di Officine Riviera per partite in pausa simultanea (0 kW): +8 morale (+12 con padronanza), 100 energia (115 con padronanza).",
    cabinato:"Postazione cooperativa di Officine Riviera (1 kW) per due colleghi in pausa simultanea: +8 morale (+12 con padronanza), 100 energia (115 con padronanza).",
    "tavolo-negoziale":"Postazione per gli incontri con clienti partner in Sala incontri (0 kW). Richiede il Terminale accordi alimentato e un commerciale.",
    "terminale-accordi":"Attiva la negoziazione di accordi a obiettivi con clausole selezionabili in Sala incontri (1 kW). Richiede il Tavolo negoziale.",
    "stazione-specialistica":"Controlla solo gli ordini specialistici con un analista dedicato. Richiede 2 kW, ridotti a 1 con la padronanza.",
    "banco-esiti":"Accelera la verifica finale nella sala. Se manca corrente al banco la stazione continua a lavorare.",
    "console-automatica":"Un operatore accelera una linea alla volta. Servono il Ripetitore di linea e 2 kW, ridotti a 1 con la padronanza.",
    "ripetitore-linea":"Collega la console al Locale pilota o all’Impianto GMP che scegli. Puoi cambiare linea in qualsiasi momento.",
    "banco-supervisione":"Facoltativo. Migliora la velocità di produzione della linea collegata. I controlli richiedono lo stesso tempo.",
    "selettore-linea":"Dopo un lotto può far passare un cliente che rischia un ritardo. Scegli la regola nella scheda Operativa.",
    "console-rete":"Con un tecnico al lavoro e il Ripartitore, abilita la condivisione. Richiede 1 kW dalla rete ordinaria.",
    "ripartitore":"Ripartisce la carica dell’Accumulatore secondo le priorità della Centralina. Non genera corrente.",
    "terminale-manutenzioni":"Un giro per due guasti vicini. Richiede tempo e ricambi per entrambi. Il Carrello accorcia l’intervento.",
    "quadro-consumi":"Ordina le priorità elettriche delle stanze in sovraccarico (0 kW; +1 kW recuperato con padronanza). Il Simulatore resta sempre ultimo.",
    accumulatore:"Riserva fino a 12 kW·sett. (18 con padronanza) ricaricandosi con potenza libera (3/4 kW·sett.) e protegge un reparto scelto fino a 6 kW (9 con padronanza) nei picchi.",
    "banco-riparazioni":"Richiede un operatore in Officina (1 kW): 1 intervento per settimana, 4.000 € di ricambi (prevenzione dopo 20 turni, 16 con padronanza).",
    "armadio-ricambi":"Dimezza il costo ricambi per intervento da 4.000 € a 2.000 € (0 kW).",
    "carrello-diagnostico":"Il tecnico dedica 4 passi al lavoro anziché 8 (0 kW), raggiungendo linee più lontane.",
    poltrona:"Poltrona Alba di Alba Design (0 kW): 1 posto, +15% recupero energia rispetto al divano. Una per sala.",
    divano:"Due posti per le pause automatiche (0 kW). Più capienza a parità di postazioni.",
    caffe:"Con 1 kW porta poltrona e divano al 120% del recupero base. Non aggiunge posti.",
    scaffale: "Contiene 25 unità. Moltiplica per il livello dello scaffale e per quello del Magazzino. Deve essere collegato.",
    accettazione: "Sconto dell’8% sugli acquisti di materiali base e consumabili quando è operativo (0 kW). Richiesto per il livello 2 del Magazzino.",
    transpallet: "+10% capienza degli scaffali locali e −3 passi di trasporto sui nuovi ordini (0 kW).",
    reattore: "Qui parte ogni lotto del Locale pilota. Al livello 2 puoi produrre anche ordini Standard. Consuma 3, 4 o 5 kW secondo il livello.",
    "reattore-gmp": "Produce su scala industriale. Dal livello 2 puoi lavorare agli ordini Scala. Con lo strumento HPLC puoi anche riceverli.",
    bioreattore: "Cuore della Suite sterile per biologici (8 kW). Ogni livello alza la velocità base; richiede Isolatore per girare a pieno regime.",
    hplc: "Strumento per controllare i lotti. Ogni livello aggiunge 1,25 lotti a settimana, 7 punti di copertura e 4 di qualità obiettivo. Richiede un analista.",
    smistatore: "Scegli quale lotto controllare per primo. Occorrono un analista e uno strumento attivo. La capacità resta uguale.",
    "analizzatore-rapido": "Controlla fino a 1,1 lotti a settimana, 1,45 con padronanza. L’analista impiega il 25% in meno. Esclude gli ordini specialistici.",
    autoverifica: "Dedica parte del turno dell’analista a una verifica. Riduci il rischio di scarto di 3 punti per 4 settimane, con padronanza di 4 per 6.",
    "carrello-compatto": "Risparmia altri 3 punti percentuali di tempo sulle tratte entro 6 passi (9 con padronanza; 0 kW). Richiede uno scaffale.",
    portacampioni: "Se tutti i laboratori sono occupati, prepara un lotto per la settimana seguente. Non serve se non c’è coda.",
    micro: "Per i lotti sterili evita 6 punti percentuali di rischio aggiuntivo. Ogni livello aggiunge 5 punti alla copertura dei controlli.",
    blister: "Con un operatore, ogni livello aggiunge il 2% alle nuove offerte Standard e Scala. Consuma 3 kW al livello 1.",
    astuccio: "Con un operatore aggiunge il 2% alle nuove offerte Standard e Scala. Consuma 2 kW.",
    "lavagna-idee": "In Laboratorio, prepara una proposta alternativa in 1 turno (0 kW): la scoperta parte già dal 25% (37,5% con padronanza).",
    "banco-prototipi": "In Laboratorio di prototipazione (1 kW), prepara due preventivi costo/tempo in 1 settimana insieme al Comparatore.",
    comparatore: "Affianca i preventivi Economico e Rapido sui progetti in Scoperta, Selezione o Preclinica (1 kW).",
    "banco-prove": "Nello Studio sviluppo prodotti (1 kW), valida il profilo commerciale di una molecola in 1 settimana.",
    "simulatore-mercato": "Simula domanda e rischio tra Mercato ampio e Nicchia specialistica prima del lancio (1 kW).",
    "proiettore-comparativo": "Confronta tre prezzi in una settimana di lavoro nello Studio. Consuma 1 kW, azzerato con la padronanza.",
    "armadio-campioni": "Conserva fascicoli e campioni dello Studio sviluppo prodotti (0 kW), richiesto per avviare la valutazione.",
    "archivio-ricerca": "Conoscenza locale +20% (+30% con padronanza; 1 kW) quando il laboratorio non lavora a un progetto.",
    lcms: "Analizzatore per la ricerca. Per livello aggiunge 0,35 alla conoscenza base o 0,20 al fattore di avanzamento dei progetti.",
    saggi: "Avvia e accelera gli studi preclinici (2 kW): ogni livello aumenta del 20–25% la velocità del Lab preclinico.",
    "monitor-1": "Monitoraggio clinico fase I (1 kW): +0,15 velocità base per livello (circa +17–20% per potenziamento).",
    "monitor-2": "Monitoraggio centrale fasi II/III (2 kW): +0,15 velocità base per livello (circa +17–20% per potenziamento).",
    dossier: "Avvia la scrittura del dossier (1 kW). Al livello 2 riduce di 2 settimane la revisione dell’autorità (il liv. 3 non aggiunge ulteriori riduzioni).",
    trasformatore: "Fornisce 10 kW per livello dello strumento moltiplicati per il livello della Centralina (fino a 90 kW al liv. 3/3; 0 kW consumati).",
    generatore: "Fornisce 8 kW per livello dello strumento (fino a 24 kW al liv. 3), indipendenti dal livello della Centralina.",
    freezer: "18 unità refrigerate per livello dello strumento e della Cella frigo (3 kW). Da spento non aumenta lo spazio di riordino.",
    filtro: "Accelera del 12% l’Impianto GMP quando è operativo (2 kW).",
    "carrello-modulare": "Dopo una commessa, riduce del 20% il tempo di avvio del primo lotto successivo (−30% con padronanza; 1 kW).",
    "filtro-pilota": "Filtrazione rapida nel Locale pilota (2 kW): +8% velocità della linea.",
    bilancia: "Con un analista controlla fino a 1,4 lotti a settimana e dà 4 punti di copertura. Al livello 2 guadagni 0,35 lotti e altri 6 punti.",
    riempimento: "Accelera del 15% l’Impianto GMP quando è operativo (3 kW).",
    isolatore: "Senza questa protezione la Suite sterile lavora a metà velocità e il rischio di scarto aumenta di 10 punti percentuali.",
    pw: "Il circuito porta acqua purificata alla Suite sterile. Senza di esso la linea non parte.",
    wfi: "Il secondo circuito d’acqua accelera la Suite sterile del 10%. Con la padronanza Acque guadagni un altro 5%.",
    cip: "Lavaggio automatico dell’Impianto GMP (2 kW): −4 punti percentuali al rischio scarti sulla linea. Richiesto per il livello 2 della stanza.",
    armadietti: "Obbligatori per avviare Impianto GMP e Suite sterile (0 kW). Permettono 1 ingresso controllato a settimana (−2 punti scarti).",
    badge: "Con corrente e Armadietti permette 2 ingressi controllati a settimana (1 kW). Richiesto per il livello 2 dello Spogliatoio.",
    sala: "Con un commerciale ricevi fino a 4 offerte, o 5 con Rete di contatti. Aggiungi al compenso base il 5% più l’1% per livello del migliore.",
    climatica: "Può far arrivare offerte Scala. Con un analista alza di 5 punti la qualità obiettivo e di 6 la copertura dei controlli.",
    banco: "Con uno scienziato operativo (1 kW): genera conoscenza o avanza un progetto alla volta. Base per iniziare la ricerca.",
    sintetizzatore: "Accelera del 20% la fase di Selezione nei progetti di scoperta (2 kW).",
    pharmacy: "Serve per depositare il brevetto e iniziare la fase I. Aggiungi anche l’Unità letti e un clinico per far avanzare lo studio.",
    letti: "Qui si svolge la fase I. Servono anche un clinico e la Farmacia clinica.",
    unitdose: "Prepara le dosi per gli studi di fase II e III. Per la fase III serve anche l’Archivio TMF.",
    tmf: "Conserva i documenti dello studio. Serve per entrare in fase III e proseguire.",
    "brevetti-desk": "Riduce del 25% il costo di deposito brevetto (0 kW).",
    gabbia: "Separa i lotti in attesa. Evita una perdita di 4 punti di copertura dei controlli e aggiunge 3 punti alla qualità obiettivo.",
    baia: "Con 1 kW spedisci i tuoi farmaci. Se la baia è ferma, i ricavi sulle vendite calano del 25%.",
    serial: "Serve per chiedere l’approvazione negli Stati Uniti. Con un operatore e 1 kW eviti di perdere il 10% dei ricavi sui tuoi farmaci.",
    scrivania: "Postazione base del direttore e dei commerciali in Direzione (0 kW).",
    agenda: "Consente di prenotare un rinnovo cliente sulla stessa linea: +5% sul compenso (+10% con padronanza; 0 kW).",
    pianificatore: "Prenota scarichi programmati in Magazzino: −8% aspettando 1 settimana o −15% con 2 settimane (−12% / −19% con padronanza; 0 kW).",
    registro: "Traccia i lotti in quarantena: +2 punti di copertura qualità del campus (0 kW).",
    allarme: "Protegge i flaconi da sbalzi termici (evita perdite del 20%) e abilita il livello 2 della Cella frigo (1 kW).",
    gdp: "Con 1 kW registra le spedizioni. Puoi alzare il prezzo di altri 10 punti prima di perdere quota di mercato. Per il profilo base il limite passa dal 120% al 130%.",
    cappa: "Aspirazione di sicurezza del Locale pilota (1 kW). Richiesta per portare la stanza al livello 2.",
    colloqui: "Postazione per colloqui in Ufficio personale (0 kW). Con Terminale candidature e un commerciale seleziona 2 candidati mirati.",
    candidature: "Terminale di ricerca in Ufficio personale (1 kW). Con Banco colloqui e un commerciale avvia selezioni mirate da 8.000 € (5.000 € con padronanza).",
    espresso: "Macchina professionale di Officine Riviera (1 kW). Con Banco servizio rapido e barista eroga pause brevi ad alto recupero.",
    "banco-rapido": "Bancone della Caffetteria (0 kW): serve 1 pausa breve a settimana per operatore (155 energia equivalente, 175 con padronanza; +3 morale). Richiede Macchina espresso.",
    hvac: "Climatizzazione di classe C per l’Impianto GMP (3 kW). Richiesta per portare l’Impianto GMP al livello 3.",
    ipc: "Controlla i lotti durante la produzione. Aggiunge 3 punti alla copertura dei controlli solo in questa stanza.",
    "fill-sterile": "Stazione di riempimento in camera bianca per la Suite sterile (3 kW).",
    hvacb: "Filtrazione d’aria classe B per la Suite sterile (4 kW). Richiesta per portare la Suite sterile al livello 2.",
    vestizione: "Area di preparazione asettica all’interno della Suite sterile (0 kW).",
    "archivio-stab": "Archivio dati di stabilità (0 kW): accelera del 10% la stesura del dossier regolatorio.",
    toss: "Tossicologia in vitro (2 kW): porta la velocità preclinica al 125% (senza, il Lab preclinico lavora all’80%).",
    "freezer-campioni": "Conserva i campioni biologici in preclinica (2 kW). Richiesto per portare il Lab preclinico al livello 2.",
    biostat: "Analisi biostatistica in Unità fase II/III (1 kW): riduce di 6 punti percentuali il rischio di fallimento degli studi clinici.",
    pv: "Farmacovigilanza (0 kW): dimezza la perdita di reputazione (da −4 a −2) se uno studio clinico si ferma.",
    imp: "Negli studi di fase II e III usa 1 materiale base per progetto a settimana per accelerare del 12%. Se manca, lo studio continua al ritmo normale.",
  };
  return notes[id] ?? "Attrezzatura di reparto.";
}

export function gearUpgradeNote(item: Pick<Gear, "defId" | "level">, room?: Pick<Room, "level">): string | null {
  const def = gearDef(item.defId);
  if (item.level >= def.maxLevel) return null;
  const next = item.level + 1;
  const roomLv = room?.level ?? 1;
  const upkeepDelta = def.upkeep > 0 ? `manutenzione +${euro(def.upkeep)}/sett.` : "manutenzione invariata";
  const reqTech = def.levelTech?.[next];
  const reqText = reqTech ? ` · Richiede ${techDef(reqTech).name}` : "";
  const bodyByDef: Record<string, string> = {
    scaffale: `Liv. ${next}: +${25 * roomLv} unità di capienza (25 × liv. Magazzino ${roomLv})`,
    freezer: `Liv. ${next}: +${18 * roomLv} flaconi refrigerati (18 × liv. Cella frigo ${roomLv})`,
    reattore: next === 2
      ? `Liv. 2 (50 L): apre contratti standard, velocità +25% · ${2 + next} kW (+1 kW)`
      : `Liv. 3 (200 L): velocità +20% · ${2 + next} kW (+1 kW)`,
    "reattore-gmp": next === 2
      ? `Liv. 2 · velocità +21,4%. Puoi produrre gli ordini Scala.`
      : `Liv. 3: velocità +17,6%`,
    bioreattore: next === 2 ? `Liv. 2: velocità Suite sterile +17,8%` : `Liv. 3: velocità Suite sterile +15,1%`,
    blister: `Liv. ${next} · +${2*next}% in totale sulle nuove offerte Standard e Scala`,
    bilancia: `Calibrazione (liv. 2) · +0,35 lotti controllabili a settimana e +6 punti di copertura`,
    hplc: `Liv. ${next} · +1,25 lotti controllabili a settimana, +7 copertura e +4 qualità obiettivo`,
    micro: `Liv. ${next} · +5 punti di copertura dei controlli`,
    lcms: next === 2
      ? `Liv. 2: conoscenza base +0,35 (+25,9%), velocità progetti +0,20 (+22,2%)`
      : `Liv. 3: conoscenza base +0,35 (+20,6%), velocità progetti +0,20 (+18,2%)`,
    saggi: next === 2 ? `Liv. 2: velocità Lab preclinico +25%` : `Liv. 3: velocità Lab preclinico +20%`,
    "monitor-1": next === 2 ? `Liv. 2: velocità fase I +0,15 base (~+20%)` : `Liv. 3: velocità fase I +0,15 base (~+16,7%)`,
    "monitor-2": next === 2 ? `Liv. 2: velocità fase II/III +0,15 base (~+20%)` : `Liv. 3: velocità fase II/III +0,15 base (~+16,7%)`,
    dossier: next === 2
      ? `Liv. 2: l’autorità riduce di 2 settimane la revisione del dossier`
      : `Liv. 3: nessun bonus aggiuntivo rispetto al livello 2`,
    trasformatore: `Liv. ${next}: +${10 * roomLv} kW (10 kW × liv. Centralina ${roomLv})`,
    generatore: `Liv. ${next}: +8 kW aggiuntivi (indipendenti dal livello Centralina)`,
  };
  const body = bodyByDef[item.defId] ?? `Liv. ${next}: potenzia le prestazioni dello strumento`;
  return `${body} · ${upkeepDelta}${reqText}.`;
}

export function roomLevelNote(type: RoomType, currentLevel?: number) {
  const next = currentLevel && currentLevel < 3 ? currentLevel + 1 : undefined;
  const needId = next ? roomDef(type).need[next] : undefined;
  const reqText = needId === "wfi-ready"
    ? " Richiede Loop WFI attivo in Acque."
    : needId
      ? ` Richiede ${gearDef(needId).name} nella stanza.`
      : "";
  const upkeep = " Mantenimento stanza +20% per livello.";
  if (type === "hq") {
    return `Liv. 2/3: +3 posti al tetto massimo del personale del campus (fino a 13 al liv. 3); al liv. 3 aggiunge +1 posto commerciale.${upkeep}`;
  }
  if (type === "pilot" || type === "plant" || type === "sterile") {
    return `Velocità linea ~+5–6% per livello; al livello 3 aggiunge +1 posto operatore.${reqText}${upkeep}`;
  }
  if (type === "warehouse") {
    return `Moltiplica la capienza di tutti gli Scaffali (×2 al liv. 2, ×3 al liv. 3).${reqText}${upkeep}`;
  }
  if (type === "cold") {
    return `Moltiplica la capienza di tutti i Freezer (×2 al liv. 2, ×3 al liv. 3).${reqText}${upkeep}`;
  }
  if (type === "verification") return "Un solo analista. Installa il Banco esiti per accelerare i controlli.";
  if (type === "automation") return "Un solo operatore aiuta una linea alla volta. Aggiungi il Banco supervisione per aumentare il ritmo.";
  if (type === "energycenter") {
    return "Il Centro richiede un solo tecnico. Per aumentare la potenza intervieni sulla Centralina.";
  }
  if (type === "power") {
    return `Moltiplica la potenza del Trasformatore (×2 al liv. 2, ×3 al liv. 3; il Gruppo elettrogeno non cambia).${reqText}${upkeep}`;
  }
  if (type === "phase1" || type === "phase23") {
    return `Accelera gli studi clinici (+0,10 velocità base per livello); al livello 3 aggiunge +1 posto clinico.${reqText}${upkeep}`;
  }
  if (type === "qc" || type === "stability" || type === "discovery" || type === "preclinical" || type === "regulatory" || type === "pack") {
    return `Al livello 3 aggiunge +1 posto per il personale assegnato (liv. 2 propedeutico).${reqText}${upkeep}`;
  }
  return `Potenziamento estetico e strutturale: capacità e posti dipendono solo dalle attrezzature installate (non aggiunge personale).${reqText}${upkeep}`;
}

export type BriefTab = "map" | "deals" | "research" | "tech" | "team" | "world";
export type Brief = { text: string; tab: BriefTab };

export function waitingProgram(g: Game) {
  return g.pipeline.find(p => p.waiting && p.deferred !== true && NEXT_STAGE[p.stage]) ?? null;
}

export function briefOf(g: Game): Brief[] {
  const out: Brief[] = [];
  const push = (text: string, tab: BriefTab) => {
    if (out.length < 3 && !out.some((item) => item.text === text)) out.push({ text, tab });
  };
  const waiting = waitingProgram(g);
  if (waiting) push(`${waiting.code} aspetta una decisione.`, "research");
  const held = g.jobs.find((job) => job.status === "active" && (job.step ?? "reazione") === "rilascio" && !releaseReady(g,job));
  if (held) push(`Il lotto di ${held.client} aspetta il controllo qualità.`, "deals");
  const late = g.jobs.find((job) => g.week > (job.due ?? g.week));
  if (late) push(`${late.client} è in ritardo.`, "deals");
  const power = powerReport(g);
  if (power.off.length) {
    const room = g.rooms.find((item) => item.id === power.off[0]!.roomId);
    push(room ? `${roomDef(room.type).name}: mancano i kW.` : "Mancano kilowatt.", "map");
  }
  const queued = g.jobs.find((job) => job.status !== "active");
  if (queued && !late) push(`${queued.client}: ${jobPace(g, queued)}`, "deals");
  const ripe = (g.processes ?? []).find((item) => !item.house && item.known >= 50);
  if (ripe) push(`Puoi usare ${ripe.name} per un tuo progetto.`, "deals");
  const qa = g.staff.some((member) => member.role === "qa" && g.rooms.find((room) => room.id === member.roomId)?.type === "qc");
  if (g.stats.batches > 0 && !qa && g.quality < 58) push("Assegna un analista al controllo qualità.", "team");
  if (peopleWaiting(g)) push("Puoi assegnare una persona a un posto libero.", "team");
  const goal = GOAL_TEXT.find((item) => !g.goals.includes(item.id));
  if (goal && g.stats.batches === 0) push(goal.label, "map");
  const ready = TECH.find((tech) => !hasTech(g, tech.id) && !techGate(g, tech.id));
  if (ready) push(`Puoi sbloccare ${ready.name}.`, "tech");
  if (goal && g.stats.batches > 0) push(goal.label, "map");
  return out.slice(0, 3);
}

export const GOAL_TEXT: { id: string; label: string }[] = [
  { id: "corr", label: "Costruisci 6 caselle di corridoio" },
  { id: "wh", label: "Metti uno scaffale nel magazzino" },
  { id: "line", label: "Installa il reattore nel pilota" },
  { id: "op", label: "Assegna un operatore" },
  { id: "job", label: "Firma il primo contratto" },
  { id: "batch", label: "Consegna un lotto" },
  { id: "qc", label: "Installa Bilancia e pH nel laboratorio" },
  { id: "tech", label: "Sblocca una tecnologia" },
  { id: "lotto", label: "Acquista il terreno Logistica" },
  { id: "gmp", label: "Installa il Reattore GMP" },
  { id: "pipe", label: "Avvia il primo progetto di ricerca" },
  { id: "pat", label: "Deposita un brevetto" },
  { id: "ok", label: "Ottieni un'approvazione" },
  { id: "go", label: "Lancia il farmaco" },
];

export const MAT_LABEL: Record<MatKey | "vials", string> = { api: "Materiali base", solvent: "Solvente", eccipient: "Eccipiente", vials: "Flaconi" };
