import type { RoomType } from "@/tycoon/model";

/**
 * Aurelia V1.1 art direction — presentation only.
 * Values are provisional until the starter-room visual slice is reviewed.
 * No room eligibility, capacity, footprint, route, or other game rule lives here.
 */
export const ART_PALETTE = {
  ivory: "#F4EDDD",
  plaster: "#DAD9CB",
  ink: "#263F43",
  mutedInk: "#506767",
  teal: "#287B79",
  deepTeal: "#245B60",
  sage: "#90AB86",
  foliage: "#527D5D",
  terracotta: "#BC795B",
  ochre: "#D9AF67",
  glass: "#B9DFDB",
  steel: "#AEBDBE",
  graphite: "#435559",
  sky: "#D5E6DF",
  success: "#287A55",
  warning: "#A66B22",
  danger: "#B34B43",
} as const;

export const ART_MATERIALS = {
  wall: { color: ART_PALETTE.ivory, roughness: .88, metalness: 0 },
  floor: { color: ART_PALETTE.plaster, roughness: .76, metalness: 0 },
  paintedSteel: { color: ART_PALETTE.teal, roughness: .52, metalness: .16 },
  brushedSteel: { color: ART_PALETTE.steel, roughness: .43, metalness: .64 },
  rubber: { color: ART_PALETTE.graphite, roughness: .94, metalness: 0 },
  wood: { color: "#C49A70", roughness: .79, metalness: 0 },
  garden: { color: ART_PALETTE.sage, roughness: .97, metalness: 0 },
  glass: { color: ART_PALETTE.glass, roughness: .18, metalness: .05 },
} as const;

type RoomArt = { readonly floor: string; readonly trim: string; readonly sign: string; readonly motif: string };
/** Exhaustive on purpose: adding a RoomType requires an explicit visual family. */
export const ROOM_ART = {
  lounge: {floor:"#DAB688",trim:"#197B77",sign:"#144F56",motif:"Velvet cushions, golden crescent and oak parquet"},
  classroom: {floor:"#F1CE95",trim:"#2E7397",sign:"#16385A",motif:"Open textbooks with a honey-coloured binding"},
  canteen: {floor:"#F2DCB6",trim:"#BC472B",sign:"#7F3923",motif:"Trattoria tiles, mint glass and coral cloches"},
  hq:         {floor:"#D6B07B",trim:"#C96A42",sign:"#7A3A20",motif:"Reception, warm timber, contract board"},
  gown:       {floor:"#AEDCD3",trim:"#3E9990",sign:"#23635E",motif:"Lockers and entry bench"},
  warehouse:  {floor:"#D5BE8E",trim:"#C98A2C",sign:"#7C5214",motif:"Tall racks, crate silhouettes"},
  quarantine: {floor:"#F5DDA6",trim:"#E49A26",sign:"#7A4E0E",motif:"Sample staging and divided storage"},
  cold:       {floor:"#BBE1F2",trim:"#2C8CC4",sign:"#195982",motif:"Insulated cabinets, cool temperature strip"},
  shipping:   {floor:"#B9D7D6",trim:"#15858A",sign:"#154952",motif:"Pallets, loading markers"},
  pilot:      {floor:"#A9DFD1",trim:"#1D9A8B",sign:"#14665E",motif:"Bench reactor, round vessel and control screen"},
  plant:      {floor:"#9FD0DA",trim:"#2683A0",sign:"#195469",motif:"Tall process vessels, industrial frame"},
  pack:       {floor:"#F5D7AC",trim:"#E77836",sign:"#853E18",motif:"Conveyor, cartons and rollers"},
  sterile:    {floor:"#B7E1EA",trim:"#2D94BE",sign:"#1A5E7D",motif:"Closed bioreactor and glass isolator"},
  verification:{floor:"#ACE1D5",trim:"#197D83",sign:"#124859",motif:"Brass checkmark and enamel stamp"},
  qc:         {floor:"#B8CBEA",trim:"#4D73B8",sign:"#2F497D",motif:"Stacked analyzer and sample rack"},
  stability:  {floor:"#D7D3EE",trim:"#7E6BB3",sign:"#4F3F7D",motif:"Climate cabinets and sample archive"},
  discovery:  {floor:"#B2DCA8",trim:"#4CA14E",sign:"#2C6B30",motif:"Research bench, instruments and bottles"},
  proto:      {floor:"#C6E1DA",trim:"#2E8F84",sign:"#1D5D5A",motif:"Dual-model prototype bench and twin-bar comparator console"},
  devstudio:  {floor:"#D8E4EB",trim:"#3B7CA6",sign:"#244E6B",motif:"Precision test bench, panoramic market simulator and sample cabinet"},
  preclinical:{floor:"#CFE6BF",trim:"#67A348",sign:"#3D6B28",motif:"Assay workstations and sample cabinet"},
  phase1:     {floor:"#CBEEE7",trim:"#16898C",sign:"#165468",motif:"Amber heartbeat and quilted beds"},
  phase23:    {floor:"#DDDFF5",trim:"#635BBC",sign:"#3B387A",motif:"Indigo glass and mint bar charts"},
  regulatory: {floor:"#DFC494",trim:"#295E82",sign:"#173D5D",motif:"Brass trim, ribbons and an embossed seal"},
  hr:{floor:"#F3D0C2",trim:"#F07854",sign:"#134C50",motif:"Enamel hearts and a coral carpet"},
  cafe:{floor:"#F5D392",trim:"#C53631",sign:"#761F29",motif:"Cherry enamel, espresso cups and a brass rail"},
  wellness:{floor:"#ECCA97",trim:"#2C927F",sign:"#17534F",motif:"Lotus petals, jade glass and a pale timber floor"},
  arcade:{floor:"#ABA1CC",trim:"#EF4971",sign:"#2C214A",motif:"Twin controls, cyan edging and a pixel track"},
  meeting:{floor:"#D6B6A1",trim:"#884675",sign:"#542448",motif:"Conversation bubbles, plum and walnut"},
  automation:{floor:"#C6C4E7",trim:"#634492",sign:"#402D67",motif:"A pulsed relay between brass terminals"},
  energycenter:{floor:"#B1D7DF",trim:"#147C94",sign:"#21385E",motif:"Electric cyan branches and gold switching rails"},
  workshop:   {floor:"#EAC49C",trim:"#ED722E",sign:"#763B21",motif:"Wrench plaques and service chevrons"},
  power:      {floor:"#B5C4D0",trim:"#F7A525",sign:"#263858",motif:"Amber lightning and twin busbars"},
  water:      {floor:"#ADF2E9",trim:"#1EABA5",sign:"#145574",motif:"Enamel drop and twin pipes"},
} as const satisfies Record<RoomType,RoomArt>;

export const ART_SCALE = {
  // World tile size is documented by the current renderer; do not use to change simulation.
  tileReference: 2.4,
  bevelToShortEdge: .045,
  trimToTile: .035,
  signTextContrastTarget: 4.5,
  touchTargetCssPx: 44,
} as const;

export const ART_UI = {
  fontStack: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  spacing: [4,8,12,16,24,32],
  corner: {small:6,control:10,panel:14},
  motionMs: {feedback:120,panel:200,camera:320},
  sceneShareTarget: {desktop:.65,landscape:.65,portrait:.60},
} as const;
