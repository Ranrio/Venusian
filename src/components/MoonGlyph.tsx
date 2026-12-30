interface MoonGlyphProps {
  illumination: number; // 0-100
  waxing: boolean;
  size?: number;
  className?: string;
}

export function MoonGlyph({ illumination, waxing, size = 36, className = '' }: MoonGlyphProps) {
  const clamped = Math.max(0, Math.min(100, illumination));
  const r = 44;
  const cx = 50;
  const cy = 50;
  const f = clamped / 100; // 0 = new, 1 = full

  // Compute exact SVG terminator path for the lit half
  const k = Math.abs(1 - 2 * f); // horizontal radius factor of terminator ellipse
  const rx = r * k;
  const isGibbous = f > 0.5;

  let litPath = '';
  if (clamped >= 98) {
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  } else if (clamped <= 2) {
    litPath = '';
  } else if (waxing) {
    // Right side lit
    const innerSweep = isGibbous ? 1 : 0;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
  } else {
    // Left side lit
    const innerSweep = isGibbous ? 0 : 1;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-label={`Moon phase ${clamped}% illuminated`}
      className={className}
    >
      <circle cx={cx} cy={cy} r={r} fill="#181D2B" stroke="rgba(217,183,122,0.32)" strokeWidth="1.5" />
      {litPath && <path d={litPath} fill="#E6CFA3" />}
    </svg>
  );
}
