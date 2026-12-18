import type { CSSProperties } from "react";

// IU is one physical coin. The two supplied images are layered as its front and back.
const FRONT_ASSET = "/assets/IKSIM_OFFICIAL_IU_COIN_FRONT.png";
const BACK_ASSET = "/assets/IKSIM_OFFICIAL_IU_COIN_BACK.png";

type OfficialIUProps = {
  amount?: number | string;
  size?: "inline" | "compact" | "standard" | "hero";
  className?: string;
  showAmount?: boolean;
  signed?: "positive" | "negative" | "none";
  label?: string;
  animated?: boolean;
};

const sizeStyles: Record<NonNullable<OfficialIUProps["size"]>, CSSProperties> = {
  inline: { width: 28, height: 18 },
  compact: { width: 40, height: 26 },
  standard: { width: 78, height: 78 },
  hero: { width: 182, height: 182 },
};

export default function OfficialIU({
  amount,
  size = "inline",
  className = "",
  showAmount = true,
  signed = "none",
  label = "عملة IU الرسمية ذات الوجهين",
  animated = true,
}: OfficialIUProps) {
  const amountText = typeof amount === "number" ? amount.toLocaleString("ar-EG") : amount;
  const sign = signed === "positive" ? "+" : signed === "negative" ? "−" : "";
  const coinClass = `official-iu-coin ${animated ? "is-animated" : ""}`.trim();

  return (
    <span className={`official-iu official-iu-${size} ${className}`.trim()} dir="ltr" aria-label={label}>
      <span className={coinClass} style={{ "--coin-w": `${sizeStyles[size].width}px`, "--coin-h": `${sizeStyles[size].height}px` } as CSSProperties} aria-hidden="true">
        <span className="official-iu-coin-face official-iu-coin-front"><img src={FRONT_ASSET} alt="" /></span>
        <span className="official-iu-coin-face official-iu-coin-back"><img src={BACK_ASSET} alt="" /></span>
        <span className="official-iu-coin-edge" />
      </span>
      {showAmount && amountText !== undefined && <strong className="official-iu-value">{sign}{amountText} <small>IU</small></strong>}
    </span>
  );
}
