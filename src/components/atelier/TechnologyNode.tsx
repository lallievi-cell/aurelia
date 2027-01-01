import { memo, useCallback } from "react";
import { Flag, FlaskConical } from "lucide-react";
import { euro, type Branch, type TechId } from "@/tycoon/model";
import type { technologyAtlasLayout, technologyOverview } from "@/tycoon/engine/technologyOverview";
import { TECHNOLOGY_PORTRAITS } from "@/tycoon/art/technologyPortraits";
import { technologyThumbnail } from "./technologyThumbs";
import { useStudyPortrait, type StudyArt } from "./useStudyPortrait";
import { technologyStates } from "./technologyStates";

function upgradeLevel(id: TechId) {
  const { props } = TECHNOLOGY_PORTRAITS[id];
  const level = props.length === 1 ? props[0].level : undefined;
  return level && level > 1 ? level : undefined;
}

export function TechnologyPortrait({ id, branch, enabled = true }: { id: TechId; branch: Branch; enabled?: boolean }) {
  const load = useCallback((art: StudyArt, signal: AbortSignal) => art.technologyPortrait(id, signal), [id]);
  const { host, src, state, fail } = useStudyPortrait(load, enabled);
  return (
    <span ref={host} className="aurelia-atlas-portrait" data-portrait={id} data-portrait-state={state}
      data-branch={branch} data-models={TECHNOLOGY_PORTRAITS[id].props.map(p => p.id).join(" ")}
      data-upgrade={upgradeLevel(id)} aria-hidden="true">
      <span className="atlas-thumbnail" style={technologyThumbnail(id)}/>
      {src && <img src={src} alt="" width={192} height={192} draggable={false}
        onLoad={event => { event.currentTarget.dataset.decoded = "true"; }} onError={fail}/>}
    </span>
  );
}

type NodeProps = {
  node: ReturnType<typeof technologyAtlasLayout>["nodes"][number];
  row: ReturnType<typeof technologyOverview>["rows"][number];
  selected: boolean;
  goal: boolean;
  step?: number;
  related: boolean;
  fullArt: boolean;
  celebration?: "unlock" | "mastery" | "revealed";
  celebrationMotion?: "active" | "done" | "reduced";
  onSelect: (id: TechId) => void;
};

export const TechnologyNode = memo(function TechnologyNode({ node, row, selected, goal, step, related, fullArt, celebration, celebrationMotion, onSelect }: NodeProps) {
  const { tech, state } = row;
  const { label, icon: Seal } = technologyStates[state];
  const acquired = state === "planned" || state === "owned" || state === "mastered";
  const level = upgradeLevel(node.id);
  const cost = acquired ? "" : euro(tech.cash) + (tech.sci ? ", " + tech.sci + " conoscenza" : "");
  // Announce the same facts at every distance, even with text hidden in overview.
  const accessibleName = [
    tech.name, label, node.area, level && "Livello " + level, cost,
    step && "Passaggio " + step, goal && "Obiettivo",
  ].filter(Boolean).join(" · ");

  return (
    <button type="button" className="aurelia-tech-map-node"
      style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
      data-testid={"tech-node-" + node.id} data-state={state} data-goal={goal}
      data-celebration={celebration} data-celebration-motion={celebration ? celebrationMotion : undefined}
      data-related={related}
      aria-label={accessibleName} aria-pressed={selected} onClick={() => onSelect(node.id)}>
      <span className="atlas-stage-art" aria-hidden="true">
        <TechnologyPortrait id={node.id} branch={node.branch} enabled={fullArt}/>
        {level && <b className="atlas-level">L{level}</b>}
        <span className="atlas-seal"><Seal/></span>
      </span>
      <span className="aurelia-atlas-node-copy">
        <small>{node.area}</small>
        <strong>{tech.name}</strong>
        <span className="atlas-state">{label}</span>
        {!acquired && <span className="atlas-node-price">
          {euro(tech.cash)}
          {!!tech.sci && <><FlaskConical aria-hidden="true" size={13}/>{tech.sci}</>}
        </span>}
      </span>
      {goal && <b className="atlas-target" aria-hidden="true"><Flag fill="currentColor"/></b>}
      {step && <b className="atlas-order" aria-hidden="true">{step}</b>}
      {celebration && celebration !== "revealed" && celebrationMotion === "active" && <span className="aurelia-atlas-sparks" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ transform: "rotate(" + (i * 36) + "deg)" }}/>)}
      </span>}
    </button>
  );
});
