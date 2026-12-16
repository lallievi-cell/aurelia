# UX2.1b — AURELIA Atelier / Art Bible v1
Decision: Atelier is the selected baseline (following the user's approval to proceed with the recommended direction). Instrument contributes operational semantics; Dossier contributes editorial titles. One coherent visual system, not three skins. This is a design contract and independently browsable specimen, not yet a production-wide UI migration.

## Identity
A miniature scientific industrial campus: durable enamel, warm ivory, brass instrument trim, clean readable data. Sophisticated, inviting and functional, not a generic SaaS dashboard. The campus is the principal visual asset. Avoid visual imitation of Two Point, fake paper texture everywhere, unnecessary pills, neon gradients, oversized hero cards, ornamental motion and decoration that displaces the map. Titles can feel editorial; data must feel precise.

## Palette / semantic tokens
| Token | Hex | Role |
|---|---|---|
| deck | #203B37 | permanent navigation, frames, command surfaces |
| deck ink | #F7F2E3 | text on deck |
| campus | #D9DED0 | neutral workspace ground |
| panel | #F8F5E8 | detail and reading surfaces |
| inset | #E8E7D8 | grouped controls, trays |
| ink | #243832 | default text |
| muted | #52645B | secondary text |
| edge | #A4B2A1 | structural division, not text |
| action | #285D50 | primary reversible action |
| action ink | #FFFDF1 | text on primary |
| brass | #BA8B43 | selected edge and metal trim, not small body text |
| focus | #8A541D | visible focus outline |
| danger | #973B36 | destructive/blocking state |
| good | #245E4B | ready/complete |
| warning | #794B18 | attention/waiting |
| info | #315D7E | informative/active process |

Status always includes explicit text and icon; selected is not success, warning is not failure, available is not installed. Use state derived from authoritative simulation. Token contrast tests cover actual specimen pairings; broader accessibility is not yet certified.

## Typography and density
System sans-serif for body and data, Georgia/Times serif for narrative workspace titles (native fallback, no downloaded font or licensing dependency). 10–11px only for tertiary kickers/metadata, 13–14px for body, 14–16px for commands, 18–28px for metrics, 24–40px for page titles. Tabular numerals for money, time and counts. Use Italian locale formatting, euro and explicit /sett. units; reserve width for long labels and large numbers. Later font evaluation can select a distinctive licensed face if it improves actual legibility.
Spacing ladder 4,8,12,16,24,32; 8px frame radius, 4–6px inset corners, 44px minimum interactive target, 2–3px physical button lip. No indiscriminate drop shadows: depth marks control affordance or overlay hierarchy.

## Component and interaction contract
- Command: primary, secondary, ghost, danger, icon-only. One primary per task. Normal, hover, pressed, focus, selected, disabled, busy. Disabled action has adjacent reason; don't hide critical prerequisites. Destructive action requires explicit confirmation in gameplay.
- Operational status: ready, waiting, blocked, in progress, inactive. Pair shape/icon and label. Not color alone.
- Framed section: enamel header and fine brass seam; reserve heavy frame for meaningful group. Use unboxed lists and dividers for dense data.
- Row: 36px visual well, title/metadata, trailing status/value; no card per row. On mobile prioritize summary then open contextual detail.
- Data readout: label + authoritative value + optional bounded meter; no decorative progress for unknown denominators.
- Fields: explicit labels, search/reset, meaningful empty state, controlled inputs.
- Detail panel: identity, actual preview, state, costs/prerequisites, primary action and contextual link. Preserve selection, map focus, cancel/back.
- Feedback: concise event, action where applicable, accessible status region; loading/empty/warning/error distinct; never animate just to imply progress.
- Motion: 120–180ms control feedback; reduced motion removes nonessential animation. Respect game pause; no automatic game action on UI focus.

## Layout grammar
Desktop: broad purposeful workbench with roster/list plus detail, no central narrow stack. Landscape mobile: compact side rail and independently bounded work surfaces; maintain safe map rectangle. Portrait mobile: one primary task at a time, overview/detail switch or contextual sheet, visible action footer; do not stack every detail. Only data lists may scroll internally. Preserve orientation, keyboard focus, back/escape and safe areas. Validate 320x568,390x844,667x375,844x390,768x1024,1440x900,1920x1080 and 125% zoom in UX2.2/15. Current specimen is intentionally a scrollable reference gallery, not the finished game layout.

## Asset inventory / provenance
22 original vector glyphs authored in atelier.html: campus, contracts, research, tech, staff, finance, reactor, filter, warehouse, utilities, quality, clinical, build, focus, check, warning, blocked, clock, info, search, close, arrow. 24x24 viewbox; 1.75 stroke; consistent rounded endpoints; stroke inherits semantic color. No competitor assets or external requests. These are first-pass functional symbols, not final painted category illustrations. Actual equipment previews use the existing 3D asset factories; prototype placeholders explicitly labeled. Required later: 19+ room family illustrations from real models, full equipment preview set, personnel role portrait art, scene/era emblems, empty-state spot illustrations, title screen environment, event illustrations. Keep inventory IDs, provenance, dimensions, reduced-motion alternative and fallback. Avoid screenshot-as-interactive-control.

## Evidence and handoff
Previous concept artifact 16975253095 passed the art studies workflow, 12 theme/viewport combinations and 18 captures. Horizontal overflow zero; landscape and 320px height still require purpose-built layouts. Measurements were from initial state (mobile detail width was zero when hidden); do not claim no-scroll or comparative performance from them.
New specimen: pages/public/ux2/atelier.html and atelier.css. Standalone, sample values, no engine/save access. Intended Pages URL /aurelia/ux2/atelier.html after build/deploy. CI exercises components, original icons, filter/empty, loading, keyboard focus, touch targets and text contrast across five viewport sizes, capturing each panel. No production styles changed yet. UX2.2a must port approved tokens/glyphs into shared typed React primitives and tests; UX2.2b must solve shell and layout before migrating each gameplay workspace. Preserve parallel gameplay edits; no forced branch update or unverified deployment claims.
