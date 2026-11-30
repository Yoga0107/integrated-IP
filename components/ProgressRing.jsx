// Cincin progres kecil (SVG). Warna mengikuti tema lewat kelas slate/amber yang sudah di-variabel-kan.
export default function ProgressRing({ done, total, size = 20, stroke = 3, label = null, className = '' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? Math.min(done / total, 1) : 1;
  const common = { cx: size / 2, cy: size / 2, r, fill: 'none', strokeWidth: stroke };
  return (
    <span className={`relative inline-flex flex-shrink-0 ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle {...common} stroke="currentColor" className="text-slate-200" />
        <circle {...common} stroke="currentColor" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          className="text-amber-600 transition-[stroke-dashoffset] duration-500" />
      </svg>
      {label && <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tabular-nums text-slate-700">{label}</span>}
    </span>
  );
}
