import type { ButtonHTMLAttributes, ReactNode, SVGProps } from "react";
import "./atelier.css";

const glyphs={
  "campus": (<><path d="M3 19V9l9-5 9 5v10M3 9l9 5 9-5M12 14v8M3 19l9 3 9-3"/><path d="M7 7V3h5v2"/></>),
  "contracts": (<><path d="M6 3h10l4 4v14H6zM16 3v5h4M9 12h8M9 16h6"/><path d="M3 7v14"/></>),
  "research": (<><path d="M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 16h10"/><circle cx="11" cy="17" r=".7"/></>),
  "tech": (<><rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4H5v4m7-4h7v4"/></>),
  "staff": (<><circle cx="12" cy="7" r="3.5"/><path d="M5 21v-3a7 7 0 0 1 14 0v3M5 21h14M9 14l3 4 3-4"/></>),
  "finance": (<path d="M3 21h18M5 18v-6h3v6m4 0V8h3v10m4 0V3h3v15M3 8l5-3 5 1 7-4"/>),
  "reactor": (<><ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v10q5 4 10 0V7M7 4.5V2h4v2.5M6 19v3m6-3v3M14 11h4v3h3v6h-6v-6h3"/></>),
  "filter": (<><rect x="3" y="7" width="7" height="13" rx="2"/><rect x="14" y="7" width="7" height="13" rx="2"/><path d="M6.5 7V3h11v4M10 15h4M6.5 20v2m11-2v2"/></>),
  "warehouse": (<><path d="M3 3h18v18H3zM3 12h18M8 3v9m8 0v9"/><rect x="5" y="14" width="8" height="5"/><path d="M11 5h8v5h-8z"/></>),
  "utilities": (<path d="M13 2L5 13h6l-1 9 9-12h-7z"/>),
  "quality": (<path d="M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6"/>),
  "clinical": (<><path d="M3 5v16m18-9v9M3 17h18M6 12h11a4 4 0 0 1 4 4v1M6 12v5"/><circle cx="7" cy="9" r="2"/></>),
  "build": (<path d="M3 20h18M5 16V9l7-5 7 5v7M12 10v6m-3-3h6"/>),
  "focus": (<><path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="4"/></>),
  "check": (<path d="M4 12l5 5L20 6"/>),
  "warning": (<path d="M12 3L2 21h20zM12 9v5m0 3v1"/>),
  "blocked": (<><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></>),
  "clock": (<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></>),
  "info": (<><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></>),
  "search": (<><circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/></>),
  "close": (<path d="M5 5l14 14M19 5L5 19"/>),
  "arrow": (<path d="M5 12h14m-6-6l6 6-6 6"/>),
} as const;
export type AtelierGlyph=keyof typeof glyphs;
export function AtelierIcon({name,...props}:SVGProps<SVGSVGElement>&{name:AtelierGlyph}){
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props} className={["atelier-icon",props.className].filter(Boolean).join(" ")}>{glyphs[name]}</svg>;
}

export type AtelierVariant="primary"|"secondary"|"ghost"|"danger"|"deck";
type CommandProps=ButtonHTMLAttributes<HTMLButtonElement>&{variant?:AtelierVariant;glyph?:AtelierGlyph;busy?:boolean;iconOnly?:boolean};
export function AtelierCommand({variant="secondary",glyph,busy=false,iconOnly=false,disabled,children,className,type="button",...props}:CommandProps){
 return <button {...props} type={type} disabled={disabled||busy} aria-busy={busy||undefined} data-atelier="command" data-variant={variant} data-icon-only={iconOnly||undefined} className={["atelier-command",className].filter(Boolean).join(" ")}>
 {busy?<span className="atelier-spinner" aria-hidden="true"/>:glyph?<AtelierIcon name={glyph}/>:null}{children}
 </button>;
}
export type AtelierTone="ready"|"waiting"|"blocked"|"running"|"idle";
const tones:Record<AtelierTone,{glyph:AtelierGlyph;label:string}>={ready:{glyph:"check",label:"Operativo"},waiting:{glyph:"warning",label:"In attesa"},blocked:{glyph:"blocked",label:"Bloccato"},running:{glyph:"clock",label:"In corso"},idle:{glyph:"info",label:"Inattivo"}};
export function AtelierStatus({tone,children,className}:{tone:AtelierTone;children?:ReactNode;className?:string}){
 return <span data-atelier="status" data-tone={tone} className={["atelier-status",className].filter(Boolean).join(" ")}><AtelierIcon name={tones[tone].glyph}/>{children??tones[tone].label}</span>;
}
export function AtelierReadout({label,value,children}:{label:string;value:ReactNode;children?:ReactNode}){
 return <div data-atelier="readout" className="atelier-readout"><span>{label}</span><strong>{value}</strong>{children}</div>;
}
export function AtelierNotice({tone="waiting",title,children}:{tone:AtelierTone;title:string;children?:ReactNode}){
 return <div className="atelier-notice" data-atelier="notice" data-tone={tone}><AtelierIcon name={tones[tone].glyph}/><div><strong>{title}</strong>{children&&<p>{children}</p>}</div></div>;
}
export function AtelierEmpty({glyph="info",title,children,action}:{glyph?:AtelierGlyph;title:string;children?:ReactNode;action?:ReactNode}){
 return <div className="atelier-empty" data-atelier="empty"><AtelierIcon name={glyph}/><strong>{title}</strong>{children&&<p>{children}</p>}{action}</div>;
}
