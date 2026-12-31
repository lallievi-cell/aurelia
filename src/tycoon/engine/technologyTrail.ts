import { TECH, type TechId } from "@/tycoon/model";
import { technologyArea } from "@/tycoon/engine/technologyAreas";

const definitions = new Map(TECH.map(t => [t.id, t]));
type Place = { key: string; id: TechId | null };
type Segment = { from: string; to: string; source: TechId; destination: TechId; cross: boolean };

/** The map retains acquired ancestors. Only technologyRoute decides what
 * remains to be paid and how missing steps are numbered. */
export function technologyTrail(
  target: TechId,
  customDefs: ReadonlyMap<TechId, { need: readonly TechId[] }> = definitions,
  areaOf: (id: TechId) => string = (id) => technologyArea[id],
) {
  const ranks = new Map<TechId, number>();
  function visit(id: TechId, distance: number) {
    if ((ranks.get(id) ?? -1) >= distance) return;
    ranks.set(id, distance);
    for (const need of customDefs.get(id)!.need) visit(need, distance + 1);
  }
  visit(target, 0);
  const layers: Place[][] = [[{ key: target, id: target }]];
  const segments: Segment[] = [];
  // Build outwards from the flag. Keep each shared prerequisite once, close
  // to the centre of its children. A skipped row gets an empty routing slot
  // so a longer link never runs through the face of another button.
  let links = Array.from(ranks.keys()).flatMap(to =>
    customDefs.get(to)!.need.map(from => ({ source: from, destination: to, end: String(to) })));
  const depth = Math.max(...ranks.values());
  for (let rank = 1; rank <= depth; rank++) {
    const children = new Map(layers[0].map((p, index) => [p.key, index]));
    const row = new Map<string, Place & { total: number; count: number }>();
    const pending: typeof links = [];
    for (const link of links) {
      const { source, destination, end } = link;
      const column = children.get(end);
      if (column === undefined) { pending.push(link); continue; }
      const arrived = ranks.get(source) === rank;
      const key = arrived ? source : source + ":" + destination + ":" + rank;
      if (!arrived) pending.push({ ...link, end: key });
      const entry = row.get(key) ?? { key, id: arrived ? source : null, total: 0, count: 0 };
      entry.total += column;
      entry.count++;
      row.set(key, entry);
      segments.push({ from: key, to: end, source, destination, cross: areaOf(source) !== areaOf(destination) });
    }
    links = pending;
    layers.unshift([...row.values()].sort((a, b) => a.total / a.count - b.total / b.count)
      .map(({ key, id }) => ({ key, id })));
  }
  return { target, ids: new Set(ranks.keys()), layers, segments };
}

export type TechnologyTrail = ReturnType<typeof technologyTrail>;
