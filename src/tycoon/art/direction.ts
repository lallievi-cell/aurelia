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
  lounge: {floor:"#E7D8BF",trim:"#7D9C85",sign:"#466C42",motif:"Upholstered seating, timber and coffee station"},
  classroom: {floor:"#E7CFA9",trim:"#52788F",sign:"#2F516C",motif:"Oak lectern, green board and brass simulator"},
  canteen: {floor:"#E8DBB6",trim:"#C28953",sign:"#785134",motif:"Dining tables, seats and serving counter"},
  hq:         {floor:"#DCC8A8",trim:"#BC795B",sign:"#704A37",motif:"Reception, warm timber, contract board"},
  gown:       {floor:"#C6D9D5",trim:"#64928C",sign:"#315D5C",motif:"Lockers and entry bench"},
  warehouse:  {floor:"#D9CCAD",trim:"#C09856",sign:"#74572D",motif:"Tall racks, crate silhouettes"},
  quarantine: {floor:"#DED5B6",trim:"#BA9451",sign:"#6B5229",motif:"Sample staging and divided storage"},
  cold:       {floor:"#C6DDE5",trim:"#6196B0",sign:"#315A70",motif:"Insulated cabinets, cool temperature strip"},
  shipping:   {floor:"#D2D1BC",trim:"#A78C5B",sign:"#615337",motif:"Pallets, loading markers"},
  pilot:      {floor:"#D0E0D9",trim:"#39938A",sign:"#245B60",motif:"Bench reactor, round vessel and control screen"},
  plant:      {floor:"#C9D7D4",trim:"#497C83",sign:"#31565D",motif:"Tall process vessels, industrial frame"},
  pack:       {floor:"#E0D7BF",trim:"#B89759",sign:"#70572F",motif:"Conveyor, cartons and rollers"},
  sterile:    {floor:"#D6E4E5",trim:"#699EB0",sign:"#345D70",motif:"Closed bioreactor and glass isolator"},
  qc:         {floor:"#D8DFEA",trim:"#788CAD",sign:"#475B7B",motif:"Stacked analyzer and sample rack"},
  stability:  {floor:"#D9DBE7",trim:"#9A90AE",sign:"#5B506F",motif:"Climate cabinets and sample archive"},
  discovery:  {floor:"#D4E1D2",trim:"#7A9C6B",sign:"#466C42",motif:"Research bench, instruments and bottles"},
  preclinical:{floor:"#DCE2D3",trim:"#8DA278",sign:"#526C46",motif:"Assay workstations and sample cabinet"},
  phase1:     {floor:"#DBDFE4",trim:"#8C9FB3",sign:"#4D627B",motif:"Clinical desk and beds (legacy)"},
  phase23:    {floor:"#D6DCE5",trim:"#8094AE",sign:"#4A607B",motif:"Monitoring and study stations (legacy)"},
  regulatory: {floor:"#E3D8C8",trim:"#A58C73",sign:"#67523F",motif:"Archive and desk (legacy)"},
  hr:{floor:"#E9D6BB",trim:"#935E37",sign:"#406879",motif:"Candidate cards and folders"},
  cafe:{floor:"#F7DFB4",trim:"#743C26",sign:"#A55239",motif:"Coffee cups and brass fittings"},
  wellness:{floor:"#E5EFEA",trim:"#4F8B7E",sign:"#2A5E58",motif:"Acoustic screen, recovery lounger and booking desk"},
  arcade:{floor:"#F2E4CE",trim:"#3B7A8C",sign:"#2D4B5E",motif:"Cooperative board table and retro twin cabinet"},
  workshop:   {floor:"#C6C9BD",trim:"#D68435",sign:"#495C63",motif:"Tool wall and brass drawer pulls"},
  power:      {floor:"#D4D5C5",trim:"#B5A35C",sign:"#6B5E31",motif:"Transformer cabinets and cable trunk"},
  water:      {floor:"#D3DFDF",trim:"#6495A1",sign:"#386572",motif:"Utility loops and pumps (legacy)"},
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
