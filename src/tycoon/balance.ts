/** Legacy-calibrated V2 baseline. Change values here, not in the tick loop. */
export const BALANCE = {
  session: { weekMs: 12_000, filterCost:60_000, calibrationCost:45_000, calibrationCapacity:0.35, calibrationCoverage:6 },
  campusPriority: { fee:18_000, weeks:4, regular:1.08, recurring:1.18, growthRegular:1, growthRecurring:1.08, displaced:0.80, rush:1.32, others:0.86,
    client:0.88, own:1.18, project:1.30, maxPrep:5, prepPercent:5 },
  winter: {
    year:52, notice:38, prices:5, peak:11, retreat:17, close:22, reserve:6,
    mild:{surcharge:20,lift:22}, strong:{surcharge:35,lift:34},
  },
  // One carrier per winter. Prices and deadlines belong to the signed version.
  pharmacyV1: {
    departure: { slots:[7,8,9], units:[48,56,64], fee:340_000, unitPrice:15_000 },
    rounds: { slots:[8,9,10], last:16, units:[28,32,36], fee:240_000, unitPrice:10_000 },
    preferredUnitBonus:4_000, bufferWeeks:2,
  },
  areaDemand: {
    window: 13, history: 8, pullCenter: 1.11, pullWeight: 0.50,
    minSwing: 16, maxSwing: 28, seasonal: 24, healthStep: 6, maxRise: 40,
    sharedChance: 0.22, premiumSensitivity: 0.48, sensitivityRange: 0.33,
  },
  verification: { capacity:1.4, speed:1.4, withDesk:1.7 },
  automation: { base:0.20, withBench:0.28 },
  adoption: { quick:2, intermediate:2, slots:3, major:4, platform:6, withLab:2 },
  training: { feeShare: 0.45 },
  welfare: {
    recoveryCost: 4_000, recoveryMasteryCost: 2_500,
    recoveryShortEnergy: 55, recoveryLongEnergy: 100,
    recoveryShortMorale: 6, recoveryShortMasteryMorale: 10,
    recoveryLongMorale: 12, recoveryLongMasteryMorale: 18,
    socialBaseRecovery: 100, socialMasteryRecovery: 115,
    socialBaseMorale: 8, socialMasteryMorale: 12,
  },
  coordinatedMaintenance: { transferSteps: 6, masteryTransferSteps: 7 },
  reserve: {
    networkMasteryChargeBonus: 1,
    baseMaxCharge: 12, masteryMaxCharge: 18,
    baseChargeRate: 3, masteryChargeRate: 4,
    baseDrawCap: 6, masteryDrawCap: 9,
  },
  clientTrust: { clean: 8, recovered: 2, staff: 1, scrapLoss: 2, dateLoss: 3 },
  nara: { notice:4, pause:6, recent:16, volume:4, signWeeks:3, duration:10, fundingPremium:12, bridgePremium:15 },
  clientBusiness: { established:32, trialRate:0.96, urgentPoints:2, lumenBuffer:2, quillRate:0.98, quillScience:0.3, wardRate:0.97 },
  relationship: { orders:2, lots:4, enter:50, exit:40, partner:55, strategic:75, strategicOrders:4, regularRate:0.98, partnerRate:0.99 },
  partnership: {
    meetingCost: 6_000,
    baseBatches: 3, volumeExtraBatches: 1,
    baseDueWeeks: 12, fastTrackCutWeeks: 3,
    baseBonusPct: 18, masteryBonusPct: 28,
    zeroScrapBonusPct: 8, fastTrackBonusPct: 10, volumeBonusPct: 12,
    zeroScrapFailKeep: 0.6,
    baseLatePenalty: 12_000, fastTrackLatePenalty: 20_000,
    trustGain: 6, masteryTrustGain: 9, trustLoss: 6,
  },
  research: { baseScience:1, analyzerSciencePerLevel:0.35, curiousScience:1.15, discoveryMastery:1.12, platformScience:0.25, baseProjectWork:0.45, analyzerProjectPerLevel:0.2, curiousProject:1.08, productionExperience:0.4 },
  prototyping: {
    studyCost: 8_000,
    economicoCostMul: 0.82,
    economicoMasteryCostMul: 0.76,
    economicoSpeedMul: 0.90,
    rapidoCostMul: 1.12,
    rapidoSpeedMul: 1.25,
    rapidoMasterySpeedMul: 1.30,
  },
  productDev: {
    studyCost: 12_000,
    broadRiskDelta: -0.04,
    broadShareBonus: 3,
    broadRevenueMul: 0.86,
    broadMasteryRevenueMul: 0.96,
    broadLicenseMul: 0.92,
    broadPriceToleranceDelta: -5,
    nicheRiskDelta: 0.05,
    nicheMasteryRiskDelta: 0.03,
    nicheRevenueMul: 1.34,
    nicheLicenseMul: 1.22,
    nichePriceToleranceDelta: 15,
  },
  ownProduct: {
    unitsPerBatch: 32,
    launchBufferWeeks: 2,
    legacyBufferWeeks: 4,
    defaultTargetWeeks: 4,
    minTargetStock: 16,
    maxTargetStock: 200,
    maxStock: 240,
    outsourceMarginMul: 0.62,
    formulationMaxPrice: 180,
    discountGain: 0.15,
    markupLoss: 0.3,
    stockoutShareDrift: -0.4,
    apiPerBatch: 3,
    solventPerBatch: 3,
    eccipientPerBatch: 2,
    vialsBioPerBatch: 2,
  },
  events: {
    decisionCooldownWeeks: 7,
    minDecisionWeek: 10,
    announcementIntervalWeeks: 5,
  },
  foundation: { cash: 2_400_000, reputation: 46, quality: 42, power: 6 },
  production: {
    manualSwitchShare: 0.25,
    masteredSelectorShare: 0.125,
    qcBasicCapacity: 1.4, qcHplcCapacityPerLevel: 1.25, qcAnalystCapacity: 1.8,
    qcRapidCapacity: 1.1, qcRapidMasteryCapacity: 1.45, qcRapidAnalystFactor: 0.75,
    qcSelfCheckWork: 0.9, qcSelfCheckWeeks: 4, qcSelfCheckMasteryWeeks: 6,
    qcSelfCheckRiskReduction: 0.03, qcSelfCheckMasteryRiskReduction: 0.04,
    workRate: 3, filterWithEquipment: 1.15, filterWithoutEquipment: 0.85,
    releaseRate: 1.2, learningSpeed: 0.15,
    baseScrap: 0.04, qualityGapDivisor: 140, knowledgeRiskReduction: 0.05,
    supply: { referenceSteps: 12, trolleySteps: 3, compactSteps: 6, compactMasterySteps: 9, compactSaving: 0.03, perStep: 0.01, maxSaving: 0.08 },
    qcRack: { maxWeeks: 0.25, maxShare: 0.5 },
    qcTransfer: { includedSteps: 6, perStep: 0.01, maxWeeks: 0.12 },
    controlledAccess: { riskReduction: 0.02, weeklyEntries: 1, monitoredEntries: 2 },
    minScrap: 0.02, maxScrap: 0.45,
    latePenalty: 0.08, scrapPenalty: 0.40, unfilledGmpMultiplier: 0.90,
    pilot: { speed: 0.7, base: 0.6, level: 0.2 },
    plant: { speed: 1, base: 0.55, level: 0.15 },
    sterile: { speed: 0.62, base: 0.6, level: 0.13 },
    roomBase: 0.85, roomLevel: 0.05,
    crewBase: 0.88, crewSkill: 0.04, fastTrait: 1.05,
  },
  contracts: {
    pay: { pilota: 135_000, standard: 155_000, premium: 200_000, sterile: 240_000 },
    quality: { pilota: 46, standard: 58, premium: 70, sterile: 74 },
    transferMultiplier: 0.7, campaignMultiplier: 1.06,
    routineBuffer:2, rushBuffer:0, specialistBuffer:2, rushReward:1.25, specialistReward:1.30, specialistQuality:8, specialistEntryGap:8, introMinWeeks:8,
  },
  finance: {
    upgradeReserveWeeks: 3,
    ledgerWeeks: 52, rankRewardRate: 0.02, rankRewardCap: 1_000_000,
    startupCredit: 500_000, revenueCreditMultiple: 0.45, equityCreditMultiple: 0.25,
    roundValuationGate: 0.60, maxFounderDilution: 0.90,
    contractTargetMargin: 0.20, cashReserveWeeks: 12, warningRunwayWeeks: 6,
    advanceFraction: 0.15, rushAdvanceFraction: 0.25, invoiceDelayWeeks: 3, rushDelayWeeks: 2,
    maxAdvanceBacklog: 3, rescueAfterWeeks: 2, bankruptcyAfterWeeks: 6,
    rescueCashTarget: 280_000, rescueDilution: 25, cdmoProfitMultiple: 3,
    minimumValuationHistory: 12,

  },
  quality: { basicTarget: 40, skillFactor: 2.5, convergence: 0.08,
    gmp: 5, analytics: 8, hplc: 4, stability: 5, quarantine: 3, mastery: 3,
    maxTarget: 95, cleanLotGain: 0.15, auditGain: 3, auditCooldownWeeks: 12 },
  clinical: { phase1: 0.10, phase2: 0.18, phase3: 0.26, minRisk: 0.03, maxRisk: 0.50 },
} as const;

export function baseLineSpeed(kind: "pilot" | "plant" | "sterile", machineLevel: number, roomLevel: number) {
  const b = BALANCE.production;
  const line = b[kind];
  return line.speed * (line.base + line.level * machineLevel) * (b.roomBase + b.roomLevel * roomLevel);
}

export function productionRisk(qualityRequired: number, coverage: number, knowledge: number, modifiers = 0) {
  const b = BALANCE.production;
  const raw = b.baseScrap + Math.max(0, qualityRequired - coverage) / b.qualityGapDivisor
    - Math.max(0, Math.min(100, knowledge)) / 100 * b.knowledgeRiskReduction + modifiers;
  return Math.max(b.minScrap, Math.min(b.maxScrap, raw));
}

export type Difficulty = "standard" | "sfida" | "sandbox";

export type DifficultyProfile = {
  id: Difficulty;
  label: string;
  kicker: string;
  cash: number;
  reputation: number;
  science: number;
  penaltyMultiplier: number;
  bankruptcyWeeks: number;
  allowBankruptcy: boolean;
  summary: string;
};

export const DIFFICULTY_PROFILES: Record<Difficulty, DifficultyProfile> = {
  standard: {
    id: "standard",
    label: "Standard",
    kicker: "Equilibrio classico",
    cash: BALANCE.foundation.cash,
    reputation: BALANCE.foundation.reputation,
    science: 1,
    penaltyMultiplier: 1,
    bankruptcyWeeks: BALANCE.finance.bankruptcyAfterWeeks,
    allowBankruptcy: true,
    summary: "Dopo 6 settimane di fila con la cassa sotto zero, la partita finisce.",
  },
  sfida: {
    id: "sfida",
    label: "Sfida",
    kicker: "Margini stretti",
    cash: 1_750_000,
    reputation: 40,
    science: 1,
    penaltyMultiplier: 1.35,
    bankruptcyWeeks: 4,
    allowBankruptcy: true,
    summary: "Penali più alte del 35%. Dopo 4 settimane di fila con la cassa sotto zero, la partita finisce.",
  },
  sandbox: {
    id: "sandbox",
    label: "Sandbox",
    kicker: "Ampio capitale",
    cash: 6_000_000,
    reputation: 55,
    science: 6,
    penaltyMultiplier: 0.5,
    bankruptcyWeeks: BALANCE.finance.bankruptcyAfterWeeks,
    allowBankruptcy: false,
    summary: "Penali dimezzate. Puoi continuare a giocare anche con la cassa sotto zero.",
  },
};

