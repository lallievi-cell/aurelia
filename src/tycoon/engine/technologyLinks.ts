import type { technologyAtlasLayout } from "./technologyOverview";

type Layout = ReturnType<typeof technologyAtlasLayout>;
type Node = Layout["nodes"][number];
type Point = { x: number; y: number };

// Truncate the two adjacent straight sections and join their endpoints
// with a tangent arc. Reserve the last nine pixels for the arrowhead.
function rounded(points: Point[]) {
  const { x, y } = points[0];
  let path = "M " + x + " " + y;
  const last = points.length - 1;
  for (let i = 1; i < last; i++) {
    const p = points[i], a = points[i - 1], b = points[i + 1];
    const before = Math.abs(p.x - a.x) + Math.abs(p.y - a.y);
    const after = Math.abs(p.x - b.x) + Math.abs(p.y - b.y);
    // Interior turns fit the 18px aisle with five pixels of clearance.
    const radius = i === 1 || i === last - 1 ? 7 : 4;
    const r = Math.min(radius, before / 2, i === last - 1 ? after - 9 : after / 2);
    const trim = (q: Point) => (p.x + Math.sign(q.x - p.x) * r) + " " + (p.y + Math.sign(q.y - p.y) * r);
    path += " L " + trim(a) + " Q " + p.x + " " + p.y + " " + trim(b);
  }
  return path + " L " + points[last].x + " " + points[last].y;
}

/** All branches use the same ports on the atlas and minimap. Solve once
 * per layout so selecting, acquiring and zooming cannot reroute the tree. */
export function technologyLinks(layout: Layout) {
  const { nodes, lanes, edges } = layout;
  const byId = new Map(nodes.map(node => [node.id, node]));
  const root = nodes.find(n => n.col === 0);
  if (!root) return [];
  const gap = 2 * (root.x - lanes.find(l => l.area === root.area)!.x);
  const port = (node: Node, other: Node, input: boolean) => {
    const neighbours = input ? node.need : node.unlocks;
    const siblings = neighbours.map(id => byId.get(id)!).sort((a, b) => a.y - b.y || a.x - b.x);
    const rank = siblings.indexOf(other) - (siblings.length - 1) / 2;
    const pitch = Math.min(22, (node.height - 42) / Math.max(1, siblings.length - 1));
    return { y: node.y + node.height / 2 + rank * pitch, rank };
  };

  // The X gutters align across panels within a stack. For a longer hop
  // choose a clear horizontal aisle, even between two rows in a panel.
  const aisles = new Set(nodes.map(n => n.y + n.height + 9));
  for (const l of lanes) {
    // The last row has extra padding and a 14px gap to the next panel.
    // Spread long parallel links here before reusing an existing aisle.
    for (const offset of [-8, 0, 8]) aisles.add(l.y + l.height + offset);
    aisles.add(l.y - 8);
  }
  const used: { left: number; right: number; y: number }[] = [];
  function aisle(x1: number, x2: number, y1: number, y2: number) {
    const left = Math.min(x1, x2), right = Math.max(x1, x2);
    const across = (n: { x: number; width: number }) => n.x < right && n.x + n.width > left;
    const cards = nodes.filter(across), panels = lanes.filter(across);
    let best = Infinity, chosen = 0;
    for (const y of aisles) {
      if (x1 > x2 && (y === y1 || y === y2)) continue;
      if (panels.some(l => y >= l.y && y < l.y + 50)) continue;
      if (cards.some(n => y > n.y - 9 && y < n.y + n.height + 9)) continue;
      const overlaps = used.some(l => l.left < right && l.right > left && Math.abs(y - l.y) < 6);
      const score = Math.abs(y - y1) + Math.abs(y - y2) + (overlaps ? 48 : 0);
      if (score < best) { best = score; chosen = y; }
    }
    used.push({ left, right, y: chosen });
    return chosen;
  }

  return edges.map(edge => {
    const from = byId.get(edge.from)!, to = byId.get(edge.to)!;
    const out = port(from, to, false), input = port(to, from, true);
    const a = { x: from.x + from.width, y: out.y }, b = { x: to.x, y: input.y };
    const exit = a.x + gap / 2 + Math.max(-4, Math.min(3, out.rank * 3));
    const entry = b.x - gap / 2 + Math.max(-4, Math.min(4, -2 + input.rank * 3));
    const points = [a];
    if (b.x - a.x === gap) {
      if (a.y !== b.y) points.push({ x: exit, y: a.y }, { x: exit, y: b.y });
    } else {
      const y = aisle(exit, entry, a.y, b.y);
      if (y !== a.y) points.push({ x: exit, y: a.y }, { x: exit, y });
      if (y !== b.y) points.push({ x: entry, y }, { x: entry, y: b.y });
    }
    return { ...edge, path: rounded([...points, b]) };
  });
}
