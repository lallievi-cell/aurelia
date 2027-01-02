import { CampusPriorities, OfferPriority, PriorityEntry, ResearchPrep } from "./atelier/CampusPriorities";
import { preparedPercent } from "@/tycoon/engine/campusPriority";
import { ProjectLink, ProjectAgenda, ProjectQuote } from "./atelier/TechnologyProjects";
import { projectWork } from "@/tycoon/engine/adoption";
import { weekSegment } from "@/tycoon/engine/weekClock";
import { createAvenueSession, gateActivity } from "@/tycoon/art/avenueMotion";
import { MapChoices, MapChoiceVisibility } from "./atelier/MapChoices";
import type { StockRequest } from "@/tycoon/engine/lineSupplies";
import {CampusDistress} from "./atelier/CampusDistress";
import {OfficeLimit} from "./atelier/OfficeLimit";
import {exactPay,useDismissal,useHireOffer} from "./atelier/StaffDecisions";
import { ServiceTitle } from "./atelier/ServiceTitle";
import {CampusDirectory} from "./atelier/CampusDirectory";
import {CampusPower} from "./atelier/CampusPower";
import {coldStorageStatus} from "@/tycoon/art/coldStorage";
import {RoomOperations} from "./atelier/RoomOperations";
import "./atelier/roomOperations.css";
import {CampusConfirmation,CampusConfirm,useCampusConfirm,type CampusChoice} from "./atelier/CampusConfirm";
import "./atelier/campusInteriors.css";
import { RoomRecruitment,weeklyPay } from "./atelier/RoomRecruitment";
import { activeRival } from "@/tycoon/engine/activeRivals";
import { staffJourney } from "@/tycoon/engine/staffJourney";
import { ArrivalPlanner } from "./atelier/ArrivalPlanner";
import { QcQualityPanel } from "./atelier/QcQualityPanel";
import { RenewalCalendar, RenewalPanel } from "./atelier/Renewals";
import { reservedRenewal } from "@/tycoon/model";
import { CampusServices } from "./atelier/CampusServices";
import { WellnessSocialPanel } from "./atelier/WellnessSocialPanel";
import { PartnershipPanel } from "./atelier/PartnershipReservePanel";
import { PrototypeLabPanel, ProductDevStudioPanel } from "./atelier/ResearchStudioPanel";
import {ResearchArtwork,ResearchCapacity,ResearchArchive,ResearchOutcomeDeck,ArchivedResearchProgram} from "./atelier/ResearchLabs";
import { ShiftPanel, Classroom, CourseOffer, CourseProgress } from "./atelier/Classroom";
import { matchesTechnology, technologyArea, TECHNOLOGY_AREAS, type TechnologyArea } from "@/tycoon/engine/technologyAreas";
import { TechnologyUnlocks, TechnologyHeading } from "./atelier/TechnologyShowcase";
import { hasLineRoutes } from "@/tycoon/engine/lineRoutes";
import { EquipmentLayoutEditor } from "./atelier/EquipmentLayoutEditor";
import { EquipmentPlacementHud, DecorPlacementHud, RoomResizeHud, RoomMoveHud } from "./atelier/MapPlacementHud";
import { manualEquipmentRoom,equipmentPose,snapEquipmentPose,type EquipmentMoveDraft } from "@/tycoon/engine/equipmentPlacement";
import { isFloorDecorPose,isWallDecorPose,wallDecorCandidates } from "@/tycoon/engine/decorPlan";
import { nearestWallCandidate,snapDecorPose,type DecorMoveDraft } from "@/tycoon/engine/decorPlacement";
import { roomDecorLayout } from "@/tycoon/model";
import { campusNavigation, type Cell } from "@/tycoon/engine/navigation";
import type { FloorPose } from "@/tycoon/engine/interiorGeometry";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref, type CSSProperties, type ReactNode } from "react";
import "./aureliaHud.css";
import "./technologyAtlas.css";
import "./personnelDeck.css";
import "./atelier/roomDossier.css";
import { RoomLevelStrip } from "./atelier/RoomLevelStrip";
import {PersonnelPortrait,ROLE_INK} from "./atelier/PersonnelPortrait";
import { type StaffAttire } from "@/tycoon/art/staffAttire";
import { AtelierCommand, AtelierIcon, AtelierReadout } from "./atelier/Atelier";
import { CampusFeedback, CampusNews, useCampusFeed, type CampusEvent, type CampusEventKind } from "./atelier/CampusFeedback";
import { AtelierWorkspace } from "./atelier/AtelierWorkspace";
import { AtelierCommandDeck } from "./atelier/AtelierCommandDeck";
import { GearBrowser, GearThumb } from "./AureliaCatalog";
import { gearDisplayName } from "./atelier/gearDisplayName";
import type { EquipmentPreview } from "@/tycoon/art/equipmentPreview";
import { equipmentEvents } from "@/tycoon/art/equipmentEvents";
import { RoomSupplyPanel } from "./atelier/RoomSupplyPanel";
import { RoomAccessPanel } from "./atelier/RoomAccessPanel";
import { RoomDecorPanel } from "./atelier/RoomDecorPanel";
import { CampusGlossaryModal, CampusGlossaryTrigger, GlossaryLink, GlossaryContext } from "./atelier/CampusGlossary";
import type { GlossaryTermId } from "@/tycoon/engine/glossary";
import { AtelierBuildCatalog, RoomThumbnail } from "./atelier/AtelierBuildCatalog";
import { CorridorPlanner,connectionChanges } from "./atelier/CorridorPlanner";
import { ParcelDossier } from "./atelier/ParcelDossier";
import { RoomDoorEditor } from "./atelier/RoomDoorEditor";
import { Flag, LockKeyhole, Check, Gift, Wallet, Music2, Volume2, Waves, Radio, Settings, ArrowLeft, LocateFixed, Hourglass, Box, ChevronDown, ChevronUp, FastForward, GitBranch, Globe2, Info, Maximize2, Minus, Move, Plus, ScrollText, Sparkles, Trash2, TrendingUp, Users, X, Zap } from "lucide-react";
import { blip, unlockAudio, soundClick, soundCash, soundSuccess, soundLevelUp, soundWarning, soundBuild, soundInstall, soundTransfer, soundPartnership, soundPrototype, soundLaunch, soundDecision, soundMilestone, soundTechUnlock, soundTechMastery, readAudioSettings, setAudioSettings, setCampusAmbience, setCampusMusicActive, releaseCampusAudio, type AudioSettings } from "@/tycoon/audio";
import { roomActivity } from "@/tycoon/engine/activity";
import { roomMetrics } from "@/tycoon/engine/roomMetrics";
import { staffOverview,type RosterFilter } from "@/tycoon/engine/staffOverview";
import { staffVacancies } from "@/tycoon/engine/staffVacancies";
import { candidatePick,candidateDeadline,compareCandidates,recruitmentOverview,type CandidatePick,type RecruitmentSort } from "@/tycoon/engine/recruitmentOverview";
import { roomDiagnostics,type RoomDiagnosticAction } from "@/tycoon/engine/roomDiagnostics";
import { Campus3D } from "@/components/Campus3D";
import { DEFAULT_COMPANY_NAME, GAME_TITLE } from "@/tycoon/brand";
import { MainMenu } from "./atelier/MainMenu";
import { AreaPulse, StudyAreas } from "./atelier/AreaPulse";
import { SaveRecovery } from "./atelier/SaveRecovery";
import {
  campusDimensions, campusParcels, roomAllowedOnLand, DIFFICULTY_PROFILES,
  AUTHORITIES,
  BRANCH_LABEL,
  GEAR,
  INDICATION_BOOK,
  marketPulse,
  INDICATIONS,
  MAT_LABEL,
  NEXT_STAGE,
  ROLE_LABEL,
  ROOMS,
  STAGE_LABEL,
  TECH,
  acceptOffer,
  anchorsOf,
  assign,
  audit,
  buyParcel,
  buyTech,
  corridorCost,
  placeCorridor,
  previewParcel,
  roomExpansionQuote,
  canInstall, canAcquireGear, qcCapacityQuote, enableQcCapacity,
  canMoveRoom,
  roomBuildGate,
  roomBuildQuote, roomResizeAvailable, type RoomResizeDraft, type Room,

  type RoomSize,
  parcelSpace,
  capOf,
  coverage,
  contractForecast,
  orderQueueRisk,
  contractKind,
  latePenaltyFor,
  deferUnavailableDecision,
  declineOffer,
  demandOf,
  deskLines,
  dutyOf,
  euro,
  expandRoom,
  gearDef,
  gearNote,
  gearUpgradeNote,
  gearOn,
  magazine, cycleMagazine, loungeSeats,
  hasGear,
  automationStatus,
  verificationStatus,
  nextApplicant,
  selectorStatus,
  hasMastery,
  hasTech,
  headroom,
  hireCost,
  houseGate,
  productionStatus,
  productionOverview,
  previewLineTurn, type LineTurn,
  lotProgress,
  qcCapacity,
  setQcPriority, sorterStatus, cartReduction, lotId, qcRack, qcRoomCapacity, qcServiceBudget, qcTransferPreview,
  gearOperational,
  installGear,
  labPace,
  launchProduct,
  licenseOut,
  licenseValue,
  masterTech,
  masteryCost,
  masteryGate,
  moveRoom,
  newGame,
  payroll,
  peopleWaiting,
  lineSwitchSource,
  pinJob,
  parcelAt,
  placeRoom,
  powerReport, gridCoverage, roomDecorState, networkStatus, workshopPlan,
  pushScience,
  removeCorridor,
  connectionPlan,
  removeGear,
  removeRoom, roomRemovalBlock,
  researchCost,
  researchGate,
  roomDef,campusRoomName,
  roomLevelNote,
  roomOnline,
  seatsFor,
  scienceRate,
  researchPlan,
  researchArrival,
  setAutoBuy,
  productSupplyOverview,
  SHAPE_LABEL,
  slotsFor,
  staffIn,
  ideaBoard, prepareIdea, resolveIdea, startProgram,
  takeProcess,
  techDef,
  techGate,
  techOpens,
  TIER_LABEL,
  TRAIT_LABEL,
  traitNote,
  veteranStatus,
  resolveDecision,
  train,
  trainCost, courseStatus,
  trialRisk,
  tuneOffer,
  upgradeGear,
  upgradeGearCost,
  upgradeReserve,
  canUpgradeGear,
  upgradeRoom,
  upgradeRoomCost,
  deferProgram,
  knowledgeGap,
  roomStaffCapacity,
  staffAssignBlock,
  waitingProgram,
  yearOf,
  type Difficulty,
  type Focus,
  type Game,
  type Job,
  type MatKey,
  type Modality,
  type Offer,
  type Role,
  type ParcelId,
  type Program,
  type RoomType,
  type Stage,
  type TechId,
} from "@/tycoon/model";
import {
  activateSlot,
  findFirstEmptySlot,
  slotToken,
  getCareer,
  getSessionSlot,
  listSaveSlots,
  loadSlot,
  migrateLegacySave,
  saveCampaignSlot,
  setSessionSlot,
  type SaveSlotId,
} from "@/tycoon/save";
import { customerReceipt, turnCue, urgentAction, type UrgentAction } from "@/tycoon/engine/turnNews";
import { startCampus, stepCampus, type CampusGame } from "@/tycoon/engine/scenarioProgress";
import { SCENARIOS, type CampusId, type ScenarioId, type ScenarioReward } from "@/tycoon/engine/scenarios";
import { energyOf,moraleOf } from "@/tycoon/engine/staffNeeds";
import { campusHint, roomIssue,loungeBuildCell, introObjectiveMask } from "@/tycoon/engine/guidance";
import { ObjectiveProgress } from "./atelier/ObjectiveProgress";
import { CampaignButton, CampaignProgress, NextDelivery } from "./atelier/CampaignProgress";
import { FoundationCampaign } from "./atelier/FoundationCampaign";
import { staffPresentation } from "@/tycoon/engine/staffPresentation";
import { buyIntroUpgrade, introUpgrades, setGuideHidden, weekDurationMs, canAdvance, shouldPauseForDelivery, shouldPauseForDistress, firstDeliveryMilestone } from "@/tycoon/engine/session";
import { fireConfetti } from "@/tycoon/celebrate";
import { staffCareer } from "@/tycoon/engine/staffCareer";
import { staffWelfare } from "@/tycoon/engine/staffWelfare";
import { researchOverview,pipelineBoard,type ResearchStatus } from "@/tycoon/engine/researchOverview";
import { researchRequirement, researchSpendWarning } from "@/tycoon/engine/researchReserve";
import { researchMap } from "@/tycoon/engine/researchMap";
import { researchMilestones,type ResearchMilestone } from "@/tycoon/engine/researchMilestones";
import { researchOutcomes,RESEARCH_OUTCOME_LABEL,outcomeTone,type ResearchOutcome } from "@/tycoon/engine/researchOutcomes";
import "./researchMap.css";
import "./atelier/studyJourney.css";
import "./atelier/technologyJourney.css";
import "./atelier/technologyZoom.css";
import "./atelier/technologyPaths.css";
import "./atelier/technologyShowcase.css";
import "./atelier/technologyNode.css";
import "./atelier/researchLabs.css";
import {DecisionQueue, LicenseComparison, StudyDecision, StudyRoute} from "./atelier/ResearchDecisions";
import "./atelier/researchDecisions.css";
import { RoomStarterHire } from "./atelier/RoomStarterHire";
import { buildFirstRoomWithGear } from "@/tycoon/engine/firstRoomQuote";
import { firstEquipment, previewFirstEquipment } from "@/tycoon/engine/firstEquipment";
import "./atelier/firstDelivery.css";
import {FirstJourney} from "./atelier/FirstJourney";
import "./atelier/firstJourney.css";
import {launchSupplyPreview,researchPath,researchTechPreview} from "@/tycoon/engine/researchPath";
import { promiseFor, promiseTerms, promiseReceipt, type PromiseResult } from "@/tycoon/engine/clientPromise";
import "./contractBoard.css";
import "./atelier/clientPromise.css";
import { ClientDirectory, type ClientVisit } from "./atelier/clientVisit";
import { WinterButton, WinterPanel } from "./atelier/WinterPanel";
import { pharmacyNews } from "@/tycoon/engine/pharmacy";
import { winterNews } from "@/tycoon/engine/winter";
import { NaraNote, InvitationTerms, WaitingTime } from "./atelier/Nara";
import { ClientLoad, ReleaseReservation } from "./atelier/Portfolio";
import { ClientName, ClientProfile, ClientTile } from "./atelier/ClientProfile";
import { changeText, flexTerms, rankLabels, standing } from "@/tycoon/engine/clientRelationship";
import { dealText, reactionText } from "@/tycoon/engine/clientOffers";
import { clientIdentity } from "@/tycoon/engine/clientDirectory";
import { CampusBadge } from "./atelier/CampusBadge";
import "./atelier/campusHud.css";
import "./atelier/contractJourney.css";
import { LineChanges } from "./atelier/LineChanges";
import "./atelier/dispatchDesk.css";
import {ContractMaterials} from "./atelier/ContractMaterials";
import {dispatchDesk,previewDispatch} from "@/tycoon/engine/dispatchDesk";
import {deliverySummary,paymentBreakdown,deliveryKind,jobStation,orderFocus} from "@/tycoon/engine/contractJourney";
import { researchDossier } from "@/tycoon/engine/researchDossier";
import { researchStrategy } from "@/tycoon/engine/researchStrategy";
import { technologyAtlasFacts } from "@/tycoon/engine/technologyAtlasFacts";
import { technologyOverview, technologyAtlasLayout } from "@/tycoon/engine/technologyOverview";
import { technologyCelebration, commitCelebrationOnce, reconcileCelebrationSeen, prefersReducedMotion, type TechnologyCelebration } from "@/tycoon/engine/technologyCelebration";
import { TechnologyConfirmation, type CelebrationMotion } from "./atelier/TechnologyConfirmation";
import { TechnologyNode } from "./atelier/TechnologyNode";
import { technologyTrail, type TechnologyTrail } from "@/tycoon/engine/technologyTrail";
import { technologyLinks } from "@/tycoon/engine/technologyLinks";
import { TechnologyMinimap, TechnologyEdges } from "./atelier/TechnologyMinimap";
import { useTechnologyCamera } from "./atelier/useTechnologyCamera";
import { atlasMeter, isPerformanceMeterEnabled } from "./atelier/atlasMeter";
import { technologyDossier } from "@/tycoon/engine/technologyDossier";
import { technologyRoute, routeFocus } from "@/tycoon/engine/technologyRoute";
import { technologyMastery,masteryOverview } from "@/tycoon/engine/technologyMastery";
import { DecisionModal } from "@/components/DecisionModal";
import { FinanceView } from "@/components/FinanceView";

// Keep filters and position only for the current play session, never in the save.
type RecruitCursor={role:Role|"tutti";sort:RecruitmentSort;top:number};
type SquadCursor={recruit:RecruitCursor;role:Role|"tutti";filter:RosterFilter;query:string;top:number};
const freshSquad=():SquadCursor=>({recruit:{role:"tutti",sort:"need",top:0},role:"tutti",filter:"all",query:"",top:0});

type Tab = "map" | "deals" | "research" | "tech" | "team" | "world";

function removal(game:Game,result:Game|string,name:string,ask:(c:CampusChoice)=>void,apply:(g:Game|string)=>void,done:()=>void){
  if(typeof result==="string"){apply(result);return;}
  if(result===game)return;
  const removed=game.rooms.find(r=>!result.rooms.some(next=>next.id===r.id));
  const affected=removed?game.staff.filter(s=>s.roomId===removed.id):[];
  const lost=connectionChanges(game,result).lost;
  const detail=[
    lost.length?"Perdita di collegamento · "+lost.join(", ")+".":"Gli altri reparti restano collegati come prima.",
    affected.length?"Personale coinvolto · "+affected.map(s=>s.name).join(", ")+".":"",
    removed?.decor?.length?"Il rimborso include gli arredi rimossi ("+removed.decor.length+").":"",
    removed?.inbound?"Lo scarico sarà annullato senza spese.":"",
    removed?.vacancy?"La ricerca di personale termina senza rimborso.":""
  ].filter(Boolean).join(" ");
  ask({title:"Rimuovere "+name+"?",action:"Rimuovi",amount:result.cash-game.cash,icon:"campus",balance:result.cash,detail,
   commit:()=>{apply(result);soundCash();done();}});
}

// Keep the subscription stable while reading only the last committed render.
function useCampusCallback<Args extends unknown[]>(fn:(...args:Args)=>void) {
  const callback=useRef(fn);
  useLayoutEffect(()=>{callback.current=fn;},[fn]);
  return useCallback((...args:Args)=>callback.current(...args),[]);
}

export function AureliaGame() {
  const [game, setGame] = useState<CampusGame | null>(null);
  // null = closed, [] = reviewing objectives, otherwise a freshly saved award.
  const [campaignPanel, setCampaignPanel] = useState<ScenarioReward[] | null>(null);
  const [setupError, setSetupError] = useState("");
  const [clientVisit,visitClient]=useState<ClientVisit|null>(null);
  const [choice,requestChoice]=useState<CampusChoice|null>(null);
  const [booted, setBooted] = useState(false);
  const [screen, setScreen] = useState<"menu" | "setup" | "play">("menu");
  const [currentSlot, setCurrentSlot] = useState<SaveSlotId>("slot-1");
  const [targetSlot, setTargetSlot] = useState<SaveSlotId>("slot-1");
  const [initialCampus, setInitialCampus] = useState<CampusId>();
  const [unsaved,setUnsaved]=useState(false);
  const [conflict,setConflict]=useState(false);
  const lastWrite=useRef(":blocked");
  const openingCareer=useRef<ReturnType<typeof getCareer>>({});
  useEffect(()=>{
    if(!unsaved||screen!=="play")return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[unsaved,screen]);
  const [slotsVersion, setSlotsVersion] = useState(0);
  const squad=useRef(freshSquad());
  const [tab, setTab] = useState<Tab>("map");
  const [marketTarget,setMarketTarget]=useState<string|null>(null);
  const [studyVisit,setStudyVisit]=useState(0);
  const [returnStudy,setReturnStudy]=useState<string|null>(null);
  useEffect(()=>{
    if(tab!=="world")setMarketTarget(null);
    if(tab!=="research")setReturnStudy(null);
  },[tab]);
  const [studyTrip,setStudyTrip]=useState<StudyTrip|null>(null);
  useEffect(()=>{if(tab!=="tech"&&studyTrip)setStudyTrip(null)},[tab,studyTrip]);
  const [planning,setPlanning]=useState<false|"tech"|"campus">(false);
  const [techSession,setTechSession]=useState<TechSession>(DEFAULT_TECH_SESSION);
  const [company, setCompany] = useState(DEFAULT_COMPANY_NAME);
  const [focus, setFocus] = useState<Focus>("sintesi");
  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [cell, setCell] = useState<{ c: number; r: number; proposal?:"pilot"|"qc"|"automation"|"verification"; corridorPath?: Cell[] } | null>(null);
  const [setupRoom,setSetupRoom]=useState<string|null>(null);
  const [roomVisit, setRoomVisit] = useState(0);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [orderEntry,setOrderEntry]=useState<JourneyLinks["entry"]>(null);
  const [returnOrder,setReturnOrder]=useState<{roomId:string;id:string;client:string}|null>(null);
  useEffect(()=>{if(orderEntry&&tab==="deals")setOrderEntry(null);},[orderEntry,tab]);
  useEffect(()=>{if(returnOrder&&(returnOrder.roomId!==roomId||tab!=="map"))setReturnOrder(null);},[returnOrder,roomId,tab]);
  const [recruitEntry,setRecruitEntry]=useState<string[]|null>(null);
  useEffect(()=>{if(recruitEntry)setRecruitEntry(null);},[recruitEntry]);
  const [staffRoomId,setStaffRoomId]=useState<string|null>(null);
  useEffect(()=>{if(tab!=="team")setStaffRoomId(null);},[tab]);
  const [staffId,setStaffId]=useState<string|null>(null);
  const [selectedAttire,setSelectedAttire]=useState<{id:string;attire:StaffAttire}|null>(null);
  const selectedMember=game?.staff.find(s=>s.id===staffId)??null;
  useEffect(()=>{if(staffId&&(!selectedMember||roomId||cell||tab!=="map"))setStaffId(null);},[staffId,selectedMember,roomId,cell,tab]);
  const [slotSelection,setSlotSelection]=useState<{roomId:string;index:number;fromScene:boolean;occupied:boolean}|null>(null);
  const [equipmentPreview,setEquipmentPreview]=useState<EquipmentPreview|null>(null);
  const [equipmentMoveDraft,setEquipmentMoveDraft]=useState<EquipmentMoveDraft|null>(null);
  const [decorMoveDraft,setDecorMoveDraft]=useState<DecorMoveDraft|null>(null);
  const [resizeDraft,setResizeDraft]=useState<RoomResizeDraft|null>(null);
  const slotRoom=game?.rooms.find(r=>r.id===roomId);
  const activeSlot=slotSelection&&slotSelection.roomId===roomId&&slotRoom?.slots[slotSelection.index]&&!!slotRoom.slots[slotSelection.index]?.item===slotSelection.occupied?slotSelection.index:null;
  useEffect(()=>{if(slotSelection&&(activeSlot===null||tab!=="map"))setSlotSelection(null);},[slotSelection,activeSlot,tab]);
  const activeEquipmentMove=equipmentMoveDraft&&equipmentMoveDraft.roomId===roomId&&equipmentMoveDraft.index===activeSlot&&tab==="map"&&slotRoom?.slots[equipmentMoveDraft.index]&&!!slotRoom.slots[equipmentMoveDraft.index]?.item!==!!equipmentMoveDraft.install?equipmentMoveDraft:null;
  useEffect(()=>{if(equipmentMoveDraft&&!activeEquipmentMove)setEquipmentMoveDraft(null);},[equipmentMoveDraft,activeEquipmentMove]);
  const activeDecorMove=decorMoveDraft&&decorMoveDraft.roomId===roomId&&tab==="map"&&slotRoom&&(decorMoveDraft.buy||slotRoom.decor?.[decorMoveDraft.index]===decorMoveDraft.decorId)?decorMoveDraft:null;
  useEffect(()=>{if(decorMoveDraft&&!activeDecorMove)setDecorMoveDraft(null);},[decorMoveDraft,activeDecorMove]);
  const [showExample,setShowExample]=useState(false);
  const [buildPreviewType,setBuildPreviewType]=useState<RoomType|null>(null);
  const [buildTarget,setBuildTarget]=useState<{c:number;r:number}|null>(null);
  const [buildSize,setBuildSize]=useState<RoomSize|null>(null);
  const onBuildPreview=useCallback((type:RoomType|null)=>{if(type)setPlaying(false);setShowExample(!cell?.proposal);setBuildPreviewType(type);setBuildTarget(null);setBuildSize(null);},[cell?.proposal]);
  const placement=buildPreviewType&&cell?buildTarget??cell:null;
  function retarget(hit:{c:number;r:number}){if(!game)return;const {cols,rows}=campusDimensions(game);setBuildTarget({c:Math.max(0,Math.min(cols-1,hit.c)),r:Math.max(0,Math.min(rows-1,hit.r))});}
  const [movingRoomId, setMovingRoomId] = useState<string | null>(null);
  const activeResize=resizeDraft&&resizeDraft.roomId===roomId&&tab==="map"&&slotRoom&&!movingRoomId&&!cell?resizeDraft:null;
  useEffect(()=>{if(resizeDraft&&!activeResize)setResizeDraft(null);},[resizeDraft,activeResize]);
  const [roomReturnTab,setRoomReturnTab]=useState<RoomTabId|null>(null);
  const endRelocation=(id:string|null)=>{
    setMovingRoomId(null);
    setRoomReturnTab("layout");
    setRoomId(id);
  };
  const [stockEntry,setStockEntry]=useState<StockRequest>();
  const [serviceEntry,setServiceEntry]=useState<string|null>(null);
  useEffect(()=>{
    if(tab!=="map"||!roomId)setRoomReturnTab(null);
    if(tab!=="map"||roomId!==setupRoom)setSetupRoom(null);
    if(serviceEntry){setServiceEntry(null);setStockEntry(undefined);}
  },[roomId,tab,serviceEntry,setupRoom]);
  const placementMode=tab==="map"&&Boolean(slotRoom&&(activeEquipmentMove||activeDecorMove||activeResize));
  const movingRoom=movingRoomId?game?.rooms.find(r=>r.id===movingRoomId)??null:null;
  const feed=useCampusFeed();
  const toast=feed.notice;
  const growthTarget=useRef<HTMLElement>(null);
  const focusGrowth=useRef(false);
  const [audio,setAudio]=useState<AudioSettings>(readAudioSettings);
  function changeAudio(next:AudioSettings){unlockAudio();setAudio(next);setAudioSettings(next);}
  function notify(message:string,tone:CampusEvent["tone"]="info",kind:CampusEventKind=tone==="warning"?"warning":"general",detail?:string,milestone?:CampusEvent["milestone"]){feed.post({week:gameRef.current?.week??0,message,tone,kind,detail,milestone});if(tone==="warning")soundWarning();}
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [indication, setIndication] = useState(INDICATIONS[0]!);
  const [directory,setDirectory]=useState<"rooms"|"power"|null>(null);
  const [guideTab,setGuideTab]=useState<Tab|null>(null);
  const showGuide=guideTab===tab;
  const setShowGuide=(visible:boolean)=>setGuideTab(visible?tab:null);
  useEffect(()=>{if(!showGuide)setGuideTab(null);},[showGuide]);
  const [boardVisit,setBoardVisit]=useState(0);
  const guideAudio=useRef<HTMLElement>(null);
  const [glossaryTerm,setGlossaryTerm]=useState<{id:GlossaryTermId;note?:string}|null>(null);
  const [mapChoicesOpen,setMapChoicesOpen]=useState(false);
  const [glossaryOpen,setGlossaryOpen]=useState(false);
  const openGlossary=(term?:GlossaryTermId,note?:string)=>{setGlossaryTerm(term?{id:term,note}:null);setGlossaryOpen(true);};
  const [journeyId,setJourneyId]=useState<string|null>(null);
  const journey=game&&selectedMember&&tab==="map"&&!cell&&!roomId?staffJourney(game,selectedMember):null;
  const staffTrace=journey?.trace?.id===journeyId?journey.trace:null;
  useEffect(()=>{if(journeyId&&!staffTrace)setJourneyId(null);},[journeyId,staffTrace]);
  const [routeLine,setRouteLine]=useState<string|null>(null);
  const routeOrigin=useRef<"ops"|"info">("ops");
  const returnFromRoutes=()=>{setRoomReturnTab(routeOrigin.current);setRouteLine(null);};
  useEffect(()=>{if(roomReturnTab==="info")setRoomReturnTab(null);},[roomReturnTab]);
  const showingRoutes=!!routeLine&&routeLine===roomId&&tab==="map"&&!!slotRoom&&!cell;
  useEffect(()=>{if(routeLine&&!showingRoutes)setRouteLine(null);},[routeLine,showingRoutes]);
  const gameRef = useRef<CampusGame | null>(null);
  const activeSlotRef = useRef<SaveSlotId>("slot-1");
  const [avenueSession]=useState(createAvenueSession);
  const draft=!!(placement||placementMode||movingRoomId||showingRoutes);
  const lastCampus=useRef<CampusGame|null>(null);
  const [seenOutcome,setSeenOutcome]=useState<ResearchOutcome|undefined>();
  const [outcomes,setOutcomes]=useState<ResearchOutcome[]>([]);
  // One transition, one foreground cue. Restoring a slot only seeds the cursor.
  const reportChanges=useCampusCallback(()=>{
    const previous=lastCampus.current;
    lastCampus.current=game;
    if(!previous||!game||previous===game)return;
    const week=game.week;
    const advanced=week===previous.week+1;
    const results=researchOutcomes(previous.pipeline,game.pipeline,week,game.products).reverse();
    const newest=results[0];
    const research=newest&&outcomeTone(newest.kind);
    if(newest)setOutcomes(old=>[...results,...old].slice(0,20));
    if(!advanced){
      if(newest){
        if(tab!=="research")notify(newest.code+" · "+RESEARCH_OUTCOME_LABEL[newest.kind],research,"research");
        else if(research==="warning")soundWarning();
        if(research==="success")soundSuccess();
        if(results.some(e=>e.kind==="launched")&&!document.hidden)fireConfetti();
      }
      return;
    }
    const report=game.productionReport?.week===week?game.productionReport:undefined;
    if(report&&gateActivity(week,report.deliveries.length,game.rooms))avenueSession.report(week);
    const award=!!campaignPanel?.length;
    const receipt=customerReceipt(game);
    const first=firstDeliveryMilestone({week:previous.week,batches:previous.stats.batches},game);
    const partnership=previous.partnership?.status==="active"&&game.partnership?.status==="completed";
    const priority=urgentAction(game);
    const urgent=!!priority||!!game.pendingDecision||!!game.distress?.bankrupt;
    const quiet=urgent||award||unsaved;
    if(quiet)feed.clearNotice();
    const ticker=game.campusTicker;
    if(ticker?.week===week){
      const tone=ticker.tone==="bad"?"warning":ticker.tone==="good"?"success":"info";
      feed.post({week,message:ticker.text,tone,kind:"radio"},quiet||!!newest||!!receipt||partnership);
    }
    const collection=pharmacyNews(game);
    if(collection)feed.post({week,message:collection.title,detail:collection.detail,tone:collection.tone,kind:"general"},quiet||!!first||!!receipt||!!newest||partnership);
    const bulletin=winterNews(game);
    if(bulletin)feed.post({week,message:bulletin.title,detail:bulletin.detail,tone:"info",kind:"general"},quiet||!!collection||!!first||!!receipt||!!newest||partnership);
    const finished=previous.adoption?.queue[0]?.id;
    if(finished&&game.tech.includes(finished)){
      const following=game.adoption?.queue[0]?.id;
      feed.post({week,message:techDef(finished).name+" · progetto completato",detail:following?"La squadra passa a "+techDef(following).name+".":undefined,tone:"success",kind:"research"},quiet||!!first);
    }
    if(partnership)feed.post({week,message:"Accordo completato",detail:game.partnership?.clientName,tone:"success",kind:"general"},quiet);
    if(newest&&tab!=="research")feed.post({week,message:newest.code+" · "+RESEARCH_OUTCOME_LABEL[newest.kind],tone:research,kind:"research"},quiet);
    if(first){
      feed.post({week,message:first.lots===1?"Lotto consegnato":first.lots+" lotti consegnati",tone:"success",kind:"delivery",milestone:first});
    }
    // Same saved summary in the inbox and journal. No second toast behind a prize.
    const highlights=game.log.filter(l=>l.week===week&&l.news&&l.news.kind!=="radio");
    for(const entry of highlights.slice().reverse()){
      const news=entry.news!;
      if(first&&news.kind==="delivery")continue;
      feed.post({week,message:entry.text,kind:news.kind,roomId:news.roomId,detail:news.detail,
        brief:news.kind==="delivery"?receipt?.brief:undefined,
        tone:entry.tone==="bad"?"warning":"success"},quiet||news.kind==="fault");
    }
    if(unsaved||document.hidden)return;
    const cue=turnCue(game,{reward:award,first:!!first,delivered:!!receipt,paid:!!receipt?.paid,
      partnership,research,transfer:!!report?.handoffs?.length});
    const play={decision:soundDecision,warning:soundWarning,milestone:soundMilestone,partnership:soundPartnership,
      success:soundSuccess,cash:soundCash,transfer:soundTransfer,tick:()=>blip(460),none:()=>{}};
    play[cue]();
    if(!quiet&&!first&&(game.chapter!==previous.chapter||(game.achievements?.length??0)>(previous.achievements?.length??0)))fireConfetti(true);
  });
  useEffect(()=>{reportChanges();},[game,reportChanges]);
  gameRef.current = game;
  activeSlotRef.current = currentSlot;

  useEffect(() => {
    migrateLegacySave();
    const sessionSlot = getSessionSlot();
    if (sessionSlot) {
      const expected=slotToken(sessionSlot);
      const resumed = loadSlot(sessionSlot);
      if (resumed) {
        lastWrite.current=expected;
        openingCareer.current=getCareer();
        setCurrentSlot(sessionSlot);
        activeSlotRef.current = sessionSlot;
        setGame(resumed);
        setScreen("play");
        setBooted(true);
        return;
      }
      setSessionSlot(null);
    }
    setSlotsVersion((v) => v + 1);
    setScreen("menu");
    setBooted(true);
  }, []);

  useLayoutEffect(()=>{
    if(showGuide&&focusGrowth.current){
      focusGrowth.current=false;
      growthTarget.current?.focus({preventScroll:true});
      growthTarget.current?.scrollIntoView({block:"start"});
    }
  });

  // Keyboard shortcuts (Space = play/pause, 1/2/4 = speed)
  const onKeyDown = useCampusCallback((e: KeyboardEvent) => {
      if(planning||clientVisit||campaignPanel||feed.open||toast?.milestone||glossaryOpen||mapChoicesOpen||e.repeat||document.querySelector("dialog.campus-confirm[open]"))return;
      if(e.key==="Escape"){
        if(gameRef.current?.pendingDecision)return;
        if(screen!=="play")return;
        if(e.target instanceof HTMLElement&&(e.target.matches("input,textarea,select")||e.target.isContentEditable))return;
        if(showGuide){setShowGuide(false);setGlossaryTerm(null);e.preventDefault();return;}
        if(tab!=="map"){setTab("map");e.preventDefault();return;}
        if(showingRoutes){returnFromRoutes();e.preventDefault();return;}
        if(activeEquipmentMove){setEquipmentMoveDraft(null);e.preventDefault();return;}
        if(activeDecorMove){setDecorMoveDraft(null);e.preventDefault();return;}
        if(activeResize){setResizeDraft(null);e.preventDefault();return;}
        if(movingRoomId){endRelocation(movingRoomId);e.preventDefault();return;}
        if(roomId||cell||staffId){setRoomId(null);setCell(null);setStaffId(null);e.preventDefault();return;}
      }
      if(screen!=="play"||showGuide||unsaved)return;
      if(e.target instanceof HTMLElement&&(e.target.matches("input,textarea,select,button")||e.target.isContentEditable))return;
      if (e.code === "Space") {
        e.preventDefault();
        unlockAudio();
        if(!draft&&!document.hidden&&canAdvance(gameRef.current))setPlaying((p) => !p);
      } else if (e.key === "1") {
        setSpeed(1);
      } else if (e.key === "2") {
        setSpeed(2);
      } else if (e.key === "3" || e.key === "4") {
        setSpeed(4);
      }
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  // Unlock WebAudio on the first user gesture so lounge music can start right away without requiring Play.
  useEffect(()=>{
    const unlock=()=>unlockAudio();
    window.addEventListener("pointerdown",unlock,{once:true,passive:true});
    window.addEventListener("keydown",unlock,{once:true});
    return ()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);};
  },[]);
  // One authoritative tick per timeout. Never catch up after a hidden tab or pause.
  const simulationBlocked=draft||unsaved||!!campaignPanel||!canAdvance(game);
  useEffect(()=>{
    const musicActive=screen==="play"&&!!game;
    const ambientActive=musicActive&&!glossaryOpen&&!showGuide&&!feed.open&&playing&&!simulationBlocked&&tab==="map";
    const working=ambientActive&&game?game.rooms.filter(r=>roomActivity(game,r)?.crewWorking).length:0;
    const workload=working?Math.min(1,.22+working*.16):.1;
    const sync=()=>{
      const visible=!document.hidden;
      setCampusMusicActive(musicActive&&visible);
      setCampusAmbience(ambientActive&&visible,visible?workload:0);
    };
    sync();
    document.addEventListener("visibilitychange",sync);
    return ()=>{document.removeEventListener("visibilitychange",sync);setCampusAmbience(false,0);setCampusMusicActive(false);};
  },[screen,game,playing,simulationBlocked,tab,feed.open,showGuide,glossaryOpen]);
  useEffect(()=>()=>releaseCampusAudio(),[]);
  useEffect(()=>{
    const onVisibility=()=>{if(document.hidden)setPlaying(false);};
    document.addEventListener("visibilitychange",onVisibility);
    return ()=>document.removeEventListener("visibilitychange",onVisibility);
  },[]);
  useEffect(()=>{
    if(simulationBlocked&&playing)setPlaying(false);
  },[simulationBlocked,playing]);
  // Keep the current week’s timer when a panel rerenders, but read the latest
  // save token, modal and draft state at the instant the timer fires.
  const paused=!!(planning||clientVisit||choice||directory||showGuide||glossaryOpen||mapChoicesOpen||feed.open||
    !booted||screen!=="play"||!playing||simulationBlocked||!game);
  const automaticWeek=useCampusCallback(()=>{
    if(paused)return;
    const previous=gameRef.current;
    if(document.hidden||!canAdvance(previous)){setPlaying(false);return;}
    const stepped=advanceWeek(previous);
    const broken=stepped.log.some(e=>e.week===stepped.week&&e.news?.kind==="fault");
    if(broken||!canAdvance(stepped)||shouldPauseForDelivery(previous,stepped)||shouldPauseForDistress(previous,stepped))setPlaying(false);
    gameRef.current=stepped;
    persist(stepped);
    setGame(stepped);
  });
  const weekMeter=useRef<HTMLSpanElement>(null);
  const clockProgress=useRef({key:"",fraction:0});
  const weekKey=screen==="play"&&game?currentSlot+"/"+game.week:"";
  useLayoutEffect(()=>{
    if(clockProgress.current.key!==weekKey)clockProgress.current={key:weekKey,fraction:0};
    const clock=clockProgress.current;
    const meter=weekMeter.current;
    const segment=weekSegment(clock.fraction,weekDurationMs(speed),performance.now());
    // The visual indicator never drives the simulation or React renders.
    const from="scaleX("+segment.from+")";
    if(meter)meter.style.transform=from;
    if(paused||document.hidden)return;
    const progress=meter?.animate([{transform:from},{transform:"scaleX(1)"}],{duration:segment.delay,fill:"forwards"});
    const timer=window.setTimeout(automaticWeek,segment.delay);
    return ()=>{
      window.clearTimeout(timer);
      clock.fraction=segment.progress(performance.now());
      progress?.cancel();
    };
  },[paused,speed,weekKey,automaticWeek]);

  function advanceWeek(previous:CampusGame) {
    return stepCampus(previous,previous.scenario ? getCareer() : {});
  }

  function persist(next:CampusGame) {
    const result=saveCampaignSlot(activeSlotRef.current,next,lastWrite.current);
    if(result.saved&&result.token)lastWrite.current=result.token;
    const {saved,rewards}=result;
    setUnsaved(!saved);
    if(saved && getSessionSlot()!==activeSlotRef.current) setSessionSlot(activeSlotRef.current);
    if(!saved){
      setPlaying(false);
      const current=slotToken(activeSlotRef.current);
      setConflict(current!==":blocked"&&current!==lastWrite.current);
    }else if(rewards.length){
      setPlaying(false);
      setShowGuide(false);
      setCampaignPanel(rewards);
    }
    return result;
  }

  function resetUiSelection() {
    clockProgress.current={key:"",fraction:0};
    setPlanning(false);
    setCampaignPanel(null);
    feed.reset();
    lastCampus.current=null;
    avenueSession.reset();
    setOutcomes([]);setSeenOutcome(undefined);
    squad.current=freshSquad();
    visitClient(null);setOrderEntry(null);setReturnOrder(null);setStudyTrip(null);setTechSession(DEFAULT_TECH_SESSION);setMarketTarget(null);setReturnStudy(null);setIndication(INDICATIONS[0]!);
    setPlaying(false);
    setSpeed(1);
    setShowGuide(false);
    setTab("map");
    setRoomId(null);
    setCell(null);
    setStaffId(null);
    setSlotSelection(null);
    setMovingRoomId(null);
    setBuildPreviewType(null);
    setBuildTarget(null);
    setBuildSize(null);
    setEquipmentPreview(null);
    setEquipmentMoveDraft(null);
    setResizeDraft(null);
    setRouteLine(null);
  }

  function openNewGameSetup(slot?: SaveSlotId, campus?:CampusId) {
    unlockAudio();
    setSetupError("");
    setInitialCampus(campus);
    // When full, the setup screen requires a deliberate selection before launch.
    const chosen = slot ?? findFirstEmptySlot() ?? "slot-1";
    setTargetSlot(chosen);
    setCompany(DEFAULT_COMPANY_NAME);
    setFocus("sintesi");
    setDifficulty("standard");
    setScreen("setup");
  }

  function openSavedSlot(slotId: SaveSlotId) {
    unlockAudio();
    const expected=slotToken(slotId);
    const loaded = activateSlot(slotId);
    if (!loaded) {
      setSlotsVersion((v) => v + 1);
      return false;
    }
    resetUiSelection();
    setUnsaved(false);
    lastWrite.current=expected;
    openingCareer.current=getCareer();
    setCurrentSlot(slotId);
    activeSlotRef.current = slotId;
    setSessionSlot(slotId);
    gameRef.current = loaded;
    setGame(loaded);
    setScreen("play");
    setSlotsVersion((v) => v + 1);
    return true;
  }

  // Every route out of a live campus, including insolvency and Finance, uses
  // the same retry. A newly earned reward must be seen before switching games.
  function leaveAfterSave(destination:()=>void) {
    if(screen==="play"&&unsaved&&game){
      const retry=persist(game);
      if(retry.rewards.length)return;
      if(!retry.saved){
        requestChoice({icon:"campus",title:"Uscire senza salvare?",action:"Esci comunque",amount:0,
          detail:"Slot "+currentSlot.slice(-1)+" · "+game.name+" · Settimana "+game.week+". Annulla per riprovare o scaricare una copia.",
          notice:"Uscendo perderai le modifiche non salvate.",commit:destination});
        return;
      }
    }
    destination();
  }

  function leaveCampus() {
    unlockAudio();
    setUnsaved(false);
    setPlaying(false);
    setShowGuide(false);
    setCampaignPanel(null);
    setSessionSlot(null);
    setSlotsVersion((v) => v + 1);
    setScreen("menu");
  }

  function returnToMenu() {
    leaveAfterSave(leaveCampus);
  }

  function startAnother(campus?: CampusId) {
    leaveAfterSave(()=>{
      setSessionSlot(null);
      setUnsaved(false);
      resetUiSelection();
      openNewGameSetup(undefined,campus);
    });
  }

  function confirmFoundation(scenario:ScenarioId|undefined, expected:string, quick:boolean, slot:SaveSlotId) {
    const entry=listSaveSlots().find(row=>row.slotId===slot);
    const changed="Questo spazio è cambiato. Controlla la partita e scegli di nuovo.";
    if(!entry||entry.blocked||entry.token!==expected){
      setSetupError(changed);
      return;
    }
    const name=quick?DEFAULT_COMPANY_NAME:company.trim()||DEFAULT_COMPANY_NAME;
    const mode=quick?"standard":difficulty;
    const found=()=>{
      unlockAudio();
      const legacy=new URLSearchParams(window.location.search).get("campus")==="legacy";
      const marketSeed=globalThis.crypto.getRandomValues(new Uint32Array(1))[0]!;
      const fresh=newGame(name,quick?"sintesi":focus,legacy?1:2,mode,marketSeed);
      const career=getCareer();
      const founded=scenario?startCampus(fresh,scenario,career):fresh;
      if(!founded){
        setSetupError("Questo campus non è disponibile. Controlla il percorso scelto.");
        return;
      }
      // Never enter an unregistered replacement. A second tab may have
      // changed the destination while the confirmation was open.
      const result=saveCampaignSlot(slot,founded,expected);
      if(!result.saved||!result.token){
        setSetupError(slotToken(slot)!==expected?changed:"Partita non creata. Libera spazio o verifica i permessi e riprova.");
        return;
      }
      lastWrite.current=result.token;
      openingCareer.current=career;
      resetUiSelection();
      setUnsaved(false);
      setCurrentSlot(slot);
      activeSlotRef.current=slot;
      setSessionSlot(slot);
      gameRef.current=founded;
      setGame(founded);
      blip();
      setSlotsVersion(v=>v+1);
      setScreen("play");
    };
    const old=entry.summary;
    setSetupError("");
    if(!old){found();return;}
    const route=old.scenario?.id;
    const oldMode=route&&route!=="sandbox"
      ? SCENARIOS[route].name+" · "+old.scenario!.stars+"/3 ★"
      : old.difficulty==="sandbox"?"Sandbox":"Classica";
    const level=old.difficulty==="sandbox"?"":" · "+DIFFICULTY_PROFILES[old.difficulty].label;
    requestChoice({
      icon:"campus",title:"Sostituire "+old.company+"?",action:"Sostituisci",amount:0,
      detail:"Slot "+slot.slice(-1)+" · "+oldMode+level+" · Settimana "+old.week+" · "+euro(old.cash),
      notice:"Perderai questa partita. I record resteranno. Nuova azienda · "+name+" · "+(scenario?SCENARIOS[scenario].name:"Classica"),
      commit:found,
    });
  }

  function apply(next: Game | string,inlineHire=false) {
    unlockAudio();
    if (typeof next === "string") {
      notify(next,"warning");
      return;
    }
    const previous=gameRef.current;
    gameRef.current=next;
    const {saved}=persist(next);
    setGame(next);
    if(previous?.week===next.week)blip();
    if(!saved)return;
    if(previous&&next.week===previous.week){
      const built=next.rooms.find(r=>!previous.rooms.some(p=>p.id===r.id));
      const hired=next.staff.find(p=>!previous.staff.some(s=>s.id===p.id));
      const assigned=next.staff.find(p=>p.roomId&&previous.staff.some(s=>s.id===p.id&&s.roomId!==p.roomId));
      if(built){soundBuild();notify("Stanza costruita · "+roomDef(built.type).name,"success","construction");}
      else if(hired){if(!inlineHire)notify(hired.name+" · assunzione completata","success","personnel");}
      else if(assigned?.recovery&&!assigned.recovery.returning)notify(assigned.name+" · recupero prenotato per "+assigned.recovery.total+(assigned.recovery.total===1?" settimana":" settimane"),"success","personnel");
      else if(assigned?.course?.target)notify(assigned.name+" · qualifica in corso","success","personnel");
      else if(assigned?.course?.partner)notify(assigned.name+" e "+next.staff.find(s=>s.id===assigned.course?.partner)?.name+" · iscrizione confermata","success","personnel");
      else if(assigned)notify(assigned.name+(assigned.course?" · iscrizione al corso confermata":" · assegnazione confermata"),"success","personnel");
      else {const event=equipmentEvents(previous,next)[0];if(event){
        if(event.kind==="install"){soundInstall();notify("Attrezzatura installata","success","equipment");}
        else if(event.kind==="upgrade"){soundLevelUp();notify("Attrezzatura potenziata · Livello "+event.level,"success","equipment");}
        else {soundCash();notify("Attrezzatura rimossa","success","equipment");}
      }}
    }
  }

  const waiting = game ? waitingProgram(game) : null;
  const power = game ? powerReport(game) : null;

  if (!booted) return <div className="grid h-dvh place-items-center bg-paper font-display text-3xl text-ink">{GAME_TITLE}</div>;

  const glossaryNode = (
    <CampusGlossaryModal
      open={glossaryOpen}
      activeTerm={glossaryTerm?.id??null}
      note={glossaryTerm?.note}
      origin={screen==="menu"?"menù":showGuide?"guida":"gioco"}
      onClose={() => { setGlossaryOpen(false); setGlossaryTerm(null); }}
    />
  );

  if (screen === "menu" || (!game && screen === "play")) {
    return (
      <>
        <MainMenu
          slotsVersion={slotsVersion}
          audio={audio}
          onChangeAudio={changeAudio}
          onContinue={openSavedSlot}
          onNewGame={openNewGameSetup}
          onLoadSlot={openSavedSlot}
          onSlotsChanged={() => setSlotsVersion((v) => v + 1)}
          onOpenGlossary={() => openGlossary()}
        />
        {glossaryNode}
      </>
    );
  }

  if (screen === "setup" || !game) {
    return (
      <>
        {choice&&<div className="campus-hud aurelia-shell setup-confirm-host">
          <CampusConfirm choice={choice} close={()=>requestChoice(null)}/>
        </div>}
        <FoundationCampaign
          career={getCareer()}
          initialCampus={initialCampus}
          company={company}
          focus={focus}
          difficulty={difficulty}
          targetSlot={targetSlot}
          slots={listSaveSlots()}
          onCompany={setCompany}
          onFocus={setFocus}
          onDifficulty={setDifficulty}
          onTargetSlot={setTargetSlot}
          onBack={returnToMenu}
          onFound={confirmFoundation}
        />
        {setupError&&<div className="setup-save-error" role="alert" data-testid="setup-error">
          <span>{setupError}</span><button type="button" onClick={()=>setSetupError("")}>Chiudi</button>
        </div>}
        {glossaryNode}
      </>
    );
  }


  const room = game.rooms.find((item) => item.id === roomId) ?? null;
  // From a management shortcut, take the player straight to the activity.
  function openFromWorkspace(id:string){
    const type=game?.rooms.find(r=>r.id===id)?.type;
    if(type==="plant"&&game?.tech.includes("flessibili"))setServiceEntry(id);
    if(type&&["classroom","hr","wellness","arcade","lounge","canteen","cafe","warehouse","hq"].includes(type))setServiceEntry(id);
    setRoomReturnTab(null);setStaffId(null);setSlotSelection(null);
    setMovingRoomId(null);setCell(null);setRoomId(id);setTab("map");
  }
  function returnToRecruitment(ids:string[]){
    setStaffRoomId(null);setRoomId(null);setSlotSelection(null);setStaffId(null);setCell(null);
    setRecruitEntry(ids);setTab("team");
  }
  function visitRoom(id:string){
    setDirectory(null);setShowGuide(false);setStaffId(null);setCell(null);setRouteLine(null);setSlotSelection(null);
    setMovingRoomId(null);setRoomReturnTab(null);setEquipmentPreview(null);setRoomId(id);setServiceEntry(id);setTab("map");
  }
  const inspectStaff=(id:string)=>{if(!game.staff.some(s=>s.id===id))return;soundClick();setRoomId(null);setCell(null);setSlotSelection(null);setBuildPreviewType(null);setBuildTarget(null);setEquipmentPreview(null);setMovingRoomId(null);setStaffId(id);setTab("map");};
  const advancing=playing&&!planning&&!clientVisit&&!simulationBlocked&&!choice&&!directory&&!mapChoicesOpen;
  const running=advancing&&!feed.open&&!showGuide&&!glossaryOpen;
  const nextHint=campusHint(game,advancing);
  const introMask=introObjectiveMask(game);
  const guideSite=!game.guideHidden&&nextHint.cell&&nextHint.suggestedRoom?{...nextHint.cell,type:nextHint.suggestedRoom}:null;
  const upgrades=introUpgrades(game);
  const visitGrowth=()=>{
    if(toast?.milestone)feed.dismiss(toast.id);
    feed.close();
    setPlaying(false);
    setMovingRoomId(null);setCell(null);setRoomId(null);setStaffId(null);
    setTab("map");focusGrowth.current=true;setGuideTab("map");
  };
  const openGrowth=!game.guideHidden&&upgrades.length>0?visitGrowth:undefined;
  const lastNet = game.lastWeekSummary?.net ?? 0;
  // An explicit visit can reopen a dismissed drawer without changing tabs.
  const openDecision=(id:string)=>{
    setStudyTrip(null);
    setReturnStudy(id);
    setStudyVisit(v=>v+1);
    setTab("research");
  };
  const postponeStudy=(id:string)=>{
    const current=gameRef.current;
    if(!current||current!==game||draft||campaignPanel||choice||directory||showGuide||glossaryOpen||mapChoicesOpen||feed.open||document.hidden)return;
    const next=deferProgram(current,id);
    if(next===current)return;
    // persist() can still override Play on a failed write or a campaign reward.
    const resume=canAdvance(next)&&next.cash>=0;
    setPlaying(resume);
    apply(next);
    const other=waitingProgram(next);
    if(other)openDecision(other.id);
    else setTab("map");
  };
  const inspectBreakdown=(id:string)=>{
    if(draft||!game.rooms.some(r=>r.id===id&&r.fault))return;
    setPlaying(false);feed.close();setCampaignPanel(null);
    if(room?.id===id)setRoomVisit(v=>v+1);
    visitRoom(id);
  };
  const handleUrgent=(action:UrgentAction)=>{
    if(gameRef.current!==game||draft)return;
    setCampaignPanel(null);setPlaying(false);
    if(action.kind==="fault"){inspectBreakdown(action.id);return;}
    if(action.kind==="research"){openDecision(action.id);return;}
    if(action.kind==="cash"){setTab("world");return;}
    setOrderEntry({kind:"job",id:action.id});setBoardVisit(v=>v+1);setTab("deals");
  };
  const followHint=()=>{
    setShowGuide(false);
    if(draft)return;
    if(nextHint.roomId&&game.rooms.some(r=>r.id===nextHint.roomId&&r.fault)){inspectBreakdown(nextHint.roomId);return;}
    if(nextHint.intent==="power"){setDirectory("power");return;}
    setStaffId(null);setSlotSelection(null);setRoomReturnTab(null);setRouteLine(null);setEquipmentPreview(null);
    if(room&&room.id===nextHint.roomId)setRoomVisit(v=>v+1);
    setCell(nextHint.cell?{...nextHint.cell,proposal:nextHint.suggestedRoom}:null);setRoomId(nextHint.roomId??nextHint.staffRoomId??null);
    setStaffRoomId(nextHint.staffRoomId??null);
    if(waiting&&nextHint.tab==="research"){openDecision(waiting.id);return;}
    if(nextHint.tab==="deals"&&nextHint.step===6){
      const first=game.offers.find(o=>o.intro&&o.expires>=game.week);
      if(first){
        setOrderEntry({kind:"offer",id:first.id});
        if(tab==="deals")setBoardVisit(v=>v+1);
      }
    }
    if(nextHint.intent==="upgrade"){
      setPlaying(false);focusGrowth.current=true;setTab("map");setGuideTab("map");return;
    }
    if(nextHint.intent==="play"&&advancing&&nextHint.jobId){
      setOrderEntry({kind:"job",id:nextHint.jobId});
      if(tab==="deals")setBoardVisit(v=>v+1);
      setTab("deals");return;
    }
    setTab(nextHint.tab);
    if(nextHint.intent==="play"&&canAdvance(gameRef.current)){unlockAudio();setPlaying(true);}
  };
  const guideControl=<AtelierCommand glyph="info" iconOnly aria-label="Guida e risorse" aria-expanded={showGuide} className="shrink-0" onClick={()=>{setGlossaryTerm(null);setShowGuide(!showGuide);}}/>;
  const campaignControl=<CampaignButton game={game} disabled={draft||!!game.pendingDecision}
    onOpen={()=>{setPlaying(false);setShowGuide(false);setCampaignPanel([]);}}/>;
  // Keep the dossier in the workspace bar so a waiting project never takes a
  // second row away from the research map or technology tree in landscape.
  const studyAlert=!!waiting&&nextHint.tab==="research"&&nextHint.tone==="warning";
  const separateWarning=nextHint.tone==="warning"&&!studyAlert;
  const recovery=unsaved?<SaveRecovery game={game} slot={currentSlot} career={openingCareer.current}
    conflict={conflict} retry={()=>persist(game).saved}/>:null;
  const atObjective=room&&room.id===nextHint.roomId&&tab==="map"&&game.stats.batches===0;
  const settingUp=!!(room&&room.id===setupRoom&&tab==="map"&&!game.guideHidden&&!draft&&
    (atObjective||room.id===nextHint.staffRoomId)&&activeSlot===null&&
    (nextHint.gearId||roomIssue(game,room).missing==="staff"));
  const manageRoom=()=>{
    setSetupRoom(null);setRoomVisit(v=>v+1);
    setRoomReturnTab("ops");setStaffId(null);setSlotSelection(null);
  };
  const objective=(<div className="aurelia-objective flex shrink-0 items-center gap-2 border-b border-line bg-paper px-3 py-1.5 text-xs" data-tone={nextHint.tone}>
        {tab==="map"&&campaignControl}
        <ObjectiveProgress mask={introMask} step={nextHint.step??0} visible={!waiting&&!game.guideHidden&&!game.firstImprovement}/>
        {(!game.guideHidden||nextHint.tone==="warning")?<><div className="min-w-0 flex-1">
          <p className="aurelia-objective-title truncate font-semibold text-ink">{nextHint.step? <span className="aurelia-objective-step">{nextHint.step}/8</span>:null}{nextHint.title}</p>
          <p className="aurelia-objective-detail truncate text-mist">{settingUp?campusRoomName(game,room!):guideSite&&tab==="map"?"Terreno suggerito in oro · "+nextHint.detail:nextHint.detail}</p>
        </div>
        <AtelierCommand data-testid={game.cash<0?"research-pause-action":"campus-next-action"} variant="primary" className="shrink-0" onClick={settingUp?manageRoom:followHint} disabled={draft}>{settingUp?"Gestisci":atObjective?"Mostra":nextHint.action}</AtelierCommand></>:<p className="flex-1 text-mist">Guida nascosta · {running?"In attività":"In pausa"}</p>}
        {game.cash>=0&&guideControl}
      </div>);

  return (
    <div data-testid="aurelia-game" data-tab={tab} className="aurelia-shell campus-hud flex h-dvh flex-col bg-paper text-ink">
      <GlossaryContext.Provider value={openGlossary}>
      <CampusConfirmation.Provider value={requestChoice}>
      <ClientDirectory.Provider value={visitClient}>
      {clientVisit&&<ClientProfile game={game} apply={apply} visit={clientVisit} close={()=>visitClient(null)}
        go={entry=>{setOrderEntry(entry);setBoardVisit(v=>v+1);setTab("deals");}}/>}
      {campaignPanel&&!game.pendingDecision&&!game.distress?.bankrupt&&(
        <CampaignProgress game={game} onUrgent={handleUrgent} rewards={campaignPanel} career={getCareer()} unsaved={unsaved}
          onClose={()=>setCampaignPanel(null)}
          onStartNext={startAnother}
          onVisit={link=>{
            setCampaignPanel(null);
            if(link.to==="growth"){visitGrowth();return;}
            if(link.to==="room"){openFromWorkspace(link.roomId);return;}
            if(link.to==="tech"){
              setStudyTrip(null);
              setTechSession({...DEFAULT_TECH_SESSION,area:technologyArea[link.tech],selected:link.tech,goal:link.tech});
            }
            setRoomId(null);setCell(null);setStaffId(null);setTab(link.to);
          }}/>
      )}
      {directory==="rooms"&&<CampusDirectory game={game} close={()=>setDirectory(null)} visit={visitRoom}/>}
      {directory==="power"&&power&&<CampusPower game={game} report={power} close={()=>{
        setDirectory(null);
        // After the alert, Escape belongs to the open profile before the workspace.
        if(tab==="team")requestAnimationFrame(()=>{
          document.querySelector<HTMLButtonElement>(".aurelia-personnel-drawer>header button")?.focus({preventScroll:true});
        });
      }} visit={visitRoom}/>}
      {planning==="campus"&&<CampusPriorities game={game} apply={apply} close={()=>setPlanning(false)}/>}
      {planning==="tech"&&<ProjectAgenda game={game} apply={apply} close={()=>setPlanning(false)}/>}
      {choice&&<CampusConfirm choice={choice} close={()=>requestChoice(null)}/>}
      {feed.open&&<CampusNews resumeSpeed={advancing&&!showGuide?speed:null} items={feed.items} game={game} radio={feed.radio} toggleRadio={feed.toggleRadio} onRepair={draft?undefined:inspectBreakdown} close={feed.close} onGrowth={openGrowth}/>}
      {recovery&&!game.pendingDecision&&!game.distress?.bankrupt ? recovery : <AtelierCommandDeck weekMeter={weekMeter} onNews={feed.show} unread={feed.unread} company={game.name} chapter={game.chapter} year={yearOf(game.week)} week={game.week}
        cash={euro(game.cash)} net={(lastNet>=0?"+":"")+euro(lastNet)} negative={lastNet<0}
        running={running} building={!!placement||showGuide} blocked={simulationBlocked||showGuide} speed={speed} science={Math.floor(game.science)}
        api={`${game.api}/${capOf(game,"api")}`} energy={`${power?.demand??0}/${power?.supply??0}`} energyWarning={(power?.off.length??0)>0}
        onFinance={()=>{soundClick();setTab("world");}}
        onStep={()=>{if(simulationBlocked||feed.open||document.hidden||!canAdvance(gameRef.current)||running)return;unlockAudio();apply(advanceWeek(gameRef.current));}}
        onPlay={()=>{if(simulationBlocked||feed.open||document.hidden)return;soundClick();unlockAudio();if(canAdvance(gameRef.current))setPlaying(v=>!v);}}
        onSpeed={()=>{soundClick();unlockAudio();setSpeed(v=>v===1?2:v===2?4:1);}}/>}


      <CampusDistress recovery={recovery} game={game} guide={guideControl} apply={apply} onMenu={returnToMenu}
        finance={()=>{setPlaying(false);setTab("world");}}
        onNew={()=>startAnother()}/>
      {placement&&tab==="map"?<div className="build-tip">{showExample?"Esempio · Arredi esclusi":cell?.proposal?"Anteprima":"Stanza vuota"} · Trascina per spostare</div>:(game.cash>=0||studyAlert)&&!game.distress?.bankrupt&&(tab==="map"||separateWarning)?objective:null}
      {power&&power.off.length>0&&<button type="button" className="aurelia-warning network-alert" data-testid="outage-alert"
        aria-haspopup="dialog" onClick={()=>setDirectory("power")}>
        <AtelierIcon name="utilities"/><strong>{power.off.length} {power.off.length===1?"utenza spenta":"utenze spente"}</strong>
        <span>{gridCoverage(game,power).served}/{power.demand} kW</span><AtelierIcon name="arrow"/>
      </button>}
      <main data-testid="game-stage" className="aurelia-stage relative min-h-0 flex-1">
        {/* Only the workspace changes tabs. The campus owns the live rigs and their animation phases. */}
          <div className="absolute inset-0" hidden={tab !== "map"} inert={tab !== "map"}>
            <Campus3D
              avenueSession={avenueSession}
              onRooms={()=>setDirectory("rooms")}
              focusFromService={!!serviceEntry&&serviceEntry===roomId}
              active={tab === "map"}
              game={game}
              selectedRoomId={roomId}
              staffTrace={staffTrace}
              routeLine={showingRoutes?slotRoom:undefined}
              onCloseRoutes={returnFromRoutes}
              selectedStaffId={selectedMember?.id??null}
              onSelectedAttire={setSelectedAttire}
              onSelectStaff={id=>{if(!movingRoomId&&!placement)inspectStaff(id);}}
              selectedSlot={activeSlot}
              equipmentPreview={!activeEquipmentMove&&activeSlot!==null&&equipmentPreview?.roomId===roomId&&equipmentPreview.index===activeSlot?equipmentPreview:null}
              equipmentMoveDraft={activeEquipmentMove}
              onEquipmentMovePoint={(x,z)=>setEquipmentMoveDraft(prev=>{const r=gameRef.current?.rooms.find(r=>r.id===prev?.roomId);return prev&&r?{...prev,pose:snapEquipmentPose(r,prev.pose,x,z)}:prev;})}
              onCancelEquipmentMove={()=>setEquipmentMoveDraft(null)}
              decorMoveDraft={activeDecorMove}
              onDecorMovePoint={(x,z)=>setDecorMoveDraft(prev=>{
                const g=gameRef.current,r=g?.rooms.find(r=>r.id===prev?.roomId);
                if(!prev||!g||!r)return prev;
                if(isFloorDecorPose(prev.pose))return {...prev,pose:snapDecorPose(r,prev.pose,x,z)};
                if(isWallDecorPose(prev.pose)){
                  const next=nearestWallCandidate(r,wallDecorCandidates(roomDecorLayout(g,r).options,prev.decorId,prev.buy?undefined:prev.index),x,z);
                  return next?{...prev,pose:next}:prev;
                }
                return prev;
              })}
              onCancelDecorMove={()=>setDecorMoveDraft(null)}
              resizeDraft={activeResize}
              onBuildTarget={next=>{retarget(next);setBuildSize({w:next.w,h:next.h});}}
              onResizeTarget={target=>setResizeDraft(prev=>prev?{...prev,target}:prev)}
              onCancelResize={()=>setResizeDraft(null)}
              placementMode={placementMode}
              selectedCell={cell}
              buildPreviewType={cell?buildPreviewType:null}
              buildTarget={placement}
              buildSize={buildSize??undefined} showExample={showExample}
              guideSite={showGuide?null:guideSite}
              movingRoomId={movingRoomId}
              inspectorOpen={!showingRoutes&&Boolean(roomId || cell || selectedMember)}
              playing={running}
              speed={speed}
              onSelectSlot={(id,index)=>{
                if(movingRoomId||placement)return;
                const target=game.rooms.find(r=>r.id===id)?.slots[index];if(!target)return;
                setRouteLine(null);soundClick();setRoomId(id);setCell(null);setSlotSelection({roomId:id,index,fromScene:true,occupied:!!target.item});
              }}
              onSelectRoom={(id) => {
                if (movingRoomId) return;
                if(placement){const hit=game.rooms.find(r=>r.id===id);if(hit)retarget({c:hit.c,r:hit.r});return;}
                setRouteLine(null);setSlotSelection(null);setRoomId(id);
                setCell(null);
              }}
              onSelectTile={(hit) => {
                if (movingRoomId) return;
                if(placement){retarget(hit);return;}
                const tile = game.tiles[hit.r]?.[hit.c];
                if (tile?.ground === "garden") {
                  notify("Il cortile resta verde.","info");
                  return;
                }
                if (tile?.roomId) {
                  setRoomId(tile.roomId);
                  setCell(null);
                  return;
                }
                setRoomId(null);
                setStaffId(null);setCell(hit);
              }}
              onSelectParcel={(parcelId) => {
                if (movingRoomId) return;
                const parcel = campusParcels(game).find((item) => item.id === parcelId);
                if (!parcel) return;
                if(placement){retarget({c:parcel.c0,r:parcel.r0});return;}
                setRoomId(null);
                setStaffId(null);setCell({ c: parcel.c0, r: parcel.r0 });
              }}
              onMoveRoom={(idToMove, targetCell) => {
                const res = moveRoom(game, idToMove, targetCell.c, targetCell.r);
                if (typeof res === "string") {
                  notify(res,"warning");
                  return;
                }
                const target=res.rooms.find(r=>r.id===idToMove);
                if(!target)return;
                const {lost,gained}=connectionChanges(game,res);
                const detail=[
                  "Colonna "+(target.c+1)+" · Riga "+(target.r+1)+".",
                  lost.length?"Perdita di collegamento · "+lost.join(", ")+".":"",
                  gained.length?"Nuovi collegamenti · "+gained.join(", ")+".":"",
                  !lost.length&&!gained.length?(roomOnline(res,target)?"Collegamenti invariati.":"La stanza resta scollegata."):""
                ].filter(Boolean).join(" ");
                requestChoice({title:"Spostare "+roomDef(target.type).name+"?",action:"Sposta",icon:"campus",detail,free:true,amount:0,
                  commit:()=>{soundSuccess();apply(res);endRelocation(idToMove);notify("Stanza spostata.","success","construction");}});
              }}
              onCancelMove={()=>endRelocation(movingRoomId)}
              onClearSelection={()=>{setCell(null);setSlotSelection(null);setStaffId(null);setRoomId(null);}}
              onDemolishTile={(hit) => {
                const tile = game.tiles[hit.r]?.[hit.c];
                if (!tile) return;
                if (tile.corridor) {
                  removal(game,removeCorridor(game,hit.c,hit.r),"il corridoio",requestChoice,apply,()=>notify("Corridoio rimosso.","success"));
                  return;
                }
                if (tile.roomId) {
                  const r = game.rooms.find((item) => item.id === tile.roomId);
                  if (!r) return;
                  const blocked=roomRemovalBlock(game,r);
                  if(blocked){
                    const participant=game.staff.find(s=>s.roomId===r.id&&((r.type==="classroom"&&s.course)||(r.type==="wellness"&&s.recovery)));
                    if(participant){
                      requestChoice({icon:"staff",title:"Stanza occupata",detail:campusRoomName(game,r)+" · "+participant.name+". "+blocked,
                        amount:0,free:true,notice:"La stanza resta al suo posto",action:r.type==="classroom"?"Apri corso":"Apri seduta",commit:()=>visitRoom(r.id)});
                    }else notify(blocked,"warning");
                    return;
                  }
                  removal(game,removeRoom(game,r.id),campusRoomName(game,r),requestChoice,apply,()=>{
                    if(roomId===r.id)setRoomId(null);
                    notify(roomDef(r.type).name+" rimossa.","success");
                  });
                }
              }}
              onReturnToMenu={returnToMenu}
            />
          </div>
        {tab !== "map" && (
          <MapChoiceVisibility.Provider value={setMapChoicesOpen}>
          <AtelierWorkspace key={tab} id={tab} objective={separateWarning?null:objective} onBack={()=>setTab("map")}>
            {tab === "deals" ? <Deals openPriority={()=>setPlanning("campus")} key={boardVisit} entry={orderEntry} onFinance={()=>setTab("world")} onResolve={(job,id)=>{
              setReturnOrder({roomId:id,id:job.id,client:job.client});
              openFromWorkspace(id);
            }} game={game} apply={apply} onGlossary={openGlossary} onRoom={openFromWorkspace} /> : null}
            {tab === "research" ? <Research key={studyVisit} postpone={postponeStudy} returnStudy={returnStudy} market={id=>{setMarketTarget(id);setTab("world");}} onInspectOrder={id=>{setOrderEntry({kind:"job",id});setTab("deals");}} seenOutcome={seenOutcome} markSeen={setSeenOutcome} trip={studyTrip} visit={trip=>{setStudyTrip(trip);setTab("tech")}} game={game} apply={apply} outcomes={outcomes} indication={indication} setIndication={setIndication} onRoom={id=>{setStaffId(null);setMovingRoomId(null);setCell(null);setRoomId(id);setTab("map");}} /> : null}
            {tab === "tech" ? <TechTree onBuildSite={(site,roomType)=>{setPlaying(false);setStaffId(null);setMovingRoomId(null);setRoomId(null);setCell({...site,proposal:roomType});setTab("map");}} openPlan={()=>setPlanning("tech")} session={techSession} setSession={setTechSession} trip={studyTrip} resume={()=>setTab("research")} game={game} apply={apply} onGlossary={openGlossary} onRoom={openFromWorkspace} /> : null}
            {tab === "team" ? <Team entry={recruitEntry} squad={squad.current} key={staffRoomId??"team"} staffRoomId={staffRoomId} game={game} apply={apply} onStaff={inspectStaff} onBuildSite={site=>{setMovingRoomId(null);setRoomId(null);setCell(site);setTab("map");}} onRoom={openFromWorkspace} /> : null}
            {tab === "world" ? (
              <FinanceView
                productId={marketTarget}
                onStudy={id=>{setReturnStudy(id);setTab("research");}}
                onOffer={id=>{setOrderEntry({kind:"offer",id});setTab("deals");}}
                onInspectOrder={id=>{setOrderEntry({kind:"job",id});setTab("deals");}}
                onOrders={()=>setTab("deals")}
                onDeliveries={()=>{setOrderEntry({kind:"deliveries"});setTab("deals");}}
                game={game}
                apply={apply}
                reset={()=>startAnother()}
              />
            ) : null}
          </AtelierWorkspace>
          </MapChoiceVisibility.Provider>
        )}

        {game.pendingDecision && !game.distress?.bankrupt && (
          <DecisionModal
            recovery={recovery}
            game={game}
            key={game.pendingDecision.id}
            onDefer={()=>apply(deferUnavailableDecision(game))}
            decision={game.pendingDecision}
            deliveryWaiting={!!toast?.milestone}
            onSelect={(choiceId) => {
              if(gameRef.current!==game)return;
              const next=resolveDecision(game,choiceId);
              if(next===game)return;
              const receipt=next.log[0]!;
              apply(next);
              const tone=receipt.tone==="bad"?"warning":receipt.tone==="good"?"success":"info";
              feed.post({kind:"decision",week:receipt.week,message:receipt.text,tone,detail:receipt.decision?.detail,decision:receipt.decision});
              if(tone==="warning")soundWarning();
            }}
          />
        )}

        {showGuide && (
          <div className="guide-layer" onClick={e=>{if(e.target===e.currentTarget)setShowGuide(false);}}>
          <section data-testid="campus-guide" aria-label="Guida e risorse" className="aurelia-guide">
            <div className="aurelia-guide-head flex justify-between items-center">
              <CampusBadge name="campus"/><h2>Guida e risorse</h2>
              <AtelierCommand variant="deck" iconOnly aria-label={"Radio campus"+(feed.unread?", "+feed.unread+" da leggere":"")} data-testid="guide-news" data-unread={feed.unread>0} onClick={feed.show}><Radio size={21} aria-hidden="true"/></AtelierCommand>
              <AtelierCommand variant="deck" iconOnly aria-label="Audio e menù" onClick={()=>{guideAudio.current?.scrollIntoView({block:"start"});guideAudio.current?.querySelector("button")?.focus({preventScroll:true});}}><Settings size={20} aria-hidden="true"/></AtelierCommand>
              <AtelierCommand variant="deck" iconOnly glyph="close" aria-label="Chiudi guida" onClick={()=>{setShowGuide(false);setGlossaryTerm(null);}}/>
            </div>
            <FirstJourney game={game} hint={nextHint} mask={introMask} resume={advancing?speed:null} onAction={followHint} draft={draft}/>
            {game.cash<0&&campaignControl}
            <div className="aurelia-guide-resources" data-testid="guide-resources">
              <AtelierReadout label="Materiali base" value={`${game.api}/${capOf(game,"api")}`}><AtelierIcon name="reactor"/></AtelierReadout><AtelierReadout label="Solvente" value={`${game.solvent}/${capOf(game,"solvent")}`}><AtelierIcon name="research"/></AtelierReadout>
              <AtelierReadout label="Conoscenza" value={Math.floor(game.science)}><AtelierIcon name="tech"/></AtelierReadout><AtelierReadout label="Energia" value={`${power?.demand??0}/${power?.supply??0} kW`}><AtelierIcon name="utilities"/></AtelierReadout>
            </div>
            <div className="mission-log">
              <AtelierCommand data-testid="guide-visibility" className="mt-2 w-full" onClick={()=>{apply(setGuideHidden(game,!game.guideHidden));setShowGuide(false);}}>{game.guideHidden?"Mostra suggerimenti":"Gioca senza suggerimenti"}</AtelierCommand>
              <p className="mt-1 text-xs text-mist">Gli avvisi importanti restano visibili.</p>
            </div>
            {upgrades.length>0&&<section tabIndex={-1} ref={growthTarget} aria-label="Investi nella crescita" data-testid="first-improvements" className="news-invest">
              <h3 className="font-display text-lg">Investi nella crescita</h3>
              <p className="text-xs text-mist">Scegli un potenziamento per il prossimo ordine.</p>
              {upgrades.map(choice=><button key={choice.id} data-testid={`first-upgrade-${choice.id}`} type="button" disabled={!!choice.blocked} className="rounded-xl border border-line bg-paper p-3 text-left disabled:opacity-60 hover:border-teal" onClick={()=>{
                const next=buyIntroUpgrade(game,choice.id);apply(next);
                if(typeof next!=="string"){soundLevelUp();setShowGuide(false);setCell(null);setRoomId(choice.roomId);setTab("map");notify("Miglioramento installato: "+choice.title,"success","equipment");}
              }}>
                <span className="news-invest-title"><AtelierIcon name={choice.id==="speed"?"filter":"quality"}/><span>{choice.title}</span><b>{euro(choice.cost)}</b></span>
                <span className="mt-1 block text-sm text-mist">{choice.description}</span>
                {choice.blocked&&<span className="block text-xs text-amber">{choice.blocked}</span>}
              </button>)}
            </section>}
            <CampusGlossaryTrigger onOpen={() => openGlossary()} />
            {game.campusTicker&&<aside data-testid="campus-ticker" data-tone={game.campusTicker.tone} className="aurelia-campus-ticker"><small>Radio campus · Sett. {game.campusTicker.week}</small><p>{game.campusTicker.text}</p></aside>}
            <section ref={guideAudio} data-testid="audio-settings" className="aurelia-audio-settings">
              <h3>Audio del campus</h3>
              <div className="aurelia-audio-buttons">
                <AtelierCommand aria-pressed={!audio.muted} onClick={()=>changeAudio({...audio,muted:!audio.muted})}>
                  <Volume2 aria-hidden="true"/>Audio <span>{audio.muted?"disattivato":"attivo"}</span>
                </AtelierCommand>
                <AtelierCommand aria-pressed={audio.ambient} onClick={()=>changeAudio({...audio,ambient:!audio.ambient})}>
                  <Waves aria-hidden="true"/>Ambiente <span>{audio.ambient?"attivo":"disattivato"}</span>
                </AtelierCommand>
                <AtelierCommand aria-pressed={audio.music} onClick={()=>changeAudio({...audio,music:!audio.music})}>
                  <Music2 aria-hidden="true"/>Musica <span>{audio.music?"attiva":"disattivata"}</span>
                </AtelierCommand>
              </div>
              <label>
                Volume <strong>{Math.round(audio.volume*100)}%</strong>
                <input type="range" min="0" max="100" step="5" aria-label="Volume audio"
                  style={{"--volume":Math.round(audio.volume*100)+"%"} as CSSProperties}
                  value={Math.round(audio.volume*100)} onChange={e=>changeAudio({...audio,volume:Number(e.target.value)/100})}/>
              </label>
            </section>
            {unsaved&&<><p role="alert">Modifiche non salvate. Libera spazio prima di uscire.</p>
              <AtelierCommand data-testid="retry-save" className="mt-2 w-full" onClick={()=>persist(game)}>Riprova a salvare</AtelierCommand></>}
            <AtelierCommand data-testid="return-to-menu" className="mt-2 w-full" onClick={returnToMenu}>Torna al menù · Slot {currentSlot.slice(-1)} · S{game.week}</AtelierCommand>
          </section>
          </div>
        )}

        {glossaryNode}

        {toast&&!campaignPanel&&!unsaved&&!choice&&!directory
          &&(!draft||!["radio","delivery","star"].includes(toast.kind))
          &&(!separateWarning||toast.kind!=="radio")&&!feed.open&&!glossaryOpen&&!game.pendingDecision&&!game.distress?.bankrupt&&(!showGuide||toast.milestone)&&
          <CampusFeedback key={toast.id} event={toast} onNews={feed.show} onDismiss={()=>feed.dismiss(toast.id)} onGrowth={openGrowth}
            onOrders={game.offers.length?()=>{
              feed.dismiss(toast.id);setPlaying(false);setShowGuide(false);
              setRoomId(null);setCell(null);setStaffId(null);
              setOrderEntry({kind:"offers"});setBoardVisit(v=>v+1);setTab("deals");
            }:undefined}/>}

        {tab === "map" && cell ? (
          <BuildSheet
            key={`${cell.c}-${cell.r}-${cell.proposal??(cell.corridorPath?"path":"site")}`}
            currentGame={()=>gameRef.current}
            proposal={cell.proposal}
            corridorPath={cell.corridorPath}
            game={game}
            c={cell.c}
            r={cell.r}
            projecting={!!placement} onPreview={onBuildPreview} furnished={showExample} onFurnished={setShowExample}
            size={buildSize??undefined}
            onSize={setBuildSize}
            target={placement??cell}
            onTarget={retarget}
            suggestedRoom={!game.guideHidden&&nextHint.cell?.c===cell.c&&nextHint.cell?.r===cell.r?nextHint.suggestedRoom:undefined}
            apply={apply}
            onParcelSelect={id=>{const p=campusParcels(game).find(x=>x.id===id);if(p){setCell({c:p.c0,r:p.r0});}}}
            close={() => setCell(null)}
            built={(id,guided)=>{
              setSetupRoom(guided?id:null);
              setRoomReturnTab("ops");setStaffId(null);setSlotSelection(null);
              setCell(null);setRoomId(id);
            }}
            bought={() => {}}
          />
        ) : null}
        {tab==="map"&&selectedMember&&!room&&!cell?<Sheet key={"staff-"+selectedMember.id} title={selectedMember.name} subtitle={ROLE_LABEL[selectedMember.role]+" · "+TRAIT_LABEL[selectedMember.trait]} onClose={()=>setStaffId(null)} back><StaffInspector journey={journey} traceVisible={!!staffTrace} toggleTrace={()=>setJourneyId(staffTrace?null:selectedMember.id)} game={game} member={selectedMember} attireOverride={selectedAttire?.id===selectedMember.id?selectedAttire.attire:undefined} apply={apply} onRoom={id=>{setStaffId(null);setRoomId(id);setCell(null);}} onTeam={()=>{setStaffId(null);setTab("team");}}/></Sheet>:null}
        {tab === "map" && room && !showingRoutes ? (
          activeEquipmentMove ? (
            <EquipmentPlacementHud
              game={game}
              room={room}
              draft={activeEquipmentMove}
              onDraft={draft => setEquipmentMoveDraft(draft)}
              apply={apply}
            />
          ) : activeDecorMove ? (
            <DecorPlacementHud
              game={game}
              room={room}
              draft={activeDecorMove}
              onDraft={draft => setDecorMoveDraft(draft)}
              apply={apply}
            />
          ) : activeResize ? (
            <RoomResizeHud
              game={game}
              room={room}
              draft={activeResize}
              onDraft={draft => setResizeDraft(draft)}
              apply={apply}
            />
          ) : (
            <Sheet
              key={room.id+"-"+roomVisit}
              expanded={room.type==="verification"||(room.type==="devstudio"&&game.tech.includes("scenari-mercato"))||room.type==="automation"||returnOrder?.roomId===room.id||serviceEntry===room.id||roomReturnTab==="info"}
              title={campusRoomName(game,room)}
              subtitle={`${room.w}×${room.h} · Livello ${room.level} · ${roomOnline(game, room) ? "Collegata" : "Scollegata"}`}
              onClose={() => setRoomId(null)}
              back
            >
              {returnOrder?.roomId===room.id&&<button type="button" className="journey-action" data-testid="return-order" onClick={()=>{
                setOrderEntry({kind:"job",id:returnOrder.id});setRoomId(null);setTab("deals");
              }}><CampusBadge name="contracts"/>Torna a {returnOrder.client} ‹</button>}
              <RoomPanel
                brief={settingUp}
                currentGame={()=>gameRef.current}
                game={game}
                id={room.id}
                onRecruitment={returnToRecruitment}
                openService={serviceEntry===room.id}
                initialStock={serviceEntry===room.id?stockEntry:undefined}
                initialTab={roomReturnTab ?? undefined}
                onGlossary={openGlossary}
                onShowRoutes={hasLineRoutes(game,room)?origin=>{
                  routeOrigin.current=origin;
                  setSlotSelection(null);setEquipmentPreview(null);setRouteLine(room.id);
                }:undefined}
                onStaff={inspectStaff}
                onDiagnosticNavigate={action=>{setSlotSelection(null);setEquipmentPreview(null);setStaffId(null);setCell(null);if(action.kind==="room"){setRoomReturnTab(null);setStockEntry(action.stock);setServiceEntry(action.roomId);setRoomId(action.roomId);setTab("map");}else{const target=action.tab==="team"&&room.type!=="hq"?room.id:null;setStaffRoomId(target);setRoomId(target);setTab(action.tab);}}}
                pick={activeSlot}
                onEquipmentPreview={setEquipmentPreview}
                equipmentMoveDraft={activeEquipmentMove}
                onEquipmentMoveDraft={(draft)=>{if(draft){setPlaying(false);setResizeDraft(null);setDecorMoveDraft(null);setRoomReturnTab("ops");}setEquipmentMoveDraft(draft);}}
                decorMoveDraft={activeDecorMove}
                onDecorMoveDraft={(draft)=>{if(draft){setPlaying(false);setResizeDraft(null);setEquipmentMoveDraft(null);setEquipmentPreview(null);setRoomReturnTab("decor");}setDecorMoveDraft(draft);}}
                onResizeDraft={draft=>{if(draft){setPlaying(false);setEquipmentMoveDraft(null);setDecorMoveDraft(null);setEquipmentPreview(null);setSlotSelection(null);setRoomReturnTab("layout");}setResizeDraft(draft);}}
                onPick={index=>setSlotSelection(index===null?null:{roomId:room.id,index,fromScene:false,occupied:!!room.slots[index]?.item})}
                sceneFocus={activeSlot!==null&&slotSelection?.fromScene?slotSelection:null}
                apply={apply}
                close={() => setRoomId(null)}
                onStartMove={(targetId) => {
                  setPlaying(false);setSlotSelection(null);setMovingRoomId(targetId);
                  setRoomId(null);
                }}
                onPlanConnection={path=>{
                  const first=path[0];
                  if(!first)return;
                  setSlotSelection(null);setEquipmentPreview(null);
                  setRoomId(null);
                  setCell({c:first.c,r:first.r,corridorPath:path});
                }}
              />
            </Sheet>
          )
        ) : tab === "map" && movingRoom ? (
          <RoomMoveHud room={movingRoom} onCancel={() => endRelocation(movingRoom.id)} />
        ) : null}
      </main>

      <nav aria-label="Gestione campus" data-testid="campus-command-dock" className="aurelia-dock dock safe-bot z-20">
        <Nav icon={<CampusBadge name="campus" />} label="Campus" group="campus" on={tab === "map"} click={() => setTab("map")} />
        <Nav icon={<CampusBadge name="contracts" />} label="Contratti" group="operations" attention="Offerte di contratto disponibili" on={tab === "deals"} click={() => setTab("deals")} dot={game.stats.batches>0&&game.offers.length>0} />
        <Nav icon={<CampusBadge name="research" />} label="Ricerca" group="science" attention="Progetti di ricerca in attesa" on={tab === "research"} click={() => setTab("research")} dot={game.pipeline.some((item) => item.waiting)} />
        <Nav icon={<CampusBadge name="tech" />} label="Tecnologie" group="science" attention="Tecnologie sbloccabili" on={tab === "tech"} click={() => setTab("tech")} dot={TECH.some((tech) => !hasTech(game, tech.id) && !techGate(game, tech.id))} />
        <Nav icon={<CampusBadge name="staff" />} label="Staff" group="management" attention="Personale: situazioni da esaminare" on={tab === "team"} click={() => tab==="map"&&room?.type==="hr"?returnToRecruitment([]):setTab("team")} dot={peopleWaiting(game)} />
        <Nav
          icon={<CampusBadge name="finance" />}
          label="Bilancio"
          group="management"
          attention="Decisione finanziaria o prestito attivo"
          on={tab === "world"}
          click={() => setTab("world")}
          dot={Boolean(game.pendingDecision || (game.finance && game.finance.loan > 0))}
        />
      </nav>
      </ClientDirectory.Provider>
      </CampusConfirmation.Provider>
      </GlossaryContext.Provider>
    </div>
  );
}

function Nav({ icon, label, group, attention, on, click, dot }: { icon: ReactNode; label: string; group: "campus" | "operations" | "science" | "management"; attention?: string; on: boolean; click: () => void; dot?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => {
        soundClick();
        click();
      }}
      aria-label={label}
      aria-description={dot ? attention : undefined}
      aria-current={on?"page":undefined}
      data-atelier="navigation"
      data-dock-group={group}
      data-attention={Boolean(dot)}
      className="atelier-nav-icon mx-0.5 my-1 flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-semibold cursor-pointer"
    >
      <span className="atelier-dock-emblem" aria-hidden="true">
        {icon}
        {dot ? <span className="aurelia-nav-dot atelier-dock-lamp" /> : null}
      </span>
      <span className="atelier-dock-label">{label}</span>
    </button>
  );
}
function Sheet({
  projecting=false,
  expanded=false,
  title,
  onClose,
  children,
  back,
  subtitle,
}: {
  projecting?:boolean;
  expanded?:boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  back?: boolean;
  subtitle?: string;
}) {
  const [size, setSize] = useState<"collapsed" | "half" | "tall">(expanded?"tall":"half");
  const drag = useRef<{id:number;x:number;y:number} | null>(null);
  const dragged = useRef(false);
  const collapsed = size === "collapsed";
  useLayoutEffect(()=>{if(expanded)setSize("tall");},[expanded]);
  const onGripDown = (e: React.PointerEvent<HTMLElement>) => {
    if(!e.isPrimary || e.button!==0 || drag.current || !window.matchMedia("(max-width:767px) and (orientation:portrait)").matches)return;
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
    dragged.current=false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  // Resolve once on release. Long drags must never skip the middle position.
  const onGripEnd = (e: React.PointerEvent<HTMLElement>) => {
    const start=drag.current;
    if(!start||start.id!==e.pointerId)return;
    drag.current=null;
    const dy=e.clientY-start.y, dx=e.clientX-start.x;
    dragged.current=Math.hypot(dx,dy)>9;
    if(Math.abs(dy)<26 || Math.abs(dy)<Math.abs(dx)*1.25)return;
    setSize(cur=>dy<0?(cur==="collapsed"?"half":"tall"):(cur==="tall"?"half":"collapsed"));
  };
  const gripEvents={
    onPointerDown:onGripDown,onPointerUp:onGripEnd,
    onPointerCancel:()=>{drag.current=null;dragged.current=false;},
    onLostPointerCapture:()=>{drag.current=null;},
  };
  const onGripClick = (event:React.MouseEvent) => {
    if (event.detail && dragged.current) { dragged.current = false; return; }
    setSize((cur) => (cur === "tall" ? "half" : cur === "collapsed" ? "half" : "tall"));
  };

  return (
    <section
      data-testid="campus-inspector"
      data-collapsed={collapsed ? "true" : "false"}
      data-sheet-size={projecting?"map":size}
      className={projecting?"build-dock":`sheet absolute z-30 transition-all duration-300 ease-out flex flex-col ${
        collapsed
          ? "inset-x-0 bottom-0 md:inset-x-auto md:right-4 md:bottom-20 md:top-auto md:w-[410px] rounded-t-3xl md:rounded-3xl shadow-xl"
          : "inset-x-0 bottom-0 max-h-[48vh] md:max-h-[calc(100%-8.5rem)] md:inset-x-auto md:right-4 md:top-14 md:bottom-20 md:w-[410px] rounded-t-3xl md:rounded-3xl shadow-2xl"
      }`}
    >
      {/* The title and handle share a single vertical gesture. */}
      <button
        type="button"
        data-testid="sheet-resize-handle"
        aria-label="Ridimensiona scheda"
        aria-expanded={size === "tall"}
        {...gripEvents}
        onClick={onGripClick}
        className="aurelia-sheet-grip-bar md:hidden shrink-0"
      >
        <span className="aurelia-sheet-grip" aria-hidden="true" />
        <span className="aurelia-sheet-grip-label">{size === "tall" ? "Riduci ▾" : "Espandi ▴"}</span>
      </button>

      {/* Header */}
      <div className="aurelia-sheet-header flex items-center justify-between gap-2 px-4 py-2.5 shrink-0">
        <div className="campus-sheet-title min-w-0 flex-1" {...gripEvents}>
          <h2 className="font-display text-xl sm:text-2xl truncate text-ink leading-tight">{title}</h2>
          {subtitle ? <p className="text-[11px] text-mist truncate mt-0.5">{subtitle}</p> : null}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <AtelierCommand variant="deck" iconOnly aria-label={collapsed ? "Espandi scheda" : "Riduci scheda"} aria-expanded={!collapsed} title={collapsed ? "Espandi" : "Riduci a barra"} onClick={() => setSize((v) => (v === "collapsed" ? "half" : "collapsed"))}>
            {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </AtelierCommand>
          <AtelierCommand variant="deck" iconOnly glyph="close" aria-label={back ? "Chiudi scheda" : "Chiudi"} title="Chiudi pannello" onClick={onClose} />
        </div>
      </div>

      {/* Scrollable Body */}
      <div hidden={collapsed&&!projecting} className={projecting?"build-dock-inner":"aurelia-sheet-body flex-1 overflow-y-auto px-4 py-3 min-h-0 space-y-3"}>
        {children}
      </div>
    </section>
  );
}

function scienceHint(game: Game) {
  const rate = scienceRate(game);
  const pace = rate.toFixed(1).replace(".", ",");
  if (rate > 0) return `La prossima settimana puoi ottenere circa ${pace} punti conoscenza.`;
  const arrival = game.rooms.filter(r => r.type === "discovery").map(r => researchArrival(game, r)).find(Boolean);
  if (arrival) return arrival.detail;
  if (researchPlan(game).labs.length) return "I laboratori sono impegnati. Per accumulare conoscenza scegli la priorità Tecnologie.";
  return "Assegna uno scienziato al Banco chimico. Con la priorità Tecnologie, i laboratori liberi producono conoscenza.";
}

// A quick tap after a drag or pinch can end without a compatibility click
// in mobile Chromium. Only bind these non-purchasing navigation controls.
// Purchases, mouse, keyboard and assistive activation keep native clicks.
function bindNavigationTap(button: HTMLButtonElement | null) {
  if (!button) return;
  let start: Touch | undefined;
  const cancel = () => { start = undefined; };
  const begin = (e: TouchEvent) => {
    start = e.touches.length === 1 ? e.touches[0] : undefined;
  };
  const moved = (point: Touch) =>
    !start || point.identifier !== start.identifier ||
    Math.hypot(point.clientX - start.clientX, point.clientY - start.clientY) > 9;
  const move = (e: TouchEvent) => {
    if (e.touches.length !== 1 || moved(e.touches[0])) cancel();
  };
  const end = (e: TouchEvent) => {
    const point = e.changedTouches[0];
    const tap = start && !e.touches.length && !moved(point);
    cancel();
    if (!tap || button.disabled || !e.cancelable || e.defaultPrevented ||
        !button.contains(document.elementFromPoint(point.clientX, point.clientY))) return;
    e.preventDefault();
    button.click();
  };
  const controller = new AbortController();
  const { signal } = controller;
  button.addEventListener("touchstart", begin, { passive: true, signal });
  button.addEventListener("touchmove", move, { passive: true, signal });
  button.addEventListener("touchcancel", cancel, { passive: true, signal });
  button.addEventListener("touchend", end, { passive: false, signal });
  return () => controller.abort();
}

function BuildSheet({ currentGame,proposal,corridorPath,projecting,game, c, r, apply, close, built, bought, suggestedRoom,onPreview,furnished,onFurnished,target,onTarget,size,onSize,onParcelSelect }: { currentGame:()=>Game|null; proposal?:"pilot"|"qc"|"automation"|"verification"; corridorPath?:Cell[]; projecting:boolean;game: Game; c: number; r: number; suggestedRoom?: RoomType; onPreview:(type:RoomType|null)=>void; furnished:boolean; onFurnished:(value:boolean)=>void; size?:RoomSize; onSize:(size:RoomSize|null)=>void; onParcelSelect:(id:ParcelId)=>void; target:{c:number;r:number};onTarget:(cell:{c:number;r:number})=>void; apply: (g: Game | string) => void; close: () => void; built:(id:string,guided:boolean)=>void; bought: () => void }) {
  const confirm=useCampusConfirm();
  const parcel = parcelAt(c, r,game);
  const tile = game.tiles[r]![c]!;
  const [want, setWant] = useState<"path" | "room" | "suggestion" | null>(corridorPath?.length || tile?.corridor ? "path" : proposal?"suggestion":null);
  if (!parcel) return null;
  const space=parcelSpace(game,parcel.id);
  if (!game.owned.includes(parcel.id)) {
    return (
      <Sheet expanded title={parcel.name} subtitle="Terreni del campus" onClose={close}>
        <ParcelDossier game={game} id={parcel.id} onSelect={onParcelSelect} onBuy={()=>{
          const quote=previewParcel(game,parcel.id);
          if(!quote)return;
          confirm({title:"Comprare "+parcel.name+"?",icon:"campus",purchase:true,action:"Acquista",
            detail:quote.space.free+" caselle edificabili."+(quote.reward?" Premi +"+quote.reward.toLocaleString("it-IT")+" €":""),
            amount:-quote.cost,balance:quote.balance,commit:()=>{
              const result=buyParcel(game,parcel.id);
              if(typeof result==="string"){apply(result);return;}
              if(result===game)return;
              soundCash();bought();apply(result);close();
            }});
        }}/>
      </Sheet>
    );
  }
  if(want==="path")return <Sheet key="path" expanded title="Corridoi" subtitle={parcel.name+" · Pianta del campus"} onClose={close}>
    <CorridorPlanner game={game} start={{c,r}} initialStroke={corridorPath} apply={apply} close={close} back={tile.corridor||corridorPath?.length?undefined:()=>setWant(null)}
      remove={at=>removal(game,removeCorridor(game,at.c,at.r),"il corridoio",confirm,apply,close)}/>
  </Sheet>;
  const options = ROOMS.filter((def) => def.type !== "hq" && roomAllowedOnLand(game,def,parcel.id)).map(def=>({def,block:roomBuildGate(game,def.type)}));
  const suggested=options.find(o=>o.def.type===suggestedRoom&&!o.block)?.def;
  const available=options.filter(o=>!o.block).length;
  const ordered=[...options].sort((a,b)=>Number(b.def.type===suggestedRoom)-Number(a.def.type===suggestedRoom)||Number(!!a.block)-Number(!!b.block));
  return (
    <Sheet
      projecting={projecting}
      title={tile.corridor ? "Corridoio" : "Costruisci"}
      subtitle={`Lotto ${parcelAt(target.c,target.r,game)?.name??parcel.name} · Casella (${target.c}, ${target.r})`}
      onClose={close}
    >
      <div className="campus-site">
        <div className="campus-space"><span data-testid="parcel-space">{space.free}/{space.total} caselle libere</span><strong>{euro(game.cash)}</strong></div>
        {suggested&&!want&&!tile.corridor&&(
          <button ref={bindNavigationTap} type="button" className="campus-suggestion" data-testid="preview-suggestion"
            onClick={()=>{soundClick();setWant("suggestion");}}>
            <span aria-hidden="true"><RoomThumbnail def={suggested}/></span>
            <span><small>Obiettivo · Anteprima</small><strong>{suggested.name}</strong></span>
            <AtelierIcon name="arrow"/>
          </button>
        )}
        <div className="campus-choices">
          <button type="button" data-testid="build-corridor" onClick={()=>{soundClick();setWant("path");}}>
            <svg viewBox="0 0 40 40" aria-hidden="true" stroke="#154961" strokeWidth="2" strokeLinejoin="round">
              <path fill="#54c5c6" d="M2 25 14 18V10L26 4 38 11V17L27 23V29L14 36 2 30Z"/>
              <path fill="#eafff6" d="M2 25 14 18V10L26 4 38 11 26 18V24L14 31Z"/>
              <path stroke="#e59936" strokeWidth="3" strokeDasharray="4 2" fill="none" d="M10 26 20 21V14L29 10"/>
            </svg>
            <span><strong>Corridoio</strong><small>Collega i reparti</small></span>
          </button>
          <button type="button" aria-pressed={want==="room"||want==="suggestion"} onClick={()=>{soundClick();setWant(want==="room"?null:"room");}}>
            <CampusBadge name="campus"/>
            <span><strong>Stanza</strong><small>Apri il catalogo</small></span>
          </button>
        </div>
      </div>

      {(want === "room"||want==="suggestion") ? (
        tile.corridor ? (
          <p className="mt-3 text-xs text-amber font-medium">Qui c'è un corridoio. Toglilo prima di piazzare una stanza.</p>
        ) : (
          <div className="room-shelf">
            <div className="aurelia-catalog-header" data-testid="room-catalog-summary"><strong>Stanze</strong><small>{available}/{options.length} disponibili</small></div>
            <AtelierBuildCatalog key={want} game={game} onSite={()=>setWant(null)} onExit={close} initialRoom={want==="suggestion"?proposal??suggested?.type:undefined} entries={ordered} suggested={suggestedRoom} onPreview={onPreview} furnished={furnished} onFurnished={onFurnished} target={target} origin={{c,r}} onTarget={onTarget} onSize={onSize} getQuote={type=>roomBuildQuote(game,type,target.c,target.r,size)} onBuild={(type,equipped)=>{
              if(currentGame()!==game)return;
              const result=equipped
                ? buildFirstRoomWithGear(game,roomBuildQuote(game,type,target.c,target.r,size))
                : placeRoom(game,type,target.c,target.r,size);
              apply(result);
              if(typeof result!=="string"){
                const created=result.rooms.find(r=>!game.rooms.some(old=>r.id===old.id));
                if(created)built(created.id,want==="suggestion"&&type===proposal&&type!=="automation"&&type!=="verification");
                else close();
              }
            }}/>
          </div>
        )
      ) : null}
    </Sheet>
  );
}

/** Contextual information uses local engine values or explicitly labelled campus totals. */
function RoomServiceContext({game,room,apply}:{apply:(next:Game|string)=>void;game:Game;room:Game["rooms"][number]}){
 const active=(gear:string)=>room.slots.some((s,i)=>s.item?.defId===gear&&gearOperational(game,room.id,i));
 const fmt=(n:number)=>n.toLocaleString("it-IT",{maximumFractionDigits:2});
 const metrics=(rows:{label:string;value:string|number;note?:string}[])=><div className="aurelia-service-metrics">{rows.map(m=><div key={m.label}><span>{m.label}</span><strong>{m.value}</strong>{m.note&&<small>{m.note}</small>}</div>)}</div>;
 const asset=(id:string)=>({label:gearDef(id).name,value:active(id)?"Operativo":room.slots.some(s=>s.item?.defId===id)?"Non operativo":"Non installato"});
 const service=(title:string,body:ReactNode,testId="room-context")=><section data-testid={testId} data-room-context={room.type} className="aurelia-service-context"><h3>{title}</h3>{body}</section>;
 const stages=(which:Game["pipeline"][number]["stage"][])=>game.pipeline.filter(p=>which.includes(p.stage));
 const programs=(which:Game["pipeline"][number]["stage"][])=>{const list=stages(which);return <><p className="text-xs text-mist">Programmi del campus in queste fasi · non assegnati individualmente alla stanza.</p>{list.length?list.map(p=><div key={p.id} className="aurelia-service-line"><strong>{p.code}</strong><span>{STAGE_LABEL[p.stage]}{p.waiting?" · Decisione in attesa":""}</span></div>):<p className="text-sm text-mist">Nessun programma in questa fase.</p>}</>;};
 switch(room.type){
 case "pilot":case "plant":case "sterile":{
  const job=game.jobs.find(j=>j.status==="active"&&j.roomId===room.id);
  const phase=job?({reazione:"Reazione",filtro:"Filtrazione",rilascio:"Controllo finale"} as const)[job.step]:null;
  const route=qcTransferPreview(game,room,job);
  const spent=game.productionReport?.week===game.week?game.productionReport.qcTravelByLine?.[room.id]:undefined;
  const transfer=game.layoutVersion===2&&<div data-testid="qc-transfer" className="grid gap-1 text-sm">
    <strong>Verso il controllo qualità</strong>
    {!route?<p>Collega un laboratorio con strumento e analista.</p>:<>
      <p>Laboratorio più vicino · {route.steps} passi</p>
      {!route.enabled?<p>Questo ordine conserva i tempi originali.</p>:route.weeks>0?
        <p>Trasferimento per lotto · {fmt(route.weeks*100)}% di una settimana. Avvicina le porte o accorcia il corridoio.</p>:
        <p>Percorso breve, nessun tempo extra.</p>}
      {route.enabled&&<small>Se il laboratorio è occupato, il percorso può cambiare.</small>}
    </>}
    {spent!==undefined&&<p>Tempo di linea usato per i trasferimenti questa settimana · {fmt(spent*100)}%</p>}
  </div>;
  const saved=game.productionReport?.week===game.week?game.productionReport.changeoverSavings?.[room.id]:0;
  const cart=room.slots.some(s=>s.item?.defId==="carrello-modulare");
  const reduction=cartReduction(game,room);
  const changeover=(cart||!!saved)&&<div data-testid="cart-changeover" className="grid gap-1 text-sm">
    <strong>Carrello modulare · cambio commessa</strong>
    {cart&&<p>{!reduction?"Non operativo. Verifica corrente, accesso e operatore.":room.changeoverReady?
      (job?"Avvio in corso":"Prossimo avvio")+" · −"+Math.round(reduction*100)+"% sul tempo del primo avvio.":"Disponibile dopo la consegna dell’ultimo lotto della commessa."}</p>}
    {!!saved&&<p>Tempo di linea risparmiato questa settimana · {(saved*100).toLocaleString("it-IT",{maximumFractionDigits:2})}% di una settimana</p>}
  </div>;
  return service("Produzione e commesse",<>{changeover}{transfer}{job?<><div className="aurelia-service-line"><strong>{job.client} · {job.title}</strong><span>{phase} · {job.done}/{job.batches} lotti consegnati</span></div>{metrics([{label:"Lotto in corso",value:Math.round(lotProgress(job)*100)+"%"},{label:"Scadenza",value:"Sett. "+job.due}])}<span className="aurelia-room-meter" aria-hidden="true"><i style={{width:100*lotProgress(job)+"%"}}/></span></>:<p className="text-sm text-mist">Nessun ordine attivo su questa linea.</p>}{metrics([asset(room.type==="pilot"?"reattore":room.type==="plant"?"reattore-gmp":"bioreattore"),asset(room.type==="pilot"?"filtro-pilota":room.type==="plant"?"filtro":"isolatore")])}</>);
 }
 case "qc":{
  const rack=qcRack(room),prep=rack?.prep;
  const waiting=prep&&game.jobs.find(j=>lotId(j)===prep.lotId);
  const recovered=game.productionReport?.week===game.week?game.productionReport.rackSavings?.[room.id]:0;
  const ready=qcRoomCapacity(game,room)>0;
  const sorter=sorterStatus(game,room);
  const chosen=sorter?.item.priority?.jobId;
  return service("Capacità di controllo",<>
    {sorter&&<div data-testid="qc-sorter" className="campus-course ops-module">
      <ServiceTitle symbol="check" title="Priorità nei controlli" status={chosen?"Manuale":"Scadenza"}/>
      {!sorter.active?<p>Verifica alimentazione, strumento e analista.</p>:!sorter.jobs.length?<p>Nessuna commessa diretta a questo laboratorio.</p>:
       <p>{hasMastery(game,"campioni")?"La precedenza segue tutta la commessa.":"La precedenza vale per un lotto."} Le altre commesse potrebbero attendere.</p>}
      {sorter.jobs.map(j=><button type="button" className="course-back" key={j.id}
        data-testid={"qc-first-"+j.id} aria-pressed={chosen===j.id} onClick={()=>apply(setQcPriority(game,room.id,j.id))}>
        <strong>{chosen===j.id?"✓ Prima · ":""}{j.client} · Lotto {j.done+j.scrap+1}</strong>
        <span className="block">{j.title} · Scade sett. {j.due} · {j.step==="rilascio"?"In rilascio":"In produzione"}</span>
      </button>)}
      {chosen&&!sorter.jobs.some(j=>j.id===chosen)&&<p>La priorità riprende quando l’ordine torna in questo laboratorio.</p>}
      {chosen?<button type="button" data-testid="qc-reset-order" className="course-enrol" onClick={()=>apply(setQcPriority(game,room.id,null))}>Ripristina ordine di scadenza</button>:<small>Ordine di scadenza attivo</small>}
    </div>}
    {rack&&<div data-testid="qc-rack" className="campus-course ops-module">
      <ServiceTitle symbol="rapid" title="Portacampioni" status={ready?prep?"1/1":"0/1":"Fermo"}/>
      {!ready?<p>Collega il laboratorio, attiva uno strumento e assegna un analista.</p>:prep?
        <p>{waiting?waiting.client+" · Lotto "+(waiting.done+1):"Campione pronto"}. Se il QC lo controlla qui la prossima settimana, la linea recupera fino al {fmt(100*prep.weeks)}% della settimana.</p>:
        <p>Se i laboratori sono occupati, qui può aspettare un lotto.</p>}
      {!!recovered&&<p>Tempo di linea recuperato · {fmt(100*recovered)}% di una settimana.</p>}
    </div>}{(()=>{const qcB=qcServiceBudget(game,room);const roomNote=qcB.capacity!==qcB.universalCapacity?"Standard · specialistici "+fmt(qcB.universalCapacity):"lotti equivalenti / sett.";return metrics([{label:"Questa stanza",value:fmt(qcB.capacity),note:roomNote},{label:"Campus",value:fmt(qcCapacity(game)),note:"lotti equivalenti / sett."},{label:"Coda campus",value:game.jobs.filter(j=>j.status==="active"&&j.step==="rilascio").length,note:"lotti in rilascio"}]);})()}<p className="text-xs text-mist">Conta il limite più basso tra strumenti e analisti.</p></>,"qc-service");}
 case "discovery":{const arrival=researchArrival(game,room);if(arrival)return service(arrival.title,<p>{arrival.detail}</p>,"research-room-service");const lab=researchPlan(game).labs.find(l=>l.roomId===room.id),p=game.pipeline.find(p=>p.id===lab?.projectId);const idea=ideaBoard(room)?.idea;return service("Attività di ricerca",<>{idea&&<p className="text-sm"><strong>Lavagna · {idea.indication}</strong> · {idea.credit?"Pronta in Ricerca → Nuovo progetto":lab?"Ideazione in corso":"In attesa del laboratorio"}</p>}{lab?.ideating?<p>Un turno dedicato alla proposta.</p>:lab?<>{metrics([{label:p?"Progetto":"Conoscenza",value:p?p.code:fmt(lab.science),note:p?"programma in corso":"punti / sett."},...(p?[{label:"Lavoro di ricerca",value:fmt(lab.projectWork),note:"unità / sett."}]:[])])}</>:<p className="text-sm text-mist">Prepara il banco e assegna uno scienziato.</p>}</>,"research-room-service");}
 case "warehouse":case "cold":return service(room.type==="cold"?"Catena del freddo":"Scorte e logistica",<><p className="text-xs text-mist">Scorte complessive del campus</p>{metrics((room.type==="cold"?["vials"] as const:["api","solvent","eccipient"] as const).map(key=>({label:MAT_LABEL[key],value:game[key]+"/"+capOf(game,key),note:game[key]>capOf(game,key)?"Oltre capacità · riordino limitato":"Disponibili / capacità"})))}{metrics(room.type==="cold"?[asset("freezer"),asset("allarme")]:[asset("transpallet"),asset("accettazione")])}</>);
 case "power":{const power=powerReport(game);return service("Energia del campus",<>{metrics([{label:"Disponibile",value:power.supply+" kW"},{label:"Richiesta",value:power.demand+" kW"},{label:"Carichi spenti",value:power.off.length},...(power.reserveUsed?[{label:"Da riserva",value:power.reserveUsed+" kW"}]:[])])}{metrics([asset("trasformatore"),asset("generatore"),...(room.slots.some(s=>s.item?.defId==="accumulatore")?[asset("accumulatore")]:[])])}</>);}
 case "verification":{
  const state=verificationStatus(game);
  return service("Sala verifiche",<>{metrics([asset("stazione-specialistica"),...(state.desk?[asset("banco-esiti")]:[])])}<p>{state.block??"Pronta per i controlli specialistici."}</p></>);
 }
 case "automation":{
  const state=automationStatus(game);
  return service("Centro di automazione",<>{metrics([asset("console-automatica"),asset("ripetitore-linea"),...(state.bank?[asset("banco-supervisione")]:[])])}<p>{state.status}</p></>);
 }
 case "energycenter":{
  const network=networkStatus(game);
  return service("Gestione della riserva",<>
    {metrics([asset("console-rete"),asset("ripartitore")])}
    <p>{network.status}</p>
    <p className="text-sm text-mist">Il Quadro consumi in Centralina decide la precedenza. Se il Centro si ferma, torna la protezione locale.</p>
  </>);
 }
 case "workshop":{
  const plan=workshopPlan(game,room);
  return service("Interventi",<>
    {metrics([asset("banco-riparazioni"),...(hasTech(game,"interventi-coordinati")?[asset("terminale-manutenzioni")]:[])])}
    <p>{plan.status}</p>
    {plan.trip&&<p className="text-sm text-mist">Viaggio · {plan.trip.path.length} passi · Ricambi · {euro(plan.cost)}</p>}
  </>);
 }
 case "meeting":return service("Sala incontri",<>{metrics([asset("tavolo-negoziale"),asset("terminale-accordi")])}<p className="text-sm text-mist">{roomDef(room.type).blurb}</p></>);
 case "proto":return service("Laboratorio di prototipazione",<>{metrics([asset("banco-prototipi"),asset("comparatore")])}<p className="text-sm text-mist">{roomDef(room.type).blurb}</p></>);
 case "devstudio":return service("Studio sviluppo prodotti",<>{metrics([asset("banco-prove"),asset("simulatore-mercato"),asset("armadio-campioni")])}<p className="text-sm text-mist">{roomDef(room.type).blurb}</p></>);
 case "water":return service("Acqua di processo",metrics([asset("pw"),asset("wfi")]));
 case "gown":return service("Accessi e vestizione",metrics([asset("armadietti"),asset("badge")]));
 case "quarantine":return service("Controllo dei materiali",metrics([asset("gabbia"),asset("registro")]));
 case "shipping":{const totalStock=game.products.reduce((s,p)=>s+(p.stock??0),0),lowCount=game.products.filter(p=>productSupplyOverview(game,p.id).lowStock).length;return service("Spedizione dei prodotti",<>{metrics([{label:"Prodotti lanciati nel campus",value:game.products.length},{label:"Scorte proprie disponibili",value:`${totalStock} u`},{label:"Prodotti con scorte basse",value:lowCount}])}<p className="text-sm text-mist">{roomDef(room.type).blurb}</p></>);}
 case "pack":return service("Confezionamento",metrics([asset("blister"),asset("astuccio"),asset("serial")]));
 case "stability":return service("Stabilità e conservazione",<>{metrics([asset("climatica"),asset("archivio-stab")])}<p className="text-sm text-mist">{roomDef(room.type).blurb}</p></>);
 case "preclinical":return service("Sviluppo preclinico",programs(["preclinical"]));
 case "phase1":return service("Studi clinici · fase I",programs(["phase1"]));
 case "phase23":return service("Studi clinici · fasi II e III",programs(["phase2","phase3"]));
 case "regulatory":return service("Brevetti e autorizzazioni",programs(["patent","dossier","review"]));
 case "hq":return service("Direzione e contratti",metrics([{label:"Personale campus",value:game.staff.length+"/"+headroom(game)},{label:"Offerte disponibili",value:game.offers.length},{label:"Stipendi campus",value:euro(payroll(game)),note:"/ settimana"}]));
 case "lounge":case "canteen":return service("Benessere del personale",<>{metrics([asset(room.type==="canteen"?"bancone-mensa":"caffe"),{label:"Posti attivi nella stanza",value:loungeSeats(game).filter(s=>s.roomId===room.id).length}])}<p className="text-sm text-mist">Le pause sono pianificate automaticamente quando il personale dispone di tempo libero.</p></>);
 }
}

function RoomPerformance({game,room}:{game:Game;room:Game["rooms"][number]}){
 const m=roomMetrics(game,room),fmt=(v:number|null)=>v===null?"—":v.toLocaleString("it-IT",{maximumFractionDigits:2});
 const metrics=(rows:{label:string;value:string|number;note?:string}[])=><div className="aurelia-service-metrics">{rows.map(r=><div key={r.label}><span>{r.label}</span><strong>{r.value}</strong>{r.note&&<small>{r.note}</small>}</div>)}</div>;
 const observed=m.week!==null?"Ultima settimana simulata · "+m.week:"Nessuna settimana registrata";
 return <section data-testid="room-performance" className="aurelia-service-context aurelia-performance">
  <h3>Capacità e rendimento</h3>
  {m.nominal&&<><p className="aurelia-performance-period">Capacità nominale attuale</p>{metrics([{label:"Linea produttiva",value:fmt(m.nominal.upstream),note:"lotti a settimana prima dei controlli"},{label:"Reazione",value:fmt(m.nominal.reaction),note:"fasi / sett."},{label:"Filtrazione",value:fmt(m.nominal.filtration),note:"fasi / sett."}])}<p className="text-xs text-mist">Settimana a pieno servizio, senza attese, pause, scarti o apprendimento.</p><p className="aurelia-performance-period">{observed}</p>{metrics([{label:"Reazione svolta",value:fmt(m.phases?.reaction??null),note:"fasi equivalenti"},{label:"Filtrazione svolta",value:fmt(m.phases?.filtration??null),note:"fasi equivalenti"},{label:"Lotti consegnati",value:fmt(m.deliveries)}])}{metrics([{label:"Ricavi da consegne",value:m.billed===null?"—":euro(m.billed),note:"fatturato o incassato, non utile"}])}</>}
  {m.transfer?.active&&<div data-testid="room-transfer-performance" className="grid gap-1 rounded-xl border border-line p-3"><strong className="text-sm">Flusso reattore → filtro</strong>{metrics([{label:"Percorso interno",value:m.transfer.distance===null?"Non rilevato":fmt(m.transfer.distance)+" u.",note:"distanza in unità di gioco"},{label:"Velocità di filtrazione",value:Math.round(m.transfer.factor*100)+"%",note:"rispetto al filtro con trasferimento breve"}])}<p className="text-xs text-mist">Avvicina le postazioni per ridurre il tempo di movimentazione. Nessun bonus per la sola superficie.</p></div>}
  {m.qc&&<><p className="aurelia-performance-period">Capacità nominale attuale · lotti equivalenti / sett.</p>{metrics([{label:"Strumenti",value:fmt(m.qc.equipment)},{label:"Analisti",value:fmt(m.qc.analysts)},{label:"Capacità combinata",value:fmt(m.qc.nominal)}])}<p className="aurelia-performance-period">{observed}</p>{metrics([{label:"Controlli svolti qui",value:fmt(m.qc.used),note:"lotti equivalenti"},{label:"Carico dei controlli",value:m.qc.campusUtilization===null?"—":Math.round(m.qc.campusUtilization*100)+"%",note:"capacità effettiva della settimana"}])}</>}
  {m.welfare&&<><p className="aurelia-performance-period">Disponibilità attuale e pause registrate</p>{metrics([{label:"Posti attivi oggi",value:m.welfare.seats},{label:"Visite ultima settimana",value:fmt(m.welfare.visits)},{label:"Sedute utilizzate",value:fmt(m.welfare.occupied),note:"ultima settimana"}])}</>}
  <p className="aurelia-performance-period">Costi fissi attuali / settimana</p>
  {metrics([{label:"Stanza e strumenti",value:euro(m.facility)},{label:"Personale assegnato",value:euro(m.payroll)},{label:"Totale diretto",value:euro(m.fixed)}])}
  <p className="text-xs text-mist">Esclusi materiali, costi comuni, interessi e penali. Non rappresenta il margine della stanza.</p>
 </section>;
}

function WelfareService({game,room,apply}:{apply:(g:Game|string)=>void;game:Game;room:Game["rooms"][number]}){
  const report=game.productionReport?.week===game.week?game.productionReport:undefined;
  const seats=loungeSeats(game).filter(s=>s.roomId===room.id);
  const visits=report?.staffLoungeVisits;
  const title=magazine(game,room);
  const reader=Object.values(visits??{}).find(v=>v.roomId===room.id&&v.reading);
  const missed=report?.loungeMisses?.[room.id]??0;
  const served=visits?Object.values(visits).filter(v=>v.roomId===room.id).length:null;
  const extra=room.slots.some(s=>!s.item);
  const hasChair=room.slots.some(s=>s.item?.defId==="poltrona");
  const advice=room.type==="cafe"?"Aggiungi una Caffetteria vicina o apri una Mensa.":room.type==="canteen"?(extra?"Un altro tavolo offre quattro posti.":"Valuta una seconda mensa."):
    extra?"Un divano aggiunge due posti.":hasChair?"Sostituire la poltrona con un divano aggiunge un posto.":"Valuta una seconda sala relax.";
  return <>
    <div data-testid="welfare-service" className="aurelia-room-indicators">
      <div><span>Posti attivi</span><strong>{seats.length}</strong><small>adesso</small></div>
      <div><span>Visite</span><strong>{served??"—"}</strong><small>ultimo turno</small></div>
      <div><span>Senza posto</span><strong data-testid="welfare-misses">{report?.loungeMisses?missed:"—"}</strong><small>ultimo turno</small></div>
    </div>
    {title&&<button type="button" className="rounded-lg border px-3 py-2 text-sm" data-testid="cycle-magazine" onClick={()=>apply(cycleMagazine(game,room.id))}>{title} · Cambia lettura</button>}
    {reader&&<p className="text-sm" data-testid="reading-report">Ultima lettura · {reader.reading} · {Math.round(reader.rest*100)}% del turno · +{Math.round(reader.recovery*reader.rest)} energia lorda · +{reader.readingBonus} morale (max 100)</p>}
    {missed>0&&seats.length>0&&served!==null&&seats.length<=served&&<p className="text-sm" data-testid="welfare-capacity-tip">Nel turno scorso tutti i posti utili erano occupati. {advice}</p>}
  </>;
}

type RoomTabId="ops"|"decor"|"dev"|"layout"|"info";

function scrollToRoomSection(panel:HTMLElement,target:Element){
  const body=panel.closest(".aurelia-sheet-body");
  if(!body)return;
  const bar=panel.querySelector<HTMLElement>(".aurelia-room-shortcuts");
  const offset=bar&&getComputedStyle(bar).position==="sticky"?bar.offsetHeight+10:4;
  body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-offset;
}

/** The campus keeps its stock during outages. Only powered freezers add space. */
function coldRoomOverview(game:Game,room:Room):ReturnType<typeof roomIssue>{
 const {stock,capacity,freezer,alarm}=coldStorageStatus(game,room);
 const title=capacity?`Flaconi nel campus · ${stock}/${capacity}`:`${stock} ${stock===1?"flacone":"flaconi"} · 0 posti attivi`;
 const detail=freezer==="missing"?"Installa un freezer per fare scorta.":
  freezer==="offline"?"Freezer senza corrente. Le scorte restano nel campus.":
  alarm==="missing"?"Installa l’allarme per evitare perdite in caso di sbalzi.":
  alarm==="offline"?"Allarme spento. La protezione dagli sbalzi resta attiva.":
  "L’allarme protegge i flaconi dagli sbalzi di temperatura.";
 return {title,detail,tone:freezer!=="online"||alarm==="offline"||(alarm==="missing"&&stock>0)?"warning":"good"};
}

function RoomPanel({
  brief,currentGame,openService,initialStock,onRecruitment,
  game,
  id,
  apply,
  close,
  onStartMove,
  onPlanConnection,
  onShowRoutes,pick,onPick,sceneFocus,onEquipmentPreview,onStaff,onDiagnosticNavigate,equipmentMoveDraft,onEquipmentMoveDraft,decorMoveDraft,onDecorMoveDraft,onResizeDraft,onGlossary,initialTab,
}: {
  game: Game;
  id: string;
  brief:boolean;
  currentGame:()=>Game|null;
  openService?:boolean;
  onRecruitment:(ids:string[])=>void;
  initialStock?:StockRequest;
  initialTab?: RoomTabId;
  apply: (g: Game | string) => void;
  close: () => void;
  onStartMove?: (id: string) => void;
  onPlanConnection?: (path: Cell[]) => void;
  onShowRoutes?:(origin:"ops"|"info")=>void;
  pick:number|null;onPick:(index:number|null)=>void;sceneFocus:{roomId:string;index:number}|null;
  onEquipmentPreview:(preview:EquipmentPreview|null)=>void;
  equipmentMoveDraft:EquipmentMoveDraft|null;
  onEquipmentMoveDraft:(draft:EquipmentMoveDraft|null)=>void;
  decorMoveDraft:DecorMoveDraft|null;
  onDecorMoveDraft:(draft:DecorMoveDraft|null)=>void;
  onResizeDraft:(draft:RoomResizeDraft|null)=>void;
  onStaff:(id:string)=>void;
  onDiagnosticNavigate:(action:Exclude<RoomDiagnosticAction,{kind:"section"}>|{kind:"workspace";tab:"research";label:string})=>void;
  onGlossary?:(term:GlossaryTermId)=>void;
}) {
  const room = game.rooms.find((item) => item.id === id);
  const confirm=useCampusConfirm();
  const [manual,setManual]=useState(false);
  const [activeTab,setActiveTab]=useState<RoomTabId>(initialTab??"ops");
  const expansion=useMemo(()=>activeTab==="dev"?roomExpansionQuote(game,id):null,[activeTab,game,id]);
  useLayoutEffect(()=>{if(openService)setActiveTab("ops");},[openService]);
  const panelRef=useRef<HTMLDivElement>(null);

  const prevRoomId=useRef(id);
  const installedCount=room?.slots.filter(slot=>slot.item).length??0;
  // A completed installation changes the next need. Show the updated
  // room state instead of leaving the inspector at a stale catalogue offset.
  useLayoutEffect(()=>{
    const panel=panelRef.current;
    const body=panel?.closest(".aurelia-sheet-body");
    if(!body||!panel)return;
    body.scrollTop=0;
    if(initialTab==="info"){
      const supply=panel.querySelector('[data-testid="room-supply"]');
      if(supply)scrollToRoomSection(panel,supply);
    }else if(openService){
      const target=panel.querySelector("[data-testid=selector-board],[data-testid=selector-buy]")??panel.querySelector("[data-testid=line-service]")??panel.querySelector(".aurelia-tab-panel > .campus-course, [data-testid=welfare-service], [data-testid=course-progress]");
      if(target)scrollToRoomSection(panel,target);
    }
  },[id,installedCount]);
  useEffect(()=>{
    if(prevRoomId.current!==id){prevRoomId.current=id;setActiveTab("ops");}
  },[id]);
  useEffect(()=>{
    if(sceneFocus?.roomId===id||equipmentMoveDraft?.roomId===id)setActiveTab("ops");
  },[sceneFocus,equipmentMoveDraft,id]);
  useEffect(()=>{
    if(decorMoveDraft?.roomId===id)setActiveTab("decor");
  },[decorMoveDraft,id]);
  useEffect(()=>{
    if(!sceneFocus||sceneFocus.roomId!==id)return;
    const frame=requestAnimationFrame(()=>{
      const target=panelRef.current?.querySelector<HTMLButtonElement>(`[data-testid="gear-slot-${sceneFocus.index}"]`);
      const body=target?.closest(".aurelia-sheet-body");
      if(target&&body){
        const nav=panelRef.current?.querySelector<HTMLElement>(".aurelia-room-shortcuts");
        const offset=nav&&getComputedStyle(nav).position==="sticky"?nav.offsetHeight+10:6;
        body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-offset;target.focus({preventScroll:true});}
    });return()=>cancelAnimationFrame(frame);
  },[sceneFocus,id]);
  if (!room) return null;
  const def = roomDef(room.type);
  const crew = staffIn(game, id);
  const staffing = roomStaffCapacity(game, room);
  const fullyReserved = !staffing.assignableVacant && staffing.reserved > 0;
  const free = staffing.assignableVacant ? game.staff.filter(s => !s.roomId && s.role===def.role && !staffAssignBlock(game,s)) : [];
  const online = roomOnline(game, room);
  const issue=roomIssue(game,room);
  const status=room.type==="cold"&&issue.tone==="good"?coldRoomOverview(game,room):issue;
  const removalBlock=activeTab==="layout"?roomRemovalBlock(game,room):null;
  const connection=online?null:connectionPlan(game,room);
  const installed=room.slots.filter(s=>s.item).length;
  const qcCapacity=room.type==="qc"&&game.layoutVersion===2?qcCapacityQuote(game,id):null;
  const qcBudget=qcCapacity?qcServiceBudget(game,room):null;
  const stationCapacity=qcBudget?.stations.reduce((sum,s)=>sum+s.left,0)??0;
  const analystCapacity=qcBudget?.analysts.reduce((sum,s)=>sum+s.left,0)??0;
  const capacityLabel=(n:number)=>n.toLocaleString("it-IT",{maximumFractionDigits:2});
  const operational=room.slots.filter((s,i)=>s.item&&gearOperational(game,id,i)).length;
  const presentations=new Map(staffPresentation(game).filter(p=>p.roomId===id).map(p=>[p.staffId,p]));
  const { comfort } = roomDecorState(game, room);
  const powerActive=online&&room.halt===0&&!room.fault;
  const suppliedKw=powerActive?room.slots.reduce((sum,s)=>{
    if(!s.item)return sum;
    const d=gearDef(s.item.defId);
    return d.supply>0?sum+d.supply*s.item.level*(d.id==="trasformatore"?room.level:1):sum;
  },0):0;
  const maxPossibleKw=Math.max(6,room.slots.reduce((sum,s)=>{
    if(!s.item)return sum;
    const d=gearDef(s.item.defId);
    return d.supply>0?sum+d.supply*d.maxLevel*(d.id==="trasformatore"?3:1):sum;
  },0));
  const tabForSection=(section:string):RoomTabId=>{
    if(section==="room-decor-toggle"||section==="room-decor-section")return "decor";
    if(section==="room-development-section"||section==="room-development-toggle")return "dev";
    if(section==="room-layout-section"||section==="room-layout-toggle")return "layout";
    if(section==="qc-service"||section==="room-info-section"||section==="room-diagnostics"||section==="room-analysis-toggle"||section==="room-diagnostics-toggle")return "info";
    return "ops";
  };
  const jumpTo=(section:string)=>{
    const nextTab=tabForSection(section);
    setActiveTab(nextTab);
    requestAnimationFrame(()=>{
      const panel=panelRef.current;
      const target=panel?.querySelector(`[data-testid="${section}"]`)??(nextTab==="info"?panel?.querySelector('[data-testid="room-info-section"]'):null);
      if(panel&&target)scrollToRoomSection(panel,target);
    });
  };
  const arrived=crew.filter(s=>game.staffMotion?.[s.id]?.state==="arrived"&&presentations.get(s.id)?.cell&&game.tiles[presentations.get(s.id)!.cell.r]?.[presentations.get(s.id)!.cell.c]?.roomId===id).length;
  const diagnostics=roomDiagnostics(game,room);
  const attention=status.tone==="warning"||diagnostics.some(d=>d.severity==="blocked"||d.severity==="warning");
  const firstIssue=diagnostics.find(d=>d.severity!=="advice"&&d.action);
  const primary=firstIssue?.action;
  const openSlot=room.slots.findIndex(slot=>!slot.item);
  const needsGear=firstIssue?.code==="missing-equipment"&&openSlot>=0;
  const needsHire=firstIssue?.code==="staff"&&!free.length;
  const starter=game.stats.batches===0&&(room.type==="pilot"||room.type==="qc")&&online&&!room.halt&&!room.fault;
  const suggestion=starter&&status.missing==="gear"?firstEquipment(game,room):null;
  const placePerson=starter&&status.missing==="staff"?free[0]:undefined;
  const recruit=starter&&status.missing==="staff"&&!placePerson&&!fullyReserved;
  function proposeEquipment(target:Room){
    const proposal=previewFirstEquipment(game,target);
    if(!proposal)return;
    const {gear,index,reward,balance}=proposal;
    let used=false;
    confirm({icon:"campus",title:"Installare "+(gear.id==="reattore"?"il reattore":"la bilancia")+"?",purchase:true,action:"Installa",amount:gear.cost,balance,
      detail:campusRoomName(game,target)+" · Posto "+(index+1)+" · "+gear.kw+" kW"+
        (gear.upkeep?" · "+exactPay(gear.upkeep)+"/sett.":"")+(reward>0?" · Premio una tantum +"+exactPay(reward):""),
      commit:()=>{
        if(used)return;
        used=true;
        if(currentGame()!==game){apply("La stanza è cambiata. Controlla la postazione.");return;}
        apply(installGear(game,target.id,index,gear.id));
      }});
  }
  const quick=brief&&!manual&&activeTab==="ops"&&!!(suggestion||placePerson||recruit);
  function followIssue(action:RoomDiagnosticAction){
    setManual(true);
    if(needsGear){
      setActiveTab("ops");
      onPick(openSlot);
      if(pick===openSlot)jumpTo("gear-catalog");
    }else if(needsHire){
      onDiagnosticNavigate({kind:"workspace",tab:"team",label:"Apri Staff"});
    }else resolveDiagnostic(action);
  }
  const resolveDiagnostic=(action:RoomDiagnosticAction)=>{if(action.kind==="section")jumpTo(action.section);else onDiagnosticNavigate(action);};
  const tabs:{id:RoomTabId;testId:string;label:string;icon:typeof Box;badge?:string;alert?:boolean}[]=[
    {id:"ops",testId:"jump-room-equipment-section",label:"Operativa",icon:Box,badge:`${installed}/${room.slots.length}`},
    {id:"decor",testId:"jump-room-decor-toggle",label:"Decoro",icon:Sparkles,badge:String(comfort.score)},
    {id:"dev",testId:"jump-room-development-section",label:"Sviluppo",icon:GitBranch,badge:`L${room.level}`},
    {id:"layout",testId:"jump-room-layout-section",label:"Struttura",icon:Move},
    {id:"info",testId:"jump-room-info-section",label:"Info",icon:Info,alert:diagnostics.length>0},
  ];
  return (
    <div ref={panelRef} data-testid="room-management" data-quick={quick} className="aurelia-room-panel aurelia-room-panel-v2 aurelia-room-panel-compact grid gap-2">
      {activeTab==="ops"&&(room.type!=="automation"&&room.type!=="verification"||attention)&&<section data-testid="room-status-summary" data-starter={!!(suggestion||placePerson||recruit)} aria-label="Stato della stanza" className="aurelia-room-status aurelia-room-overview" data-tone={attention?"warning":"ready"}>
        <div className="aurelia-room-overview-top">
          <span className="aurelia-room-kicker">{attention?"Da completare":"Stato operativo"}</span>
          <span className="aurelia-room-level">Liv. {room.level} · {room.w}×{room.h}</span>
        </div>
        <div className="aurelia-room-condition aurelia-room-lead">
          <span data-testid="room-condition-emblem" data-condition={attention?"attention":"ready"} className="aurelia-room-condition-emblem" aria-hidden="true">
            <AtelierIcon name={attention?"warning":"check"}/>
          </span>
          <div className="aurelia-room-condition-copy">
            <h3>{suggestion? (suggestion.empty===1?"1 posto libero":suggestion.empty+" posti liberi"):placePerson?"Già in squadra":recruit?"Serve "+(room.type==="pilot"?"un operatore":"un analista"):status.title}</h3>
            {!suggestion&&!placePerson&&!recruit&&<p>{status.detail}</p>}
          </div>
        </div>
        {suggestion&&<button type="button" className="aurelia-room-primary first-fit" data-testid="first-install" data-slot={suggestion.index} onClick={()=>proposeEquipment(room)}>
          <GearThumb id={suggestion.gear.id} name={suggestion.gear.name} level={1} maxLevel={suggestion.gear.maxLevel}/>
          <span>{suggestion.gear.name}<small>Installa al posto {suggestion.index+1} · {exactPay(suggestion.gear.cost)}</small></span>
        </button>}
        {placePerson&&<button type="button" className="aurelia-room-primary first-fit" data-testid="first-assign" onClick={()=>{soundClick();const next=assign(game,placePerson.id,id);apply(next);if(quick&&typeof next!=="string"&&next!==game)close();}}>
          <AtelierIcon name="staff"/><span>Assegna {placePerson.name}<small>{ROLE_LABEL[placePerson.role]} · Nessuna assunzione</small></span>
        </button>}
        {recruit&&<RoomStarterHire game={game} room={room} apply={apply} onPlaced={quick?close:undefined}
          onCompare={()=>onDiagnosticNavigate({kind:"workspace",tab:"team",label:"Apri Staff"})}/>}
        {primary&&!recruit&&<button type="button" className="aurelia-room-primary" data-testid="room-primary-action" onClick={()=>followIssue(primary)}>{needsGear?(quick?"Altre attrezzature":"Scegli attrezzatura"):needsHire?(fullyReserved?"Assumi in squadra":"Apri Staff"):firstIssue?.code==="staff"?"Scegli il personale":primary.label}<span aria-hidden="true">→</span></button>}
        <div className="aurelia-room-facts">
          <span data-testid="room-connection-state" data-connected={online}><AtelierIcon name={online?"check":"blocked"}/>{online?"Rete campus collegata":"Rete campus scollegata"}</span>
          {room.halt>0&&<span><AtelierIcon name="clock"/>Fermo · {room.halt} sett.</span>}
        </div>
        <div className="aurelia-room-indicators">
          <div>
            <span className="aurelia-room-meter-label"><AtelierIcon name="reactor"/>Macchinari</span>
            <strong>{operational}/{installed}</strong>
            <small>operativi / installati</small>
            <span className="aurelia-room-meter" aria-hidden="true"><i style={{width:installed?100*operational/installed+"%":"0%"}}/></span>
          </div>
          <div>
            <span className="aurelia-room-meter-label"><AtelierIcon name="build"/>Postazioni</span>
            <strong>{installed}/{anchorsOf(room)}</strong>
            <small>occupate</small>
            <span className="aurelia-room-meter" aria-hidden="true"><i style={{width:100*installed/Math.max(1,anchorsOf(room))+"%"}}/></span>
          </div>
          {def.role ? (
            <div>
              <span className="aurelia-room-meter-label"><AtelierIcon name="staff"/>Personale</span>
              <strong>{crew.length}/{slotsFor(room)}</strong>
              <small>{staffing.reserved ? staffing.reserved+(staffing.reserved===1?" prenotato":" prenotati") : arrived+" presenti"}</small>
              <span className="aurelia-room-meter" aria-hidden="true"><i style={{width:100*crew.length/Math.max(1,slotsFor(room))+"%"}}/></span>
            </div>
          ) : room.type==="power" ? (
            <div>
              <span className="aurelia-room-meter-label"><AtelierIcon name="utilities"/>Energia</span>
              <strong>+{suppliedKw} kW</strong>
              <small>{powerActive?"erogata":"sospesa"}</small>
              <span className="aurelia-room-meter" aria-hidden="true"><i style={{width:Math.min(100,100*suppliedKw/maxPossibleKw)+"%"}}/></span>
            </div>
          ) : (
            <div>
              <span className="aurelia-room-meter-label"><AtelierIcon name="quality"/>Comfort</span>
              <strong>{comfort.score}/100</strong>
              <small>{comfort.workMoraleLift>0?`+${comfort.workMoraleLift} morale`:"base"}</small>
              <span className="aurelia-room-meter" aria-hidden="true"><i style={{width:comfort.score+"%"}}/></span>
            </div>
          )}
        </div>
      </section>}

      <nav className="aurelia-room-shortcuts" role="tablist" aria-label="Sezioni della stanza">
        {tabs.map(({id:tabId,testId,label,icon:Icon,badge,alert})=>{
          const active=activeTab===tabId;
          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={label}
              data-testid={testId}
              onClick={()=>{
                soundClick();
                if(tabId!=="decor"&&decorMoveDraft)onDecorMoveDraft(null);
                setActiveTab(tabId);
                const body=panelRef.current?.closest(".aurelia-sheet-body");
                if(body)body.scrollTop=0;
              }}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true"/>
              <span>{label}</span>
              {badge&&<em className="aurelia-tab-badge">{badge}</em>}
              {alert&&<i className="aurelia-tab-dot" data-tone={attention?"warning":"info"} aria-hidden="true"/>}
            </button>
          );
        })}
      </nav>

      {activeTab==="ops" && (
        <div className="aurelia-tab-panel grid gap-2.5" role="tabpanel" aria-label="Operativa">
          {!online&&<div data-testid="room-connection" className="aurelia-room-subcard grid gap-2 text-sm">{connection?.length?<><p>Per collegarti alla Direzione · <strong>{connection.length} {connection.length===1?"tratto nuovo":"tratti nuovi"} · {exactPay(connection.length*corridorCost)}</strong></p>{connection.length>1&&game.cash<connection.length*corridorCost&&<small className="text-xs text-mist">Cassa sufficiente per {Math.floor(game.cash/corridorCost)} su {connection.length} tratti; puoi costruirli un tratto alla volta.</small>}<button data-testid="connect-room" type="button" disabled={game.cash<corridorCost} className="aurelia-game-btn is-upgrade w-full" onClick={()=>{const p=connection[0]!;apply(placeCorridor(game,p.c,p.r));}}>Costruisci prossimo tratto · {exactPay(corridorCost)}</button>{onPlanConnection&&<button data-testid="plan-room-connection" type="button" className="aurelia-game-btn is-secondary min-h-11 w-full" onClick={()=>onPlanConnection(connection)}>Pianifica l’intero percorso</button>}</>:<p>Non c’è un percorso libero nel lotto. Ricolloca la stanza oppure libera spazio.</p>}</div>}
          {onShowRoutes&&<AtelierCommand data-testid="show-line-routes" glyph="campus" className="min-h-11" onClick={()=>onShowRoutes("ops")}>Percorsi sulla mappa</AtelierCommand>}
          {room.type==="classroom"&&<Classroom key={id} game={game} room={room} apply={apply}/>}
          <RoomAccessPanel key={id+"-access"} game={game} room={room} apply={apply} visit={roomId=>onDiagnosticNavigate({kind:"room",roomId,label:"Apri stanza"})}/>
          <RoomOperations jumpTo={jumpTo} game={game} room={room} apply={apply} initialStock={initialStock}
            visit={roomId=>onDiagnosticNavigate({kind:"room",roomId,label:"Apri stanza"})}
            navigate={tab=>onDiagnosticNavigate({kind:"workspace",tab,label:"Apri sezione"})}
            develop={()=>jumpTo("room-development-section")}/>
          <ArrivalPlanner game={game} room={room} apply={apply}/>
          <QcQualityPanel game={game} room={room} apply={apply}/>
          <RenewalCalendar game={game} room={room}/>
          <CampusServices onRecruitment={onRecruitment} game={game} room={room} apply={apply}/>
          <WellnessSocialPanel game={game} room={room} apply={apply}/>
          <PartnershipPanel game={game} room={room} apply={apply}/>
          <PrototypeLabPanel game={game} room={room} apply={apply}/>
          <ProductDevStudioPanel game={game} room={room} apply={apply}/>
          <ShiftPanel game={game} room={room} apply={apply}/>
          {(room.type==="lounge"||room.type==="canteen"||room.type==="cafe")&&<WelfareService apply={apply} game={game} room={room}/>}

          {def.role ? (
            <section data-testid="room-crew-section" aria-label="Personale" className="aurelia-inspector-section grid gap-2">
              <h3 className="aurelia-section-title"><Users className="h-4 w-4"/> Personale <span>{crew.length}/{slotsFor(room)}</span></h3>
              {staffing.reserved>0&&<p data-testid="room-reservations" className="text-sm">
                {staffing.reserved===1?"1 posto prenotato":staffing.reserved+" posti prenotati"} per la settimana {game.week+1}.
              </p>}
              {crew.length===0&&!free.length&&!fullyReserved&&<p className="text-sm text-mist">Nessun addetto disponibile. Puoi assumere personale dalla sezione Staff.</p>}
              {crew.length>0&&staffing.vacant>0&&!free.length&&<AtelierCommand data-testid="room-recruit" glyph="staff" onClick={()=>onDiagnosticNavigate({kind:"workspace",tab:"team",label:"Apri Staff"})}>
                {fullyReserved?"Assumi in squadra":"Cerca personale"}
              </AtelierCommand>}
              {crew.map((s) => (
                <div key={s.id} className="aurelia-crew-row">
                  <span className="aurelia-crew-avatar"><PersonnelPortrait game={game} member={s}/></span>
                  <span className="min-w-0 flex-1">
                    <button type="button" className="aurelia-crew-name min-h-9 text-left text-teal" data-testid={"inspect-staff-"+s.id} onClick={()=>onStaff(s.id)}>{s.name}</button>
                    <span className="block text-xs text-mist">{TRAIT_LABEL[s.trait]} · abilità {s.skill}</span>
                    <span data-testid={"room-staff-state-"+s.id} data-pose={presentations.get(s.id)?.pose??"idle"} className="aurelia-crew-state">{crewStatus(game,s,presentations.get(s.id)?.pose)}</span>
                  </span>
                  {s.booking ? <small>Turno prenotato</small> : <button type="button" className="aurelia-game-btn is-secondary aurelia-btn-compact" data-testid={`unassign-${s.role}`} onClick={() => { soundClick(); apply(assign(game, s.id, null)); }}>
                    Togli
                  </button>}
                </div>
              ))}
              {free.map((s) => (
                <button key={s.id} data-testid={`assign-${s.role}`} type="button" className={`aurelia-game-btn is-assign w-full justify-start text-left ${status.title==="Manca il personale"&&!game.guideHidden?"is-highlighted":""}`} onClick={() => { soundClick(); apply(assign(game, s.id, id)); }}>
                  <PersonnelPortrait game={game} member={s}/>
                  <span>Assegna {s.name}<small>Liv. {s.skill} · {TRAIT_LABEL[s.trait]}</small></span>
                </button>
              ))}
            </section>
          ) : null}

          <section data-testid="room-equipment-section" aria-label="Attrezzature" className="aurelia-inspector-section grid gap-2">
            <h3 className="aurelia-section-title"><Box className="h-4 w-4"/> Attrezzature <span>{installed}/{room.slots.length}</span></h3>
            {qcCapacity&&<div data-testid="qc-capacity-dossier" className="lab-gauge">
              <header><CampusBadge name="research"/><div><strong>Capacità utile</strong><small>Lotti equivalenti / sett.</small></div><b data-testid="qc-effective-capacity">{capacityLabel(qcBudget?.capacity??0)}</b></header>
              <div data-testid="qc-capacity-balance">
                {([["Strumenti",stationCapacity,qcBudget?.stations.length??0,"station"],["Analisti",analystCapacity,qcBudget?.analysts.length??0,"analyst"]] as const).map(([label,n,count,key])=>
                  <div key={key}><span>{label} · {count}</span><i aria-hidden="true"><b style={{width:100*n/Math.max(.001,stationCapacity,analystCapacity)+"%"}}/></i><strong data-testid={"qc-"+key+"-capacity"}>{capacityLabel(n)}</strong></div>)}
              </div>
              <p data-testid="qc-capacity-bottleneck">{!online?"Collega il laboratorio.":room.halt>0?"Laboratorio fermo.":stationCapacity===0?"Attiva uno strumento di controllo.":analystCapacity===0?"Assegna un analista.":stationCapacity<analystCapacity-.001?"Gli strumenti limitano la capacità.":analystCapacity<stationCapacity-.001?"Gli analisti limitano la capacità.":"Capacità bilanciate."}</p>
              <div className="qc-stations" data-testid="qc-stations">
                {Array.from({length:Math.max(qcCapacity.current,qcCapacity.target)},(_,i)=>
                  <span key={i} data-state={i>=qcCapacity.current?"future":room.slots[i]?.item?"filled":"vacant"}>
                    {i>=qcCapacity.current?"＋":room.slots[i]?.item?"✓":"○"} {i+1}
                  </span>)}
              </div>
              {!room.qcFlexibleStations&&!qcCapacity.block&&<AtelierCommand variant="primary" data-testid="enable-qc-capacity" onClick={()=>apply(enableQcCapacity(game,id))}>Attiva capacità estesa · {qcCapacity.current} → {qcCapacity.target}</AtelierCommand>}
              {room.qcFlexibleStations&&<p>Stanza ampliata · {installed} di {qcCapacity.current} posti occupati</p>}
              {room.slots.some(s=>s.item?.defId==="smistatore"||s.item?.defId==="portacampioni")&&<AtelierCommand data-testid="qc-open-queue" onClick={()=>jumpTo("qc-service")}>Coda e smistamento →</AtelierCommand>}
              <details><summary>{room.w*room.h} caselle · {qcCapacity.current} postazioni · {room.qcFlexibleStations?"Esteso":"Espansione"}<ChevronDown size={16}/></summary>
               {qcCapacity.block&&!room.qcFlexibleStations&&<strong>{qcCapacity.block}</strong>}
               <p>Nel laboratorio ampliato puoi usare due bilance o due strumenti HPLC{!room.qcFlexibleStations&&qcCapacity.target>qcCapacity.current?" e fino a "+qcCapacity.target+" postazioni":""}. La resa effettiva dipende da arrivi, pause e ordini.</p>
               {onGlossary&&<GlossaryLink term="capacita-qc" note={"Strumenti "+capacityLabel(stationCapacity)+" · Analisti "+capacityLabel(analystCapacity)+" · Capacità utile "+capacityLabel(qcBudget?.capacity??0)+" lotti/sett."} label="Quanti lotti posso controllare?" onOpen={onGlossary}/>}
              </details>
            </div>}
            {room.slots.length>0&&<p className="atelier-slot-hint">Tocca una postazione con + o un macchinario nel campus 3D.</p>}
            {room.slots.map((slot, index) => {
              const item = slot.item;
              if (!item) {
                const open = pick === index;
                return (
                  <div key={index} className="aurelia-gear-slot is-empty" data-selected={open}>
                    <button data-testid={`gear-slot-${index}`} type="button" aria-label={`Posto ${index+1} · ${open?"scegli qui sotto":"tocca per arredare"}`} aria-expanded={open} className={`aurelia-empty-slot-btn ${status.title==="Manca l'attrezzatura"&&!game.guideHidden?"is-highlighted":""}`} onClick={() => { soundClick(); onPick(open ? null : index); }}>
                      <span className="aurelia-empty-slot-plus" aria-hidden="true"><Plus className="h-4 w-4"/></span>
                      <span className="min-w-0 text-left">
                        <strong className="block text-sm text-ink">Postazione {index + 1}</strong>
                        <span className="block text-xs text-mist">{open ? "Seleziona un macchinario" : "Installa attrezzatura"}</span>
                      </span>
                    </button>
                    {open ? equipmentMoveDraft?.install&&equipmentMoveDraft.index===index?<EquipmentLayoutEditor game={game} room={room} index={index} apply={apply} install={equipmentMoveDraft.install} draft={equipmentMoveDraft.pose} onDraft={pose=>onEquipmentMoveDraft(pose?{...equipmentMoveDraft,pose}:null)}/>:<GearChoices game={game} roomType={room.type} roomId={id} index={index} apply={apply} onPreview={onEquipmentPreview} onPlace={manualEquipmentRoom(game,room)?(defId,mat)=>{const pose=equipmentPose(room,index,campusNavigation(game).doors.get(id));if(pose)onEquipmentMoveDraft({roomId:id,index,pose,install:{defId,mat}});}:undefined}/> : null}
                  </div>
                );
              }
              const spec = gearDef(item.defId);
              const on = gearOn(game, id, index);
              const gearState=!online?"Scollegata":room.fault?"Guasto alla linea":room.halt>0?"In pausa":!on?"Senza corrente":gearOperational(game,id,index)?"Operativa":item.defId==="portacampioni"||item.defId==="smistatore"||item.defId==="autoverifica"?"Verifica strumenti e analisti":"In attesa di personale";
              const selected=pick===index,upgradeBlock=canUpgradeGear(game,id,index);
              const reserve=!upgradeBlock&&game.stats.batches>0?upgradeReserve(game,item):null;
              const upgradeNote=item.level<spec.maxLevel?gearUpgradeNote(item,room):null;
              const kwValue=spec.supply>0?`+${spec.supply*item.level*(spec.id==="trasformatore"?room.level:1)} kW`:spec.kw>0?`${spec.id==="reattore"?2+item.level:room.verificationPaused?0:spec.id==="proiettore-comparativo"&&hasMastery(game,"scenari-mercato")?0:spec.id==="stazione-specialistica"&&hasMastery(game,"specialistiche")?1:spec.id==="console-automatica"?(room.automationTarget?automationStatus(game).kw:0):spec.kw} kW`:"0 kW";
              const gearTitle=gearDisplayName(item.defId,item.level);
              return (
                <div key={index} className="aurelia-gear-slot is-equipped" data-testid={`installed-gear-${index}`} data-selected={selected} data-state={gearState==="Operativa"?"ready":"waiting"}>
                  <button type="button" className="aurelia-gear-head-btn" data-testid={`gear-slot-${index}`} aria-pressed={selected} onClick={()=>{soundClick();onPick(selected?null:index);}}>
                    <GearThumb key={item.defId+":"+item.level+":"+(item.mat??"")} id={item.defId} mat={item.mat} name={item.mat?gearTitle+" · "+MAT_LABEL[item.mat]:gearTitle} level={item.level} maxLevel={spec.maxLevel} testId={`installed-gear-thumb-${index}`}/>
                    <div className="min-w-0 grid gap-1 text-left">
                      <div className="flex items-center justify-between gap-1.5 min-w-0">
                        <span className="aurelia-room-kicker truncate">Postazione {index+1}{selected?" · Attiva":""}</span>
                        <span className="aurelia-gear-state">{gearState}</span>
                      </div>
                      <strong className="aurelia-gear-title">{gearTitle}{item.mat ? ` · ${MAT_LABEL[item.mat]}` : ""}</strong>
                      <div className="aurelia-gear-pips" aria-label={`Livello ${item.level} di ${spec.maxLevel}`}>
                        {Array.from({length:spec.maxLevel},(_,pip)=><i key={pip} data-filled={pip<item.level?"true":"false"}/>)}
                      </div>
                      <div className="aurelia-gear-facts">
                        <span><Zap className="h-3 w-3 shrink-0" aria-hidden="true"/>{kwValue}</span>
                        <span>{euro(spec.upkeep*item.level)}/sett.</span>
                      </div>
                    </div>
                  </button>
                  {upgradeNote&&(
                    <div className="aurelia-gear-upgrade-callout" data-testid="gear-upgrade-note">
                      {selected&&item.level<spec.maxLevel?
                        <GearThumb key={item.defId+":"+(item.level+1)+":"+(item.mat??"")}
                          id={item.defId} mat={item.mat} level={item.level+1} maxLevel={spec.maxLevel}
                          name={`Anteprima di ${gearDisplayName(item.defId,item.level+1)}, livello ${item.level+1}`} testId="gear-upgrade-preview"/>:
                        <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>}
                      <span>{/^Liv\./i.test(upgradeNote)?upgradeNote:<><strong>Liv. {item.level+1}:</strong> {upgradeNote}</>}</span>
                    </div>
                  )}
                  {selected&&<p className="text-xs text-mist px-0.5">{gearNote(item.defId)}</p>}
                  {selected&&manualEquipmentRoom(game,room)&&<EquipmentLayoutEditor key={room.id+":"+index} game={game} room={room} index={index} apply={apply} draft={equipmentMoveDraft?.index===index?equipmentMoveDraft.pose:null} onDraft={(pose:FloorPose|null)=>onEquipmentMoveDraft(pose?{roomId:room.id,index,pose}:null)}/> }
                  {selected&&<div data-testid="installed-gear-details" className="atelier-installed-details">
                    {item.defId!=="scrivania"&&<div><span>Valore di vendita</span><strong>{euro(Math.round(spec.cost*item.level*.4))}</strong></div>}
                    {item.level<spec.maxLevel&&upgradeBlock&&<p>{upgradeBlock}</p>}
                  </div>}
                  {reserve?.short&&<p id={"upgrade-reserve-"+id+"-"+index} data-testid="upgrade-reserve" className="rounded-lg bg-amber-50 p-2 text-xs font-semibold text-[#7b380a]">
                    Dopo la spesa restano {exactPay(reserve.cashAfter)}. Non coprono {reserve.weeks} settimane di costi fissi. Puoi aspettare il prossimo incasso.
                  </p>}
                  <div className="aurelia-gear-actions">
                    {item.level < spec.maxLevel ? (
                      <button type="button" disabled={!!upgradeBlock} aria-describedby={reserve?.short?"upgrade-reserve-"+id+"-"+index:undefined} title={upgradeBlock??undefined} className="aurelia-game-btn is-upgrade flex-1" onClick={() => { apply(upgradeGear(game, id, index)); }}>
                        <span>{item.defId==="bilancia"?"Calibra":"Potenzia"} · {euro(upgradeGearCost(item))}</span>
                      </button>
                    ) : (
                      <span className="aurelia-gear-max-badge flex-1">Livello massimo</span>
                    )}
                    {!selected&&manualEquipmentRoom(game,room)&&!(equipmentMoveDraft?.roomId===room.id&&equipmentMoveDraft.index===index)?(
                      <button type="button" className="aurelia-game-btn is-secondary aurelia-btn-compact" data-testid={`quick-move-gear-${index}`} onClick={()=>{soundClick();onPick(index);const pose=equipmentPose(room,index,campusNavigation(game).doors.get(id));if(pose)onEquipmentMoveDraft({roomId:id,index,pose});}}>
                        <Move className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>
                        <span>Sposta</span>
                      </button>
                    ):null}
                    {item.defId !== "scrivania" ? (
                      <button type="button" className="aurelia-game-btn is-danger aurelia-btn-compact" onClick={()=>confirm({
                        icon:"research",title:"Vendere "+gearTitle+"?",amount:Math.round(spec.cost*item.level*.4),action:"Vendi",
                        detail:item.idea?"Perderai la proposta per "+item.idea.indication+".":"Liberi la postazione "+(index+1)+" in "+def.name+".",
                        commit:()=>apply(removeGear(game,id,index,item.idea?.id))
                      })}>
                        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>
                        <span>Vendi</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {activeTab==="decor" && (
        <div className="aurelia-tab-panel" role="tabpanel" aria-label="Decoro">
          <RoomDecorPanel key={id+"-decor"} game={game} room={room} apply={apply} onGlossary={onGlossary} decorMoveDraft={decorMoveDraft} onDecorMoveDraft={onDecorMoveDraft} embedded/>
        </div>
      )}

      {activeTab==="dev" && (
        <section data-testid="room-development-section" aria-label="Sviluppo stanza" role="tabpanel" className="aurelia-tab-panel aurelia-inspector-section grid gap-3">
          {(room.type === "energycenter"||room.type==="verification"||room.type==="automation") ? (
            <p className="aurelia-room-subcard text-sm">{roomLevelNote(room.type)}</p>
          ) : (
          <div className="aurelia-room-subcard grid gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-ink">Livello stanza</strong>
              <span className="aurelia-room-level">{room.level < 3 ? `Livello ${room.level} → ${room.level + 1}` : `${room.level}/3`}</span>
            </div>
            <RoomLevelStrip key={room.id+":"+room.w+"x"+room.h} room={room} door={roomDecorLayout(game,room).options.door}/>
            {room.level < 3 ? (
              <>
                <p className="text-xs text-mist">{roomLevelNote(room.type,room.level)}</p>
                <small className="text-xs text-mist">Non modifica superficie né numero di postazioni.</small>
                <button type="button" className="aurelia-game-btn is-gold w-full" onClick={() => { soundLevelUp(); apply(upgradeRoom(game, id)); }}>
                  Livello stanza {room.level + 1} · {euro(upgradeRoomCost(room))}
                </button>
              </>
            ) : (
              <span className="aurelia-gear-max-badge">Livello massimo raggiunto</span>
            )}
          </div>
          )}
          {expansion&&(
            <div className="aurelia-room-subcard expansion-offer" data-testid="room-expansion-quote">
              <div className="expansion-plan" aria-hidden="true" style={{gridTemplateColumns:"repeat("+expansion.w+",1fr)",width:Math.min(74,66*expansion.w/expansion.h),aspectRatio:expansion.w+"/"+expansion.h}}>
                {Array.from({length:expansion.w*expansion.h},(_,i)=>
                  <i key={i} data-new={i%expansion.w>=room.w||Math.floor(i/expansion.w)>=room.h}/>)}
              </div>
              <div className="expansion-sizes">
                <strong>Ampliamento rapido</strong>
                <span data-testid="expansion-size">{room.w}×{room.h} → {expansion.w}×{expansion.h}</span>
                <span data-testid="expansion-stations" data-same={room.slots.length===expansion.stations}>
                  {room.slots.length===expansion.stations
                    ?"Più spazio, sempre "+expansion.stations+" postazioni"
                    :"Postazioni "+room.slots.length+" → "+expansion.stations}
                </span>
              </div>
              <small role="status" data-blocked={!!expansion.block}>
                {expansion.block==="Cassa insufficiente."?"Mancano "+exactPay(-expansion.cashAfter):
                  expansion.block??"Restano "+exactPay(expansion.cashAfter)}
              </small>
              <button type="button" data-testid="expand-furnished-room" disabled={!!expansion.block}
                className="aurelia-game-btn is-secondary w-full" onClick={()=>{
                  const result=expandRoom(game,id);
                  apply(result);
                  if(typeof result!=="string")soundClick();
                }}>Allarga · {exactPay(expansion.cost)}</button>
            </div>
          )}
          {room.type === "qc" && qcRoomCapacity(game,room)>0 ? (
            <div className="aurelia-room-subcard grid gap-2">
              <strong className="text-sm text-ink">Verifica qualità</strong>
              <p className="text-xs text-mist">Verifica ispettiva straordinaria per rafforzare la reputazione del campus.</p>
              <button type="button" className="aurelia-game-btn is-upgrade w-full" onClick={() => { soundSuccess(); apply(audit(game)); }}>
                Verifica · 40 mila €
              </button>
            </div>
          ) : null}
        </section>
      )}

      {activeTab==="layout" && (
        <section data-testid="room-layout-section" aria-label="Disposizione stanza" role="tabpanel" className="aurelia-tab-panel aurelia-inspector-section grid gap-3">
          <div className="structure-tools">
            {roomResizeAvailable(game,room)&&<div data-testid="room-resize-editor">
              <button type="button" aria-label="Ridimensiona perimetro" onClick={()=>{
                soundClick();
                onResizeDraft({roomId:id,target:{c:room.c,r:room.r,w:room.w,h:room.h}});
              }}><Maximize2 aria-hidden/>Ridimensiona</button>
            </div>}
            <button type="button" aria-label="Sposta stanza sulla mappa" onClick={() => { soundClick(); onStartMove?.(id); }}>
              <Move aria-hidden/>Sposta stanza
            </button>
          </div>
          {!roomResizeAvailable(game,room)&&room.type!=="hq"&&<small data-testid="room-resize-note" className="text-xs text-mist">{game.layoutVersion===2?"Perimetro modificabile solo per Pilota e QC; qui puoi spostare la stanza o cambiare ingresso.":"Perimetro fisso su questa mappa; qui puoi spostare la stanza o cambiare ingresso."}</small>}
          {room.type!=="hq"&&<>
            <RoomDoorEditor key={room.id} game={game} room={room} apply={apply}/>
            {removalBlock&&<div data-testid="removal-block" role="status" className="removal-block"><AtelierIcon name="blocked"/><span><strong>Smontaggio bloccato</strong>{removalBlock}</span></div>}
            <button type="button" data-testid="remove-room" disabled={!!removalBlock} className="structure-remove" onClick={()=>removal(game,removeRoom(game,id),def.name,confirm,apply,close)}>
              <Trash2 size={18} aria-hidden/>Smonta stanza
            </button>
          </>}
        </section>
      )}

      {activeTab==="info" && (
        <section data-testid="room-info-section" aria-label="Informazioni e analisi" role="tabpanel" className="aurelia-tab-panel aurelia-inspector-section grid gap-3">
          {diagnostics.length>0 ? (
            <section data-testid="room-diagnostics" className="aurelia-service-context aurelia-diagnostics grid gap-2">
              <h3 className="aurelia-section-title">Diagnosi operativa</h3>
              {diagnostics.map(d=>(
                <div key={d.code} data-testid={"room-issue-"+d.code} data-severity={d.severity} className="aurelia-diagnostic">
                  <span className="aurelia-diagnostic-kind">{d.severity==="blocked"?"Blocco":d.severity==="warning"?"Attenzione":"Ottimizzazione"}</span>
                  <strong>{d.title}</strong>
                  <p>{d.detail}</p>
                  {d.action&&<button type="button" className="aurelia-room-primary" onClick={()=>resolveDiagnostic(d.action!)}>{d.action.label}<span aria-hidden="true">→</span></button>}
                </div>
              ))}
            </section>
          ) : (
            <div className="aurelia-all-clear-card">
              <AtelierIcon name="check"/>
              <div>
                <strong>Stanza operativa</strong>
                <small>Nessun problema rilevato.</small>
              </div>
            </div>
          )}
          <RoomSupplyPanel game={game} room={room} openRoutes={onShowRoutes?()=>onShowRoutes("info"):undefined}
            visit={(roomId,stock)=>onDiagnosticNavigate({kind:"room",roomId,stock,label:"Apri stanza"})}/>
          <div className="aurelia-room-subcard grid gap-2">
            <h3 className="aurelia-section-title">Attività e rendimento</h3>
            <div className="aurelia-analysis-body">
              <RoomServiceContext game={game} room={room} apply={apply}/>
              <RoomPerformance game={game} room={room}/>
            </div>
          </div>
          <div data-testid="room-about" className="aurelia-room-dossier-card grid gap-1.5">
            <strong className="text-sm text-ink">Scheda stanza</strong>
            <p className="text-sm text-mist">{def.blurb}</p>
            <p className="text-xs text-mist">Copertura qualità campus: <strong>{Math.round(coverage(game))}</strong>.</p>
            {onGlossary&&<div><GlossaryLink term="copertura" label="Cos'è copertura / affidabilità?" onOpen={onGlossary}/></div>}
          </div>
        </section>
      )}
    </div>
  );
}

/** The draft never mutates the campus; only explicit confirmation applies the engine quote. */
function GearChoices({ game, roomType, roomId, index, apply,onPreview,onPlace }: { game: Game; roomType: RoomType; roomId: string; index: number; apply: (g: Game | string) => void;onPreview:(preview:EquipmentPreview|null)=>void;onPlace?:(id:string,mat?:MatKey)=>void }) {
  const preview=useCallback((defId:string|null,mat?:MatKey)=>onPreview(defId?{roomId,index,defId,mat}:null),[onPreview,roomId,index]);
  const mats:MatKey[]=["api","solvent","eccipient"];
  const gear=GEAR.filter(item=>item.room===roomType&&item.id!=="scrivania").map(item=>{
    const eligibility=onPlace?canAcquireGear:canInstall;
    const variants=item.mats?mats.map(mat=>({mat,block:eligibility(game,roomId,index,item.id,mat),quickBlock:canInstall(game,roomId,index,item.id,mat)})):[];
    const block=item.mats?(variants.every(v=>!!v.block)?variants[0]!.block:null):eligibility(game,roomId,index,item.id);
    return {item,block,variants,quickBlock:item.mats?null:canInstall(game,roomId,index,item.id),note:gearNote(item.id)};
  }).sort((a,b)=>Number(!!a.block)-Number(!!b.block));
  return <GearBrowser entries={gear} roomLevel={game.rooms.find(r=>r.id===roomId)?.level} index={index} cash={game.cash} onPreview={preview} onPlace={onPlace} onInstall={(id,mat)=>apply(installGear(game,roomId,index,id,mat))}/>;
}

const CLAUSES: { key: "rush" | "tight" | "penalty"; name: string; text: string }[] = [
  { key: "rush", name: "Termine stretto", text: "Due settimane in meno. Paga +14%." },
  { key: "tight", name: "Qualità più alta", text: "Qualità chiesta +8. Paga +10%." },
  { key: "penalty", name: "Penale", text: "Incassi l’8% in più. Paghi una penale per scarto o ritardo." },
];

function ContractStationArt({station,icon,detail}:{detail?:boolean;station:"offers"|"queue"|"production"|"release";icon:"contracts"|"campus"|"reactor"|"quality"}){
 const host=useRef<HTMLSpanElement>(null);
 const [src,setSrc]=useState<string>();
 useEffect(()=>{
  const request=new AbortController();let started=false;
  const load=()=>{if(started||request.signal.aborted)return;started=true;import("@/tycoon/art/catalogPreviews").then(m=>m.contractStationPortrait(station,request.signal)).then(image=>{if(!request.signal.aborted&&image)setSrc(image);}).catch(()=>{});};
  const observer=typeof IntersectionObserver!=="undefined"&&host.current?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{root:host.current.closest(".aurelia-contract-track"),rootMargin:"12px"}):null;
  if(observer&&host.current)observer.observe(host.current);else load();
  return()=>{request.abort();observer?.disconnect();};
 },[station]);
 return <span ref={host} className="aurelia-contract-station-art" data-testid={detail?undefined:"contract-station-art-"+station} data-art-state={src?"ready":"fallback"} aria-hidden="true">{src?<img src={src} width={192} height={192} alt="" draggable={false}/>:<AtelierIcon name={icon}/>}</span>;
}
function ContractDispatch({game,turn,apply,onRoom,onResolve,initialJob,onStock}:{turn:LineTurn;onStock:(job:Job)=>void;initialJob?:string;game:Game;apply:(g:Game|string)=>void;onRoom:(id:string)=>void;onResolve?:(job:Job,roomId:string)=>void}){
 const desk=useMemo(()=>dispatchDesk(game,turn),[game,turn]);
 const [choice,setChoice]=useState<string|null>(()=>initialJob??desk.cards.find(c=>!reservedRenewal(c.job))?.job.id??null);
 const [peer,setPeer]=useState<string|null>(null);
 const editable=desk.cards.filter(c=>!reservedRenewal(c.job));
 const first=editable[0]??desk.cards[0];
 const switched=game.jobs.some(j=>j.id===choice&&j.status==="active");
 const current=choice&&!switched?editable.find(c=>c.job.id===choice):first;
 const chosen=current&&!reservedRenewal(current.job)?current.job:null;
 const locked=chosen&&lineSwitchSource(game,chosen.id);
 const previews=useMemo(()=>{
   const results=new Map<string|null,ReturnType<typeof previewDispatch>>();
   if(chosen){
     for(const id of [null,...desk.lines.map(l=>l.id)]){
       if((chosen.prefer??null)!==id)results.set(id,previewDispatch(game,desk,chosen.id,id));
     }
   }
   return results;
 },[game,desk,chosen]);
 const others=desk.cards.filter(c=>c!==current);
 const second=others.find(c=>c.job.id===peer)??others[0];
 const name=(id:string)=>desk.lines.find(l=>l.id===id)?.name;
 function compare(card:typeof desk.cards[number],primary:boolean){
   const {job,assigned,priority,reason}=card;
   const options=primary?editable:others;
   const blocked=!!assigned&&!card.material.ready;
   const missing=card.material.missing;
   const label=!assigned?"In attesa":blocked?card.material.reason==="cash"?"Cassa insufficiente":card.material.reason==="storage"?"Spazio insufficiente":"Mancano materiali":card.working?"In partenza":"In attesa sulla linea";
   return <div className="dispatch-ticket" data-testid={primary?"dispatch-target":"dispatch-peer"} data-start={!!assigned} data-working={card.working} data-job-id={job.id}>
     <label>{primary?(chosen?"Modifica":"Riservata"):"Confronta"}
     {options.length?<span className="dispatch-select"><strong aria-hidden="true">{job.client} ▾</strong><select data-testid={primary?"dispatch-job-select":"dispatch-peer-select"} value={job.id}
       onChange={e=>{
         if(primary){setChoice(e.target.value);setPeer(second?.job.id===e.target.value?job.id:second?.job.id??null)}
         else{setPeer(e.target.value);if(chosen)setChoice(chosen.id)}
       }}>
       {options.map(({job:j})=><option key={j.id} value={j.id}>{j.client} · S{j.due} · {TIER_LABEL[j.tier]}{game.jobs.some(other=>other.id!==j.id&&other.client===j.client)?" · Ordine "+(game.jobs.indexOf(j)+1):""}</option>)}
     </select></span>:<strong>{job.client}</strong>}</label>
     <small>{TIER_LABEL[job.tier]} · {job.done?job.done+"/":""}{job.batches} {job.batches===1?"lotto":"lotti"}</small>
     <strong>{job.ownProductId?"Scorte":(job.done?"Totale ":"")+euro(job.pay)}</strong>
     <small data-late={job.due<game.week}>Scadenza S{job.due}</small>
     <div><b>{label}</b>
       <small>{priority}</small>
       {assigned&&<strong>{name(assigned)}</strong>}
       {!assigned&&<small>{reason}</small>}
       {blocked&&missing&&<small>{MAT_LABEL[missing.key]} · {missing.stock}/{missing.required}</small>}
       {card.working&&card.material.cost>0&&<small>Riordino · {exactPay(card.material.cost)}</small>}
       {blocked&&<button type="button" className="ticket-stock" data-testid="dispatch-stock" onClick={()=>onStock(job)}>Apri scorte ›</button>}
     </div>
   </div>;
 }
 function preview(id:string|null){
   if(!chosen||(chosen.prefer??null)===id)return null;
   const result=previews.get(id);
   if(!result)return null;
   const changes=result.effects.map(({job,to,material,willWork})=>{
     if(!to)return job.client+" aspetta";
     const note=material?.reason==="cash"?" · manca cassa":material?.reason==="storage"?" · manca spazio":material?.reason?" · mancano materiali":!willWork?" · in attesa":material?.cost?" · riordino "+exactPay(material.cost):"";
     return job.client+" → "+name(to)+note;
   });
   if(!result.assigned&&!result.effects.some(e=>e.job.id===chosen.id))changes.unshift(chosen.client+" resta in attesa");
   const offlineNote=id&&!desk.lines.find(l=>l.id===id)?.operational?" · Linea ferma: l’ordine attenderà qui senza passare ad altre linee.":"";
   return <p className="dispatch-preview" data-testid={id?"dispatch-impact":"dispatch-auto-impact"}><b>{id?"Se usi solo questa linea":"Se lasci scegliere al campus"}</b>{(changes.length?changes.join(" · "):"Stessa assegnazione al prossimo turno")+offlineNote}</p>;
 }
 function pin(id:string|null){
   if(!chosen)return;
   setChoice(chosen.id);
   setPeer(second?.job.id??null);
   apply(pinJob(game,chosen.id,id));
 }
 return <div className="aurelia-dispatch dispatch-desk" data-testid="contract-dispatch">
  <div className="aurelia-dispatch-intro"><ContractStationArt detail station="production" icon="reactor"/>
   <strong>Prossimo turno</strong><small>{desk.cards.length?"Previsione dopo spese e consegne in arrivo.":"Nessun ordine in coda."}</small>
  </div>
  {!desk.qc&&<p className="aurelia-dispatch-note" data-warning="true">{verificationStatus(game).active?"Solo la Sala verifiche è attiva. Gli ordini ordinari aspettano il laboratorio.":"Controlli fermi. I lotti aspettano prima della consegna."}</p>}
  {desk.cards.some(c=>reservedRenewal(c.job))&&<p className="aurelia-dispatch-note">I rinnovi riservati hanno la precedenza e la linea è fissa.</p>}
  {game.rooms.filter(r=>r.type==="verification").map(r=><button type="button" className="aurelia-dispatch-secondary min-h-11" key={r.id} data-testid="dispatch-verification" onClick={()=>onRoom(r.id)}>
    Sala verifiche · {verificationStatus(game).block??(verificationStatus(game).waiting.length+" da controllare")} ›
  </button>)}
  {game.rooms.filter(r=>r.type==="automation").map(center=><button type="button" className="aurelia-dispatch-secondary min-h-11" key={center.id} data-testid="dispatch-automation" onClick={()=>onRoom(center.id)}>
    Centro di automazione · {center.automationTarget?automationStatus(game).status:"Scegli una linea"} ›
  </button>)}
  {game.rooms.filter(r=>r.type==="plant"&&r.slots.some(s=>s.item?.defId==="selettore-linea")).map(r=>
    <button key={r.id} className="aurelia-dispatch-secondary min-h-11" type="button" data-testid="dispatch-selector" onClick={()=>onRoom(r.id)}>
     {campusRoomName(game,r)} · Selettore · {r.linePolicy?selectorStatus(game,r.id)?.status:"Manuale"} ›
    </button>)}
  <LineChanges game={game} chosen={chosen} lines={desk.lines} apply={apply}/>
  {current?<div className="dispatch-pair">{compare(current,true)}{second&&compare(second,false)}</div>:
    first&&<button type="button" className="aurelia-dispatch-secondary" onClick={()=>{setChoice(editable[0]?.job.id??null);setPeer(null)}}>La commessa è uscita dalla coda. Scegli un altro ordine ›</button>}
  {chosen&&!locked&&<div className="dispatch-choice">
    {preview(null)}
    <button type="button" className="aurelia-dispatch-action" data-testid="dispatch-auto" aria-pressed={!chosen.prefer} onClick={()=>pin(null)}>{chosen.prefer?"Lascia scegliere al campus":"✓ Scelta automatica del campus"} · {chosen.client}</button>
  </div>}
  {!desk.lines.length&&<p className="aurelia-dispatch-note">Costruisci una linea produttiva per iniziare.</p>}
  {desk.lines.map(line=>{
    const active=line.running,preferred=chosen?.prefer===line.id,fit=chosen&&line.tiers.includes(chosen.tier);
    return <article key={line.id} data-testid="dispatch-line" data-room-id={line.id} data-state={!line.operational?"offline":active?"busy":"ready"} className="aurelia-dispatch-line">
      <header><AtelierIcon name="reactor"/><div><strong>{line.name}</strong><small>{!line.operational?line.why:active?"Occupata":"Operativa"}</small></div>
        {line.load!==null&&<b>≈ {line.load} sett.</b>}</header>
      <div className="aurelia-dispatch-tiers">{line.tiers.map(t=><span key={t}>{TIER_LABEL[t]}</span>)}
        {line.next&&<strong>→ {line.next.client}</strong>}</div>
      {active&&<div className="aurelia-dispatch-current"><strong>{active.client}</strong><small>{productionStatus(game,active,turn).label} · {Math.round(Math.max(0,Math.min(1,lotProgress(active)))*100)}%</small></div>}
      {line.planned.length>0&&<small className="dispatch-workload">Piano · {line.planned.length} in coda · {line.planned.map(job=>job.client+(reservedRenewal(job)?" (rinnovo)":"")).join(", ")}</small>}
      {preview(line.id)}
      <div className="aurelia-dispatch-actions">{chosen&&!locked&&<button type="button" data-testid="dispatch-pin" className="aurelia-dispatch-action" disabled={!fit} aria-pressed={preferred} onClick={()=>pin(line.id)}>{preferred?"Vincolata qui":fit?"Usa solo questa linea":"Non compatibile"}{fit&&<small> · {chosen.client}</small>}</button>}<button type="button" className="aurelia-dispatch-secondary" onClick={()=>chosen&&onResolve?onResolve(chosen,line.id):onRoom(line.id)}>Vai alla stanza</button></div>
    </article>;
  })}
 </div>;
}

function DeliveryPromise({result}:{result?:PromiseResult}){
  const receipt=promiseReceipt(result);
  if(!receipt)return null;
  return <div className="promise-outcome" data-testid="delivery-promise" data-recovery={!!receipt.recovery}>
    <strong>{receipt.text}</strong>
    {receipt.recovery&&<span>{receipt.recovery}</span>}
    {reactionText(result?.reaction)&&<span data-testid="client-response">{reactionText(result?.reaction)}</span>}
    {changeText(result?.relationshipChange)&&<span className="relationship-change" data-testid="relationship-change">{changeText(result?.relationshipChange)}</span>}
  </div>;
}

function ContractDeliveries({game,onRoom,onFinance,jobId}:{game:Game;onRoom:(id:string)=>void;onFinance:()=>void;jobId?:string}){
 const {lots,paid,terms,stock,week}=deliverySummary(game,jobId);
 const balance=paymentBreakdown(lots);
 return <div className="aurelia-dispatch aurelia-delivery-deck" data-testid="contract-deliveries">
  <div className="receipt-head"><CampusBadge name="finance"/><div><small>{week?"Rapporto · S"+week:"Consegne"}</small>
   <strong>{jobId&&lots.length?lots[0].client:lots.length===1?"1 lotto rilasciato":lots.length+" lotti rilasciati"}</strong></div></div>
  {lots.length>0&&<div className="order-path" aria-label="Consegna completata">{["Produzione","Controllo","Consegna"].map(label=><span key={label} data-state="done">✓ {label}</span>)}</div>}
  <div className="receipt-totals">
   <div><small>Incassato alla consegna</small><strong data-testid="delivery-cash" data-amount={paid}>{paid?"+":""}{exactPay(paid)}</strong></div>
   <div hidden={!terms}><small>{paid?"Valore degli altri lotti":"Valore consegnato"}</small><strong data-testid="delivery-terms" data-amount={terms}>{exactPay(terms)}</strong></div>
   {stock>0&&<div><small>Lotti a magazzino</small><strong>{stock}</strong></div>}
   {!jobId&&<div><small>Lotti scartati</small><strong data-testid="delivery-scrap">{game.productionReport?.scrapped??0}</strong></div>}
  </div>
  {balance.advance>0&&<p data-testid="delivery-advance">Già ricevuti in anticipo · {exactPay(balance.advance)}</p>}
  {balance.due>0&&<p data-testid="delivery-outstanding">Ancora da incassare · {exactPay(balance.due)}</p>}
  {balance.unknown>0&&<p>Per le vecchie commesse il valore consegnato può includere anticipi. Controlla i crediti in Bilancio.</p>}
  {!lots.length&&<p>Nessun lotto consegnato nell’ultimo turno. Qui vedrai i lotti che superano il controllo qualità.</p>}
  <button type="button" className="journey-action" data-testid="delivery-finance" onClick={onFinance}>Apri bilancio <span>{euro(game.cash)} ›</span></button>
  {lots.map((lot,index)=><article className="aurelia-delivery-ticket" key={lot.lotId} data-testid="delivery-ticket" data-lot-id={lot.lotId}>
    <div className="aurelia-delivery-seal"><AtelierIcon name="quality"/></div>
    <div className="aurelia-delivery-ticket-copy"><strong><ClientName game={game} id={lot.clientId} name={lot.client} source="delivery"/></strong><small>Lotto {lot.lotNumber??index+1} · {deliveryKind(lot)==="stock"?"In magazzino":lot.paidNow?"Incassato":lot.amountDue===0?"Già pagato":"Valore del lotto"}</small>{lot.amount>0&&<b>{lot.paidNow?"+":""}{exactPay(lot.amount)}</b>}</div>
    <DeliveryPromise result={lot.promise}/>
    {lot.clientId==="nara"&&game.nara?.start===game.week&&lot.promise&&<NaraNote game={game}/>}
    {game.rooms.some(r=>r.id===lot.roomId)&&<button type="button" className="aurelia-dispatch-secondary" onClick={()=>onRoom(lot.roomId)}>Vai alla linea</button>}
  </article>)}
  <small>Il rapporto si aggiorna ogni settimana.</small>
 </div>;
}

type JourneyLinks={
 openPriority:()=>void;
 entry:{kind:"job"|"offer";id:string}|{kind:"deliveries"|"offers"}|null;
 onResolve:(job:Job,roomId:string)=>void;
 onFinance:()=>void;
};
const invitationName = {
  expansion: "Fondi ottenuti",
  bridge: "Ordine anticipato",
  return: "Nara riparte",
};

function ContractsBoard({game,turn,apply,openPriority,onRoom,onManage,offers,jobs,quotes,onGlossary,entry,onResolve,onFinance}:JourneyLinks&{turn:LineTurn;game:Game;apply:(g:Game|string)=>void;onRoom:(id:string)=>void;onManage:()=>void;offers:Offer[];jobs:Job[];quotes:Map<string,ReturnType<typeof contractForecast>>;onGlossary?:(term:GlossaryTermId)=>void}){
  const [selection,setSelection]=useState<{kind:"offer"|"job";id:string}|null>(entry?.kind==="job"||entry?.kind==="offer"?entry:null);
  const [following,follow]=useState(()=>entry?.kind==="offer"||entry?.kind==="offers"?null:entry?.kind==="job"?entry.id:jobs.find(j=>productionStatus(game,j,turn).blocked)?.id??null);
  const [lane,setLane]=useState("offers");
  const [details,setDetails]=useState(false);
  const [operations,setOperations]=useState<"lines"|"materials"|"deliveries"|"winter"|null>(entry?.kind==="deliveries"?"deliveries":null);
  const [dispatchId,setDispatchId]=useState<string>();
  const [stockOrigin,setStockOrigin]=useState<{id:string;lot:string}>();
  function openStock(job?:Job){
    setStockOrigin(job?{id:job.id,lot:lotId(job)}:undefined);
    if(job)follow(job.id);
    setSelection(null);
    setOperations("materials");
  }
  function returnToOrder(job:Job){
    follow(job.id);
    setOperations(null);
    setSelection({kind:"job",id:job.id});
  }
  const trigger=useRef<HTMLButtonElement|null>(null);
  const track=useRef<HTMLDivElement>(null);
  const closeButton=useRef<HTMLButtonElement>(null);
  const trackDrag=useRef<{id:number;x:number;left:number;active:boolean}|null>(null);
  const dragged=useRef(false);
  const previousStations=useRef<Map<string,string>|null>(null);
  const [arrival,setArrival]=useState<{client:string;station:string;sequence:number}|null>(null);
  const arrivalSequence=useRef(0);
  const close=()=>{setSelection(null);setOperations(null);setDetails(false);requestAnimationFrame(()=>{
    const target=trigger.current?.isConnected?trigger.current:track.current;
    target?.focus({preventScroll:true});
  });};
  const selectedOffer=selection?.kind==="offer"?offers.find(o=>o.id===selection.id):undefined;
  const focus=selection?.kind==="job"?orderFocus(game,selection.id):null;
  const selectedJob=focus?.job;
  const released=focus?.station==="delivered";
  const tracked=jobs.find(j=>j.id===following);
  const currentStation=tracked?jobStation(tracked):null;
  function showStation(id:string){
    const el=track.current,target=el?.querySelector<HTMLElement>('[data-station="'+id+'"]');
    if(!el||!target)return;
    const inset=parseFloat(getComputedStyle(el).paddingLeft);
    el.scrollTo({left:el.scrollLeft+target.getBoundingClientRect().left-el.getBoundingClientRect().left-inset,behavior:"instant"});
    setLane(id);
  }
  useLayoutEffect(()=>{
    if(!currentStation)return;
    showStation(currentStation);
    const token=Array.from(track.current?.querySelectorAll<HTMLElement>("[data-job-id]")??[]).find(el=>el.dataset.jobId===following);
    if(token?.parentElement)token.parentElement.scrollTop=token.offsetTop-token.parentElement.offsetTop;
  },[currentStation,following]);
  useEffect(()=>{if(selection||operations)closeButton.current?.focus({preventScroll:true});},[selection,operations,released]);
  useEffect(()=>{if(selection&&!selectedOffer&&!selectedJob&&!released){setSelection(null);setDetails(false);}},[selection,selectedOffer,selectedJob,released]);
  const flow=productionOverview(game,turn);
  const stations=[
    {id:"offers",name:"Offerte",sub:"Nuovi ordini",icon:"contracts",jobs:[] as Job[]},
    {id:"queue",name:"In coda",sub:"Pianificazione",icon:"campus",jobs:jobs.filter(j=>j.status!=="active")},
    {id:"production",name:"Produzione",sub:"Lotti in lavorazione",icon:"reactor",jobs:jobs.filter(j=>j.status==="active"&&j.step!=="rilascio")},
    {id:"release",name:"Controllo",sub:"Rilascio qualità",icon:"quality",jobs:jobs.filter(j=>j.status==="active"&&j.step==="rilascio")}
  ] as const;
  // Only actual changes in the engine's offer/job membership trigger arrivals.
  // Never simulate a transfer on initial mount, or on mere scrolling.
  const stationSignature=JSON.stringify(stations.flatMap(station=>station.id==="offers"?offers.map(o=>[o.id,station.id,o.client]):station.jobs.map(j=>[j.id,station.id,j.client])));
  useLayoutEffect(()=>{
    const records=JSON.parse(stationSignature) as [string,string,string][];
    const current=new Map(records.map(([id,station])=>[id,station]));
    const previous=previousStations.current;previousStations.current=current;
    if(!previous)return;
    const transfers=records.filter(([id,station])=>previous.has(id)&&previous.get(id)!==station);
    if(!transfers.length){setArrival(null);return;}
    const el=track.current;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const names:Record<string,string>={offers:"Offerte",queue:"In coda",production:"Produzione",release:"Controllo qualità"};
    const order=["offers","queue","production","release"];
    if(el&&!reduced){
      for(const [id,station] of transfers){
        const token=Array.from(el.querySelectorAll<HTMLElement>("[data-job-id],[data-offer-id]")).find(node=>(node.dataset.jobId??node.dataset.offerId)===id);
        if(!token||typeof token.animate!=="function")continue;
        const direction=order.indexOf(station)>=order.indexOf(previous.get(id)!)?1:-1;
        token.animate([{transform:"translateX("+(-direction*18)+"px)",opacity:.45,filter:"brightness(1.45)"},{transform:"translateX(0)",opacity:1,filter:"brightness(1)"}],{duration:480,easing:"cubic-bezier(.16,1,.3,1)"});
      }
    }
    const last=transfers[transfers.length-1]!;
    setArrival({client:last[2],station:names[last[1]]??last[1],sequence:++arrivalSequence.current});
  },[stationSignature]);
  useEffect(()=>{if(!arrival)return;const timeout=window.setTimeout(()=>setArrival(null),4200);return()=>window.clearTimeout(timeout);},[arrival]);
  const {lots:deliveries,paid}=deliverySummary(game);
  const late=jobs.filter(j=>game.week>j.due);
  const priority=flow.blocked[0]?.job??late[0]??tracked??jobs[0];
  const priorityStatus=priority?productionStatus(game,priority,turn):null;
  const reportKey=JSON.stringify([game.productionReport?.week??null,deliveries.map(l=>l.lotId)]);
  const lastReport=useRef<string|null>(null);
  const [deliveryPulse,setDeliveryPulse]=useState(false);
  useEffect(()=>{const previous=lastReport.current;lastReport.current=reportKey;if(previous===null||previous===reportKey||deliveries.length===0){setDeliveryPulse(false);return;}setDeliveryPulse(true);const timer=window.setTimeout(()=>setDeliveryPulse(false),3600);return()=>window.clearTimeout(timer);},[reportKey]);
  const select=(kind:"offer"|"job",id:string,el:HTMLButtonElement)=>{trigger.current=el;if(kind==="job")follow(id);setOperations(null);setDetails(false);setSelection({kind,id});};
  // After the first delivery the receipt already opens the report. Leave
  // room for the new offers until the next order creates work to track.
  const choosingSecond=game.introState==="completed"&&game.stats.batches===1&&jobs.length===0&&deliveries.length>0&&offers.length>0;
  return <div data-testid="contracts-console" data-view="board" data-choosing-second={choosingSecond} className="aurelia-contract-board" onKeyDown={e=>{if(e.key==="Escape"&&(selection||operations)){e.preventDefault();e.stopPropagation();close();}}}>
    <header className="aurelia-contract-command"><div className="aurelia-contract-heading"><strong>Commesse</strong><small>{flow.busy}/{flow.lines} linee · {flow.waitingQC} al controllo · {late.length} in ritardo</small></div><div className="aurelia-contract-tools"><button type="button" data-testid="board-lines" onClick={e=>{trigger.current=e.currentTarget;setDispatchId(undefined);setSelection(null);setOperations("lines");}}><AtelierIcon name="reactor"/><span>Linee</span></button><button type="button" data-testid="board-materials" onClick={e=>{trigger.current=e.currentTarget;openStock();}}><AtelierIcon name="warehouse"/><span>Scorte</span></button><button type="button" className="aurelia-contract-manage-btn" onClick={onManage}><AtelierIcon name="contracts"/><span>Gestione</span></button></div></header>
    <div className="aurelia-contract-summary">
      {priority&&priorityStatus?<button type="button" data-testid="priority-order" className="priority-order" data-blocked={priorityStatus.blocked} onClick={e=>select("job",priority.id,e.currentTarget)}>
        <AtelierIcon name={priorityStatus.blocked?"warning":priority.step==="rilascio"?"quality":"reactor"}/>
        <span><strong>{priority.client} · {priority.done}/{priority.batches}</strong><small>{game.week>priority.due?"In ritardo · ":""}{priorityStatus.label} ›</small></span>
      </button>:<span className="line-count"><AtelierIcon name="reactor"/>Linee occupate · {flow.busy}/{flow.lines}</span>}
      <button type="button" className="aurelia-delivery-shortcut" data-testid="board-deliveries" aria-label="Apri rapporto consegne" onClick={e=>{trigger.current=e.currentTarget;setSelection(null);setOperations("deliveries");}}>
        <AtelierIcon name="quality"/>{deliveries.length?paid?"+"+euro(paid):(deliveries.length===1?"1 rilascio":deliveries.length+" rilasci"):"Consegne"}
      </button>
    </div>
    <nav className="aurelia-contract-nav" aria-label="Stazioni commesse">{stations.map((station,idx)=><button type="button" key={station.id} data-station-tab={station.id} aria-pressed={lane===station.id} onClick={()=>{follow(null);showStation(station.id);}}><i className="aurelia-station-dot" aria-hidden="true"/><span>{station.name}</span><strong>{station.id==="offers"?offers.length:station.jobs.length}</strong>{idx<stations.length-1&&<em className="aurelia-nav-chevron" aria-hidden="true">›</em>}</button>)}</nav>
    <div ref={track} data-testid="contract-board-track" className="aurelia-contract-track" tabIndex={0} role="region" aria-label="Bacheca delle commesse"
      onScroll={e=>{
        const el=e.currentTarget;
        if(el.scrollWidth<=el.clientWidth+1)return;
        const rect=el.getBoundingClientRect(),x=rect.left;
        const chosen=el.querySelector<HTMLElement>('[data-station="'+lane+'"]')?.getBoundingClientRect();
        if(chosen&&chosen.left>=rect.left-1&&chosen.right<=rect.right+1)return;
        const nearest=Array.from(el.querySelectorAll<HTMLElement>("[data-station]")).sort((a,b)=>Math.abs(a.getBoundingClientRect().left-x)-Math.abs(b.getBoundingClientRect().left-x))[0];
        if(nearest)setLane(nearest.dataset.station!);
      }}
      onKeyDown={e=>{
        if(e.target!==e.currentTarget||e.currentTarget.scrollWidth<=e.currentTarget.clientWidth+1||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
        e.preventDefault();follow(null);
        const index=stations.findIndex(s=>s.id===lane);
        const next=e.key==="Home"?0:e.key==="End"?stations.length-1:index+(e.key==="ArrowLeft"?-1:1);
        showStation(stations[Math.max(0,Math.min(next,stations.length-1))]!.id);
      }}
      onPointerDown={e=>{dragged.current=false;if(e.pointerType==="mouse"&&e.button===0)trackDrag.current={id:e.pointerId,x:e.clientX,left:e.currentTarget.scrollLeft,active:false};}}
      onPointerMove={e=>{const d=trackDrag.current;if(!d||d.id!==e.pointerId)return;if(e.buttons!==1){trackDrag.current=null;return;}const dx=e.clientX-d.x;if(!d.active&&Math.abs(dx)<7)return;d.active=true;dragged.current=true;if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.scrollTo({left:d.left-dx,behavior:"instant"});}}
      onPointerUp={()=>{trackDrag.current=null;}} onPointerCancel={()=>{trackDrag.current=null;}} onLostPointerCapture={e=>{if(e.target===e.currentTarget)trackDrag.current=null;}} onPointerLeave={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))trackDrag.current=null;}}
      onClickCapture={e=>{if(dragged.current&&e.detail!==0){e.preventDefault();e.stopPropagation();dragged.current=false;}}}>
      {stations.map(station=><section key={station.id} data-station={station.id} className="aurelia-contract-station">
        <header><ContractStationArt station={station.id} icon={station.icon}/><div><strong>{station.name}</strong><small>{station.sub}</small></div><b>{station.id==="offers"?offers.length:station.jobs.length}</b></header>
        {station.id!=="offers"&&flow.blocked.some(({job})=>jobStation(job)===station.id)&&<div className="aurelia-contract-bottleneck" role="status"><AtelierIcon name="warning"/><span>Commesse bloccate · {flow.blocked.filter(({job})=>jobStation(job)===station.id).length}</span></div>}
        <div className="aurelia-contract-tokens">
          {station.id==="offers"&&<><WinterButton game={game} onClick={e=>{trigger.current=e.currentTarget;setSelection(null);setOperations("winter")}}/><NaraNote game={game}/><NextDelivery game={game}/><PriorityEntry game={game} open={openPriority}/></>}
          {station.id==="offers"?offers.map(o=>{const q=quotes.get(o.id)!,tone=!q.feasible?"blocked":q.deadlineRisk||q.tightDeadline||q.serviceRisk?"risk":"ready",kind=contractKind(o),lotWord=o.batches===1?"lotto":"lotti";return <button key={o.id} type="button" className="aurelia-contract-token" data-testid="board-offer" data-invitation={o.story} data-offer-id={o.id} data-tone={tone} onClick={e=>select("offer",o.id,e.currentTarget)}><span className="aurelia-token-top"><strong className="aurelia-token-client">{o.client}</strong><b className="aurelia-token-value">{euro(o.pay)}</b></span><span className="aurelia-token-meta">{o.story&&<span className="aurelia-token-tag" data-kind="story">{invitationName[o.story]}</span>}{o.intro&&<span className="aurelia-token-tag">Primo ordine</span>}{!o.intro&&kind==="rush"&&<span className="aurelia-token-tag" data-kind="rush">Urgente</span>}{!o.intro&&kind==="specialist"&&<span className="aurelia-token-tag" data-kind="specialist">Specialistico</span>}<span>{TIER_LABEL[o.tier]} · {o.batches} {lotWord}</span></span><span className="quote-gain" data-loss={(q.profit??0)<0}>{q.profit===null?"Costi da stimare":(q.profit<0?"Perdita stimata ":"Guadagno stimato ")+euro(Math.abs(q.profit))}</span><span className="aurelia-token-foot"><em className="aurelia-token-status" data-tone={tone}><AtelierIcon name={tone==="blocked"?"blocked":tone==="risk"?"warning":"check"}/>{!q.feasible?"Non pronto":q.deadlineRisk?"A rischio":q.tightDeadline?"Tempi stretti":q.serviceRisk?"Rischio fermo":"Pronto"}</em><span className="aurelia-token-due">{q.expectedWeeks!==null?("Stima "+q.expectedWeeks+" · "):""}Limite {o.dueWeeks} sett.</span></span></button>}):station.jobs.map(j=>{const status=productionStatus(game,j,turn),late=j.due!==undefined&&game.week>j.due,tone=status.blocked?"blocked":late?"risk":"ready",progress=Math.max(0,Math.min(1,lotProgress(j)));return <button key={j.id} type="button" data-testid="board-job" data-job-id={j.id} data-following={following===j.id} data-tone={tone} className="aurelia-contract-token" onClick={e=>select("job",j.id,e.currentTarget)}><span className="aurelia-token-top"><strong className="aurelia-token-client">{j.client}</strong><b className="aurelia-token-value">{j.done??0}/{j.batches}</b></span><span className="aurelia-token-meta"><span>{j.ownProductId?"Prodotto proprio":j.partnershipId?"Partnership":reservedRenewal(j)?"Riservata":j.renewalOf?"Rinnovo":TIER_LABEL[j.tier]} · {dueLabel(game,j)}</span></span><span className="aurelia-token-foot"><em className="aurelia-token-status" data-tone={tone}><AtelierIcon name={tone==="blocked"?"blocked":tone==="risk"?"warning":j.status==="active"?"clock":"check"}/>{status.label}</em>{j.status==="active"&&<span className="aurelia-token-pct">{Math.round(progress*100)}%</span>}</span>{j.status==="active"&&<i className="aurelia-contract-progress" role="progressbar" aria-label="Avanzamento lotto" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)}><b style={{width:progress*100+"%"}}/></i>}</button>})}
          {(station.id==="offers"?offers.length:station.jobs.length)===0&&<div className="aurelia-contract-empty"><AtelierIcon name={station.icon}/><span>{station.id==="offers"?"Nessuna nuova offerta":"Nessuna commessa in questa fase"}</span></div>}
        </div>
      </section>)}
    </div>
    {arrival&&!deliveries.length&&!selection&&!operations&&<div key={arrival.sequence} className="aurelia-contract-arrival" data-testid="contract-arrival" role="status"><AtelierIcon name="contracts"/><strong>{arrival.client}</strong><span> → {arrival.station}</span></div>}
    {deliveries.length>0&&<button type="button" className="aurelia-contract-delivery" data-testid="board-delivery" data-fresh={deliveryPulse} onClick={e=>{trigger.current=e.currentTarget;setOperations("deliveries");setSelection(null);}}>
      <CampusBadge name="finance"/><span>{deliveries.length} {deliveries.length===1?"lotto rilasciato":"lotti rilasciati"}</span><strong>{paid?"Incasso +"+euro(paid):"Vedi rapporto"} ›</strong>
    </button>}
    {(selectedOffer||selectedJob||operations||released)&&<aside key={operations??(released?"receipt":"order")} className="aurelia-contract-drawer" data-testid="contract-board-drawer" aria-label="Scheda commessa"><header><strong>{operations==="winter"?"Inverno della Riviera":operations==="lines"?"Linee produttive":operations==="materials"?"Scorte materiali":released?"Lotto rilasciato":operations==="deliveries"?"Rapporto consegne":selectedOffer?.intro?"Primo ordine":selectedOffer?"Offerta commerciale":"Ordine di produzione"}</strong>{selectedOffer?.intro&&offers.length>1&&<button type="button" className="first-compare" data-testid="compare-offers" onClick={close}>Altre offerte</button>}<button ref={closeButton} type="button" onClick={close} aria-label="Chiudi scheda commessa"><X size={20}/></button></header>{selectedOffer&&<Letter key={selectedOffer.id} game={game} onRoom={onRoom} offer={selectedOffer} estimate={quotes.get(selectedOffer.id)!} open={details} apply={apply} onGlossary={onGlossary} toggle={()=>setDetails(v=>!v)} signed={accepted=>{if(accepted)follow(selectedOffer.id);close();}}/>}
      {selectedJob&&<JobCard game={game} turn={turn} onStock={openStock} job={selectedJob} apply={apply} onDispatch={()=>{follow(selectedJob.id);setDispatchId(selectedJob.id);setSelection(null);setOperations("lines")}} onRoom={id=>onResolve(selectedJob,id)} onFinance={onFinance}/>}
      {selectedJob&&focus?.receipt.lots.length?<ContractDeliveries game={game} jobId={selectedJob.id} onFinance={onFinance} onRoom={onRoom}/>:null} {operations==="winter"&&<WinterPanel game={game} apply={apply} onMaterials={()=>openStock()} onRush={(id,el)=>select("offer",id,el)}/>} {operations==="lines"&&<ContractDispatch turn={turn} onStock={openStock} initialJob={dispatchId} game={game} apply={apply} onRoom={onRoom} onResolve={onResolve}/>} {operations==="materials"&&<ContractMaterials game={game} turn={turn} apply={apply} origin={stockOrigin} onReturn={returnToOrder} onRoom={(id,job)=>job?onResolve(job,id):onRoom(id)} jobs={jobs}/>} {(operations==="deliveries"||released)&&<ContractDeliveries game={game} jobId={released?selection?.id:undefined} onRoom={onRoom} onFinance={onFinance}/>}</aside>}
  </div>;
}

function Deals({ game, apply, onRoom, onGlossary, ...links }: JourneyLinks & { game: Game; apply: (g: Game | string) => void; onRoom:(id:string)=>void; onGlossary?:(term:GlossaryTermId)=>void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [view,setView]=useState<"board"|"management">("board");
  const [section,setSection]=useState("production-overview");
  const lanes=useRef<HTMLDivElement>(null);
  const [target,setTarget]=useState<{id:string;revision:number}>();
  const turn=useMemo(()=>previewLineTurn(game),[game]);
  const [stockOrigin,setStockOrigin]=useState<{id:string;lot:string}>();
  const [backTo,setBackTo]=useState<string>();
  function openStock(job:Job){
    setStockOrigin({id:job.id,lot:lotId(job)});
    showSection("contract-stock");
  }
  useLayoutEffect(()=>{
    if(section==="contract-stock"&&stockOrigin){
      lanes.current?.querySelector<HTMLButtonElement>('[data-testid="materials-return"]')?.focus({preventScroll:true});
    }
    if(!backTo||section!=="production-overview")return;
    const card=Array.from(lanes.current?.querySelectorAll<HTMLElement>("#contract-jobs [data-job-id]")??[]).find(e=>e.dataset.jobId===backTo);
    if(card){
      const group=card.closest("details");
      if(group)group.open=true;
      card.scrollIntoView({block:"center"});
      card.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({preventScroll:true});
    }
    setBackTo(undefined);
  },[section,stockOrigin,backTo]);
  useLayoutEffect(()=>{
    if(!target)return;
    const field=lanes.current?.querySelector<HTMLSelectElement>('[data-testid="dispatch-job-select"]');
    field?.scrollIntoView({block:"center"});
    field?.focus({preventScroll:true});
  },[target]);
  function showSection(id:string){
    setSection(id);
    lanes.current?.querySelectorAll(".atelier-lane").forEach(lane=>{lane.scrollTop=0});
  }
  const clients = [...(game.clients ?? [])].sort((a,b)=>Number(!!standing(b).suspended)-Number(!!standing(a).suspended));
  const flow=productionOverview(game,turn);
  const jobs = [...game.jobs].sort((a, b) => (a.status === b.status ? (a.due ?? 0) - (b.due ?? 0) : a.status === "active" ? -1 : 1));
  const quotes=new Map(game.offers.map(o=>[o.id,contractForecast(game,o)]));
  const rank=(o:Offer)=>o.story?-1:o.intro?0:!quotes.get(o.id)?.feasible?4:quotes.get(o.id)?.deadlineRisk?3:contractKind(o)==="routine"?1:2;
  const offers=[...game.offers].sort((a,b)=>rank(a)-rank(b)||a.expires-b.expires||a.id.localeCompare(b.id));
  const activeCount=jobs.filter(j=>j.status==="active").length;
  const lateCount=jobs.filter(j=>j.due!==undefined&&game.week>j.due).length;
  const sections=[{id:"production-overview",label:"Linee",count:flow.lines,icon:Box},{id:"contract-offers",label:"Offerte",count:offers.length,icon:ScrollText},{id:"contract-clients",label:"Clienti",count:clients.length,icon:Users},{id:"contract-stock",label:"Scorte",count:undefined,icon:Box}];
  if(view==="board")return <ContractsBoard {...links} turn={turn} game={game} apply={apply} onRoom={onRoom} onGlossary={onGlossary} offers={offers} jobs={jobs} quotes={quotes} onManage={()=>setView("management")}/>;
  return (
    <div data-testid="contracts-console" data-view="management" data-section={section} className="aurelia-deals atelier-console atelier-contracts dispatch-management mx-auto">
      <div className="dispatch-toolbar">
        <button type="button" className="dispatch-back" aria-label="Torna alla bacheca" onClick={()=>setView("board")}>‹ <span>Bacheca</span></button>
        <nav className="dispatch-tabs" aria-label="Sezioni contratti">{sections.map(({id,label,count,icon:Icon})=>
          <button type="button" key={id} aria-pressed={section===id} onClick={()=>{setStockOrigin(undefined);showSection(id);}}>
            <Icon size={18} aria-hidden="true"/><span>{label}</span>{count!==undefined&&<b>{count}</b>}
          </button>)}</nav>
      </div>
      <div className="atelier-workspace-lanes" ref={lanes}><div data-testid="contracts-operations-lane" className="atelier-lane">
      <section data-testid="production-overview" className="aurelia-flow-overview rounded-2xl border border-line bg-card p-3">
        <div className="aurelia-deals-section-head"><h3 className="font-display text-xl">Produzione</h3><span data-testid="production-late-count" data-warning={lateCount>0}>{lateCount} in ritardo</span></div>
        <div className="aurelia-flow-metrics mt-2 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-paper p-2"><p className="text-xs text-mist">Linee occupate</p><strong>{flow.busy}/{flow.lines}</strong></div>
          <div className="rounded-xl bg-paper p-2"><p className="text-xs text-mist">Ordini in coda</p><strong>{flow.queued}</strong></div>
          <div className="rounded-xl bg-paper p-2"><p className="text-xs text-mist">In attesa di controllo</p><strong>{flow.waitingQC}</strong></div>
          <div className="rounded-xl bg-paper p-2"><p className="text-xs text-mist">Controlli / sett.</p><strong>{flow.capacity.toFixed(2).replace(".",",")}</strong></div>
        </div>
        {flow.blocked.length>0?<p className="mt-2 text-sm text-amber">{flow.blocked[0]!.job.client}: {flow.blocked[0]!.status.detail}</p>:<p className="mt-2 text-xs text-mist">{flow.waitingQC?"I controlli smaltiscono la coda.":"Nessun ordine bloccato."}</p>}
      </section>
      <ContractDispatch turn={turn} onStock={openStock} key={target?.revision} initialJob={target?.id} game={game} apply={apply} onRoom={onRoom} onResolve={links.onResolve}/>
      <section id="contract-jobs" data-testid="contract-jobs" className="aurelia-deals-section grid gap-2">
        <div className="aurelia-deals-section-head"><h3>Commesse</h3><span>{activeCount} attive · {jobs.length-activeCount} in coda</span></div>
        {game.productionReport?.deliveries.map(lot=><div key={lot.lotId} className="dispatch-delivery">{lot.client} · {deliveryKind(lot)==="stock"?"In magazzino":lot.paidNow?"Incassato "+euro(lot.amount):lot.amountDue===0?"Già pagato":lot.amountDue!==undefined?"Da incassare "+euro(lot.amountDue):"Valore "+euro(lot.amount)}</div>)}
        {jobs.length ? jobs.map(job=>{
          const card=<JobCard turn={turn} onStock={openStock} onDispatch={()=>setTarget(old=>({id:job.id,revision:(old?.revision??0)+1}))} game={game} job={job} apply={apply} onRoom={id=>links.onResolve(job,id)} onFinance={links.onFinance}/>;
          return job.status==="active"?<div key={job.id}>{card}</div>:<details key={job.id}><summary>{job.client} · {dueLabel(game,job)}</summary>{card}</details>;
        }) : <button className="journey-action" type="button" onClick={()=>showSection("contract-offers")}>Scegli un ordine ›</button>}
      </section>
      </div><div data-testid="contracts-commercial-lane" className="atelier-lane">
      <section data-testid="contract-offers" className="aurelia-deals-section grid gap-3">
        <div className="aurelia-deals-section-head"><h3 className="font-display text-2xl">Nuovi ordini</h3><span>{offers.length} offerte</span></div>
        {offers.length ? offers.map((offer) => (
          <Letter key={offer.id} game={game} onRoom={onRoom} offer={offer} estimate={quotes.get(offer.id)!} open={open === offer.id} apply={apply} onGlossary={onGlossary} toggle={() => setOpen(open === offer.id ? null : offer.id)} signed={accepted=>{setOpen(null);if(accepted)showSection("production-overview")}} />
        )) : <p className="text-sm text-mist">Il tavolo è vuoto. Le case riscrivono entro un paio di settimane.</p>}
      </section>

      <section data-testid="contract-clients" className="aurelia-deals-section grid gap-2">
        <h3 className="font-display text-2xl">Clienti</h3>
        <ClientLoad game={game}/>
        <div className="dispatch-clients">
          {clients.map((client) => (
            <ClientTile key={client.id} client={client}>
              <TrustPips trust={client.trust} />
            </ClientTile>
          ))}
        </div>
      </section>

      <section className="dispatch-processes grid gap-2">
        <h3>Processi di sito</h3>
        <p>Quando conosci almeno il 50% di un processo, puoi usarlo per un tuo progetto. Parti dalla Selezione e salti la Scoperta.</p>
        {(game.processes ?? []).length === 0 ? <p className="text-sm text-mist">Ancora nessun processo. Firma una busta.</p> : null}
        {(game.processes ?? []).map((proc) => {
          const block = proc.house ? null : houseGate(game, proc.id);
          return (
            <article key={proc.id} className="dispatch-process">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal">{proc.house ? "In casa" : TIER_LABEL[proc.tier]}</p>
              <h4 className="mt-1 font-display text-2xl leading-none">{proc.name}</h4>
              <p className="mt-1 text-sm text-mist">{proc.runs} lotti puliti · {proc.scrap} scarti · noto al {Math.round(proc.known)}%</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-teal" style={{ width: `${Math.min(100, proc.known)}%` }} />
              </div>
              {proc.house ? <p className="mt-2 text-sm">La linea lo ricorda ancora. La pagina è nel quaderno.</p> : block ? <p className="mt-2 text-sm text-amber">{block}</p> : (
                <button type="button" className="mt-3 min-h-12 w-full rounded-full bg-ink font-semibold text-card" onClick={() => apply(takeProcess(game, proc.id))}>Porta in casa · 80 mila € · 6 scienza</button>
              )}
            </article>
          );
        })}
      </section>

      <section data-testid="contract-stock">
        <ContractMaterials key={stockOrigin?.lot??"all"} game={game} turn={turn} apply={apply} origin={stockOrigin}
          onReturn={job=>{setBackTo(job.id);showSection("production-overview");}}
          onRoom={(id,job)=>job?links.onResolve(job,id):onRoom(id)} jobs={jobs}/>
      </section>
      </div></div>
    </div>
  );
}

function TrustPips({ trust }: { trust: number }) {
  const n = Math.max(0, Math.min(5, Math.round(trust / 20)));
  return (
    <span className="mt-1 flex gap-0.5" aria-label={`fiducia ${n} su 5`}>
      {Array.from({ length: 5 }, (_, i) => <span key={i} className={`h-1.5 w-2 rounded-full ${i < n ? "bg-teal" : "bg-line"}`} />)}
    </span>
  );
}

function BatchRail({ job, light }: { job: Job; light?: boolean }) {
  const done = job.done ?? 0;
  const progress = lotProgress(job);
  return (
    <div className="aurelia-batch-rail flex gap-1.5" role="img" aria-label={`${done} di ${job.batches} lotti consegnati`}>
      {Array.from({ length: job.batches }, (_, i) => {
        const pct = i < done ? 100 : i === done ? Math.round(Math.min(1, progress) * 100) : 0;
        const ink = light ? "#e7c27a" : "#1b7a64";
        const rest = light ? "rgba(255,255,255,0.16)" : "rgba(18,38,44,0.1)";
        return <span key={i} className="h-2.5 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${ink} ${pct}%, ${rest} ${pct}%)` }} />;
      })}
    </div>
  );
}

function dueLabel(game: Game, job: Job) {
  const due = job.due ?? game.week + (job.dueWeeks ?? 8);
  const left = due - game.week;
  if (left > 1) return `entro ${left} sett.`;
  if (left === 1) return "entro una settimana";
  if (left === 0) return "scade questa settimana";
  return left === -1 ? "in ritardo di una settimana" : `in ritardo di ${-left} sett.`;
}

function JobCard({ game, turn, job, apply, onRoom,onFinance,onDispatch,onStock }: {turn:LineTurn;onStock:(job:Job)=>void;onDispatch:()=>void;onFinance?:()=>void; game: Game; job: Job; apply: (g: Game | string) => void; onRoom:(id:string)=>void }) {
  const status=productionStatus(game,job,turn);
  const supplies=(status.issue==="manual"||status.issue==="cash"||status.issue==="storage")&&<div className="job-supplies">
    <button type="button" className="journey-action" data-testid="job-stock" onClick={()=>onStock(job)}><AtelierIcon name="warehouse"/>Apri scorte · {job.client} ›</button>
    {status.issue==="manual"&&<button data-testid="restore-auto-buy" type="button" onClick={()=>apply(setAutoBuy(game,true))}>Attiva riordino per tutto il campus</button>}
  </div>;
  const late = game.week > (job.due ?? game.week);
  const source=lineSwitchSource(game,job.id);
  const commitment=job.promise&&<p data-testid="job-promise" className="promise-job">
    <AtelierIcon name={late||status.blocked?"warning":job.promise==="quality-v1"?"quality":"clock"}/>
    {job.recoveryOrder?"Prova di rientro · ":job.extraWeek?"Settimana extra · ":""}{job.promise==="quality-v1"?"Senza scarti":job.promise==="date-v1"?"La data conta":"Consegna promessa"} · {late?"Scadenza superata":"Settimana "+job.due}
  </p>;
  const room = game.rooms.find((r) => r.id === job.roomId);
  const lines = deskLines(game, job.tier).filter((line) => line.fit);
  const destination=status.roomId?game.rooms.find(r=>r.id===status.roomId):null;
  const action=destination?<button type="button" data-testid="resolve-order" className="journey-action" onClick={()=>onRoom(destination.id)}>
    <CampusBadge name="campus"/>{status.blocked?"Intervieni":"Apri"} · {campusRoomName(game,destination)} ›
  </button>:status.issue==="cash"&&onFinance?<button type="button" className="journey-action" onClick={onFinance}>Apri bilancio ›</button>:null;
  if (job.status === "active") {
    return (
      <article data-testid="active-job" data-job-id={job.id} data-blocked={status.blocked} data-late={late} className="aurelia-job-active dossier px-4 py-3">
        <div className="job-progress">
        <p className="job-kicker">Lotto {(job.done??0)+1} di {job.batches} · {TIER_LABEL[job.tier]}</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <h4 className="font-display text-2xl leading-none"><ClientName game={game} id={job.ownProductId?undefined:job.clientId} name={job.client} source="job" order={job.id}/></h4>
          <p className="aurelia-lot-count"><strong>{job.done}/{job.batches}</strong><small>lotti consegnati</small></p>
        </div>
        {commitment}
        <div className="mt-3"><BatchRail job={job} light /><p className="aurelia-lot-progress">Lotto corrente · {Math.round(Math.max(0,Math.min(1,lotProgress(job)))*100)}%</p></div>
        <div className="mt-2 grid grid-cols-3 gap-1 text-center text-xs font-semibold">
          {["Produzione","Controllo","Consegna"].map((label,index)=>{
            const stage=job.step==="rilascio"?1:0;
            return <span key={label} aria-current={index===stage?"step":undefined} className={`aurelia-lot-stage rounded-lg py-2 ${index<stage?"bg-teal text-card":index===stage?"bg-amber text-ink":"bg-white/10 text-white/70"}`}>{label}</span>;
          })}
        </div>
        <p className="mt-1 text-xs text-white/70">{room?roomDef(room.type).name:"Linea"} · {dueLabel(game,job)}{job.scrap?` · ${job.scrap} scarti`:""}</p>
        </div>
        <div className="job-response">
        <div className="job-signal"><ContractStationArt detail key={job.step==="rilascio"?"release":"production"} station={job.step==="rilascio"?"release":"production"} icon={job.step==="rilascio"?"quality":"reactor"}/><strong>{status.label}</strong></div>
        <p className="text-sm text-white/80">{status.detail}</p>
        {action}
        </div>
        <RenewalPanel game={game} job={job} apply={apply}/>
        {supplies}
      </article>
    );
  }
  return (
    <article data-testid="queued-job" data-job-id={job.id} data-late={late} className="aurelia-job-queued letter queue px-4 py-3 pl-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber">In coda · {SHAPE_LABEL[job.shape] ?? TIER_LABEL[job.tier]}</p>
      <h4 className="mt-1 font-display text-2xl leading-none"><ClientName game={game} id={job.ownProductId?undefined:job.clientId} name={job.client} source="job" order={job.id}/></h4>
      {commitment}
      <p className={`mt-1 text-sm ${late||status.blocked ? "text-amber" : "text-mist"}`}>{dueLabel(game, job)} · {status.detail}</p>
      {supplies}
      {status.blocked&&action}
      {reservedRenewal(job)?<><p data-testid="reserved-line" className="mt-2 text-sm font-bold">Rinnovo · prossima finestra riservata su {lines.find(l=>l.id===job.prefer)?.name??"linea in attesa"}</p><ReleaseReservation game={game} job={job} apply={apply}/></>:lines.length ? (
        <button type="button" className="journey-action" data-testid="compare-job" onClick={onDispatch}>
          <AtelierIcon name="reactor"/> {source?"Dopo "+source.client+" · Vedi cambio":(lines.find(line=>line.id===job.prefer)?.name??"Prima linea libera")+" · Confronta"} ›
        </button>
      ) : <p className="mt-2 text-sm text-mist">Resta fermo finché non costruisci la linea giusta.</p>}
    </article>
  );
}

function Letter({game,offer:original,estimate:standard,open,apply,toggle,signed,onGlossary,onRoom}:{onRoom:(id:string)=>void;game:Game;offer:Offer;estimate:ReturnType<typeof contractForecast>;open:boolean;apply:(g:Game|string)=>void;toggle:()=>void;signed:(accepted?:boolean)=>void;onGlossary?:(term:GlossaryTermId)=>void}){
  const [flexible,setFlexible]=useState(false);
  const alternative=useMemo(()=>flexTerms(original),[original]);
  const offer=flexible&&alternative?alternative:original;
  const estimate=offer===original?standard:contractForecast(game,offer);
  const queue=useMemo(()=>standard.feasible?orderQueueRisk(game,offer):undefined,[game,offer,standard.feasible]);
  const kind=contractKind(offer),label=offer.story?invitationName[offer.story]:offer.intro?"Primo ordine":kind==="routine"?"Ordinario":kind==="rush"?"Urgente":"Specialistico";
  const service=estimate.serviceRisk;
  const ready=estimate.feasible&&!estimate.deadlineRisk&&!estimate.tightDeadline&&!service;
  const status=!estimate.feasible?"Prepara il campus":estimate.deadlineRisk?"Rischio di ritardo":estimate.tightDeadline?"Tempi stretti · Nessuna settimana di riserva":service?"Rischio di fermo":queue?"Consegna in tempo secondo la stima":"Pronto da accettare";
  const client=game.clients.find(c=>c.id===offer.clientId);
  const left=Math.max(0,offer.expires-game.week);
  const clauses=offer.clauses;
  const priority=promiseFor(offer);
  const riskId=estimate.riskRoomId??service?.roomId;
  const riskRoom=riskId&&game.rooms.find(r=>r.id===riskId);
  return <article data-testid={`offer-${offer.tier}`} data-offer-id={offer.id} data-contract-kind={kind} data-intro={offer.intro?"true":"false"} data-readiness={ready?"ready":estimate.feasible?"risk":"blocked"} className="aurelia-offer rounded-2xl border border-line bg-card p-3 shadow-sm">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className={`text-xs font-bold uppercase tracking-wide ${kind==="rush"?"text-amber":"text-teal"}`}>{label}</p>
        <h4 className="font-display text-2xl leading-tight"><ClientName game={game} id={offer.clientId} name={offer.client} source="offer" order={offer.id}/></h4>
        <p className="text-xs text-mist">{TIER_LABEL[offer.tier]}{client&&!offer.intro&&<> · <span data-testid="offer-rank">{rankLabels[standing(client).level]}</span></>}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="aurelia-offer-value font-display text-2xl text-teal">{exactPay(offer.pay)}</p>
        <p className="text-xs text-mist">{offer.intro?"Incasso · ":""}{offer.batches} {offer.batches===1?"lotto":"lotti"}</p>
      </div>
    </div>
    {offer.story&&<InvitationTerms game={game} offer={offer}/>}
    {priority&&<p className="promise-quote" data-testid="offer-promise">
      {!offer.story&&priority!=="service-v1"&&<strong>{"«"+clientIdentity(offer.clientId).quote+"»"} </strong>}
      {offer.clientDeal&&!offer.story?<span data-testid="client-terms">{dealText(offer.clientDeal)}</span>:promiseTerms(priority)}
    </p>}
    {(offer.intro||(kind!=="routine"&&offer.clientDeal!=="urgent"))&&<p className="mt-2 text-sm">{offer.intro?"Consegna un lotto senza scarti casuali.":kind==="rush"?"Premio per la rapidità già incluso.":"Pagano di più e chiedono più qualità."}</p>}
    {alternative&&<button type="button" data-testid="offer-flex" className="client-flex" aria-pressed={flexible} onClick={()=>setFlexible(value=>!value)}>
      <span aria-hidden="true">{flexible?"✓":"+"}</span>
      <strong>{flexible?"Settimana extra scelta":"Una settimana in più"}</strong>
      <b>−{exactPay(original.pay-alternative.pay)}</b>
    </button>}
    <div className="aurelia-offer-kpis mt-2 grid grid-cols-2 gap-2 text-sm">
      <div className="offer-forecast" data-loss={(estimate.profit??0)<0}><CampusBadge name="finance"/><span>Margine dopo i costi<strong>{estimate.margin===null?"Da stimare":Math.round(estimate.margin)+"%"}</strong></span><b>{estimate.profit===null?"—":exactPay(estimate.profit)}</b></div>
      <div className="aurelia-offer-kpi rounded-xl bg-paper p-2"><p className="text-xs text-mist">Entro</p><strong>{offer.dueWeeks} sett.</strong></div>
      <div className="aurelia-offer-kpi rounded-xl bg-paper p-2"><p className="text-xs text-mist">{service?"Stima senza fermi":"Tempo stimato"}</p><strong>{estimate.expectedWeeks===null?"Non pronto":estimate.expectedWeeks+" sett."}</strong></div>
    </div>
    <div className={`aurelia-offer-readiness mt-2 rounded-xl p-2 text-sm ${ready?"is-ready":"is-attention"}`}>
      <p data-testid="contract-readiness" className="aurelia-offer-readiness-title font-semibold"><AtelierIcon name={ready?"check":!estimate.feasible?"blocked":"warning"}/><span>{status}</span></p>
      {service&&<p className="text-xs" data-testid="offer-service-risk">Senza manutenzione, fra {service.workTurns===1?"un turno":service.workTurns+" turni"} di lavoro la linea si ferma per {service.downtime} settimane.</p>}
      {riskRoom?<button className="promise-risk" type="button" data-testid="offer-risk-link" onClick={()=>onRoom(riskRoom.id)}>
        {riskRoom.type==="qc"?"Verifica i controlli":"Verifica la linea"} · {campusRoomName(game,riskRoom)} <span aria-hidden="true">›</span>
      </button>:!ready&&<p className="text-xs">{estimate.blockedReason??"Libera una linea o accelera i controlli prima di accettare."}</p>}

    </div>
    <WaitingTime game={game} weeks={estimate.expectedWeeks}/>
    <OfferPriority game={game} offer={offer}/>
    {queue&&<button type="button" className="queue-preview" data-testid="offer-queue-warning" onClick={()=>onRoom(queue.roomId)}>
      <span>Con la firma rischi <strong>{queue.waiting} lotti in attesa dei controlli</strong> alla settimana {queue.week}.</span>
      <strong>Apri laboratorio ›</strong>
    </button>}
    {clauses.penalty&&<p className="mt-1 text-xs text-mist" data-testid="late-penalty">Se consegni in ritardo paghi {exactPay(latePenaltyFor(offer,game))} una sola volta.{!offer.contractKind?" Possibile penale per scarto.":""}</p>}
    <p className="mt-1 text-xs text-mist">{offer.intro?"Se firmi un altro ordine, questo scompare.":left===0?"Ultima settimana per firmare.":`Firma entro la settimana ${offer.expires}.`}</p>
    {!offer.intro&&game.introState==="available"&&game.offers.some(o=>o.intro)&&
      <p className="first-order-warning" data-testid="lose-first-order">Firmando rinunci al primo ordine senza scarti casuali.</p>}
    <div className="aurelia-offer-actions mt-3 grid grid-cols-2 gap-2">
      <button type="button" className="aurelia-offer-secondary min-h-11 rounded-xl border border-line text-sm" aria-expanded={open} onClick={()=>{soundClick();toggle();}}>{open?"Meno dettagli":"Dettagli"}</button>
      <button data-testid="sign-offer" type="button" disabled={!estimate.feasible||offer.expires<game.week} className="aurelia-offer-accept min-h-11 rounded-xl bg-teal font-semibold text-card disabled:opacity-50" onClick={()=>{const next=acceptOffer(game,offer.id,offer!==original);if(next!==game){soundClick();signed(true);apply(next);}}}>Accetta</button>
    </div>
    {open&&<div className="mt-2 grid gap-2 border-t border-line pt-2 text-sm">
      {alternative&&<p>Il cliente ti lascia scegliere fino alla firma. In {original.dueWeeks} settimane incassi {exactPay(original.pay)}, in {alternative.dueWeeks} settimane {exactPay(alternative.pay)}.</p>}
      {queue&&<p>La stima confronta i prossimi quattro turni con e senza questo ordine, a parità di squadra e attrezzature.</p>}
      {game.jobs.length>0&&<ClientLoad game={game} offer={offer}/>}
      <p>Ricavo totale <strong>{exactPay(offer.pay)}</strong></p>
      <p>Per ogni lotto · {(["api","solvent","eccipient","vials"] as const).filter(k=>offer[k]>0).map(k=>MAT_LABEL[k]+" "+offer[k]).join(" · ")}</p>
      <p>Rischio di scarto per lotto · {(estimate.risk*100).toFixed(1).replace(".",",")}%</p>
      {onGlossary&&<GlossaryLink term="rischio-scarti" label="Cosa succede se un lotto viene scartato?" onOpen={onGlossary}/>}
      <p>Costi stimati · {estimate.expectedCost===null?"—":exactPay(estimate.expectedCost)}</p>
      {estimate.profit!==null&&<p><strong>{estimate.profit<0?"Perdita stimata":"Guadagno stimato"} · {exactPay(Math.abs(estimate.profit))}</strong></p>}
      {!offer.contractKind&&<><p className="text-xs text-mist">Condizioni della vecchia offerta</p>{CLAUSES.map(clause=><button key={clause.key} type="button" aria-pressed={clauses[clause.key]} className={`min-h-11 rounded-xl border border-line p-2 text-left ${clauses[clause.key]?"bg-teal/10":"bg-paper"}`} onClick={()=>apply(tuneOffer(game,offer.id,clause.key))}>{clause.name} · {clause.text}</button>)}</>}
      <button data-testid="decline-offer" type="button" className="min-h-11 rounded-xl border border-line text-mist" onClick={()=>{soundClick();signed();apply(declineOffer(game,offer.id));}}>Rifiuta senza penalità</button>
    </div>}
  </article>;
}

function ResearchStrategyPanel({game,onDossier}:{game:Game;onDossier:(id:string)=>void}){
 const strategy=researchStrategy(game);
 return <details className="aurelia-inspector-disclosure aurelia-strategy-panel" data-testid="research-strategy">
  <summary><span><strong>Decisioni strategiche</strong><small>{strategy.ready} programmi con alternative disponibili · Cassa {euro(strategy.cash)}</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary>
  <div className="grid gap-2">
   <p className="text-sm text-mist">Confronta le alternative per ogni programma. Ogni saldo parte dalla cassa attuale ed esclude eventuali premi.</p>
   {strategy.projects.length===0&&<p data-testid="strategy-empty" className="text-sm text-mist">Nessun programma da confrontare. Avvia un progetto di ricerca.</p>}
   {strategy.projects.map(row=><article key={row.program.id} className="aurelia-strategy-project" data-testid={"strategy-"+row.program.id}>
    <header><div><strong>{row.program.code}</strong><small>{row.program.indication} · {STAGE_LABEL[row.program.stage]}</small></div><button type="button" className="aurelia-strategy-link" onClick={()=>onDossier(row.program.id)}>Apri dossier</button></header>
    <div className="aurelia-strategy-options">
     {row.advance&&<section data-testid="strategy-advance" data-blocked={!!row.advance.blocked}><h5>Prosegui lo sviluppo</h5><small>Verso {STAGE_LABEL[row.advance.stage]}</small><dl><div><dt>Investimento</dt><dd>{euro(row.advance.total)}</dd></div>{row.advance.materials>0&&<div><dt>Di cui riordino</dt><dd>{euro(row.advance.materials)}</dd></div>}<div><dt>Cassa dopo successo</dt><dd>{euro(row.advance.cashAfterSuccess)}</dd></div>{row.advance.risk>0&&<><div><dt>Rischio del passaggio</dt><dd>{Math.round(row.advance.risk*100)}%</dd></div><div><dt>Cassa se fallisce</dt><dd>{euro(row.advance.cashAfterFailure??strategy.cash)}</dd></div></>}</dl>{row.advance.blocked&&<p className="text-sm text-amber">{row.advance.blocked}</p>}</section>}
     {row.license&&<section data-testid="strategy-license" data-blocked={!!row.license.blocked}><h5>Cedi in licenza</h5><small>Rinuncia al programma</small><dl><div><dt>Incasso</dt><dd>{euro(row.license.payment)}</dd></div><div><dt>Cassa dopo cessione</dt><dd>{euro(row.license.cashAfter)}</dd></div></dl>{row.license.blocked&&<p className="text-sm text-amber">{row.license.blocked}</p>}</section>}
     {row.launch&&<section data-testid="strategy-launch"><h5>Lancia sul mercato</h5><p className="text-sm text-mist">Il programma approvato può diventare un prodotto commerciale. Il lancio non addebita un costo diretto; i ricavi futuri dipendono dal mercato.</p></section>}
     {!row.advance&&!row.license&&!row.launch&&<p className="text-sm text-mist">Nessun investimento o cessione disponibile in questa fase.</p>}
    </div>
   </article>)}
  </div>
 </details>;
}
type StudyTrip={id:TechId;programId:string|null;label:string;view:"map"|"planning";modality:Modality;filter:"all"|"action"|"working";stage:Stage|null};
type StudyNavigation={trip:StudyTrip|null;visit:(trip:StudyTrip)=>void};

function ResearchUnlock({game,id,open,label,explained=false}:{explained?:boolean;game:Game;id:TechId;open:(id:TechId)=>void;label:string}){
 const entry=researchTechPreview(game,id);
 return <button className="study-unlock" type="button" data-testid={"study-tech-"+id} onClick={()=>open(id)}>
   <CampusBadge name="tech"/>
   <span><small>{label}</small><strong>{entry.name} ›</strong>
    <small>{euro(entry.cash)} · {entry.science} punti di conoscenza</small>
    {entry.reason&&!explained&&<small>{entry.reason}</small>}
   </span>
 </button>;
}

function StudyFocus({rows,game,open,onNew}:{rows:ReturnType<typeof researchMap>["rows"];game:Game;open:(id:string)=>void;onNew:()=>void}){
 if(!rows.length)return <button type="button" className="study-start" onClick={onNew}>
   <CampusBadge name="research"/><span>Avvia il primo programma<small>{!hasTech(game,"scoperta")?"Scopri come aprire il laboratorio":"Scegli area e progetto · 70 mila €"}</small></span>›
 </button>;
 return <div className="study-focus" role="group" aria-label="Programmi attivi">{rows.map(row=>{
   const p=row.program,d=researchDossier(game,p);
   const detail=p.deferred?"Rinviato · Riapri la decisione":p.stage==="approved"?"Pronto per il lancio":p.stage==="review"?p.reviewLeft+" sett. di attesa":
      p.waiting&&d.step?(researchRequirement(game,p)?.text??d.gate??d.step.label+" · "+euro(d.cost+d.vialCost)):row.reason;
   return <button key={p.id} type="button" data-testid={"study-focus-"+p.id} data-status={row.status} onClick={()=>open(p.id)}>
    <ResearchArtwork code={p.code} modality={p.modality??"chimica"} glyph="research"/>
    <span><strong>{p.code} · {STAGE_LABEL[p.stage]}{row.progress!==null?" · "+Math.round(row.progress)+"%":""}</strong>
    <small>{detail}</small></span><b>›</b>
   </button>;
 })}</div>;
}

function Research({ game, apply, postpone, market,onInspectOrder,returnStudy,seenOutcome,markSeen,outcomes, indication, setIndication,onRoom,trip,visit }: StudyNavigation & { game: Game; postpone:(id:string)=>void; apply: (g: Game | string) => void; returnStudy:string|null;market:(id:string)=>void;onInspectOrder?:(jobId:string)=>void;seenOutcome?:ResearchOutcome;markSeen:(o:ResearchOutcome)=>void;outcomes:ResearchOutcome[]; indication: string; setIndication: (v: string) => void;onRoom:(id:string)=>void }) {
  const [origin]=useState(trip);
  const [fromMarket]=useState(returnStudy);
  const resumed=game.pipeline.find(p=>p.id===(fromMarket??origin?.programId));
  const [researchView,setResearchView]=useState<"map"|"planning">(origin?.view??"map");
  const [selectedProgram,setSelectedProgram]=useState<string|null>(resumed?.id??null);
  const [researchDrawer,setResearchDrawer]=useState<"project"|"new"|"labs"|"archive"|"outcomes"|null>(fromMarket&&resumed?"project":origin&&origin.view==="map"?(origin.programId?"project":"new"):null);
  const mapRef=useRef<HTMLDivElement>(null);
  const chapters=pipelineBoard(game);
  const [chapter,setChapter]=useState("discovery");
  // Follow native drags and keyboard navigation. At either edge show the
  // endpoint, even if a wide viewport puts an adjacent group at its centre.
  useLayoutEffect(()=>{
    const el=mapRef.current;
    if(!el)return;
    const sync=()=>{
      const stages=el.querySelectorAll<HTMLElement>("[data-stage-node]");
      const center=el.scrollLeft+el.clientWidth/2;
      const node=el.scrollLeft<=1?stages[0]:
        el.scrollLeft+el.clientWidth>=el.scrollWidth-1?stages[stages.length-1]:
        Array.from(stages).find(n=>n.offsetLeft+n.offsetWidth>=center);
      if(node?.dataset.group)setChapter(node.dataset.group);
    };
    const observer=new ResizeObserver(sync);
    observer.observe(el);
    el.addEventListener("scroll",sync,{passive:true});
    sync();
    return ()=>{observer.disconnect();el.removeEventListener("scroll",sync)};
  },[researchView]);
  const drawerRef=useRef<HTMLElement>(null);
  const lastControl=useRef<HTMLElement|null>(null);
  const routeDrag=useRef<{x:number;left:number;active:boolean}|null>(null);
  const routeMoved=useRef(false);
  const previousPrograms=useRef(game.pipeline.map(p=>({...p})));
  const [milestones,setMilestones]=useState<ResearchMilestone[]>([]);
  const [milestoneIndex,setMilestoneIndex]=useState(0);
  const event=milestones[milestoneIndex];
  useEffect(()=>{const events=researchMilestones(previousPrograms.current,game.pipeline);previousPrograms.current=game.pipeline.map(p=>({...p}));if(events.length){setMilestones(old=>[...old.slice(milestoneIndex),...events].slice(-8));setMilestoneIndex(0);}},[game.pipeline]);
  useEffect(()=>{if(!event||researchDrawer||researchView!=="map")return;const timeout=window.setTimeout(()=>setMilestoneIndex(i=>i+1),5000);return()=>window.clearTimeout(timeout);},[event,researchDrawer,researchView]);
  const [modality, setModality] = useState<Modality>(origin?.modality??"chimica");
  const visitTech=(id:TechId,p?:Program)=>visit({id,programId:p?.id??null,label:p?.code??"Progetto",view:researchView,modality,filter:pipelineFilter,stage:stageFilter});
  const [pipelineFilter,setPipelineFilter]=useState<"all"|"action"|"working">(origin?.filter??"all");
  const [stageFilter,setStageFilter]=useState<Stage|null>(origin?.stage??null);
  const [dossierTarget,setDossierTarget]=useState<string|null>(origin?.view==="planning"?origin.programId??"new":null);
  useEffect(()=>{
    if(!dossierTarget)return;
    const target=dossierTarget==="new"?document.querySelector<HTMLElement>('[data-testid="research-new"]'):
      Array.from(document.querySelectorAll<HTMLElement>('[data-program-id]')).find(el=>el.dataset.programId===dossierTarget);
    if(!target&&(pipelineFilter!=="all"||stageFilter!==null)){
      setStageFilter(null);setPipelineFilter("all");return;
    }
    target?.scrollIntoView({block:"start",behavior:"instant"});
    target?.focus({preventScroll:true});
    setDossierTarget(null);
  },[dossierTarget,pipelineFilter,stageFilter]);
  const picked = INDICATION_BOOK.find((item) => item.name === indication) ?? INDICATION_BOOK[0]!;
  const slots = 1 + (hasTech(game, "piattaforma") ? 1 : 0);
  const active = game.pipeline.filter((item) => !["failed", "launched", "licensed"].includes(item.stage)).length;
  const jumpToStudy=(id:string)=>{setPipelineFilter("all");setStageFilter(null);setDossierTarget(id);};
  // Only an explicit decision moves the reader. A result during playback stays in the header.
  const decide=(program:Program)=>(next:Game|string)=>{
    apply(next);
    if(typeof next==="string"||next.pipeline.find(p=>p.id===program.id)?.stage===program.stage)return;
    if(researchView==="planning")jumpToStudy(program.id);
    else if(drawerRef.current)drawerRef.current.scrollTop=0;
  };
  const overview=researchOverview(game);
  const labReady=overview.plan.labs.length>0;
  const rate=overview.plan.science;
  const open=overview.rows.filter(row=>row.status!=="archived");
  const visible=open.filter(row=>(stageFilter===null||row.program.stage===stageFilter)&&(pipelineFilter==="all"||(pipelineFilter==="action"?["decision","approved","blocked","queued"].includes(row.status):["working","review"].includes(row.status))));
  const closed=overview.rows.filter(row=>row.status==="archived"&&(stageFilter===null||row.program.stage===stageFilter)).map(row=>row.program);
  const statusLabel:Record<ResearchStatus,string>={decision:"Decisione richiesta",blocked:"Bloccato",queued:"In attesa di laboratorio",working:"In sviluppo",review:"In valutazione",approved:"Pronto al lancio",archived:"Archiviato"};
  const map=researchMap(game,overview);
  const chapterChoices=chapters.map(group=>{
    const start=map.stages.findIndex(stage=>stage.group===group.id)+1;
    return {id:group.id,label:group.label,detail:"Fasi "+start+"–"+(start+group.stages.length-1)};
  });

  const selected=map.rows.find(r=>r.program.id===selectedProgram);
  const archivedSelected=map.archived.find(r=>r.program.id===selectedProgram);
  const latestOutcome=outcomes[0];
  const [labId,setLabId]=useState<string>();
  const [archiveFilter,setArchiveFilter]=useState<Stage>();
  type Panel=NonNullable<typeof researchDrawer>;
  const history=useRef<{panel:Panel;top:number;program:string|null;title:string}[]>([]);
  const returnTop=useRef(0);
  const previous=history.current.at(-1);
  useEffect(()=>{
    if(researchDrawer==="outcomes"&&latestOutcome&&seenOutcome!==latestOutcome)markSeen(latestOutcome);
    if(!researchDrawer)history.current=[];
  },[researchDrawer,latestOutcome,seenOutcome,markSeen]);
  const showOutcomes=()=>navigate("outcomes");
  const drawerTitle=researchDrawer==="project"?"Dossier del programma":researchDrawer==="new"?"Nuovo progetto":researchDrawer==="labs"?"Laboratori":researchDrawer==="outcomes"?"Esiti scientifici":"Archivio";
  const stageGlyph=(s:Stage)=>s==="discovery"||s==="lead"?"research":s==="preclinical"?"quality":s==="patent"||s==="dossier"?"contracts":s==="phase1"||s==="phase2"||s==="phase3"?"clinical":s==="review"||s==="approved"?"check":"warehouse";
  const focusStage=(s:Stage)=>{const el=mapRef.current;const node=el?.querySelector<HTMLElement>('[data-stage-node="'+s+'"]');if(el&&node)el.scrollTo({left:Math.max(0,node.offsetLeft-el.clientWidth/2+node.offsetWidth/2),behavior:"instant"});};
  useLayoutEffect(()=>{
    if(researchView!=="map")return;
    const target=selected??map.rows[0];
    if(target)focusStage(target.program.stage);
  },[researchView,selected?.program.stage]);
  const showMilestone=()=>{if(!event)return;setResearchView("map");setResearchDrawer(null);setSelectedProgram(event.id);requestAnimationFrame(()=>focusStage(event.to));};
  function navigate(panel:Panel,id?:string){
    if(researchDrawer)history.current.push({panel:researchDrawer,top:drawerRef.current?.scrollTop??0,program:selectedProgram,title:drawerTitle});
    if(id)setSelectedProgram(id);
    setResearchDrawer(panel);
  }
  const openProject=(id:string)=>navigate("project",id);
  const closeResearchDrawer=()=>{
    history.current=[];
    setResearchDrawer(null);
    requestAnimationFrame(()=>{if(lastControl.current?.isConnected)lastControl.current.focus({preventScroll:true});else mapRef.current?.focus({preventScroll:true});});
  };
  const returnPanel=()=>{
    const entry=history.current.pop();
    if(!entry)return closeResearchDrawer();
    returnTop.current=entry.top;
    setSelectedProgram(entry.program);
    setResearchDrawer(entry.panel);
  };
  useLayoutEffect(()=>{
    const drawer=drawerRef.current;
    if(!drawer||!researchDrawer)return;
    drawer.scrollTop=returnTop.current;
    returnTop.current=0;
    drawer.querySelector<HTMLButtonElement>("header button")?.focus({preventScroll:true});
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!document.querySelector('[data-testid="campus-guide"],dialog[open]')){e.preventDefault();e.stopImmediatePropagation();returnPanel();}};
    window.addEventListener("keydown",close,true);
    return()=>window.removeEventListener("keydown",close,true);
  },[researchDrawer]);
  const [discardIdea,setDiscardIdea]=useState<string|null>(null);
  const boards=game.rooms.filter(r=>ideaBoard(r));
  const sameIdea=boards.some(room=>{
    const idea=ideaBoard(room)?.idea;
    return idea?.credit&&idea.indication===picked.name&&idea.modality===modality&&overview.plan.labs.some(l=>l.roomId===room.id);
  });
  const launch=(next:Game|string)=>{
    apply(next);
    if(typeof next!=="string"&&researchView==="map"){
      const created=next.pipeline.at(-1)!;
      openProject(created.id);focusStage(created.stage);
    }
  };
  const newProjectForm=(<section tabIndex={-1} data-testid="research-new" className="aurelia-science-card aurelia-new-study min-w-0 px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal">Nuovo progetto</p>
        <GlossaryLink term="pipeline" note={"Programmi attivi "+active+"/"+slots+" · Conoscenza "+Math.floor(game.science)} label="Come si sviluppa un farmaco?"/>
        {!hasTech(game,"scoperta")&&<ResearchUnlock game={game} id="scoperta" open={visitTech} label="Apri la tecnologia"/>}
        {active>=slots&&!hasTech(game,"piattaforma")&&<ResearchUnlock game={game} id="piattaforma" open={visitTech} label="Secondo progetto"/>}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" className={`aurelia-research-modality min-h-11 rounded-xl text-sm ${modality === "chimica" ? "bg-ink text-card" : "bg-card"}`} aria-pressed={modality==="chimica"} onClick={() => setModality("chimica")}><ResearchArtwork code="preview-chem" modality="chimica" glyph="utilities"/>Chimica</button>
          <button type="button" className={`aurelia-research-modality min-h-11 rounded-xl text-sm ${modality === "biologico" ? "bg-ink text-card" : "bg-card"}`} aria-pressed={modality==="biologico"} onClick={() => setModality("biologico")}><ResearchArtwork code="preview-bio" modality="biologico" glyph="research"/>Biologico</button>
        </div>
        <p className="mt-2 text-sm text-mist">{modality === "chimica" ? "Il banco che hai. Se sei partito dai biologici, la scoperta è un filo più lenta." : "Più svelta se sei partito dai biologici. In fase II e III chiede 4 flaconi."}</p>
        <StudyAreas game={game} selected={picked} choose={setIndication}/>
        {boards.length>0&&<small>Selezione libera · {modality==="chimica"?"Chimica":"Biologico"}</small>}
        <div className="aurelia-science-metrics is-pair"><div><span>Rischio di base</span><strong>{picked.risk >= 0.16 ? "Alto" : picked.risk >= 0.11 ? "Medio" : "Basso"}</strong></div><div><span>Mercato di base</span><strong>{picked.pull >= 1.25 ? "Elevato" : picked.pull >= 1.05 ? "Ampio" : "Limitato"}</strong></div></div>
        <p className="mt-2 text-sm text-mist">Progetti {active}/{slots} · conoscenza {Math.floor(game.science)} · {rate.toFixed(1).replace(".", ",")} punti/sett.</p>
        {!labReady||active>=slots||game.cash<70000?<div className="aurelia-science-gate" data-testid="research-start-block">{!labReady&&<p>Serve il laboratorio di scoperta operativo, con banco chimico e scienziato.</p>}{active>=slots&&<p>Tutti i posti progetto sono occupati.</p>}{game.cash<70000&&<p>Liquidità insufficiente: servono 70 mila €.</p>}</div>:null}
        <ResearchPrep game={game}/>
        {sameIdea?<p className="mt-2 text-sm font-semibold text-teal">Questa proposta è già pronta. Avviala dalla lavagna o scegli un’altra combinazione per confrontarle.</p>:<button type="button" disabled={!labReady||active>=slots||game.cash<70000} className="mt-3 min-h-12 w-full rounded-full bg-teal font-semibold text-card disabled:opacity-50" onClick={()=>launch(startProgram(game,picked.name,modality))}>Avvia progetto · 70 mila €</button>}
        {hasTech(game,"ideazione")&&!boards.length&&<p className="mt-3 text-sm">Installa una Lavagna idee nel Laboratorio di ricerca per preparare una proposta in anticipo.</p>}
        {boards.map((room,i)=>{
          const idea=ideaBoard(room)!.idea;
          const online=overview.plan.labs.some(l=>l.roomId===room.id);
          const alt=INDICATION_BOOK.find(t=>t.name===idea?.indication);
          const credit=((idea?.credit===1.5?37.5:25)+preparedPercent(game)).toLocaleString("it-IT")+"%";
          return <section key={room.id} data-testid="idea-board" className="mt-3 grid min-w-0 gap-2 rounded-2xl border border-line bg-paper p-3 text-sm">
            <div className="flex items-center justify-between gap-2"><strong>Lavagna idee{boards.length>1?" · "+(i+1):""}</strong>
              <span className="text-xs font-semibold text-teal">{idea?.credit?"Pronta":idea?online?"In preparazione":"In pausa":"Libera"}</span></div>
            {!online&&<p>Verifica banco, corrente e scienziato nel laboratorio.</p>}
            {idea&&alt?<><strong className="font-display text-xl">{alt.name} · {idea.modality==="chimica"?"Chimica":"Biologico"}</strong>
              {idea.credit>0?<><p>Scoperta già al {credit}. La selezione libera parte {preparedPercent(game)?"dal "+preparedPercent(game)+"%":"da zero"}.</p>
              <div className="h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-teal" style={{width:credit.replace(",",".")}}/></div>
              <p>Rischio di base {alt.risk>=.16?"alto":alt.risk>=.11?"medio":"basso"} · Mercato {alt.pull>=1.25?"elevato":alt.pull>=1.05?"ampio":"limitato"}</p>
              <button type="button" data-testid="idea-start" disabled={!online||active>=slots||game.cash<idea.price} className="min-h-12 rounded-xl bg-ink px-2 font-semibold text-card disabled:opacity-50" onClick={()=>launch(resolveIdea(game,room.id,idea.id,"start"))}>Avvia dalla lavagna · {euro(idea.price)}</button></>:<p>Serve un turno di laboratorio. Il lavoro ordinario riprende appena la proposta è pronta.</p>}
              {discardIdea===idea.id?<div className="grid grid-cols-2 gap-1"><button type="button" className="min-h-11 rounded-xl border border-line" onClick={()=>setDiscardIdea(null)}>Annulla</button><button type="button" className="min-h-11 rounded-xl bg-ink text-card" onClick={()=>{apply(resolveIdea(game,room.id,idea.id,"discard"));setDiscardIdea(null);}}>Elimina proposta</button></div>:<button type="button" className="min-h-11 rounded-xl border border-line" onClick={()=>setDiscardIdea(idea.id)}>Scarta proposta</button>}
            </>:<><p>Dedica un turno a questa idea al posto di conoscenza o progetti. La scoperta partirà dal {((hasMastery(game,"ideazione")?37.5:25)+preparedPercent(game)).toLocaleString("it-IT")}%. Paghi solo all’avvio.</p>
              <button type="button" disabled={!online} data-testid="idea-prepare" className="min-h-12 rounded-xl bg-ink px-2 font-semibold text-card disabled:opacity-50" onClick={()=>apply(prepareIdea(game,room.id,picked.name,modality))}>Prepara {picked.name} · 1 turno</button></>}
          </section>;
        })}
      </section>);
  return (
    <div data-view={researchView} data-testid="research-console" onClickCapture={e=>{if(!researchDrawer&&e.target instanceof Element){const btn=e.target.closest("button");if(btn)lastControl.current=btn;}}} className="aurelia-science-console atelier-console atelier-research aurelia-research-workbench mx-auto grid w-full min-w-0 gap-4">
      <div className="aurelia-research-command"><div className="aurelia-research-command-title"><AtelierIcon name="research"/><div><strong>Direzione scientifica</strong><small>{active}/{slots} programmi · {Math.floor(game.science)} conoscenza</small></div></div><div role="group" aria-label="Vista ricerca" className="aurelia-atlas-switch"><button type="button" aria-pressed={researchView==="map"} onClick={()=>{setResearchView("map");setResearchDrawer(null);}}>Progetti</button><button type="button" aria-pressed={researchView==="planning"} onClick={()=>{setResearchView("planning");setResearchDrawer(null);}}>Gestione</button></div></div>
      {researchView==="map"?<>
       <div className="aurelia-research-navigation"><div className="aurelia-research-map-toolbar" role="group" aria-label="Azioni ricerca"><button type="button" onClick={()=>setResearchDrawer("new")}><AtelierIcon name="research"/>Nuovo progetto</button><button type="button" onClick={()=>setResearchDrawer("labs")}><AtelierIcon name="build"/>Laboratori <small>{overview.plan.labs.length}</small></button><button type="button" onClick={()=>setResearchDrawer("archive")}><AtelierIcon name="contracts"/>Archivio <small>{map.archived.length}</small></button><button type="button" className="aurelia-research-outcomes-button" aria-label={"Esiti di questa sessione · "+outcomes.length} title="Esiti di questa sessione" data-unread={!!latestOutcome&&seenOutcome!==latestOutcome} onClick={showOutcomes}><AtelierIcon name="quality"/>Esiti <small>{outcomes.length}</small></button></div>
       <MapChoices kind="science" label="Fasi dei progetti" title="Fasi della ricerca" current={chapter}
         items={chapterChoices}
         choose={id=>{const target=chapters.find(g=>g.id===id);if(target)focusStage(target.stages[0].stage);}}/></div>
       <div className="aurelia-research-map-stage" data-testid="research-map">
        <div ref={mapRef} className="aurelia-research-map-scroll" data-testid="research-map-scroll" tabIndex={0} role="region" aria-label="Mappa dello sviluppo farmaceutico" onKeyDown={e=>{if(e.target!==e.currentTarget)return;const el=e.currentTarget;if(e.key==="ArrowLeft"||e.key==="ArrowRight"||e.key==="Home"||e.key==="End"){e.preventDefault();el.scrollTo({left:e.key==="Home"?0:e.key==="End"?el.scrollWidth:el.scrollLeft+(e.key==="ArrowLeft"?-1:1)*170,behavior:"instant"});}}} onPointerDown={e=>{routeMoved.current=false;if(e.pointerType==="mouse"&&e.button===0&&!((e.target as Element).closest("button"))){routeDrag.current={x:e.clientX,left:e.currentTarget.scrollLeft,active:false};}}} onPointerMove={e=>{const d=routeDrag.current;if(!d||e.buttons!==1)return;const dx=e.clientX-d.x;if(!d.active&&Math.abs(dx)<6)return;d.active=true;routeMoved.current=true;e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.scrollLeft=d.left-dx;}} onPointerUp={()=>{routeDrag.current=null;}} onPointerCancel={()=>{routeDrag.current=null;}} onLostPointerCapture={()=>{routeDrag.current=null;}} onPointerLeave={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))routeDrag.current=null;}} onClickCapture={e=>{if(routeMoved.current&&e.detail!==0){e.preventDefault();e.stopPropagation();routeMoved.current=false;}}}>
         <div className="aurelia-research-track">
          {map.stages.map((s,i)=><section key={s.stage} data-stage-node={s.stage} data-group={s.group} data-outcome={latestOutcome&&seenOutcome!==latestOutcome&&latestOutcome.to===s.stage?latestOutcome.kind:undefined} data-milestone={event?.to===s.stage?event.kind:undefined} data-departed={event?.kind==="advanced"&&event.from===s.stage?"true":undefined} className="aurelia-research-station"><div className="aurelia-research-station-heading"><small>{s.label}</small><strong>{String(i+1).padStart(2,"0")} · {STAGE_LABEL[s.stage]}</strong></div><ResearchArtwork stage={s.stage} glyph={stageGlyph(s.stage)}/><div className="aurelia-research-station-tokens">{map.rows.filter(r=>r.program.stage===s.stage).map(r=><button type="button" key={r.program.id} data-testid={"research-token-"+r.program.id} data-status={r.status} data-milestone={event?.id===r.program.id?event.kind:undefined} aria-pressed={selectedProgram===r.program.id} onClick={()=>openProject(r.program.id)}><ResearchArtwork code={r.program.code} modality={r.program.modality??"chimica"} glyph={r.program.modality==="biologico"?"research":"utilities"}/><div><strong>{r.program.code}</strong><small>{r.program.indication}</small><small>{r.status==="queued"?"In coda":statusLabel[r.status]}</small>{r.progress!==null&&<span role="progressbar" aria-label="Avanzamento fase" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.progress)} className="aurelia-research-token-progress"><i style={{width:r.progress+"%"}}/></span>}</div></button>)}{s.stage==="launched"&&map.archived.filter(r=>r.program.stage==="launched").length>0&&<button type="button" onClick={()=>setResearchDrawer("archive")}>{map.archived.filter(r=>r.program.stage==="launched").length} in commercio</button>}</div></section>)}
         </div>
        </div>
        <div className="study-events">
       {latestOutcome&&seenOutcome!==latestOutcome&&!researchDrawer&&<button type="button" data-testid="research-outcome-alert" data-tone={outcomeTone(latestOutcome.kind)} className="aurelia-research-outcome-alert" onClick={showOutcomes}><AtelierIcon name="quality"/><span><strong>{latestOutcome.code} · {RESEARCH_OUTCOME_LABEL[latestOutcome.kind]}</strong><small>Consulta l’esito</small></span><ChevronDown size={16}/></button>}
       {event&&!researchDrawer&&(!latestOutcome||seenOutcome===latestOutcome)&&<div className="aurelia-research-milestone" data-testid="research-milestone" data-kind={event.kind} role="status"><ResearchArtwork code={event.code} modality={event.modality} glyph="research"/><div><small>{event.kind==="created"?"PROGRAMMA AVVIATO":event.kind==="completed"?"FASE COMPLETATA":"NUOVA FASE"}</small><strong>{event.code} · {STAGE_LABEL[event.to]}</strong><span>{event.kind==="completed"?"Il programma attende una decisione.":event.kind==="advanced"&&event.from?STAGE_LABEL[event.from]+" → "+STAGE_LABEL[event.to]:"Il progetto è iniziato."}</span></div><button type="button" onClick={showMilestone}>Inquadra</button><button type="button" aria-label="Chiudi evento ricerca" onClick={()=>setMilestoneIndex(i=>i+1)}><X size={17}/></button></div>}
        </div>
        <div className="aurelia-research-map-footer">
         <StudyFocus game={game} rows={map.rows} open={id=>{const target=map.rows.find(r=>r.program.id===id);if(target)focusStage(target.program.stage);openProject(id)}} onNew={()=>setResearchDrawer("new")}/>
        </div>
       </div>
       {researchDrawer&&<aside ref={drawerRef} className="aurelia-research-drawer" data-testid="research-map-drawer" aria-label={drawerTitle}>
         <header>
          {previous&&<button type="button" aria-label={"Torna a "+previous.title} onClick={returnPanel}><ArrowLeft size={20}/></button>}
          <strong>{drawerTitle}</strong>
          {latestOutcome&&seenOutcome!==latestOutcome&&researchDrawer!=="outcomes"&&<button type="button" className="lab-result" data-testid="lab-result-notice" onClick={showOutcomes} aria-label={"Nuovo esito "+latestOutcome.code+" · "+RESEARCH_OUTCOME_LABEL[latestOutcome.kind]}><span role="status">Esiti •</span></button>}
          <button type="button" aria-label="Chiudi pannello ricerca" onClick={closeResearchDrawer}><X size={20}/></button>
         </header>
         {researchDrawer==="new"?newProjectForm:
          researchDrawer==="labs"?<ResearchCapacity compact={false} selected={labId} select={setLabId} game={game} apply={apply} onRoom={onRoom} onProject={openProject}/>:
          researchDrawer==="outcomes"?<ResearchOutcomeDeck programs={game.pipeline} outcomes={outcomes} onProject={openProject} archive={()=>navigate("archive")}/>:
          researchDrawer==="archive"?<ResearchArchive market={market} onInspectOrder={onInspectOrder} game={game} apply={apply} programs={map.archived.map(row=>row.program)} onProject={openProject} filter={archiveFilter} setFilter={setArchiveFilter}/>:
          selected?<StudyPage postpone={postpone} onRoom={onRoom} openTech={id=>visitTech(id,selected.program)} game={game} program={selected.program} apply={decide(selected.program)}/>:
          archivedSelected?<ArchivedResearchProgram market={market} onInspectOrder={onInspectOrder} game={game} program={archivedSelected.program} outcome={outcomes.find(o=>o.id===archivedSelected.program.id)} apply={apply}/>:
          <p>Il programma non è più disponibile.</p>}
        </aside>}
      </>:<>
      <DecisionQueue rows={open} open={jumpToStudy}/>
      <div className="aurelia-science-metrics" data-testid="research-metrics"><div><span>Progetti attivi</span><strong>{active}/{slots}</strong></div><div><span>Conoscenza</span><strong>{Math.floor(game.science)}</strong></div><div><span>Conoscenza / sett.</span><strong>{rate.toFixed(1).replace(".",",")}</strong></div></div>
      <nav className="aurelia-science-shortcuts" aria-label="Sezioni ricerca">{[{id:"research-capacity",label:"Laboratori"},{id:"research-new",label:"Nuovo progetto"},{id:"research-pipeline",label:"Fasi"},...(closed.length?[{id:"study-archive",label:"Archivio"}]:[])].map(section=><button type="button" key={section.id} onClick={e=>e.currentTarget.closest("[data-testid=research-console]")?.querySelector(`[data-testid="${section.id}"]`)?.scrollIntoView({block:"start",behavior:"instant"})}><span>{section.label}</span></button>)}</nav>
      <div className="atelier-workspace-lanes"><div data-testid="research-planning-lane" className="atelier-lane">
      <ResearchCapacity game={game} apply={apply} onRoom={onRoom} onProject={jumpToStudy}/>
      {newProjectForm}

      </div><div data-testid="research-pipeline-lane" className="atelier-lane">
      <section data-testid="research-pipeline" className="grid gap-3">
        <div className="aurelia-science-section-head"><h3 className="font-display text-2xl">Progetti di ricerca</h3><span>{open.length} attivi</span></div>
        <div className="aurelia-research-summary" data-testid="research-status-summary"><div><small>Decisioni</small><strong>{overview.counts.decision}</strong></div><div><small>Blocchi</small><strong>{overview.counts.blocked}</strong></div><div><small>In coda</small><strong>{overview.counts.queued}</strong></div><div><small>In corso</small><strong>{overview.counts.working+overview.counts.review}</strong></div></div>
        <ResearchStrategyPanel game={game} onDossier={jumpToStudy}/>
        <details open className="aurelia-pipeline-board aurelia-inspector-disclosure" data-testid="research-lifecycle" aria-label="Percorso di sviluppo"><summary><span><strong>Percorso di sviluppo</strong><small>11 fasi · dalla scoperta al mercato</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary><div className="aurelia-pipeline-body">
          <div className="aurelia-pipeline-head"><div><strong>Dal laboratorio al mercato</strong><small>Filtra per fase.</small></div><button type="button" aria-pressed={stageFilter===null} onClick={()=>setStageFilter(null)}>Tutte le fasi</button></div>
          <div className="aurelia-pipeline-groups">{pipelineBoard(game).map((group,index)=><section className="aurelia-pipeline-group" key={group.id} data-group={group.id}><header><span>{String(index+1).padStart(2,"0")}</span><strong>{group.label}</strong></header><div className="aurelia-pipeline-stages">{group.stages.map(stage=><button type="button" key={stage.stage} data-testid={"pipeline-stage-"+stage.stage} aria-pressed={stageFilter===stage.stage} onClick={()=>{setStageFilter(stageFilter===stage.stage?null:stage.stage);setPipelineFilter("all");}}><span>{STAGE_LABEL[stage.stage]}</span><strong>{stage.programs.length}</strong>{stage.programs.length>0&&<small>{stage.programs.map(p=>p.code).join(" · ")}</small>}</button>)}</div></section>)}</div>
          {stageFilter!==null&&<p className="text-sm text-mist" aria-live="polite">Fase selezionata: {STAGE_LABEL[stageFilter]}</p>}
        </div></details>
        <div className="aurelia-roster-filter" role="group" aria-label="Filtra progetti">{([{id:"all",label:"Tutti"},{id:"action",label:"Da verificare"},{id:"working",label:"In corso"}] as const).map(f=><button type="button" key={f.id} aria-pressed={pipelineFilter===f.id} onClick={()=>{setPipelineFilter(f.id);setStageFilter(null);}}>{f.label}</button>)}</div>
        {visible.length?visible.map(row=><div key={row.program.id} className="aurelia-research-entry" data-testid={"research-status-"+row.program.id} data-status={row.status}><div className="aurelia-research-status"><strong>{row.program.deferred?"Decisione rinviata":statusLabel[row.status]}</strong><span>{row.reason}</span>{row.roomName&&<small>Laboratorio assegnato: {row.roomName}{row.scientistName?" · "+row.scientistName:""}</small>}</div><StudyPage postpone={postpone} onRoom={onRoom} openTech={id=>visitTech(id,row.program)} game={game} program={row.program} apply={decide(row.program)}/></div>):<p className="rounded-2xl border border-dashed border-line px-3 py-4 text-sm text-mist">{stageFilter==="launched"?"I programmi commercializzati sono riportati nell’archivio qui sotto.":stageFilter!==null||open.length?"Nessun progetto attivo corrisponde al filtro.":"Non hai ancora progetti di sviluppo. Avviane uno quando il laboratorio è operativo."}</p>}
      </section>

      {!!closed.length&&<ResearchArchive market={market} onInspectOrder={onInspectOrder} game={game} apply={apply} programs={closed}/>}
      </div></div>
      </>}
    </div>
  );
}

function StudyPage({ game, program, apply,postpone,openTech,onRoom }: { postpone:(id:string)=>void;openTech:(id:TechId)=>void;onRoom:(id:string)=>void; game: Game; program: Program; apply: (g: Game | string) => void }) {
  const dossier=researchDossier(game,program);
  const {pace,gate,canPush}=dossier;
  const path=researchPath(game,program,dossier),facility=path.facility;
  const requirement=researchRequirement(game,program);
  const launchInfo=program.stage==="approved"?launchSupplyPreview(game,program.id):null;
  const launchPulse=launchInfo?marketPulse(game,program.indication):null;
  const another=game.pipeline.some(p=>p.id!==program.id&&p.waiting&&!p.deferred);
  const resume=!another&&game.cash>=0;
  const rival = activeRival(game, program.rivalId);
  const book = INDICATION_BOOK.find((item) => item.name === program.indication);
  return (
    <article tabIndex={-1} data-testid="research-program" data-program-id={program.id} data-stage={program.stage} data-waiting={program.waiting} className="aurelia-science-card aurelia-program notebook min-w-0 px-4 py-3 pl-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal">{STAGE_LABEL[program.stage]} · {(program.modality ?? "chimica") === "biologico" ? "Biologico" : "Chimica"}</p>
          <h4 className="mt-1 font-display text-3xl leading-none break-words">{program.code}</h4>
          <p className="mt-1 text-sm text-mist">{program.indication}{program.patented ? " · brevettata" : ""}{program.prototypeChoice ? ` · Prototipo: ${program.prototypeChoice === "rapido" ? "Rapido" : "Economico"}` : ""}{program.productProfile ? ` · Profilo: ${program.productProfile === "niche" ? "Nicchia" : "Mercato ampio"}` : ""}</p>
        </div>
        <ResearchArtwork code={program.code} modality={program.modality??"chimica"} glyph={program.modality==="biologico"?"research":"utilities"}/>
      </div>
      <StudyRoute program={program} dossier={dossier}/>
      <section className="aurelia-dossier-section aurelia-dossier-decisions" data-testid={"research-decisions-"+program.id} aria-label="Decisioni del programma">
        <StudyDecision key={program.id+program.stage} program={program} game={game} dossier={dossier} apply={apply} prepare={path.preparation?facility?.roomName:undefined} workReady={path.nextStageWork}/>
        {gate&&<p className="study-warning">{requirement?.text??gate}{requirement?.missing?" Completa altri contratti per guadagnarli.":""}{path.shortfall>0?" Mancano "+euro(path.shortfall)+".":""}</p>}
        {program.waiting&&dossier.step&&!program.deferred&&(
          <div className="study-defer">
            <button type="button" className={gate?"bg-teal":""} data-testid="rd-defer"
              disabled={!!game.pendingDecision||!!game.distress?.bankrupt} onClick={()=>postpone(program.id)}>
              {another?"Rinvia e vai all’altro progetto":resume?"Rinvia e riprendi il campus":"Rinvia e torna al campus"}
            </button>
            <small>{another?"Il tempo resta fermo fino alla prossima scelta.":resume?
              "Il progetto aspetta. Costi e scadenze ripartono.":"Cassa in rosso. Riavvia il tempo quando vuoi."}</small>
          </div>
        )}
        {facility&&<div className="study-need" data-testid="study-requirement" data-preparation={path.preparation}>
          <strong>{path.preparation?"Prepara il reparto":"Reparto richiesto"}</strong>
          <p>{facility.roomName}{facility.items.length?" · "+facility.items.join(" e "):""}</p>
          {facility.tech?<ResearchUnlock explained={!!requirement?.missing} id={facility.tech} game={game} open={openTech} label="Vedi nell’albero"/>:
           facility.roomId?<button type="button" className="journey-action" onClick={()=>onRoom(facility.roomId!)}>Apri reparto ›</button>:
           <small>Costruisci la stanza nel campus e assegna il personale.</small>}
        </div>}
        {path.fda&&<ResearchUnlock id={path.fda} game={game} open={openTech} label="Solo per FDA · Serializzazione"/>}
        {!program.waiting&&program.stage!=="approved"&&!canPush&&!dossier.canLicense&&<p className="text-sm text-mist">Nessuna decisione immediata.</p>}
      {program.stage === "approved" ? (
        <>
          <AreaPulse area={program.indication} pulse={launchPulse}/>
          <p>Il lancio non costa nulla. Dopo il lancio puoi cambiare prezzo e modalità di fornitura in Bilancio → Mercato.</p>
          {launchInfo && (
            <div className="rounded-xl border border-line/80 bg-paper/70 p-2.5 text-xs text-mist grid gap-1" data-testid="launch-supply-preview">
              <strong className="text-ink">
                {launchInfo.mode === "inhouse" ? "Produci tu e incassi il prezzo pieno" : "Un fornitore copre le unità mancanti. Su queste incassi il 62%."}
              </strong>
              <span>
                Parti con {launchInfo.initialStock} unità. Domanda stimata di {launchInfo.weeklyDemand} {launchPulse?"a S"+launchPulse.week:"a settimana"}.
                {launchInfo.mode === "inhouse" && " Sotto "+launchInfo.targetStock+" unità la fabbrica cerca di produrre un nuovo lotto."}
              </span>
              {game.products.length > 0 && <span data-testid="launch-market-share">
                Quota di mercato · {game.playerShare.toLocaleString("it-IT")}% → {launchInfo.shareAfterLaunch.toLocaleString("it-IT")}%.
                {launchInfo.eachShare !== undefined
                  ? " La dividi tra tutti i tuoi farmaci, circa il "+launchInfo.eachShare.toLocaleString("it-IT")+"% ciascuno."
                  : " Influisce sulle vendite di tutti i tuoi farmaci."}
              </span>}
              {launchInfo.mode === "inhouse" && launchInfo.competingJobs > 0 && (
                <span className="text-amber">
                  Lavori in linea o in coda · {launchInfo.competingJobs}. Le scorte potrebbero arrivare in ritardo.
                </span>
              )}
            </div>
          )}
          <button
            type="button"
            className="mt-3 min-h-12 w-full rounded-full bg-teal font-semibold text-card hover:opacity-95 active:scale-95 transition-all shadow-md"
            onClick={() => {
              const next = launchProduct(game, program.id);
              apply(next);
              if (typeof next !== "string") soundLaunch();
            }}
          >
            Metti in commercio
          </button>
        </>
      ) : null}
      {canPush ? (
        <div className="grid gap-1">{dossier.pushBlock&&dossier.pushBlock!==pace.text&&<p className="text-sm text-mist">{dossier.pushBlock}</p>}
        <button disabled={!!dossier.pushBlock}
          type="button"
          className="mt-3 min-h-11 w-full rounded-full bg-card hover:border-teal border border-line text-sm transition-colors disabled:opacity-40"
          onClick={() => {
            soundClick();
            apply(pushScience(game, program.id));
          }}
        >
          Accelera · 4 punti conoscenza
        </button></div>
      ) : null}
      {dossier.canLicense ? (
        <details className="rd-license" key={program.stage}>
        <summary>{dossier.licenseBlock?"Confronta la licenza":"Licenza o lancio? · "+(dossier.licensePayment??0).toLocaleString("it-IT")+" €"} <ChevronDown size={18}/></summary>
        <LicenseComparison game={game} program={program} dossier={dossier}/>
        {path.license&&<ResearchUnlock id={path.license} game={game} open={openTech} label="Opzione di cessione"/>}
        <button data-testid="license-accept" disabled={!!dossier.licenseBlock}
          type="button"
          className="mt-2 min-h-11 w-full rounded-full bg-paper hover:bg-line/40 text-sm transition-colors disabled:opacity-40"
          onClick={() => {
            apply(licenseOut(game, program.id));
          }}
        >
          Conferma cessione · {(dossier.licensePayment??0).toLocaleString("it-IT")} €
        </button></details>
      ) : null}
      </section>
      <section className="aurelia-dossier-section" aria-label="Profilo del programma">
        <h5>Profilo scientifico</h5>
        {book&&!launchPulse&&<p className="text-sm">{book.note}</p>}
        <div className="aurelia-recruit-summary"><div><small>Proprietà intellettuale</small><strong>{program.patented?"Brevettato":"Non brevettato"}</strong></div><div><small>Pressione competitiva</small><strong>{rival?(program.heat??0)+"/3":"Nessun rivale associato"}</strong></div></div>
        {rival&&<p className="text-sm text-mist">Concorrente: {rival.name}</p>}
      </section>
    </article>
  );
}

function bindAtlasControls(group: HTMLDivElement | null) {
  if (!group) return;
  const cleanups = Array.from(group.querySelectorAll("button"), bindNavigationTap);
  return () => cleanups.forEach(cleanup => cleanup?.());
}
function technologyMapFormat(){
 if(typeof window==="undefined")return "regular";
 if(window.matchMedia("(max-width:599px) and (orientation:portrait)").matches)return "portrait";
 if(window.matchMedia("(max-height:520px) and (orientation:landscape)").matches)return window.innerWidth<780?"wide":"short";
 return window.matchMedia("(min-width:1024px) and (min-aspect-ratio:3/2)").matches?"wide":"regular";
}
function AtlasLaneLabel({area,owned,total}:{area:TechnologyArea;owned:number;total:number}){
 return <span>
   <strong>{area}</strong>
   <span className="atlas-lane-progress" role="progressbar" aria-label={area+" · tecnologie acquisite"}
     aria-valuenow={owned} aria-valuemin={0} aria-valuemax={total}>
     <i aria-hidden="true"><i style={{width:100*owned/Math.max(1,total)+"%"}}/></i>
     <b>{owned}/{total}</b>
   </span>
 </span>;
}

function AtlasFocusFacts({game,id}:{game:Game;id:TechId}){
 const {price,requirement,reward}=technologyAtlasFacts(game,id);
 const GateIcon=hasTech(game,id)?Check:techGate(game,id)?LockKeyhole:Zap;
 return <div className="atlas-focus-facts">
   {price&&<div><Wallet aria-hidden="true"/><span data-testid="atlas-focus-price">{price}</span></div>}
   <div><GateIcon aria-hidden="true"/><span data-testid="atlas-focus-requirement">{requirement}</span></div>
   <div><Gift aria-hidden="true"/><span data-testid="atlas-focus-reward">{reward}</span></div>
 </div>;
}

function TechnologyMap({overview,selected,onSelect,onClear,route,celebration,celebrationMotion,trail,jumpRef}:{trail:TechnologyTrail|null;jumpRef:Ref<(id:TechId)=>void>;onClear:()=>void;route:ReturnType<typeof technologyRoute>|null;overview:ReturnType<typeof technologyOverview>;selected:TechId|null;onSelect:(id:TechId)=>void;celebration:TechnologyCelebration|null;celebrationMotion:CelebrationMotion}){
 const [format,setFormat]=useState(technologyMapFormat);
 useEffect(()=>{
   const update=()=>setFormat(technologyMapFormat());
   window.addEventListener("resize",update);
   return()=>window.removeEventListener("resize",update);
 },[]);
 const compact=format==="portrait";
 const layout=useMemo(()=>technologyAtlasLayout(undefined,format==="portrait",format==="wide"?"wide":format==="short"),[format]);
 const available=useMemo(()=>overview.rows.filter(r=>r.state==="ready"),[overview]);
 const origin=available.find(r=>r.tech.id==="gmp")?.tech.id??available[0]?.tech.id??overview.rows.find(r=>!r.missing.length&&r.state==="blocked")?.tech.id??"gmp";
 const [mapBranch,setMapBranch]=useState<TechnologyArea|"all">("all");
 const camera=useTechnologyCamera(layout,origin,selected);
 const stageRef=useRef<HTMLElement>(null);
 const mountTimeRef=useRef(typeof performance!=="undefined"?performance.now():0);
 useEffect(()=>{
  if(!isPerformanceMeterEnabled())return;
  const stage=stageRef.current,scroll=camera.scroll.current;
  if(!stage||!scroll)return;
  return atlasMeter(stage,scroll,mountTimeRef.current);
 },[camera.scroll]);
 const rowById=useMemo(()=>new Map(overview.rows.map(r=>[r.tech.id,r])),[overview]);
 const positions=useMemo(()=>new Map(route?.steps.map((step,index)=>[step.id,index+1])),[route]);
 const links=useMemo(()=>technologyLinks(layout),[layout]);
 const jump=useCallback((id:TechId)=>{
   camera.jump(id);
   camera.canvas.current?.querySelector<HTMLElement>('[data-testid="tech-node-'+id+'"]')?.focus({preventScroll:true});
 },[camera.jump,camera.canvas]);
 useImperativeHandle(jumpRef,()=>jump,[jump]);
 const revealed=useMemo(()=>new Set(celebration?.newReady??[]),[celebration]);
 const choose=useCallback((id:TechId)=>{setMapBranch("all");onSelect(id);},[onSelect]);
 const visit=useCallback((id:TechId)=>{choose(id);jump(id);},[choose,jump]);
 const branchItems=useMemo(()=>(["all",...TECHNOLOGY_AREAS] as const).map(id=>{
   const entries=layout.nodes.filter(n=>id==="all"||n.area===id);
   const ready=entries.filter(n=>rowById.get(n.id)?.state==="ready").length;
   const owned=entries.filter(n=>["owned","mastered"].includes(rowById.get(n.id)?.state??"")).length;
   return {id,label:id==="all"?"Tutti":id,detail:owned+"/"+entries.length+" · "+(ready===1?"1 pronta":ready+" pronte")};
 }),[layout,rowById]);
 useLayoutEffect(()=>{if(selected||celebration)setMapBranch("all");},[selected,celebration]);
 return <section ref={stageRef} className="aurelia-technology-map aurelia-atlas-map" data-compact={compact} data-testid="technology-map" aria-label="Albero tecnologico">
   <div className="aurelia-technology-map-body">
    <div className="aurelia-atlas-tools">
     <button type="button" className="atlas-ready" aria-label={available.length?"Prossima tecnologia disponibile":"Mostra primo requisito"} data-testid="atlas-ready" onClick={()=>{
       const next=available.length?available[(available.findIndex(r=>r.tech.id===selected)+1)%available.length]:overview.rows.find(r=>r.state==="blocked"&&!r.missing.length);
       if(next){setMapBranch("all");onSelect(next.tech.id);camera.navigate(next.tech.id);}
     }} disabled={!available.length&&!overview.blocked}><Zap size={16} fill="currentColor"/>{available.length?<><span>Pronte</span>{available.length}</>:overview.blocked?"Requisiti":"Fatto"}</button>
     <MapChoices<TechnologyArea|"all"> kind="tech" label="Evidenzia ramo nell’albero" title="Rami dell’albero" current={mapBranch}
       items={branchItems}
       choose={id=>{
         setMapBranch(id);onClear();
         const lane=layout.nodes.filter(n=>n.area===id);
         const first=lane.find(n=>rowById.get(n.id)?.state==="ready")??lane[0];
         if(first)camera.navigate(first.id);
       }}/>
    </div>
    <div ref={camera.scroll} className="aurelia-tech-map-scroll" tabIndex={0} role="region" aria-label="Mappa delle dipendenze tecnologiche" data-testid="technology-map-scroll">
      <div ref={camera.extent} className="aurelia-tech-map-extent"><div ref={camera.canvas} className="aurelia-tech-map-canvas" style={{width:layout.width,height:layout.height,transformOrigin:"top left"}}>
        {layout.lanes.map(lane=>{
          const owned=lane.nodes.filter(n=>["owned","mastered"].includes(rowById.get(n.id)!.state)).length;
          return <div key={lane.area} className="aurelia-atlas-lane" data-area={lane.area} style={{left:lane.x,top:lane.y,width:lane.width,height:lane.height}}>
            <AtlasLaneLabel area={lane.area} owned={owned} total={lane.nodes.length}/>
          </div>;
        })}
        <TechnologyEdges layout={layout} links={links} trail={trail} rows={rowById} revealFrom={celebration?.id} revealed={revealed} celebrationMotion={celebrationMotion}/>
        {layout.nodes.map(node=><TechnologyNode key={node.id} node={node} row={rowById.get(node.id)!}
          selected={selected===node.id} goal={route?.target===node.id} step={positions.get(node.id)}
          celebration={node.id===celebration?.id?celebration.kind:revealed.has(node.id)?"revealed":undefined}
          celebrationMotion={celebrationMotion}
          related={(selected===null||!!trail?.ids.has(node.id))&&(mapBranch==="all"||node.area===mapBranch||node.id===selected)}
          fullArt={camera.fullArt} onSelect={choose}/>)}
      </div></div>
    </div>
    <div className="atlas-compass">
     <div ref={bindAtlasControls} className="aurelia-tech-map-controls" role="group" aria-label="Navigazione albero">
      <button type="button" aria-label="Riduci zoom" ref={camera.minus} onClick={()=>camera.step(-.25)}><Minus size={17}/></button>
      <button type="button" ref={camera.reset} onClick={()=>camera.step(0)} aria-label="Ripristina zoom">100%</button>
      <button type="button" aria-label="Aumenta zoom" ref={camera.plus} onClick={()=>camera.step(.25)}><Plus size={17}/></button>
      <button type="button" onClick={camera.fit} aria-label="Inquadra tutto" title="Inquadra tutto"><Maximize2 size={17}/></button>
      <button type="button" aria-label={selected?"Centra selezione":"Origine"} title={selected?"Centra selezione":"Origine"} onClick={()=>{
        const target=selected??origin;
        if(target)camera.navigate(target);setMapBranch("all");
      }}><LocateFixed size={19}/></button>
     </div>
     <TechnologyMinimap layout={layout} links={links} trail={trail} selected={selected} rows={rowById}
       route={route} positions={positions} viewport={camera.minimapViewport} locate={camera.locate}
       visit={visit}/>
    </div>

   </div>
 </section>;
}
function TechnologyRoutePanel({game,id,onSelect}:{game:Game;id:TechId;onSelect:(id:TechId)=>void}){
 const route=technologyRoute(game,id);
 if(!route.steps.length)return null;
 return <details className="aurelia-inspector-disclosure aurelia-tech-route" data-testid="tech-route">
  <summary><span><strong>Percorso di ricerca</strong><small>{route.steps.length} {route.steps.length===1?"tecnologia":"tecnologie"} · {euro(route.cash)} · {route.science} conoscenza</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary>
  <div className="grid gap-2">
   <div className="aurelia-tech-price" data-testid="tech-route-total"><div><small>Investimento ricerca residuo</small><strong>{euro(route.cash)}</strong><small>{route.cashMissing?euro(route.cashMissing)+" oltre la cassa attuale":"Coperto dalla cassa attuale"}</small></div><div><small>Conoscenza residua</small><strong>{route.science}</strong><small>{route.scienceMissing?knowledgeGap(route.scienceMissing)+" punti da ottenere":"Coperta dalla conoscenza attuale"}</small></div></div>
   <p className="text-sm text-mist">Il totale include solo le tecnologie mancanti, una volta ciascuna. Esclude costruzioni, attrezzature, personale e costi dei programmi clinici. Le condizioni operative vanno soddisfatte durante il percorso.</p>
   <ol className="aurelia-tech-route-steps">{route.steps.map((step,i)=><li key={step.id} data-testid={"tech-route-step-"+step.id} data-ready={!step.gate}><span className="aurelia-tech-route-number">{i+1}</span><div><button type="button" className="aurelia-tech-link" onClick={()=>onSelect(step.id)}>{step.name}</button><small>{BRANCH_LABEL[step.branch]} · {euro(step.cash)} · {step.science} conoscenza</small>{step.missing.length>0&&<small>Prima: {step.missing.map(n=>TECH.find(t=>t.id===n)?.name??n).join(" · ")}</small>}{step.milestoneDeferred?<small>Obiettivi operativi da verificare dopo i prerequisiti.</small>:step.milestone?<small className="text-amber">{step.milestone}</small>:<small>Obiettivi operativi soddisfatti.</small>}{step.cashMissing>0&&<small>Liquidità mancante: {euro(step.cashMissing)}</small>}{step.scienceMissing>0&&<small>Conoscenza mancante: {knowledgeGap(step.scienceMissing)}</small>}{!step.gate&&<strong className="text-teal">Disponibile ora</strong>}</div></li>)}</ol>
  </div>
 </details>;
}
function MasteryPanel({game,id,apply,onGlossary}:{game:Game;id:TechId;apply:(g:Game|string)=>void;onGlossary?:(term:GlossaryTermId)=>void}){
 const m=technologyMastery(game,id);
 const labels={locked:"Prima sblocca la tecnologia",blocked:"Requisiti mancanti",ready:"Approfondimento disponibile",mastered:"Bonus acquisito"};
 return <details className="aurelia-inspector-disclosure aurelia-mastery-panel" data-testid="tech-mastery" data-mastery-state={m.state}>
 <summary><span><strong>Padronanza tecnica</strong><small>{labels[m.state]}</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary>
 <div className="grid gap-2"><p className="aurelia-mastery-benefit"><strong>{m.state==="mastered"?"Beneficio acquisito":"Beneficio aggiuntivo"}</strong><span>{m.benefit}</span></p>
 <div className="aurelia-tech-price" data-testid="mastery-cost"><div><small>{m.state==="mastered"?"Costo di riferimento":"Investimento aggiuntivo"}</small><strong>{euro(m.cost.cash)}</strong></div><div><small>Conoscenza richiesta</small><strong>{m.cost.sci}</strong></div></div>
 {m.state!=="mastered"&&<><p className="text-sm text-mist">Lo sblocco di base e la padronanza tecnica sono investimenti distinti.</p>{onGlossary&&<div><GlossaryLink term="padronanza" label="Cos'è la padronanza?" onOpen={onGlossary}/></div>}<div className="aurelia-mastery-checks"><span data-ok={m.state!=="locked"}>{m.state==="locked"?"○":"✓"} Tecnologia di base</span>{m.state!=="locked"&&<span data-ok={!m.usageGate}>{m.usageGate?"○ "+m.usageGate:"✓ Requisito di utilizzo soddisfatto"}</span>}<span data-ok={m.cashMissing===0}>{m.cashMissing>0?"○ Mancano "+euro(m.cashMissing):"✓ Liquidità sufficiente"}</span><span data-ok={m.scienceMissing===0}>{m.scienceMissing>0?"○ Mancano "+Math.ceil(m.scienceMissing)+" punti conoscenza":"✓ Conoscenza sufficiente"}</span></div>{m.gate&&<p className="text-sm text-amber">{m.gate}</p>}<button type="button" className="min-h-12 w-full rounded-full bg-ink font-semibold text-card disabled:opacity-50" disabled={m.state!=="ready"} onClick={()=>apply(masterTech(game,id))}>Approfondisci · {euro(m.cost.cash)}</button></>}
 </div></details>;
}
function MasteryOverviewPanel({game,onSelect}:{game:Game;onSelect:(id:TechId)=>void}){
 const view=masteryOverview(game);
 const candidates=view.rows.filter(r=>r.state==="ready"||r.state==="blocked").sort((a,b)=>Number(b.state==="ready")-Number(a.state==="ready"));
 return <details className="aurelia-inspector-disclosure aurelia-mastery-overview" data-testid="mastery-overview"><summary><span><strong>Padronanze del campus</strong><small>{view.mastered}/{view.rows.length} approfondite · {view.ready} disponibili</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary><div className="grid gap-2"><div className="aurelia-research-summary" data-testid="mastery-summary"><div><small>Acquisite</small><strong>{view.mastered}</strong></div><div><small>Disponibili</small><strong>{view.ready}</strong></div><div><small>Requisiti mancanti</small><strong>{view.blocked}</strong></div><div><small>Da sbloccare</small><strong>{view.locked}</strong></div></div>{candidates.length===0&&<p className="text-sm text-mist">Nessun approfondimento da valutare tra le tecnologie sbloccate.</p>}{candidates.map(m=><button type="button" key={m.id} data-mastery-candidate={m.state} className="aurelia-mastery-candidate" onClick={()=>onSelect(m.id)}><strong>{m.name}</strong><small>{m.state==="ready"?"Disponibile · "+euro(m.cost.cash):m.gate}</small><span>{m.benefit}</span></button>)}</div></details>;
}
type TechSession = {
  area: TechnologyArea;
  view: "atlas" | "catalogue";
  query: string;
  filter: "all" | "ready" | "owned" | "blocked";
  selected: TechId | null;
  goal: TechId | null;
  catalogueOrigin?: Pick<TechSession,"query"|"area"|"filter"> & {id:TechId};
};
const DEFAULT_TECH_SESSION: TechSession = {
  area: "Produzione",
  view: "atlas",
  query: "",
  filter: "all",
  selected: null,
  goal: null,
};
function TechTree({ game, apply,onRoom,onGlossary,trip,resume,session,setSession,openPlan,onBuildSite }: {onBuildSite:(site:Cell,type:"automation"|"verification")=>void;openPlan:()=>void;session:TechSession;setSession:React.Dispatch<React.SetStateAction<TechSession>>;trip:StudyTrip|null;resume:()=>void; game: Game; apply: (g: Game | string) => void;onRoom:(id:string)=>void;onGlossary?:(term:GlossaryTermId)=>void }) {
  const { area, view, query, filter: techFilter, selected: selectedTech, goal } = session;
  const setView = (next: "atlas" | "catalogue") => setSession(s => ({ ...s, view: next }));
  const setQuery = (next: string) => setSession(s => ({ ...s, query: next, catalogueOrigin:undefined }));
  const setTechFilter = (next: "all" | "ready" | "owned" | "blocked") => setSession(s => ({ ...s, filter: next, catalogueOrigin:undefined }));
  useEffect(()=>{
    if(!trip)return;
    setSession(s=>({...s,selected:trip.id,area:technologyArea[trip.id],view:"atlas"}));
  },[trip,setSession]);
  const [inspect,setInspect]=useState(false);
  const [reducedMotion,setReducedMotion]=useState(prefersReducedMotion);
  useEffect(()=>{
    if(typeof window==="undefined"||typeof window.matchMedia!=="function")return;
    const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change",sync);
    return()=>mq.removeEventListener("change",sync);
  },[]);
  const seenCelebrationsRef=useRef<Set<string>>(new Set());
  useEffect(()=>{
    seenCelebrationsRef.current=reconcileCelebrationSeen(seenCelebrationsRef.current,game);
  },[game]);
  const [celebration,setCelebration]=useState<TechnologyCelebration|null>(null);
  const [celebrationMotion,setCelebrationMotion]=useState<CelebrationMotion>("done");
  useEffect(()=>{
    if(celebration&&reducedMotion)setCelebrationMotion("reduced");
  },[celebration,reducedMotion]);
  useEffect(()=>{
    if(!celebration)return;
    const dismiss=window.setTimeout(()=>setCelebration(null),15000);
    const settle=reducedMotion?null:window.setTimeout(()=>setCelebrationMotion("done"),1650);
    return()=>{window.clearTimeout(dismiss);if(settle!==null)window.clearTimeout(settle);};
  },[celebration,reducedMotion]);
  const rate = scienceRate(game);
  const overview=useMemo(()=>technologyOverview(game),[game]);

  const [techTarget,setTechTarget]=useState<TechId|null>(null);
  useEffect(()=>{
    if(!techTarget)return;
    const target=document.querySelector<HTMLElement>('[data-testid="tech-'+techTarget+'"]');
    if(view==="atlas"&&inspect){const drawer=target?.closest(".aurelia-atlas-inspector");if(drawer)drawer.scrollTop=0;}else target?.scrollIntoView({block:"start",inline:"nearest",behavior:"instant"});
    target?.focus({preventScroll:true});
    setTechTarget(null);
  },[techTarget,area,techFilter,view,inspect]);
  const term=query.trim().toLocaleLowerCase("it");
  const pool=overview.rows.filter(r=>term?matchesTechnology(r,term):technologyArea[r.tech.id]===area);
  const list=pool.filter(r=>techFilter==="all"||(techFilter==="owned"?r.state==="owned"||r.state==="mastered":r.state===techFilter));
  const jumpToSection=(section:"research-capacity"|"mastery-overview")=>{
    const el=document.querySelector<HTMLElement>('[data-testid="'+section+'"]');
    if(el instanceof HTMLDetailsElement)el.open=true;
    el?.scrollIntoView({block:"start",behavior:"instant"});
    el?.querySelector<HTMLElement>("summary,button:not(:disabled)")?.focus({preventScroll:true});
  };
  const selectedRow=overview.rows.find(r=>r.tech.id===selectedTech);
  const jumpRef=useRef<((id:TechId)=>void)|null>(null);
  const target=goal??selectedTech;
  const trail=useMemo(()=>view==="atlas"&&target?technologyTrail(target):null,[target,view]);
  const atlasRoute=useMemo(()=>view==="atlas"&&target?technologyRoute(game,target):null,[game,target,view]);
  const firstStep=atlasRoute&&routeFocus(atlasRoute);
  const selectNode=(id:TechId)=>{const row=overview.rows.find(r=>r.tech.id===id);if(!row)return;setSession(s=>({...s,selected:id,area:technologyArea[row.tech.id],filter:"all"}));};
  // Keep the intended destination when inspecting or buying one of its prerequisites.
  const chooseNode=(id:TechId)=>{
    setCelebration(null);
    const nextGoal=target!==id&&trail?.ids.has(id)?target:null;
    const row=overview.rows.find(r=>r.tech.id===id);
    if(!row)return;
    setSession(s=>({...s,goal:nextGoal,selected:id,area:technologyArea[row.tech.id],filter:"all"}));
  };
  // A linked requirement can be outside both the current text and state filters.
  // Keep the original result across a chain of requirements and restore keyboard focus.
  const openCatalogueLink=(id:TechId,from?:TechId)=>{
    setCelebration(null);
    setSession(s=>({...s,goal:null,selected:id,area:technologyArea[id],filter:"all",query:"",
      catalogueOrigin:s.catalogueOrigin??(from?{id:from,area:s.area,query:s.query,filter:s.filter}:undefined)}));
    setTechTarget(id);
  };
  const restoreCatalogue=()=>{
    const origin=session.catalogueOrigin;
    if(!origin)return;
    const state=overview.rows.find(r=>r.tech.id===origin.id)?.state;
    const matches=origin.filter===state||(origin.filter==="owned"&&state==="mastered");
    setCelebration(null);
    setSession(s=>({...s,area:origin.area,selected:origin.id,query:origin.query,
      filter:matches?origin.filter:"all",catalogueOrigin:undefined}));
    setTechTarget(origin.id);
  };
  const follow=(id:TechId,from?:TechId)=>{
    if(view==="catalogue")return openCatalogueLink(id,from);
    setCelebration(null);
    const nextGoal=view==="atlas"?(id===target?null:target):goal;
    const row=overview.rows.find(r=>r.tech.id===id);
    if(!row)return;
    setSession(s=>({...s,goal:nextGoal,selected:id,area:technologyArea[row.tech.id],filter:"all"}));
    if(inspect)setTechTarget(id);
  };
  const returnToGoal=()=>{if(goal){follow(goal);jumpRef.current?.(goal);}};
  const locate=(id:TechId)=>{setCelebration(null);setSession(s=>{const row=overview.rows.find(r=>r.tech.id===id);return {...s,goal:null,selected:id,area:row?technologyArea[row.tech.id]:s.area,filter:"all",view:"atlas"};});setInspect(false);};
  const jumpFromCelebration=(id:TechId)=>{
    if(view==="catalogue")return openCatalogueLink(id,selectedTech??undefined);
    setCelebration(null);
    setSession(s=>{const row=overview.rows.find(r=>r.tech.id===id);return {...s,goal:null,selected:id,area:row?technologyArea[row.tech.id]:s.area,filter:"all"};});
    if(view==="atlas"){
      setInspect(false);
      requestAnimationFrame(()=>jumpRef.current?.(id));
    }else{
      setTechTarget(id);
    }
  };
  const applyTech=(id:TechId,next:Game|string)=>{
    if(typeof next!=="string"&&next.adoption?.queue.some(p=>p.id===id)){
      setCelebration(null);
      apply(next);
      if(techFilter==="ready")setTechFilter("all");
      setTechTarget(id);
      return;
    }
    const raw=technologyCelebration(game,next,id);
    apply(next);
    if(!raw)return;
    const {nextSeen,emit}=commitCelebrationOnce(seenCelebrationsRef.current,raw);
    seenCelebrationsRef.current=nextSeen;
    if(!emit)return;
    selectNode(id);
    setCelebration(emit);
    setCelebrationMotion(prefersReducedMotion()||reducedMotion?"reduced":"active");
    if(emit.kind==="mastery")soundTechMastery();
    else soundTechUnlock(emit.newReady.length);
    if(view==="atlas"){
      setInspect(false);
      requestAnimationFrame(()=>jumpRef.current?.(id));
    }
  };
  const showDetail=()=>{if(selectedTech){setCelebration(null);setInspect(true);setTechTarget(selectedTech);}};
  const closeDetail=()=>{setInspect(false);requestAnimationFrame(()=>{workspaceNodeFocus(selectedTech);});};
  const workspaceNodeFocus=(id:TechId|null)=>{if(id)document.querySelector<HTMLElement>(`[data-testid="tech-node-${id}"]`)?.focus({preventScroll:true});};
  useEffect(()=>{if(!inspect)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!document.querySelector('[data-testid="campus-guide"],dialog[open]')){e.preventDefault();e.stopImmediatePropagation();closeDetail();}};window.addEventListener("keydown",close,true);return()=>window.removeEventListener("keydown",close,true);},[inspect,selectedTech]);
  useEffect(()=>{if(!celebration||inspect)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!document.querySelector('[data-testid="campus-guide"],dialog[open]')){e.preventDefault();e.stopImmediatePropagation();setCelebration(null);}};window.addEventListener("keydown",close,true);return()=>window.removeEventListener("keydown",close,true);},[celebration,inspect]);
  const resolveName=(id:TechId)=>overview.rows.find(r=>r.tech.id===id)?.tech.name??id;
  const confirmationNode=celebration?<TechnologyConfirmation celebration={celebration} motion={reducedMotion?"reduced":celebrationMotion} resolveName={resolveName} onJump={jumpFromCelebration} onClose={()=>setCelebration(null)}/>:null;
  const shown=view==="atlas"?(inspect&&selectedRow?[selectedRow]:[]):list;
  return (
    <div data-view={view} data-testid="technology-console" className="aurelia-science-console atelier-console atelier-technologies aurelia-technology-workbench mx-auto grid gap-3">
      <div className="aurelia-atlas-command" data-trip={!!trip}>{trip?<button type="button" className="study-return" data-testid="study-return" onClick={resume}>‹ {trip.label}</button>:game.adoption?.queue.length?<ProjectLink game={game} open={openPlan}/>:<div className="aurelia-atlas-title"><CampusBadge name="tech"/><div><strong>{overview.owned} / {overview.rows.length}</strong><small>Sbloccate</small></div></div>}<div className="aurelia-atlas-balance"><strong>{Math.floor(game.science)} <AtelierIcon name="research"/></strong><small>+{rate.toFixed(1)}/sett.</small></div><div role="group" aria-label="Vista tecnologie" className="aurelia-atlas-switch"><button type="button" aria-pressed={view==="atlas"} onClick={()=>{setCelebration(null);setView("atlas");setInspect(false);}}>Albero</button><button type="button" aria-pressed={view==="catalogue"} onClick={()=>{setCelebration(null);setView("catalogue");setInspect(false);}}>Catalogo</button></div></div>
      {view==="atlas"&&<div className="aurelia-atlas-stage">
       <TechnologyMap jumpRef={jumpRef} trail={trail} route={atlasRoute} onClear={()=>{setCelebration(null);setSession(s=>({...s,selected:null,goal:null}));}} overview={overview} selected={selectedTech} onSelect={chooseNode} celebration={celebration} celebrationMotion={reducedMotion?"reduced":celebrationMotion}/>
       {confirmationNode}
       {selectedRow&&<div className="aurelia-atlas-selection" data-testid="technology-atlas-selection">
         <div className="atlas-choice">
          <strong className="atlas-choice-name">{selectedRow.tech.id===target&&<Flag size={14} fill="currentColor" aria-label="Obiettivo"/>}{selectedRow.tech.name}</strong>
          <div className="atlas-selection-notes">
            <div className="atlas-path-facts">
              {atlasRoute&&atlasRoute.steps.length>1&&<small className="atlas-budget" data-testid="atlas-budget">Percorso · {euro(atlasRoute.cash)} · {atlasRoute.science} punti di conoscenza</small>}
              <small>{selectedRow.gate??(selectedRow.state==="ready"?euro(selectedRow.tech.cash)+" · "+selectedRow.tech.sci+" punti di conoscenza":selectedRow.state==="mastered"?"Approfondita":"Sbloccata")}</small>
            </div>
            <AtlasFocusFacts game={game} id={selectedRow.tech.id}/>
          </div>
          {goal&&goal!==selectedTech?
           <button type="button" className="aurelia-route-start" data-testid="atlas-goal" onClick={returnToGoal}><ArrowLeft size={16}/>{techDef(goal).name} · {atlasRoute?.steps.length} da fare</button>
           :firstStep&&firstStep.id!==selectedTech?
           <button type="button" className="aurelia-route-start" data-testid="atlas-first-step" onClick={()=>follow(firstStep.id)}>
             {firstStep.gate?"Requisito":"Pronta"} · {firstStep.name} ›
           </button>:null}
         </div>
         <button type="button" data-testid="tech-map-open-detail" onClick={showDetail}>Apri scheda</button>
         <button type="button" aria-label="Deseleziona tecnologia" onClick={()=>{setCelebration(null);setSession(s=>({...s,selected:null,goal:null}));setInspect(false);}}><X size={19}/></button>
       </div>}
      </div>}
      {view==="catalogue"&&confirmationNode}
      {view==="catalogue"&&<>
      <div className="aurelia-tech-search"><label htmlFor="technology-search">Cerca in tutti i rami</label><div><input id="technology-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nome, problema (es. riparazione, meno scarti) o attrezzatura…" /><button type="button" disabled={!query} onClick={()=>setQuery("")}>Azzera</button></div>{term&&<small>{list.length} {list.length===1?"risultato":"risultati"} in tutti i rami</small>}</div>
      <div hidden={!!term} className="aurelia-tech-branches campus-areas" role="group" aria-label="Rami tecnologici">
        {TECHNOLOGY_AREAS.map(name=>{
          const rows=overview.rows.filter(r=>technologyArea[r.tech.id]===name);
          const owned=rows.filter(r=>r.state==="owned"||r.state==="mastered").length;
          const ready=rows.filter(r=>r.state==="ready").length;
          return <button key={name} type="button" aria-pressed={!term&&area===name}
            onClick={e=>{setSession(s=>({...s,area:name,query:"",catalogueOrigin:undefined}));e.currentTarget.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});}}>
            <span>{name}</span><small>{owned}/{rows.length} · {ready} {ready===1?"disponibile":"disponibili"}</small>
          </button>;
        })}
      </div>
      <div className="aurelia-technology-filters" role="group" aria-label="Filtra tecnologie" data-testid="technology-status-summary">
        {([{id:"all",label:"Tutte",n:pool.length},{id:"ready",label:"Disponibili",n:pool.filter(r=>r.state==="ready").length},
           {id:"owned",label:"Sbloccate",n:pool.filter(r=>r.state==="owned"||r.state==="mastered").length},
           {id:"blocked",label:"Bloccate",n:pool.filter(r=>r.state==="blocked").length}] as const).map(f=><div key={f.id}>
          <button type="button" aria-label={f.label} aria-pressed={techFilter===f.id} onClick={()=>setTechFilter(f.id)}>
           {f.label}<strong>{f.n}</strong>
          </button>
        </div>)}
      </div>
      {!term&&<div className="atlas-shortcuts">
        <button type="button" className="atlas-locate" onClick={()=>jumpToSection("research-capacity")}><CampusBadge name="research"/>Laboratori</button>
        <button type="button" className="atlas-locate" onClick={()=>jumpToSection("mastery-overview")}><CampusBadge name="tech"/>Padronanze · {overview.mastered}</button>
      </div>}
      {list.length===0&&<p className="text-sm text-mist" data-testid="technology-filter-empty">{term?"Nessun risultato. Prova un altro nome o seleziona Tutte.":"Nessuna tecnologia corrisponde al filtro in questo ramo."}</p>}
      </>}
      {(view==="catalogue"||inspect)&&<div className={view==="atlas"?"aurelia-atlas-inspector":"aurelia-tech-catalogue-list"} data-testid={view==="atlas"?"technology-atlas-inspector":"technology-catalogue-list"}>{view==="atlas"&&<header>{trip?<button type="button" className="dossier-resume" data-testid="tech-resume-program" onClick={resume}><ArrowLeft size={17}/>Torna a {trip.label}</button>:<strong>Scheda tecnologia</strong>}<button type="button" aria-label="Chiudi scheda tecnologia" onClick={closeDetail}><X size={20}/></button></header>}
      {shown.map(row => {
        const tech=row.tech;
        const owned = row.state==="owned"||row.state==="mastered";
        const gate = row.gate;
        const scheduled=row.state==="planned";
        const project=!owned&&projectWork(game,tech.id)>0;
        const dossier=technologyDossier(game,tech.id);
        const warning=!owned&&!gate?researchSpendWarning(game,tech.id):null;
        return (
          <article key={tech.id} tabIndex={-1} data-testid={"tech-"+tech.id} data-tech-state={row.state} className={`aurelia-science-card aurelia-tech-card blueprint px-3 py-3 ${row.state==="mastered" ? "deep" : owned ? "in" : ""}`}>
            {view==="catalogue"&&session.catalogueOrigin&&tech.id===selectedTech&&<button type="button" className="atlas-locate min-h-11" data-testid="catalogue-return" onClick={restoreCatalogue}>‹ Torna a {resolveName(session.catalogueOrigin.id)}</button>}
            <TechnologyHeading dossier={dossier} state={row.state} game={game} onRoom={onRoom} onBuildSite={onBuildSite}/>
            {!owned&&(scheduled||!gate)&&<ProjectQuote game={game} id={tech.id} open={openPlan}/>}
            {!owned && !scheduled && gate ? <p className="atlas-gate">{gate}</p> : null}
            {warning&&<div className="atlas-gate" data-testid="research-spend-warning">
              <p>{warning.text}</p>
              <button type="button" className="atlas-locate min-h-11" data-testid="research-spend-alternative"
                onClick={()=>follow(warning.id,tech.id)}>Vedi {warning.name} ›</button>
            </div>}
            {!owned && !gate ? (
              <button
                type="button"
                data-testid={project?"fund-"+tech.id:undefined}
                className="atlas-buy mt-3 min-h-12 w-full rounded-full bg-teal font-semibold text-card hover:opacity-95 active:scale-95 transition-all shadow-xs"
                onClick={() => {
                  applyTech(tech.id,buyTech(game, tech.id));
                }}
              >
                {project?(warning?"Finanzia comunque":"Finanzia"):warning?"Sblocca comunque":"Sblocca"} · {euro(tech.cash)}{tech.sci>0?` · ${tech.sci} punti di conoscenza`:""}
              </button>
            ) : null}
            {view==="catalogue"&&<button type="button" className="atlas-locate" onClick={()=>locate(tech.id)}><LocateFixed size={18}/>Mostra nell’albero</button>}
            {view==="atlas"&&goal&&goal!==tech.id&&<button type="button" className="atlas-locate" onClick={returnToGoal}><ArrowLeft size={18}/>Torna a {techDef(goal).name}</button>}
            <TechnologyUnlocks game={game} dossier={dossier} search={view==="catalogue"?term:""}/>
            {!owned&&!scheduled&&<TechnologyRoutePanel game={game} id={tech.id} onSelect={follow}/>}
            {dossier.prerequisites.length>0&&<div className="aurelia-tech-prerequisites"><p>Prerequisiti diretti</p>{dossier.prerequisites.map(p=><button type="button" className="aurelia-tech-link" key={p.id} data-owned={p.owned} onClick={()=>follow(p.id,tech.id)}>{p.owned?"✓":"○"} {p.name}</button>)}</div>}
            {dossier.successors.length>0&&<div className="aurelia-tech-prerequisites"><p>Tecnologie successive</p>{dossier.successors.map(p=><button type="button" className="aurelia-tech-link" key={p.id} onClick={()=>{if(view==="catalogue")return openCatalogueLink(p.id,tech.id);setSession(s=>({...s,goal:null,selected:p.id,area:technologyArea[p.id],filter:"all"}));setTechTarget(p.id);}}>{p.name} →</button>)}</div>}
            <MasteryPanel game={game} id={tech.id} apply={next=>applyTech(tech.id,next)} onGlossary={onGlossary}/>
          </article>
        );
      })}</div>}
      {view==="catalogue"&&<aside className="atlas-lab-tools" aria-label="Strumenti di ricerca">
      <button type="button" className="atlas-locate" onClick={()=>document.getElementById("technology-search")?.focus()}>Torna alla ricerca nel catalogo</button>
      <ResearchCapacity game={game} apply={apply} onRoom={onRoom}/>
      <MasteryOverviewPanel game={game} onSelect={id=>{const target=overview.rows.find(r=>r.tech.id===id);if(target){setSession(s=>({...s,selected:id,area:technologyArea[target.tech.id],filter:"all",query:""}));setTechTarget(id);}}}/>
      </aside>}
    </div>
  );
}

const ROLE_ORDER: Role[] = ["operator", "qa", "scientist", "commercial", "clinical", "regulatory"];

function Pips({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5">
      {Array.from({ length: 6 }, (_, index) => (
        <span key={index} className={`h-1.5 w-3 rounded-sm ${index < n ? "bg-teal" : "bg-line"}`} />
      ))}
    </span>
  );
}

function StaffCareerPanel({game,member,apply,compact=false,portrait=false}:{game:Game;member:Game["staff"][number];apply:(g:Game|string)=>void;compact?:boolean;portrait?:boolean}){
 const career=staffCareer(game,member);
 const perk=veteranStatus(game,member);
 const classroom=game.rooms.find(r=>r.type==="classroom");
 const salaryIncrease=career.nextSalary-member.salary;
 const confirm=useCampusConfirm();
 const reason=member.booking||member.shift?"shift":career.reason;
 const blocked=reason==="shift"?"Concludi il turno prenotato.":member.recovery?"Attendi il rientro dal recupero.":reason==="tech"?"Sblocca Formazione in Tecnologie.":reason==="cash"?"Mancano "+exactPay(career.cost-game.cash)+".":null;
 function trainNow(){
   confirm({icon:"staff",title:"Formare "+member.name+"?",action:"Forma",purchase:true,
    amount:career.cost,balance:game.cash-career.cost,
    detail:"Livello "+member.skill+" → "+career.nextSkill+" · Stipendio "+exactPay(member.salary)+" → "+exactPay(career.nextSalary)+"/sett. La formazione non assegna specializzazioni."+(member.skill===5&&!member.veteran?" Attenzione: se sale ora al livello 6, non potrà più diventare veterano.":""),
    commit:()=>{const result=train(game,member.id);if(typeof result!=="string")soundLevelUp();apply(result);}
   });
 }
 return <section className="aurelia-career-panel aurelia-career-deck" data-testid={"staff-career-"+member.id} data-training-state={reason??"available"}>
  <div className="aurelia-career-rank" data-testid="career-rank" data-skill={member.skill}>
   {portrait?<PersonnelPortrait game={game} member={member}/>:<span className="aurelia-career-medal" aria-hidden><AtelierIcon name="quality"/><b>{member.skill}</b></span>}
   <div><small>{ROLE_LABEL[member.role]} · Livello {member.skill}/6</small><strong>{career.max?"Abilità massima":TRAIT_LABEL[member.trait]}</strong>
   <small>{exactPay(member.salary)}/sett.</small></div>
  </div>
  <div className="aurelia-career-ladder" role="list" aria-label="Livelli di abilità">{Array.from({length:6},(_,i)=>i+1).map(level=><div key={level} role="listitem" data-testid={"career-level-"+level} data-state={level<member.skill?"passed":level===member.skill?"current":"locked"} aria-current={level===member.skill?"step":undefined} aria-label={"Livello "+level+(level===member.skill?", attuale":level<member.skill?", raggiunto":", non raggiunto")}><span>{level<member.skill?<AtelierIcon name="check"/>:level}</span><small>{level===member.skill?"Attuale":level===6?"Max":""}</small></div>)}</div>
  {!career.max&&<>
   <div className="aurelia-career-heading"><small>Esperienza · Liv. {career.nextSkill}</small><small>{career.xp}/{career.target} XP</small></div>
   <div role="progressbar" aria-label="Esperienza verso il prossimo livello" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(career.progress)} className="aurelia-career-progress"><i style={{width:career.progress+"%"}}/></div>
   <small className="career-tip">{career.remaining>0?career.remaining+" XP al prossimo livello.":"Soglia di esperienza raggiunta."} {!member.veteran&&"Solo con XP ottieni una specializzazione al livello 5 o 6."}</small>
  </>}
  {perk&&<div className="aurelia-career-veteran" data-testid="staff-perk" data-active={perk.active}>
    <small>Specializzazione · {perk.active?"Attiva":"In pausa"}</small><strong>{perk.name}</strong>
    <p className="text-sm text-mist">{perk.note}</p>
    <small>{perk.active?"Lo stesso vantaggio si applica una volta sola.":"Assegna la persona al suo reparto e attiva le attrezzature necessarie."}</small>
  </div>}
  {member.course?<CourseProgress game={game} member={member} apply={apply}/>:!career.max&&<details className="aurelia-inspector-disclosure aurelia-career-training" open={compact?undefined:true}><summary><span><strong>Formazione immediata</strong><small>{blocked??("Livello "+member.skill+" → "+career.nextSkill)}</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary>
   <div className="grid gap-2"><div className="training-price">
    <div><small>Costo unico</small><strong data-testid="career-training-cost">{exactPay(career.cost)}</strong></div>
    <div><small>Stipendio / sett.</small><strong data-testid="career-next-salary">{exactPay(career.nextSalary)}</strong><small>+{exactPay(salaryIncrease)}</small></div>
   </div>
    <button type="button" className="training-commit is-gold" data-testid={"train-"+member.id} disabled={!!reason} onClick={trainNow}>{blocked?"Formazione bloccata":"Forma subito · "+exactPay(career.cost)}</button>
    {classroom?<CourseOffer game={game} room={classroom} member={member} apply={apply}/>:career.reason!=="tech"&&<small>Dopo il primo lotto puoi costruire un’aula in Benessere per ridurre il costo dei corsi.</small>}
   </div></details>}
 </section>;
}
const staffPoseLabel={walking:"In arrivo",blocked:"Percorso bloccato",idle:"In attesa",waiting:"In attesa",ready:"Pronto alla postazione",working:"In lavorazione",support:"Supporto operativo",resting:"In pausa"} as const;
function crewStatus(game:Game,member:Game["staff"][number],pose:keyof typeof staffPoseLabel="idle"){
 if(pose!=="blocked"||game.staffMotion?.[member.id]?.state==="blocked")return staffPoseLabel[pose];
 const room=game.rooms.find(r=>r.id===member.roomId);
 if(room?.fault)return "Linea ferma per guasto";
 if(room?.halt)return "Reparto in pausa";
 return "Attività ferma";
}
function StaffInspector({game,member,apply,onRoom,onTeam,showCareer=true,attireOverride,journey,traceVisible,toggleTrace}:{journey?:ReturnType<typeof staffJourney>;traceVisible?:boolean;toggleTrace?:()=>void;game:Game;member:Game["staff"][number];apply:(g:Game|string)=>void;onRoom:(id:string)=>void;onTeam:()=>void;showCareer?:boolean;attireOverride?:StaffAttire}){
 const row=staffPresentation(game).find(p=>p.staffId===member.id);
 const assigned=game.rooms.find(r=>r.id===member.roomId);
 const physical=row?game.rooms.find(r=>r.id===game.tiles[row.cell.r]?.[row.cell.c]?.roomId):undefined;
 const gear=row?.stationIndex!==null&&row?.stationIndex!==undefined?assigned?.slots[row.stationIndex]?.item:undefined;
 const job=game.jobs.find(j=>j.id===row?.jobId);
 const visit=game.productionReport?.week===game.week?game.productionReport?.staffLoungeVisits?.[member.id]:undefined;
 const restRoom=game.rooms.find(r=>r.id===visit?.roomId);
 const energy=Math.round(energyOf(member)),morale=Math.round(moraleOf(member));
 const seats=seatsFor(game,member);
 return <div data-testid="staff-inspector" data-staff-id={member.id} className="grid gap-3">
  <section className="aurelia-room-status grid gap-2">
   {member.qualification&&<strong className="text-sm">◆ Qualifica · {roomDef(member.qualification).name}</strong>}
   <div className="aurelia-staff-context-hero" data-testid="staff-context-hero" data-pose={row?.pose??"idle"}><PersonnelPortrait game={game} member={member} attireOverride={attireOverride}/><div className="aurelia-staff-context-copy"><p className="aurelia-room-kicker">{ROLE_LABEL[member.role]} · Livello {member.skill}</p><strong className="aurelia-staff-context-name">{member.name}</strong><p data-testid="staff-inspector-pose" className="aurelia-staff-context-pose" data-pose={row?.pose??"idle"}>{member.course?courseStatus(game,member):crewStatus(game,member,row?.pose)}</p><p className="staff-now">{journey?.access||(journey?.upcoming?journey.title:dutyOf(game,member))}</p></div></div>
   {journey?.trace&&toggleTrace&&<AtelierCommand data-testid="show-staff-route" aria-pressed={traceVisible} glyph="campus" className="staff-route-btn" onClick={toggleTrace}>{traceVisible?"Torna al dipendente":journey.upcoming?"Mostra percorso":"Mostra tragitto del turno"}</AtelierCommand>}
   <div className="aurelia-room-indicators"><div data-level={energy>=60?"good":energy>=30?"mid":"low"}><span>Energia</span><strong>{energy}%</strong><span className="aurelia-room-meter" aria-hidden="true"><i style={{width:energy+"%"}}/></span></div><div data-level={morale>=60?"good":morale>=30?"mid":"low"}><span>Morale</span><strong>{morale}%</strong><span className="aurelia-room-meter" aria-hidden="true"><i style={{width:morale+"%"}}/></span></div><div><span>Abilità</span><strong>{member.skill}/6</strong></div></div>
   <GlossaryLink term="energia" note={member.name+" · Energia "+energy+"% · Morale "+morale+"%"} label="Come funzionano le pause?"/>
  </section>
  {journey&&<section data-testid="staff-journey" className="aurelia-inspector-section grid gap-2">
   <h3 className="aurelia-section-title"><AtelierIcon name="campus"/>{journey.title}</h3>
   {journey.times.length>0&&<p className="text-sm">{journey.times.join(" · ")}</p>}
   {journey.access&&<p className="text-sm">{journey.access}</p>}
   {journey.cover&&<strong className="text-sm" style={{color:journey.uncovered?"#90420f":"#245d49"}}>{journey.cover}</strong>}

  </section>}
  <section className="aurelia-inspector-section grid gap-2"><h3 className="aurelia-section-title"><AtelierIcon name="campus"/> Posizione</h3>
   {journey?.upcoming&&<p className="text-sm">{dutyOf(game,member)}</p>}
   <div className="aurelia-staff-location" data-same={!!assigned&&physical?.id===assigned.id} data-testid="staff-context-location"><div data-testid="staff-physical-room" data-room-id={physical?.id??""}><small>Si trova qui</small><strong>{physical?campusRoomName(game,physical):row?"Corridoio / campus":"Non disponibile"}</strong>{physical&&physical.id!==assigned?.id&&<AtelierCommand data-testid="staff-inspector-physical-room" onClick={()=>onRoom(physical.id)}>Apri posizione attuale</AtelierCommand>}</div><div data-testid="staff-assigned-room" data-room-id={assigned?.id??""}><small>{assigned&&assigned.id===physical?.id?"Posizione attuale":"Assegnazione"}</small><strong>{assigned?campusRoomName(game,assigned):"Non assegnato"}</strong>{assigned&&<AtelierCommand data-testid="staff-inspector-room" onClick={()=>onRoom(assigned.id)}>{physical?.id===assigned.id?"Apri stanza attuale":"Apri stanza assegnata"}</AtelierCommand>}</div></div>
   {gear&&<p className="text-sm">Strumento · {gearDef(gear.defId).name}</p>}{job&&<p className="text-sm">Ordine · {job.title}</p>}
   {restRoom&&<p className="text-sm text-mist">Pausa registrata questa settimana · {campusRoomName(game,restRoom)}</p>}
  </section>
  <section className="aurelia-inspector-section grid gap-2"><h3 className="aurelia-section-title"><AtelierIcon name="staff"/> Incarico <span>{weeklyPay(member.salary)}/sett.</span></h3><p className="text-sm">{traitNote(member)}</p>
   {(()=>{const block=staffAssignBlock(game,member);return block?<div className="grid gap-1 text-sm"><p>{block.reason}</p>{block.roomId&&<AtelierCommand data-testid="staff-block-room" onClick={()=>onRoom(block.roomId!)}>Apri {block.roomName??"stanza"} →</AtelierCommand>}</div>:null;})()}
   {!member.course&&!member.recovery&&<div className="post-list" data-testid="staff-posts">
    {seats.map(seat=>{
     const target=game.rooms.find(r=>r.id===seat.id)!;
     const status=seat.here?"Attuale":member.booking?"Prenotato":!seat.open?(seat.reserved?"Riservato":"Completo"):member.roomId?"Sposta":"Assegna";
     const online=roomOnline(game,target);
     return <button type="button" key={seat.id} data-testid={"staff-post-"+seat.id} data-current={seat.here} disabled={seat.here||!seat.open} onClick={()=>apply(assign(game,member.id,seat.id))}>
       <CampusBadge name="campus"/><span><strong>{seat.name}</strong>
       <small>{!online?"Scollegata":target.halt?"In pausa":"Liv. "+target.level} · Posti {seat.used}/{seat.cap}</small></span><b>{status}</b>
     </button>;
    })}
    {member.booking?null:member.roomId&&<AtelierCommand onClick={()=>apply(assign(game,member.id,null))}>Libera assegnazione</AtelierCommand>}
    {!seats.length&&<small>Nessuna stanza per questo ruolo.</small>}
   </div>}
   <AtelierCommand data-testid="staff-inspector-roster" onClick={onTeam}>Gestisci tutto il personale</AtelierCommand>
  </section>
  {showCareer&&<StaffCareerPanel game={game} member={member} apply={apply}/>}
 </div>;
}

function commonRoomSite(game:Game,type:"lounge"|"canteen"|"cafe"|"wellness"|"arcade",count:number){
 const def=roomDef(type);
 const limit=count>=def.max,missing=def.shell-game.cash;
 const site=limit||missing>0?undefined:loungeBuildCell(game,type);
 const label=!game.stats.batches?"Dopo la prima consegna":site?count?"Costruisci ancora":"Trova spazio":missing>0?"Mancano "+exactPay(missing):"Nessuno spazio disponibile";
 return {limit,site,label};
}
function StaffWelfarePanel({game,onRoom,onBuildSite,onStaff}:{game:Game;onRoom:(id:string)=>void;onBuildSite:(site:{c:number;r:number})=>void;onStaff:(id:string)=>void}){
 const welfare=staffWelfare(game);
 const status={disconnected:"Da collegare al campus",paused:"Temporaneamente sospesa",unequipped:"Attrezzature mancanti o non operative",ready:"Operativa"} as const;
 return <details className="aurelia-inspector-disclosure aurelia-welfare-panel" data-testid="staff-comfort">
  <summary><span><strong>Benessere</strong><small>{welfare.active?(welfare.tired.length===1?"1 stanco":welfare.tired.length+" stanchi")+" · "+(welfare.seats===1?"1 posto":welfare.seats+" posti"):"Si attiva dopo la prima consegna"}</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary>
  <div className="grid gap-2">
   {!welfare.active?<p className="text-sm text-mist">Il recupero e le pause entrano in gioco dopo la prima consegna.</p>:<>
    <p className="text-sm text-mist">Operatori e controllo qualità recuperano energia automaticamente. Mensa e sala relax possono rendere più efficaci le pause.</p>
    <div className="aurelia-welfare-metrics" data-testid="welfare-metrics"><div><small>Energia media</small><strong>{welfare.averageEnergy===null?"—":welfare.averageEnergy+"%"}</strong></div><div><small>Morale medio</small><strong>{welfare.averageMorale===null?"—":welfare.averageMorale+"%"}</strong></div><div><small>Posti pausa operativi</small><strong>{welfare.seats}</strong></div><div><small>Visite registrate in settimana</small><strong>{welfare.visits??"—"}</strong></div></div>
    <small className="text-mist">Le medie riguardano {welfare.tracked} persone di produzione e controllo qualità. I posti indicano la capienza totale.</small>
    {welfare.tired.length>0&&<div className="aurelia-welfare-attention"><strong>Energia bassa · {welfare.tired.length}</strong>{welfare.tired.map(s=><button type="button" className="aurelia-welfare-action" key={s.id} onClick={()=>onStaff(s.id)}><span>{s.name}</span><strong>{Math.round(energyOf(s))}%</strong></button>)}</div>}
    <strong className="text-sm">Spazi per le pause</strong>
    {welfare.rooms.length===0&&<p className="text-sm text-mist">Non hai ancora una mensa o una sala relax.</p>}
    {welfare.rooms.map(r=><button type="button" key={r.id} className="aurelia-welfare-room" data-testid={"welfare-room-"+r.id} data-status={r.status} onClick={()=>onRoom(r.id)}><span><strong>{r.name}</strong><small>{status[r.status]}</small></span><span><strong>{r.seats===1?"1 posto":r.seats+" posti"}</strong><small>Visite · {r.visits??"—"}{r.missed>0&&" · Senza posto "+r.missed}</small></span></button>)}
    {(["lounge","canteen"] as const).map(type=>{const {limit,site,label}=commonRoomSite(game,type,welfare.rooms.filter(r=>r.type===type).length);return limit?null:<button key={type} type="button" data-testid={"welfare-build-"+type} className="aurelia-welfare-action" disabled={!site} onClick={()=>site&&onBuildSite(site)}>{roomDef(type).name} · {label}</button>;})}
   </>}
  </div>
 </details>;
}
function RecruitmentDeck({cursor,initial,game,apply,onBack,onRoom}:{cursor:RecruitCursor;initial:string[]|null;onRoom:(id:string)=>void;game:Game;apply:(g:Game|string)=>void;onBack:()=>void}){
 const [role,setRole]=useState(cursor.role);
 const [sort,setSort]=useState(cursor.sort);
 const [selected,setSelected]=useState<CandidatePick[]>(()=>(
   (initial??[]).flatMap(id=>game.candidates.filter(c=>c.id===id).map(candidatePick))
 ));
 const gallery=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
   const el=gallery.current!;
   el.scrollTop=cursor.top;
   return ()=>{cursor.top=el.scrollTop;};
 },[cursor]);
 useLayoutEffect(()=>{
   if(role!==cursor.role||sort!==cursor.sort){
     gallery.current!.scrollTop=0;
     Object.assign(cursor,{role,sort,top:0});
   }
 },[cursor,role,sort]);
 const makeOffer=useHireOffer(game,apply);
 const origin=useRef<HTMLButtonElement|null>(null);
 const exit=useRef<HTMLButtonElement>(null);
 const close=()=>{
   setSelected([]);
   (origin.current?.isConnected?origin.current:gallery.current)?.focus({preventScroll:true});
 };
 const recruitment=recruitmentOverview(game,role,sort);
 const chosen=compareCandidates(game,selected);
 const nextArrival=role==="tutti"?null:nextApplicant(game,role);
 const included=(id:string)=>selected.some(p=>p.id===id);
 const options=recruitment.rows.filter(r=>!included(r.member.id));
 const showing=chosen.length>0;
 const canCompare=chosen.length===1&&!!chosen[0].row&&options.length>0;
 const remove=(id:string)=>setSelected(v=>v.filter(p=>p.id!==id));
 function picker(replace?:CandidatePick){
   return <select aria-label={replace?"Sostituisci "+replace.name:"Aggiungi candidato al confronto"} value="" onChange={e=>{
     const next=options.find(r=>r.member.id===e.target.value);
     if(!next)return;
     const pick=candidatePick(next.member);
     setSelected(old=>replace?old.map(p=>p.id===replace.id?pick:p):[...old,pick]);
   }}>
     <option value="">{replace?"Sostituisci…":"＋ Confronta con…"}</option>
     {options.map(({member})=><option key={member.id} value={member.id}>{member.name} · {ROLE_LABEL[member.role]}</option>)}
   </select>;
 }
 useLayoutEffect(()=>{if(showing)exit.current?.focus({preventScroll:true});},[showing]);
 return <section className="aurelia-personnel-deck aurelia-recruit-deck" data-testid="staff-console" data-view="recruitment" onKeyDown={e=>{if(e.key==="Escape"&&chosen.length){e.stopPropagation();close();}}}>
  <header className="aurelia-personnel-command"><div><strong>Selezione del personale</strong><small>{recruitment.capacity===1?"1 posto libero":recruitment.capacity+" posti liberi"} · {euro(game.cash)} disponibili</small></div><button type="button" onClick={onBack}>Squadra</button></header>
  <div className="aurelia-personnel-status"><span><strong>{recruitment.rows.length}</strong> candidati</span>{game.rooms.filter(r=>r.type==="hr").map(r=><button key={r.id} type="button" data-testid="recruit-office" onClick={()=>onRoom(r.id)}>Ufficio personale</button>)}<button type="button" disabled={!chosen.length} onClick={()=>setSelected([])}><strong>{chosen.length}/2</strong> confronto · azzera</button></div>
  <div className="aurelia-personnel-filter"><select aria-label="Ruolo candidato" value={role} onChange={e=>setRole(e.target.value as Role|"tutti")}><option value="tutti">Tutti i ruoli</option>{ROLE_ORDER.map(r=><option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select><select aria-label="Ordina candidati" value={sort} onChange={e=>setSort(e.target.value as RecruitmentSort)}>{([["need","Necessità"],["skill","Abilità"],["salary","Stipendio"],["expiry","Scadenza"]] as const).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></div>
  <div ref={gallery} tabIndex={-1} className="aurelia-personnel-gallery" data-testid="recruit-gallery" role="region" aria-label="Candidati">
   {recruitment.rows.map(row=>{const m=row.member;return <button key={m.id} type="button" className="aurelia-personnel-token aurelia-recruit-token" data-testid={"recruit-token-"+m.id} aria-pressed={included(m.id)} onClick={e=>{origin.current=e.currentTarget;setSelected([candidatePick(m)]);}}>
     <span className="staff-bust"><PersonnelPortrait game={game} member={m}/></span><span className="aurelia-personnel-copy"><strong>{m.name}</strong><small>{ROLE_LABEL[m.role]} · {TRAIT_LABEL[m.trait]}</small><span className="aurelia-personnel-pose">Abilità {m.skill}/6</span><small>{weeklyPay(m.salary)}/sett.</small></span><span className="aurelia-recruit-tag">{m.shortlist?"Selezione mirata":row.need?(row.need===1?"1 posto da coprire":row.need+" posti da coprire"):"Nessun posto scoperto"} · <b data-last={row.weeks===0}>{candidateDeadline(m.leave,game.week)}</b></span></button>;})}
   {!recruitment.rows.length&&<p className="aurelia-personnel-empty" data-testid="recruit-next">
     {nextArrival ? <>Prossima candidatura spontanea prevista a S{nextArrival}.<br/>{game.rooms.some(r=>r.type==="hr")?"Se hai fretta, chiedi un colloquio all’Ufficio personale.":"L’Ufficio personale può cercare qualcuno prima."}</> :
     role==="clinical"||role==="regulatory"?"Le candidature arrivano quando apri la ricerca clinica.":role==="commercial"?"Nuove candidature dopo il terzo lotto.":"Nessun candidato per questo ruolo."}
   </p>}
  </div>
  {chosen.length>0&&<aside className="aurelia-personnel-drawer aurelia-recruit-comparison" data-testid="recruit-comparison" aria-label="Confronto candidati"><header><div><strong>{chosen.length===2?"Confronto candidati":"Profilo candidato"}</strong><small aria-live="polite">{chosen.some(c=>!c.row)?chosen.every(c=>!c.row)?"Nessun profilo disponibile":"Resta un profilo disponibile":chosen.length===2?"Valuta prima di assumere":canCompare?"Aggiungi un secondo candidato":"Ultima candidatura in elenco"}</small></div><button type="button" ref={exit} aria-label="Chiudi confronto" onClick={close}><X size={20}/></button></header><OfficeLimit game={game} open={onRoom}/>
    {canCompare&&<label className="aurelia-recruit-add">{picker()}</label>}
    <div className="aurelia-recruit-compare-grid">{chosen.map(({pick,row,expired})=>{
      if(!row)return <article key={pick.id} className="aurelia-recruit-compare-card closed-offer" data-testid={"unavailable-"+pick.id}>
        <span className="offer-clock"><Hourglass aria-hidden="true" size={32}/></span>
        <strong>{pick.name}</strong>
        <small role="status">{expired?"Scaduta · S"+pick.leave:"Non più disponibile"}</small>
        {options.length>0?<label className="aurelia-recruit-add">{picker(pick)}</label>:<button type="button" className="remove-profile" onClick={close}>Torna alla lista</button>}
      </article>;
      const m=row.member;
      return <article key={m.id} className="aurelia-recruit-compare-card" data-testid={"recruit-profile-"+m.id}>
        <PersonnelPortrait game={game} member={m}/>
        <strong>{m.name}</strong>
        <small>{ROLE_LABEL[m.role]} · Liv. {m.skill}/6</small>
        <span className="offer-deadline" data-last={row.weeks===0}>{candidateDeadline(m.leave,game.week)}</span>
        <div><small>Stipendio / sett.</small><strong>{exactPay(m.salary)}</strong></div>
        <div data-short={row.remainingCash<0}><small>{row.remainingCash<0?"Mancano":"Cassa dopo"}</small><strong>{exactPay(Math.abs(row.remainingCash))}</strong></div>
        <button type="button" data-testid={"recruit-hire-"+m.id} className="aurelia-dispatch-action is-gold" disabled={!!row.reason} onClick={()=>makeOffer(m,()=>remove(m.id))}>
          {row.reason==="capacity"?"Al completo":row.reason?"Fondi insufficienti":"Assumi"} <span className="offer-amount">{exactPay(row.cost)}</span>
        </button>
        <p><b>{row.need===1?"1 posto scoperto":row.need+" posti scoperti"}</b><br/><b>{TRAIT_LABEL[m.trait]}</b> · {traitNote(m)}</p>
        {chosen.length===2&&<button type="button" className="remove-profile" aria-label={"Rimuovi "+m.name+" dal confronto"} onClick={()=>remove(m.id)}>Rimuovi</button>}
      </article>;
    })}</div></aside>}
 </section>;
}
function WelfareRoomArt({type}:{type:"lounge"|"canteen"|"cafe"|"wellness"|"arcade"}){
 const host=useRef<HTMLSpanElement>(null);
 const [src,setSrc]=useState<string>();
 useEffect(()=>{const request=new AbortController();let started=false;const load=()=>{if(started||request.signal.aborted)return;started=true;import("@/tycoon/art/catalogPreviews").then(m=>m.roomCatalogPreview(roomDef(type),true,{},request.signal)).then(image=>{if(!request.signal.aborted&&image)setSrc(image);}).catch(()=>{});};const observer=host.current&&typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{root:host.current.closest(".aurelia-welfare-track"),rootMargin:"24px"}):null;if(observer&&host.current)observer.observe(host.current);else load();return()=>{request.abort();observer?.disconnect();};},[type]);
 return <span ref={host} className="aurelia-welfare-art" data-testid={"welfare-art-"+type} data-art-state={src?"ready":"fallback"} aria-hidden="true">{src?<img src={src} alt="" width={240} height={180} draggable={false}/>:<AtelierIcon name="campus"/>}</span>;
}
function WelfareDeck({game,onRoom,onBuildSite,onStaff,onBack}:{game:Game;onRoom:(id:string)=>void;onBuildSite:(site:{c:number;r:number})=>void;onStaff:(id:string)=>void;onBack:()=>void}){
 const welfare=staffWelfare(game);
 const [detail,setDetail]=useState<"people"|"visits"|null>(null);
 const close=useRef<HTMLButtonElement>(null);
 const origin=useRef<HTMLButtonElement|null>(null);
 const report=game.productionReport?.week===game.week?game.productionReport:undefined;
 const visits=report?.staffLoungeVisits;
 const missed=welfare.rooms.filter(room=>room.missed>0);
 const totalMissed=missed.reduce((n,r)=>n+r.missed,0);
 const guestCount=visits?Object.keys(visits).length:0;
 const tracked=game.staff.filter(s=>s.role==="operator"||s.role==="qa");
 const dismissDetail=()=>{setDetail(null);requestAnimationFrame(()=>origin.current?.focus({preventScroll:true}));};
 useEffect(()=>{if(detail)close.current?.focus({preventScroll:true});},[detail]);
 const labels={disconnected:"Da collegare",paused:"In pausa",unequipped:"Da attrezzare",ready:"Operativa"} as const;
 return <section className="aurelia-personnel-deck aurelia-welfare-deck" data-testid="staff-console" data-view="welfare" onKeyDown={e=>{if(e.key==="Escape"&&detail){e.preventDefault();e.stopPropagation();dismissDetail();}}}>
  <header className="aurelia-personnel-command"><CampusBadge name="campus"/><div><strong>Vita nel campus</strong><small>{welfare.active?"Medie di produzione e controllo qualità":"Si attiva dopo la prima consegna"}</small></div><button type="button" onClick={onBack}>Squadra</button></header>
  <div className="aurelia-welfare-readouts" data-testid="welfare-deck-metrics">
   <div><small><Zap size={15}/> Energia media</small><strong>{welfare.active&&welfare.averageEnergy!==null?welfare.averageEnergy+"%":"—"}</strong><i><b style={{width:(welfare.active?welfare.averageEnergy??0:0)+"%"}}/></i></div>
   <div><small><Sparkles size={15}/> Morale medio</small><strong>{welfare.active&&welfare.averageMorale!==null?welfare.averageMorale+"%":"—"}</strong><i><b style={{width:(welfare.active?welfare.averageMorale??0:0)+"%"}}/></i></div>
   <div><small>Posti pausa</small><strong>{welfare.seats}</strong></div>
   <button type="button" data-testid="welfare-people" onClick={e=>{origin.current=e.currentTarget;setDetail("people");}}><small>Energia bassa</small><strong>{welfare.active?welfare.tired.length:"—"} ›</strong></button>
   <button type="button" data-testid="welfare-visits" onClick={e=>{origin.current=e.currentTarget;setDetail("visits");}}><small>Visite sett.</small><strong>{welfare.visits??"—"} ›</strong></button>
  </div>
  <div className="aurelia-welfare-track" data-testid="welfare-track" role="region" aria-label="Spazi comuni" tabIndex={0}>
   {(["lounge","canteen","cafe","wellness","arcade"] as const).filter(type=>(type!=="cafe"||game.tech.includes("pause"))&&(type!=="wellness"||game.tech.includes("recupero"))&&(type!=="arcade"||game.tech.includes("socialita"))).map(type=>{const rooms=welfare.rooms.filter(r=>r.type===type),def=roomDef(type);
    const {limit,site,label}=commonRoomSite(game,type,rooms.length);
    return <article key={type} className="aurelia-welfare-station" data-testid={"welfare-station-"+type}>
    <WelfareRoomArt type={type}/><header><strong>{roomDef(type).name}</strong><small>{type==="lounge"?"Riposo e recupero":type==="cafe"?"Pausa breve":type==="wellness"?"Recupero programmato":type==="arcade"?"Partite a coppie":"Pausa e ristoro"}</small></header>
    <div className="aurelia-welfare-station-body">{rooms.length===0?<p>Struttura · <b>{exactPay(def.shell)}</b></p>:rooms.map((r,index)=>{
     const used=r.visits??0;
     const strained=r.missed>0;
     return <button type="button" className="lounge-use" key={r.id} data-testid={"welfare-deck-room-"+r.id} data-state={r.status} data-alert={strained} onClick={()=>onRoom(r.id)}>
      <strong>{rooms.length>1?(index+1)+" · ":""}{labels[r.status]} ›</strong>
      {type==="wellness"?<small>{used?"In trattamento":r.seats?"Posto libero":"Nessun posto"}</small>:<>
       <small>{r.seats===1?"1 posto":r.seats+" posti"} · {r.visits===null?"Nessun dato":used===1?"1 visita":used+" visite"}</small>
       {r.seats>0&&r.visits!==null&&<span className="lounge-seats" aria-hidden>{Array.from({length:r.seats},(_,n)=><i key={n} data-used={n<used}/>)}</span>}
       {strained&&<b>{r.missed} senza posto</b>}
      </>}
     </button>;
    })}
    {!limit&&<button type="button" className="aurelia-welfare-build" data-testid={"welfare-deck-build-"+type} disabled={!site||!welfare.active} onClick={()=>site&&onBuildSite(site)}>{label}</button>}</div>
   </article>;})}
  </div>
  <footer className="aurelia-welfare-footnote">{welfare.active?<button type="button" className="rest-log" data-testid="staff-rest-log" data-alert={!!totalMissed} onClick={e=>{origin.current=e.currentTarget;setDetail("visits");}}>
    <span>Diario pause · S{game.week}</span><b>{totalMissed?totalMissed+" senza posto":visits?guestCount+(guestCount===1?" visita":" visite"):"In attesa"} ›</b>
   </button>:"Le pause si attivano dopo la prima consegna."}</footer>
  {detail&&<aside key={detail} className="aurelia-personnel-drawer" data-testid="welfare-deck-detail" aria-label={detail==="people"?"Energia del personale":"Visite registrate"}><header><div><strong>{detail==="people"?"Energia del personale":"Visite registrate"}</strong><small>{detail==="people"?tracked.length+" addetti alla produzione e ai controlli":"Settimana "+game.week}</small></div><button ref={close} type="button" aria-label="Chiudi dettaglio benessere" onClick={dismissDetail}><X size={20}/></button></header>
   {detail==="people"?(!welfare.active?<p>Il sistema non è ancora attivo.</p>:tracked.length===0?<p>Nessun operatore o analista.</p>:[...tracked].sort((a,b)=>energyOf(a)-energyOf(b)).map(s=><button type="button" key={s.id} className="aurelia-welfare-person" onClick={()=>onStaff(s.id)}><PersonnelPortrait game={game} member={s}/><span><strong>{s.name}</strong><small>{ROLE_LABEL[s.role]} · {energyOf(s)<=35?"Energia bassa":s.resting?"In recupero":"Energia disponibile"}</small><small>Energia {Math.round(energyOf(s))}% · Morale {Math.round(moraleOf(s))}%</small></span></button>)):<>
      {missed.map(r=><button type="button" className="rest-log is-gold" data-alert="true" key={r.id} data-testid={"missed-"+r.id} onClick={()=>onRoom(r.id)}>
        <span>{r.name} · {r.missed} senza posto</span><b>Apri ›</b>
      </button>)}
      {!visits||!guestCount?<section className="pause-summary" role="status" data-testid="pause-summary" data-state={!welfare.active?"locked":visits?"empty":"pending"}>
        <CampusBadge name="staff"/>
        <div><strong>{!welfare.active?"Pause da sbloccare":visits?"Nessuna visita":"Rapporto in attesa"}</strong>
        <p>{!welfare.active?"Completa la prima consegna per attivare le pause.":!visits?"Il prossimo cambio di settimana aggiornerà il diario.":totalMissed?"Controlla le richieste senza posto.":welfare.seats?"Nessuna pausa in produzione o al controllo qualità in questo turno.":"Controlla i posti disponibili negli spazi comuni."}</p></div>
        {welfare.active&&<button type="button" className="is-gold" data-testid="pause-energy" onClick={()=>setDetail("people")}>Energia bassa · {welfare.tired.length} ›</button>}
      </section>:Object.entries(visits).map(([id,v])=>{
       const member=game.staff.find(s=>s.id===id),room=game.rooms.find(r=>r.id===v.roomId);
       return <article key={id} className="aurelia-welfare-visit" data-testid="welfare-visit">
        {member&&<PersonnelPortrait game={game} member={member}/>}
        <div><strong>{member?.name??"Dipendente non presente"}</strong>
         <small>{room?campusRoomName(game,room):"Stanza non presente"}{v.partnerName?" · con "+v.partnerName:""}</small></div>
        <div className="break-share"><span>In pausa <b>{Math.round(v.rest*100)}%</b></span><span>In viaggio <b>{Math.round(v.travel*100)}%</b></span></div>
        {member&&<button type="button" onClick={()=>onStaff(id)}>Inquadra nel campus</button>}
       </article>;
      })}
      {guestCount>0&&<small>Tempo in produzione e al controllo qualità. Le visite sono quelle registrate nella settimana indicata.</small>}
    </>}
  </aside>}
 </section>;
}
function PersonnelDeck({squad,game,apply,onRoom,onStaff,onManage,onRecruit,onWelfare,onBuildSite}:{squad:SquadCursor;onBuildSite:(site:{c:number;r:number})=>void;game:Game;apply:(g:Game|string)=>void;onRoom:(id:string)=>void;onStaff:(id:string)=>void;onManage:()=>void;onRecruit:()=>void;onWelfare:()=>void}){
 const [role,setRole]=useState(squad.role);
 const [filter,setFilter]=useState(squad.filter);
 const [query,setQuery]=useState(squad.query);
 const gallery=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
   const el=gallery.current!;
   el.scrollTop=squad.top;
   return ()=>{squad.top=el.scrollTop;};
 },[squad]);
 useLayoutEffect(()=>{
   if(squad.role!==role||squad.filter!==filter||squad.query!==query){
     gallery.current!.scrollTop=0;
     Object.assign(squad,{role,filter,query,top:0});
   }
 },[squad,role,filter,query]);
 const [selected,setSelected]=useState<string|null>(null);
 const origin=useRef<HTMLButtonElement|null>(null);
 const closeButton=useRef<HTMLButtonElement>(null);
 const [careerOpen,setCareerOpen]=useState(false);
 const dossier=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{if(dossier.current)dossier.current.scrollTop=0;},[careerOpen,selected]);
 const classroom=game.rooms.find(r=>r.type==="classroom");
 const canStudy=hasTech(game,"formazione")&&game.stats.batches>0;
 const schoolSite=selected&&canStudy&&!classroom?loungeBuildCell(game,"classroom"):undefined;
 const previousSkills=useRef<Map<string,number>|null>(null);
 const [promotion,setPromotion]=useState<{id:string;name:string;skill:number;count:number}|null>(null);
 const skillSignature=JSON.stringify(game.staff.map(s=>[s.id,s.name,s.skill]));
 useEffect(()=>{
  const rows=JSON.parse(skillSignature) as [string,string,number][];
  const before=previousSkills.current;
  previousSkills.current=new Map(rows.map(([id,,skill])=>[id,skill]));
  if(!before)return;
  const promoted=rows.filter(([id,,skill])=>before.has(id)&&skill>before.get(id)!);
  if(promoted.length){
    const [id,name,skill]=promoted.find(([key])=>key===selected)??promoted[promoted.length-1]!;
    setPromotion({id,name,skill,count:promoted.length});
    if(id===selected&&careerOpen&&dossier.current)dossier.current.scrollTop=0;
  }
 },[skillSignature,selected,careerOpen]);
 useEffect(()=>{if(!promotion)return;const timeout=window.setTimeout(()=>setPromotion(null),4800);return()=>window.clearTimeout(timeout);},[promotion]);
 const overview=staffOverview(game,role,filter,query);
 const member=game.staff.find(s=>s.id===selected);
 const close=()=>{setSelected(null);setCareerOpen(false);requestAnimationFrame(()=>origin.current?.focus({preventScroll:true}));};
 useEffect(()=>{if(member)closeButton.current?.focus();},[selected]);
 useEffect(()=>{if(selected&&!member)setSelected(null);},[selected,member]);
 return <section className="aurelia-personnel-deck" data-testid="staff-console" data-view="deck" onKeyDown={e=>{if(e.key==="Escape"&&member){e.stopPropagation();e.preventDefault();close();}}}>
  <header className="aurelia-personnel-command"><div><strong>Squadra {game.name}</strong><small>{game.staff.length}/{headroom(game)} dipendenti · {euro(payroll(game))}/sett.</small></div><div className="aurelia-personnel-tools"><button type="button" data-testid="personnel-welfare" onClick={onWelfare}>Benessere</button><button type="button" data-testid="personnel-management" onClick={onManage}>Gestione</button></div></header>
  <div className="aurelia-personnel-status"><span><strong>{overview.assigned}</strong> assegnati</span><button type="button" aria-pressed={filter==="unassigned"} onClick={()=>setFilter(filter==="unassigned"?"all":"unassigned")}><strong>{overview.unassigned}</strong> liberi</button><button type="button" aria-pressed={filter==="attention"} onClick={()=>setFilter(filter==="attention"?"all":"attention")}><strong>{overview.attention}</strong> da verificare</button><button type="button" data-testid="personnel-recruit" onClick={onRecruit}><strong>{game.candidates.length}</strong> candidati</button></div>
  <div className="aurelia-personnel-filter"><select aria-label="Ruolo del dipendente" value={role} onChange={e=>setRole(e.target.value as Role|"tutti")}><option value="tutti">Tutti i ruoli</option>{ROLE_ORDER.map(r=><option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select><input type="search" aria-label="Cerca nella squadra" placeholder="Nome o sala" enterKeyHint="search" onKeyDown={e=>{if((e.key==="Enter"||e.key==="Escape")&&!e.nativeEvent.isComposing){e.preventDefault();e.stopPropagation();e.currentTarget.blur();}}} value={query} onChange={e=>setQuery(e.target.value)}/>
    <button className="search-done" type="button" aria-label="Termina ricerca" onClick={()=>gallery.current?.focus({preventScroll:true})}>OK</button>
  </div>
  <div ref={gallery} className="aurelia-personnel-gallery" data-testid="personnel-gallery" role="region" aria-label="Personaggi del campus" tabIndex={0}>
   {overview.visible.map(s=>{
    const pose=overview.snapshots.get(s.id)?.pose??"idle";
    const room=game.rooms.find(r=>r.id===s.roomId);
    const career=staffCareer(game,s);
    return <button key={s.id} type="button" className="aurelia-personnel-token" data-testid={"personnel-token-"+s.id} data-pose={pose} aria-pressed={s.id===selected} onClick={e=>{origin.current=e.currentTarget;setSelected(s.id);}}>
     <span className="staff-bust"><PersonnelPortrait game={game} member={s}/></span>
     <span className="aurelia-personnel-copy"><strong>{s.name}</strong><small>{ROLE_LABEL[s.role]} · {TRAIT_LABEL[s.trait]}</small><span className="aurelia-personnel-pose" data-pose={pose}>{s.course?"Formazione":s.recovery?"Recupero":crewStatus(game,s,pose)}</span><small>{room?campusRoomName(game,room):"Non assegnato"}</small><span className="aurelia-personnel-rank" data-testid={"personnel-rank-"+s.id}><AtelierIcon name={s.veteran?"quality":"staff"}/><b>Liv. {s.skill}</b><small>{s.veteran?"Veterano":career.max?"Max":Math.round(career.progress)+"% XP"}</small></span></span>
     <span className="aurelia-personnel-meters"><span title="Energia"><small>Energia {Math.round(energyOf(s))}%</small><i><b style={{width:energyOf(s)+"%"}}/></i></span><span title="Morale"><small>Morale {Math.round(moraleOf(s))}%</small><i><b style={{width:moraleOf(s)+"%"}}/></i></span></span>
    </button>;
   })}
   {!overview.visible.length&&<div className="aurelia-personnel-empty"><p>Nessun personaggio corrisponde ai filtri.</p><button type="button" onClick={()=>{setRole("tutti");setFilter("all");setQuery("");}}>Azzera filtri</button></div>}
  </div>
  {promotion&&!(member?.id===promotion.id&&careerOpen)&&<div className="aurelia-personnel-promotion" role="status" data-testid="personnel-promotion"><AtelierIcon name="quality"/><span><strong>{promotion.name} · Livello {promotion.skill}</strong><small>{promotion.count>1?promotion.count+" promozioni":"Abilità aumentata"}</small></span></div>}
  {member&&<aside ref={dossier} className="aurelia-personnel-drawer" data-testid="personnel-dossier" aria-label={"Profilo di "+member.name}><header><div><strong>{member.name}</strong><small>{ROLE_LABEL[member.role]}</small></div><button type="button" ref={closeButton} aria-label="Chiudi profilo" onClick={close}><X size={20}/></button></header><nav className="staff-pages" aria-label="Scheda dipendente">
     <button type="button" aria-pressed={!careerOpen} onClick={()=>setCareerOpen(false)}>Attività</button>
     <button type="button" data-testid="profile-career" aria-pressed={careerOpen} onClick={()=>setCareerOpen(true)}><AtelierIcon name="quality"/> Carriera</button>
     <button type="button" aria-label="Inquadra nel campus" onClick={()=>onStaff(member.id)}><LocateFixed size={21}/></button>
    </nav>
    {careerOpen&&promotion?.id===member.id&&<div className="staff-level-up" role="status" data-testid="personnel-promotion">
      <AtelierIcon name="quality"/><span>Livello {member.skill} raggiunto!<small>{promotion.count>1?promotion.count+" promozioni in squadra":"Nuovo stipendio · "+exactPay(member.salary)+"/sett."}</small></span>
    </div>}
    {careerOpen?<StaffCareerPanel portrait game={game} member={member} apply={apply}/>:<StaffInspector journey={staffJourney(game,member)} game={game} member={member} apply={apply} onRoom={onRoom} onTeam={close} showCareer={false}/>}
    {canStudy&&<AtelierCommand data-testid="staff-classroom-link" disabled={!classroom&&!schoolSite} onClick={()=>classroom?onRoom(classroom.id):schoolSite&&onBuildSite(schoolSite)}>{classroom?"Apri aula di formazione":schoolSite?"Trova spazio per l’aula · da 72.000 € attrezzata":"Aula · verifica spazio e fondi"}</AtelierCommand>}
</aside>}
 </section>;
}
function Team({ entry,squad,game, apply,onRoom,onBuildSite,onStaff,staffRoomId }: { entry:string[]|null;squad:SquadCursor; staffRoomId:string|null;game: Game; apply: (g: Game | string,inlineHire?:boolean) => void;onRoom:(id:string)=>void;onBuildSite:(site:{c:number;r:number})=>void;onStaff:(id:string)=>void }) {
  const [initialCandidates,setInitialCandidates]=useState(entry);
  const [view,setView]=useState<"call"|"deck"|"management"|"recruitment"|"welfare">(staffRoomId?"call":entry?"recruitment":"deck");
  const [role, setRole] = useState<Role | "tutti">("tutti");
  const [filter,setFilter]=useState<RosterFilter>("all");
  const [query,setQuery]=useState("");
  const [hiring,setHiring]=useState(false);
  const management=useRef<HTMLDivElement>(null);
  const positions=useRef({staff:0,offers:0});
  function switchList(offers:boolean){
    if(offers===hiring)return;
    const frame=management.current?.closest("[data-testid=management-workspace]");
    if(frame)positions.current[hiring?"offers":"staff"]=frame.scrollTop;
    setHiring(offers);
  }
  useLayoutEffect(()=>{
    const frame=management.current?.closest("[data-testid=management-workspace]");
    if(frame)frame.scrollTop=positions.current[hiring?"offers":"staff"];
  },[hiring,view]);
  const askDismissal=useDismissal(game,apply);
  const makeOffer=useHireOffer(game,apply);
  const [recruitSort,setRecruitSort]=useState<RecruitmentSort>("need");
  const cap = headroom(game);
  const overview=staffOverview(game,role,filter,query);
  const {visible,snapshots,assigned,travelling,blocked,benchCost:bench}=overview;
  const vacancies=staffVacancies(game,role),vacantCount=vacancies.reduce((n,r)=>n+r.assignableVacant,0);
  const recruitment=recruitmentOverview(game,role,recruitSort);
  const waiting=recruitment.rows;
  const target=staffRoomId&&vacancies.find(v=>v.id===staffRoomId);
  if(view==="call"&&target)return <RoomRecruitment onRoom={onRoom} game={game} job={target} portrait={member=><PersonnelPortrait game={game} member={member}/>}
    apply={apply} onStaff={onStaff} onManage={()=>{
      setRole(target.role);
      setHiring(!target.assignableVacant||!target.available.length);
      setView("management");
    }} onTeam={()=>setView("deck")}/>;
  if(view==="welfare")return <WelfareDeck game={game} onRoom={onRoom} onBuildSite={onBuildSite} onStaff={onStaff} onBack={()=>setView("deck")}/>;
  if(view==="recruitment")return <RecruitmentDeck cursor={squad.recruit} initial={initialCandidates} onRoom={onRoom} game={game} apply={apply} onBack={()=>setView("deck")}/>;
  if(view==="deck"||view==="call")return <PersonnelDeck squad={squad} onBuildSite={onBuildSite} game={game} apply={apply} onRoom={onRoom} onStaff={onStaff} onManage={()=>setView("management")} onRecruit={()=>{setInitialCandidates(null);setView("recruitment");}} onWelfare={()=>setView("welfare")}/>;
  return (
    <div ref={management} data-testid="staff-console" data-view="management" className="aurelia-staff-console atelier-console atelier-personnel mx-auto grid gap-3">
      <header className="crew-bar">
        <button type="button" aria-label="Torna alla squadra" onClick={()=>setView("deck")}><ArrowLeft size={17}/> Squadra</button>
        <span>Direzione <b>{game.staff.length}/{cap}</b></span><span>Stipendi <b>{euro(payroll(game))}/sett.</b></span>
      </header>
      <nav className="crew-switch" aria-label="Sezioni personale">
        <button type="button" aria-pressed={!hiring} onClick={()=>switchList(false)}><CampusBadge name="staff"/>Dipendenti</button>
        <button type="button" aria-pressed={hiring} onClick={()=>switchList(true)}><CampusBadge name="contracts"/>Assunzioni</button>
      </nav>
      <div className="crew-tools">
        <StaffWelfarePanel game={game} onRoom={onRoom} onBuildSite={onBuildSite} onStaff={onStaff}/>
        <details className="aurelia-inspector-disclosure aurelia-vacancies" data-testid="staff-vacancies"><summary><span><strong>Posti disponibili · {vacantCount}</strong><small>{vacancies.filter(v=>v.status==="empty"&&v.assignableVacant>0).length} senza addetti</small></span><ChevronDown className="h-4 w-4" aria-hidden="true"/></summary>
      <div className="aurelia-vacancy-list">{vacancies.length===0?<p className="text-sm text-mist">Nessun posto libero per i ruoli selezionati.</p>:vacancies.map(v=><article key={v.id} data-testid={"vacancy-"+v.id} className="aurelia-vacancy-row" data-status={v.status}>
       <div className="aurelia-vacancy-heading"><div><strong>{v.name}</strong><small>{ROLE_LABEL[v.role]} · {v.used}/{v.capacity} assegnati{v.reserved>0?" · "+v.reserved+" riservat"+(v.reserved===1?"o":"i")+" sett. "+(game.week+1):""}</small></div><span>{v.assignableVacant} liber{v.assignableVacant===1?"o":"i"}</span></div>
       {v.handover&&<p className="staff-handover" data-testid={"handover-"+v.id}>Settimana {game.week+1} · {v.handover.incoming.name} dà il cambio a {v.handover.outgoing.name}.</p>}
       {v.status!=="vacant"||v.reserved>0?<p className="text-xs text-mist">{v.assignableVacant===0&&v.reserved>0?"Puoi assumere senza assegnare.":({empty:"Attrezzata, nessun addetto",vacant:"Posti aggiuntivi disponibili",unequipped:"Prima prepara le attrezzature",paused:"Stanza temporaneamente ferma",disconnected:"Prima collega la stanza"} as const)[v.status]}</p>:null}
       <button type="button" className="aurelia-vacancy-link" onClick={()=>onRoom(v.id)}>Apri stanza →</button>
       {(v.status==="empty"||v.status==="vacant")&&v.assignableVacant>0&&<div className="aurelia-vacancy-options">{v.available.length?v.available.map(s=><button type="button" key={s.id} className={v.available.length===1?"is-gold":undefined} data-testid={"vacancy-assign-"+s.id+"-"+v.id} onClick={()=>{soundClick();apply(assign(game,s.id,v.id));}}>Assegna {s.name}</button>):<p className="text-xs text-mist">Nessun dipendente libero di questo ruolo.</p>}</div>}
       {v.blockedAvailable.some(({staff})=>staff.id!==v.handover?.incoming.id)&&<div className="grid gap-1 text-xs text-mist" data-testid={"vacancy-blocked-"+v.id}>{v.blockedAvailable.map(({staff:s,block})=>v.handover?.incoming.id===s.id?null:<p key={s.id}>{s.name} · {block.reason}{block.roomId&&block.roomId!==v.id&&<> <button type="button" className="aurelia-vacancy-link" onClick={()=>onRoom(block.roomId!)}>Apri {block.kind==="booking"?"turno":block.kind==="course"?"aula":"recupero"} →</button></>}</p>)}</div>}
      </article>)}</div></details>
      </div>
      <details className="crew-filter" data-testid="crew-filter">
        <summary><AtelierIcon name="filter"/>{role==="tutti"?"Tutti i ruoli":ROLE_LABEL[role]}<span>{hiring?(waiting.length===1?"1 candidato":waiting.length+" candidati"):role!=="tutti"?visible.length+" in elenco":overview.unassigned+" da assegnare · "+overview.attention+" da verificare"}</span><ChevronDown size={16}/></summary>
        <div className="aurelia-staff-filters" role="group" aria-label="Filtra personale per ruolo">
          <button type="button" aria-pressed={role==="tutti"} onClick={()=>setRole("tutti")}>Tutti</button>
          {ROLE_ORDER.map(id=><button key={id} type="button" aria-pressed={role===id} onClick={()=>setRole(id)}>{ROLE_LABEL[id]}</button>)}
        </div>
        <div data-testid="staff-metrics" className="aurelia-staff-metrics"><div><span>Assegnati</span><strong>{assigned}/{game.staff.length}</strong></div><div><span>In arrivo</span><strong>{travelling}</strong></div><div data-warning={blocked>0}><span>Bloccati</span><strong>{blocked}</strong></div><div><span>Candidati</span><strong>{game.candidates.length}</strong></div></div>
        <p data-testid="staff-attention-summary">Panchina · {weeklyPay(bench)}/sett. Verifica chi ha un percorso bloccato o energia al 35% o meno.</p>
      </details>
      <div className="atelier-workspace-lanes" data-hiring={hiring}><div data-testid="staff-roster-lane" className="atelier-lane"><section data-testid="staff-roster" className="grid gap-3"><h3 className="aurelia-staff-section-head">Dipendenti <span>{visible.length}/{game.staff.length}</span></h3>
      <div className="aurelia-roster-controls" data-testid="staff-roster-controls">
       <label className="aurelia-roster-search"><span className="sr-only">Cerca dipendente</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} enterKeyHint="search" onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing)e.currentTarget.blur();}} placeholder="Cerca per nome, ruolo o stanza…" /></label>
       <div className="aurelia-roster-filter" role="group" aria-label="Filtra stato dipendente">{([{id:"all",label:"Tutti"},{id:"unassigned",label:"Da assegnare"},{id:"attention",label:"Da verificare"}] as const).map(f=><button type="button" key={f.id} aria-pressed={filter===f.id} onClick={()=>setFilter(f.id)}>{f.label}</button>)}</div>
      </div>
      {visible.length===0&&<div className="aurelia-roster-empty"><p>Nessun dipendente corrisponde ai filtri.</p><button type="button" onClick={()=>{setRole("tutti");setFilter("all");setQuery("");}}>Azzera filtri</button></div>}
      {visible.map((member) => {
        const seats = seatsFor(game, member);
        const assignBlock = staffAssignBlock(game, member);
        const pose=snapshots.get(member.id)?.pose??"idle";
        const destination=game.rooms.find(r=>r.id===member.roomId);
        return (
          <article key={member.id} data-testid={`staff-${member.role}`} data-staff-id={member.id} data-pose={pose} className="aurelia-staff-card badge px-3 py-3" style={{ borderLeftColor: ROLE_INK[member.role] }}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="aurelia-roster-portrait"><PersonnelPortrait game={game} member={member}/></span>
                <span>
                  <button type="button" data-testid={"inspect-staff-"+member.id} className="block min-h-11 font-medium text-teal text-left" onClick={()=>onStaff(member.id)}>{member.name}</button>
                  <span className="text-sm text-mist">{ROLE_LABEL[member.role]} · {TRAIT_LABEL[member.trait]} · {weeklyPay(member.salary)}/sett.</span>
                </span>
              </div>
              <b className="crew-level">Lv. {member.skill}</b>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs" data-testid="staff-needs"><div><span>Energia · {Math.round(energyOf(member))}%</span><span className="aurelia-room-meter" aria-hidden="true"><i style={{width:energyOf(member)+"%"}}/></span></div><div><span>Morale · {Math.round(moraleOf(member))}%</span><span className="aurelia-room-meter" aria-hidden="true"><i style={{width:moraleOf(member)+"%"}}/></span></div></div>
            <div className="aurelia-staff-assignment" data-testid={"staff-assignment-"+member.id}><span>{destination?campusRoomName(game,destination):"Non assegnato"}</span><strong data-pose={pose}>{crewStatus(game,member,pose)}</strong></div>
            <p className="mt-2 text-sm">{dutyOf(game, member)}</p>
            <p className="text-sm text-mist">{traitNote(member)}</p>
            <div className="aurelia-staff-seats mt-2 flex flex-wrap gap-1">
              <p>Assegna postazione</p>
              {assignBlock&&<div className="w-full text-xs text-mist" data-testid={"staff-block-"+member.id}>{assignBlock.reason}{assignBlock.roomId&&<> <button type="button" className="aurelia-vacancy-link" onClick={()=>onRoom(assignBlock.roomId!)}>Apri {assignBlock.roomName??"stanza"} →</button></>}</div>}
              {member.roomId ? (
                <button
                  type="button"
                  disabled={!!assignBlock}
                  className="min-h-11 rounded-full bg-card px-3 text-sm disabled:opacity-40 hover:border-teal border border-transparent transition-colors"
                  onClick={() => {
                    soundClick();
                    apply(assign(game, member.id, null));
                  }}
                >
                  Panchina
                </button>
              ) : null}
              {seats.map((seat) => (
                <button
                  key={seat.id}
                  type="button"
                  disabled={!seat.open || seat.here}
                  className="min-h-11 rounded-full bg-card px-3 text-sm disabled:opacity-40 hover:border-teal border border-transparent transition-colors"
                  onClick={() => {
                    soundClick();
                    apply(assign(game, member.id, seat.id));
                  }}
                >
                  {seat.here ? seat.name : `${seat.name} · ${seat.reserved&&seat.used===seat.cap?"Riservato":seat.used+"/"+seat.cap}`}
                </button>
              ))}
            </div>
            {seats.length === 0 ? <p className="mt-2 text-sm text-mist">Nessuna stanza chiede questo ruolo.</p> : null}
            <details className="crew-career">
             <summary>Carriera e formazione <ChevronDown size={18}/></summary>
             <StaffCareerPanel game={game} member={member} apply={apply} compact/>
            <button className="crew-dismiss-start" type="button" data-testid={"dismiss-"+member.id} onClick={()=>askDismissal(member)}>Congeda · {weeklyPay(member.salary*2)}</button>
            </details>
          </article>
        );
      })}
      </section>
      </div><div data-testid="staff-recruitment-lane" className="atelier-lane"><section data-testid="staff-recruitment" className="grid gap-3"><h3 className="aurelia-staff-section-head">Candidati <span>{waiting.length}</span></h3>
      <OfficeLimit game={game} open={onRoom}/>
      <div className="aurelia-recruit-summary" data-testid="recruitment-summary"><div><small>Posti in direzione</small><strong>{recruitment.capacity===1?"1 libero":recruitment.capacity+" liberi"}</strong></div><div><small>Cassa disponibile</small><strong>{euro(game.cash)}</strong></div></div>
      
      <div className="aurelia-roster-filter" role="group" aria-label="Ordina candidati">{([{id:"need",label:"Necessità"},{id:"skill",label:"Abilità"},{id:"salary",label:"Stipendio"},{id:"expiry",label:"Scadenza"}] as const).map(s=><button key={s.id} type="button" aria-pressed={recruitSort===s.id} onClick={()=>setRecruitSort(s.id)}>{s.label}</button>)}</div>
      {waiting.length===0&&<p className="text-sm text-mist">Nessun candidato per questo ruolo.</p>}
      {waiting.map(({member,cost,remainingCash,need,reason})=>(
        <article key={member.id} data-testid={"candidate-"+member.id} data-candidate-skill={member.skill} data-candidate-salary={member.salary} data-hire-reason={reason??"available"} className="aurelia-staff-card aurelia-candidate-card badge px-3 py-3" style={{borderLeftColor:ROLE_INK[member.role]}}>
          <div className="flex items-center gap-2"><span className="aurelia-roster-portrait"><PersonnelPortrait game={game} member={member}/></span><div className="min-w-0 flex-1"><strong className="block">{member.name}</strong><span className="text-sm text-mist">{ROLE_LABEL[member.role]} · {TRAIT_LABEL[member.trait]}</span></div></div>
          <div className="aurelia-recruit-context"><span>{need===1?"1 posto da coprire":need>0?need+" posti da coprire":"Nessun posto scoperto attrezzato"}</span><small>{candidateDeadline(member.leave,game.week)}</small></div>
          <div className="aurelia-recruit-summary"><div><small>Abilità · {member.skill}/6</small><Pips n={member.skill}/></div><div><small>Stipendio settimanale</small><strong>{weeklyPay(member.salary)}</strong></div><div><small>Costo assunzione</small><strong>{euro(cost)}</strong></div><div><small>Cassa dopo assunzione</small><strong>{reason==="cash"?"Insufficiente":euro(remainingCash)}</strong></div></div>
          <p className="text-sm text-mist">{traitNote(member)}</p>
          {reason&&<p className="text-sm text-amber" role="status">{reason==="capacity"?"Direzione piena.":"Mancano "+exactPay(-remainingCash)+" per assumere."}</p>}
          <button data-testid={`hire-${member.role}`} type="button" disabled={!!reason} className="min-h-12 w-full rounded-full bg-teal font-semibold text-card hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all shadow-xs" onClick={()=>makeOffer(member)}>Assumi · {euro(cost)}</button>
        </article>
      ))}
      </section>
      </div></div>
    </div>
  );
}
