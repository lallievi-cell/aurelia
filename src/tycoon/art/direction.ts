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
  lounge: {floor:"#E4C79B",trim:"#4F9A76",sign:"#2B6248",motif:"Upholstered seating, timber and coffee station"},
  classroom: {floor:"#E3C18E",trim:"#3E7CA6",sign:"#234F70",motif:"Oak lectern, green board and brass simulator"},
  canteen: {floor:"#F0D9A8",trim:"#D67B3A",sign:"#8C4718",motif:"Dining tables, seats and serving counter"},
  hq:         {floor:"#D6B07B",trim:"#C96A42",sign:"#7A3A20",motif:"Reception, warm timber, contract board"},
  gown:       {floor:"#AEDCD3",trim:"#3E9990",sign:"#23635E",motif:"Lockers and entry bench"},
  warehouse:  {floor:"#D5BE8E",trim:"#C98A2C",sign:"#7C5214",motif:"Tall racks, crate silhouettes"},
  quarantine: {floor:"#E8D89B",trim:"#CC8B24",sign:"#7A4E0E",motif:"Sample staging and divided storage"},
  cold:       {floor:"#BBE1F2",trim:"#2C8CC4",sign:"#195982",motif:"Insulated cabinets, cool temperature strip"},
  shipping:   {floor:"#D8CFAF",trim:"#B57C34",sign:"#6A471A",motif:"Pallets, loading markers"},
  pilot:      {floor:"#A9DFD1",trim:"#1D9A8B",sign:"#14665E",motif:"Bench reactor, round vessel and control screen"},
  plant:      {floor:"#9FD0DA",trim:"#2683A0",sign:"#195469",motif:"Tall process vessels, industrial frame"},
  pack:       {floor:"#E4D1A5",trim:"#C4832E",sign:"#744A14",motif:"Conveyor, cartons and rollers"},
  sterile:    {floor:"#B7E1EA",trim:"#2D94BE",sign:"#1A5E7D",motif:"Closed bioreactor and glass isolator"},
  qc:         {floor:"#B8CBEA",trim:"#4D73B8",sign:"#2F497D",motif:"Stacked analyzer and sample rack"},
  stability:  {floor:"#D7D3EE",trim:"#7E6BB3",sign:"#4F3F7D",motif:"Climate cabinets and sample archive"},
  discovery:  {floor:"#B2DCA8",trim:"#4CA14E",sign:"#2C6B30",motif:"Research bench, instruments and bottles"},
  proto:      {floor:"#C6E1DA",trim:"#2E8F84",sign:"#1D5D5A",motif:"Dual-model prototype bench and twin-bar comparator console"},
  devstudio:  {floor:"#D8E4EB",trim:"#3B7CA6",sign:"#244E6B",motif:"Precision test bench, panoramic market simulator and sample cabinet"},
  preclinical:{floor:"#CFE6BF",trim:"#67A348",sign:"#3D6B28",motif:"Assay workstations and sample cabinet"},
  phase1:     {floor:"#CCE0F2",trim:"#4B84BA",sign:"#2D567D",motif:"Clinical desk and beds (legacy)"},
  phase23:    {floor:"#C4D9EE",trim:"#3D72B0",sign:"#254A78",motif:"Monitoring and study stations (legacy)"},
  regulatory: {floor:"#E1C8A2",trim:"#9E7647",sign:"#5E4424",motif:"Archive and desk (legacy)"},
  hr:{floor:"#E6C79C",trim:"#B4693E",sign:"#2F5F73",motif:"Candidate cards and folders"},
  cafe:{floor:"#F2D29B",trim:"#B65532",sign:"#75321A",motif:"Coffee cups and brass fittings"},
  wellness:{floor:"#D2EFE6",trim:"#329984",sign:"#1E6658",motif:"Acoustic screen, recovery lounger and booking desk"},
  arcade:{floor:"#EED6B3",trim:"#3485A8",sign:"#22546E",motif:"Cooperative board table and retro twin cabinet"},
  meeting:{floor:"#E7DAC4",trim:"#B88446",sign:"#2A4E52",motif:"Walnut negotiation table, brass dossier terminal and partner seating"},
  workshop:   {floor:"#C2C7BC",trim:"#DE7A26",sign:"#8C4710",motif:"Tool wall and brass drawer pulls"},
  power:      {floor:"#BFC5AE",trim:"#C79B28",sign:"#735710",motif:"Transformer cabinets and cable trunk"},
  water:      {floor:"#BEE2EA",trim:"#298BA8",sign:"#195A70",motif:"Utility loops and pumps (legacy)"},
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
