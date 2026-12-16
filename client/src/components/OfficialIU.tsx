import type { CSSProperties } from "react";

const COIN_ASSET = "/assets/IKSIM_OFFICIAL_IU_COIN.png";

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
  inline: { width: 28, height: 16 },
  compact: { width: 38, height: 20 },
  standard: { width: 74, height: 37 },
  hero: { width: 176, height: 88 },
};

export default function OfficialIU({
  amount,
  size = "inline",
  className = "",
  showAmount = true,
  signed = "none",
  label = "عملة IU الرسمية",
  animated = true,
}: OfficialIUProps) {
  const amountText = typeof amount === "number" ? amount.toLocaleString("ar-EG") : amount;
  const sign = signed === "positive" ? "+" : signed === "negative" ? "−" : "";
  const coinClass = `official-iu-coin ${animated ? "is-animated" : ""}`.trim();

  return (
    <span className={`official-iu official-iu-${size} ${className}`.trim()} dir="ltr" aria-label={label}>
      <span className={coinClass} style={{ "--coin-w": `${sizeStyles[size].width}px`, "--coin-h": `${sizeStyles[size].height}px` } as CSSProperties} aria-hidden="true">
        <span className="official-iu-coin-face official-iu-coin-front"><img src={COIN_ASSET} alt="" /></span>
        <span className="official-iu-coin-face official-iu-coin-back"><img src={COIN_ASSET} alt="" /></span>
        <span className="official-iu-coin-edge" />
      </span>
      {showAmount && amountText !== undefined && (
        <strong className="official-iu-value">
          {sign}{amountText} <small>IU</small>
        </strong>
      )}
    </span>
  );
}
