import { GAME_SHORT_TITLE, GAME_TITLE } from "@/tycoon/brand";
import "./brandLogo.css";

export function brandAsset(file: string): string {
  return `${import.meta.env.BASE_URL}brand/${file}`;
}

type BrandLogoProps = {
  size?: "hero" | "compact";
  subtitle?: string;
  className?: string;
};

export function BrandLogo({ size = "hero", subtitle, className = "" }: BrandLogoProps) {
  const iconSize = size === "hero" ? 84 : 42;
  return (
    <div className={`pct-logo pct-logo-${size} ${className}`.trim()} aria-label={GAME_TITLE}>
      <img
        src={brandAsset(size === "hero" ? "emblem.webp" : "emblem-compact.png")}
        alt=""
        width={iconSize}
        height={iconSize}
        className="pct-logo-emblem"
      />
      <div className="pct-logo-lockup">
        <div className="pct-logo-row">
          <span className="pct-logo-wordmark">{GAME_SHORT_TITLE}</span>
          <span className="pct-logo-badge">TYCOON</span>
        </div>
        {subtitle ? <span className="pct-logo-subtitle">{subtitle}</span> : null}
      </div>
    </div>
  );
}
