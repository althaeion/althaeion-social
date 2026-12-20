'use client';

// ALTHAEION (20/12) — briques communes des pages refaites d apres les captures du proprietaire (style Metricool) :
// barre aubergine, onglets soulignes, pastilles grises arrondies, cartes a bordure couleur du reseau, courbes lissees.
import React, { FC, ReactNode, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';

export const INK = '#2b1b26';
export const LINE = '#e8e6e9';
export const SOFT = '#f4f3f5';
export const TODAY = '#fde6f3';
export const LIME = '#d8f45a';

const COULEURS: Record<string, string> = {
  instagram: '#f27ccf',
  'instagram-standalone': '#f27ccf',
  facebook: '#5a6ff0',
  youtube: '#ff5233',
  linkedin: '#5c6ef8',
  'linkedin-page': '#5c6ef8',
  threads: '#86aab4',
  x: '#4caf68',
  tiktok: '#1d1d1f',
  bluesky: '#4f8fe8',
  mastodon: '#6364ff',
  'mastodon-custom': '#6364ff',
  pinterest: '#e60023',
  gmb: '#34a853',
  reddit: '#ff4500',
  telegram: '#2aabee',
  discord: '#5865f2',
  pixelfed: '#ec5b7a',
};
const RESTE = ['#f27ccf', '#ff5233', '#5c6ef8', '#86aab4', '#4caf68', '#f2b134', '#9a6bd8'];

export const couleurReseau = (identifier?: string, i = 0) =>
  (identifier && COULEURS[identifier]) || RESTE[i % RESTE.length];

const NOMS: Record<string, string> = {
  x: 'X',
  'linkedin-page': 'LinkedIn',
  linkedin: 'LinkedIn',
  'instagram-standalone': 'Instagram',
  gmb: 'Google Business',
  'mastodon-custom': 'Mastodon',
  youtube: 'YouTube',
  tiktok: 'TikTok',
};
export const nomReseau = (identifier?: string) =>
  (identifier && NOMS[identifier]) ||
  String(identifier || '').replace(/(^|-)(\w)/g, (_m, s, c) => (s ? ' ' : '') + c.toUpperCase());

export const NetworkIcon: FC<{ identifier?: string; size?: number; className?: string }> = ({
  identifier,
  size = 16,
  className,
}) => (
  <img
    src={`/icons/platforms/${identifier}.png`}
    alt={nomReseau(identifier)}
    width={size}
    height={size}
    className={clsx('rounded-[4px] shrink-0 object-contain', className)}
    onError={(e) => {
      (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
    }}
  />
);

export const Avatar: FC<{ src?: string; name?: string; identifier?: string; size?: number }> = ({
  src,
  name,
  identifier,
  size = 36,
}) => {
  const [rate, setRate] = useState(false);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {src && !rate ? (
        <img
          src={src}
          alt=""
          className="w-full h-full rounded-full object-cover bg-[#eee]"
          onError={() => setRate(true)}
        />
      ) : (
        <div
          className="w-full h-full rounded-full flex items-center justify-center text-white font-[600]"
          style={{ background: couleurReseau(identifier), fontSize: size * 0.4 }}
        >
          {(name || '?').trim().charAt(0).toUpperCase()}
        </div>
      )}
      {identifier && (
        <span className="absolute -bottom-[2px] -end-[2px] bg-white rounded-full p-[1px]">
          <NetworkIcon identifier={identifier} size={Math.max(12, size * 0.38)} className="rounded-full" />
        </span>
      )}
    </div>
  );
};

/* ---------- icones au trait, 20 px, comme la barre des captures ---------- */
const Trait: FC<{ children: ReactNode; size?: number }> = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);
export const I = {
  analytics: (s?: number) => (
    <Trait size={s}>
      <path d="M2.5 16.5h15M3.5 13l4-4.5 3 2.5 5.5-6.5" />
      <path d="M13 4.5h3v3" />
    </Trait>
  ),
  reporting: (s?: number) => (
    <Trait size={s}>
      <path d="M3 16.5h14M5 16.5v-5M9 16.5V8M13 16.5V4.5M16.5 16.5v-7" />
    </Trait>
  ),
  planning: (s?: number) => (
    <Trait size={s}>
      <rect x="3" y="4" width="14" height="13" rx="1.5" />
      <path d="M3 8h14M7 2.5v3M13 2.5v3M6.5 11h1M9.5 11h1M12.5 11h1M6.5 14h1M9.5 14h1" />
    </Trait>
  ),
  inbox: (s?: number) => (
    <Trait size={s}>
      <path d="M3 4.5h10v7H7.5L4.5 14v-2.5H3z" />
      <path d="M13 7.5h4v7h-1.5V17l-3-2.5H9v-3" />
    </Trait>
  ),
  agent: (s?: number) => (
    <Trait size={s}>
      <path d="M10 2.5l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
      <path d="M15.5 13l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </Trait>
  ),
  ads: (s?: number) => (
    <Trait size={s}>
      <path d="M3 7.5v5h3l6 4v-13l-6 4z" />
      <path d="M15 7.5a3.5 3.5 0 010 5" />
    </Trait>
  ),
  home: (s?: number) => (
    <Trait size={s}>
      <path d="M3 9.2 10 3.5l7 5.7V16a1.5 1.5 0 0 1-1.5 1.5H12v-4.5H8v4.5H4.5A1.5 1.5 0 0 1 3 16V9.2Z" />
    </Trait>
  ),
  search: (s?: number) => (
    <Trait size={s}>
      <circle cx="9" cy="9" r="5.5" />
      <path d="M13 13l4 4" />
    </Trait>
  ),
  filter: (s?: number) => (
    <Trait size={s}>
      <path d="M3 4h14l-5.5 6.5V16l-3-1.5v-4z" />
    </Trait>
  ),
  more: (s?: number) => (
    <svg width={s || 20} height={s || 20} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <circle cx="10" cy="4.5" r="1.5" />
      <circle cx="10" cy="10" r="1.5" />
      <circle cx="10" cy="15.5" r="1.5" />
    </svg>
  ),
  media: (s?: number) => (
    <Trait size={s}>
      <rect x="2.5" y="5" width="12" height="11" rx="1.5" />
      <path d="M5.5 5V3.5h12v11H16" />
      <path d="M2.5 13.5l3.5-3.5 3 3 2-2 3.5 3.5" />
    </Trait>
  ),
  left: (s?: number) => (
    <Trait size={s}>
      <path d="M12.5 4.5L7 10l5.5 5.5" />
    </Trait>
  ),
  right: (s?: number) => (
    <Trait size={s}>
      <path d="M7.5 4.5L13 10l-5.5 5.5" />
    </Trait>
  ),
  down: (s?: number) => (
    <Trait size={s}>
      <path d="M4.5 7.5L10 13l5.5-5.5" />
    </Trait>
  ),
  close: (s?: number) => (
    <Trait size={s}>
      <path d="M5 5l10 10M15 5L5 15" />
    </Trait>
  ),
  plus: (s?: number) => (
    <Trait size={s}>
      <path d="M10 4v12M4 10h12" />
    </Trait>
  ),
  send: (s?: number) => (
    <Trait size={s}>
      <path d="M3 10l14-6.5L12.5 17l-2.5-5.5z" />
      <path d="M10 11.5L17 3.5" />
    </Trait>
  ),
  comment: (s?: number) => (
    <Trait size={s}>
      <path d="M4 4.5h12v8.5H9l-4 3v-3H4z" />
    </Trait>
  ),
  smile: (s?: number) => (
    <Trait size={s}>
      <circle cx="10" cy="10" r="7" />
      <path d="M7 11.5a3.5 3.5 0 006 0M7.5 8h.01M12.5 8h.01" />
    </Trait>
  ),
  up: (s?: number) => (
    <Trait size={s}>
      <path d="M10 16V4M5 9l5-5 5 5" />
    </Trait>
  ),
  check: (s?: number) => (
    <Trait size={s}>
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </Trait>
  ),
  settings: (s?: number) => (
    <Trait size={s}>
      <circle cx="10" cy="10" r="2.5" />
      <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" />
    </Trait>
  ),
  link: (s?: number) => (
    <Trait size={s}>
      <path d="M8.5 11.5l3-3M7 9.5L5.2 11.3a2.5 2.5 0 003.5 3.5L10.5 13M13 10.5l1.8-1.8a2.5 2.5 0 00-3.5-3.5L9.5 7" />
    </Trait>
  ),
};

/* ---------- onglets soulignes (Calendar / List / Autolists) ---------- */
export const UnderlineTabs: FC<{
  tabs: { key: string; label: string; count?: number }[];
  value: string;
  onChange: (k: string) => void;
  className?: string;
}> = ({ tabs, value, onChange, className }) => (
  <div className={clsx('flex items-end gap-[4px] border-b border-[#d9d6da]', className)} role="tablist">
    {tabs.map((t) => (
      <button
        key={t.key}
        type="button"
        role="tab"
        aria-selected={value === t.key}
        onClick={() => onChange(t.key)}
        className={clsx(
          'relative px-[16px] pb-[8px] pt-[4px] text-[15px] transition-colors',
          value === t.key ? 'text-[#1d1d1f] font-[600]' : 'text-[#5f5b62] hover:text-[#1d1d1f]'
        )}
      >
        {t.label}
        {typeof t.count === 'number' && (
          <span className="ms-[6px] text-[12px] text-[#6b6670] font-[500]">{t.count}</span>
        )}
        {value === t.key && <span className="absolute start-0 end-0 -bottom-[1px] h-[2px] bg-[#1d1d1f]" />}
      </button>
    ))}
  </div>
);

/* ---------- boutons et champs de la barre d outils ---------- */
export const ToolButton: FC<{
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  title?: string;
  className?: string;
  disabled?: boolean;
}> = ({ children, onClick, active, title, className, disabled }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    disabled={disabled}
    onClick={onClick}
    className={clsx(
      'h-[38px] min-w-[38px] px-[12px] rounded-[8px] border flex items-center justify-center gap-[8px] text-[15px] text-[#1d1d1f] transition-colors disabled:opacity-40',
      active ? 'border-[#2b1b26] bg-[#f6f1f4]' : 'border-[#dcd9dd] bg-white hover:border-[#a9a4ab]',
      className
    )}
  >
    {children}
  </button>
);

export const PrimaryButton: FC<{
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}> = ({ children, onClick, disabled, className, type = 'button' }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={clsx(
      'h-[38px] px-[16px] rounded-[8px] bg-[#2b1b26] text-white text-[15px] font-[500] flex items-center gap-[6px] hover:bg-[#40293a] disabled:opacity-50 transition-colors',
      className
    )}
  >
    {children}
  </button>
);

export const SearchInput: FC<{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}> = ({ value, onChange, placeholder = 'Search', className }) => (
  <label className={clsx('h-[38px] rounded-[8px] border border-[#dcd9dd] bg-white flex items-center gap-[8px] px-[10px] focus-within:border-[#2b1b26]', className)}>
    <span className="text-[#6b6670]">{I.search(16)}</span>
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="flex-1 min-w-0 bg-transparent outline-none text-[14px] text-[#1d1d1f] placeholder:text-[#77727a]"
    />
  </label>
);

/* ---------- menu deroulant simple (Best times, ⋮) ---------- */
export const Dropdown: FC<{
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  width?: number;
}> = ({ trigger, children, align = 'start', width = 240 }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <div onClick={() => setOpen(!open)}>{trigger(open)}</div>
      {open && (
        <>
          <div className="fixed inset-0 z-[40]" onClick={() => setOpen(false)} />
          <div
            className={clsx(
              'absolute top-[calc(100%+6px)] z-[41] bg-white rounded-[12px] border border-[#e6e3e7] shadow-[0_12px_32px_rgba(43,27,38,0.14)] py-[6px] max-h-[420px] overflow-y-auto',
              align === 'end' ? 'end-0' : 'start-0'
            )}
            style={{ width }}
          >
            {children(() => setOpen(false))}
          </div>
        </>
      )}
    </div>
  );
};

export const MenuRow: FC<{
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  icon?: ReactNode;
}> = ({ children, onClick, active, icon }) => (
  <button
    type="button"
    onClick={onClick}
    className={clsx(
      'w-full text-start px-[14px] py-[9px] text-[14px] flex items-center gap-[10px] transition-colors',
      active ? 'bg-[#eef3ee] text-[#1d1d1f] font-[600]' : 'text-[#2f2b31] hover:bg-[#f5f3f5]'
    )}
  >
    {icon && <span className="text-[#6b6670] flex">{icon}</span>}
    <span className="flex-1 min-w-0 truncate">{children}</span>
    {active && <span className="text-[#2b1b26]">{I.check(16)}</span>}
  </button>
);

/* ---------- interrupteur (Total Views …) ---------- */
export const Toggle: FC<{ on: boolean; onChange: (v: boolean) => void; label: string }> = ({ on, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={() => onChange(!on)}
    className={clsx('w-[30px] h-[17px] rounded-full relative transition-colors shrink-0', on ? 'bg-[#2b1b26]' : 'bg-[#d6d2d7]')}
  >
    <span className={clsx('absolute top-[2px] w-[13px] h-[13px] rounded-full bg-white transition-all', on ? 'start-[15px]' : 'start-[2px]')} />
  </button>
);

/* ---------- pastille de chiffre (907.42k ↑ • Instagram) ---------- */
export const compact = (n: number) => {
  if (!isFinite(n)) return '0';
  const a = Math.abs(n);
  if (a >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
  if (a >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
  if (a >= 1e3) return (n / 1e3).toFixed(2).replace(/\.?0+$/, '') + 'K';
  return String(Math.round(n * 100) / 100);
};

export const Tendance: FC<{ change?: number }> = ({ change }) => {
  if (!change) return null;
  return (
    <span className={clsx('inline-flex', change < 0 && 'rotate-180')} title={`${change > 0 ? '+' : ''}${Math.round(change * 10) / 10}%`}>
      {I.up(15)}
    </span>
  );
};

export const StatPill: FC<{
  value: string;
  label: string;
  color?: string;
  change?: number;
  active?: boolean;
  onClick?: () => void;
  muted?: boolean;
}> = ({ value, label, color, change, active, onClick, muted }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={!onClick}
    className={clsx(
      'rounded-[14px] border px-[16px] py-[10px] flex flex-col items-center justify-center gap-[6px] min-w-[120px] text-center transition-colors',
      active ? 'bg-[#f1f0f2] border-[#cfcbd0]' : 'bg-[#f7f6f8] border-[#e4e1e5]',
      muted && 'opacity-50',
      onClick && 'hover:border-[#a9a4ab] cursor-pointer'
    )}
  >
    <span className="text-[19px] leading-none text-[#1d1d1f] flex items-center gap-[6px] tabular-nums">
      {value}
      <Tendance change={change} />
    </span>
    <span className="text-[11.5px] text-[#4b464e] flex items-center gap-[6px]">
      {color && <span className="w-[10px] h-[10px] rounded-full" style={{ background: color }} />}
      {label}
    </span>
  </button>
);

export const Card: FC<{ children: ReactNode; className?: string }> = ({ children, className }) => (
  <div className={clsx('bg-white rounded-[16px] border border-[#ebe8ec]', className)}>{children}</div>
);

export const EmptyState: FC<{ title: string; text?: string; action?: ReactNode; icon?: ReactNode }> = ({
  title,
  text,
  action,
  icon,
}) => (
  <div className="flex flex-col items-center justify-center text-center gap-[10px] py-[56px] px-[24px]">
    {icon && <div className="w-[48px] h-[48px] rounded-full bg-[#f4f1f3] flex items-center justify-center text-[#2b1b26]">{icon}</div>}
    <div className="text-[17px] font-[600] text-[#1d1d1f]">{title}</div>
    {text && <div className="text-[14px] text-[#5f5b62] max-w-[440px] leading-[1.5]">{text}</div>}
    {action}
  </div>
);

/* ---------- courbes lissees avec bulle au survol ---------- */
export type Serie = { name: string; color: string; points: { date: string; value: number }[] };

const lisse = (pts: [number, number][]) => {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
};

const dateCourte = (d: string) => {
  const x = new Date(d);
  return isNaN(+x) ? d : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
const dateLongue = (d: string) => {
  const x = new Date(d);
  return isNaN(+x) ? d : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const LineChart: FC<{
  series: Serie[];
  height?: number;
  bars?: { date: string; value: number }[];
  barsLabel?: string;
}> = ({ series, height = 240, bars, barsLabel = 'Posts' }) => {
  const boite = useRef<HTMLDivElement>(null);
  const [survol, setSurvol] = useState<number | null>(null);
  const W = 800;
  const H = height;
  const G = 44;
  const B = 28;
  const dates = useMemo(() => {
    const s = new Set<string>();
    series.forEach((x) => x.points.forEach((p) => s.add(p.date)));
    bars?.forEach((p) => s.add(p.date));
    return [...s].sort((a, b) => +new Date(a) - +new Date(b));
  }, [series, bars]);
  const max = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.value)));
  const maxB = Math.max(1, ...(bars || []).map((b) => b.value));
  const x = (i: number) => G + (dates.length <= 1 ? (W - G) / 2 : (i * (W - G - 10)) / (dates.length - 1));
  const y = (v: number) => 10 + (H - B - 10) * (1 - v / max);
  const graduations = [0, 0.5, 1].map((f) => Math.round(max * f));
  const pas = Math.max(1, Math.ceil(dates.length / 7));

  if (!dates.length) {
    return <div className="h-[200px] flex items-center justify-center text-[14px] text-[#6b6670]">No data for this period yet</div>;
  }

  return (
    <div
      ref={boite}
      className="relative w-full select-none"
      onMouseLeave={() => setSurvol(null)}
      onMouseMove={(e) => {
        const r = boite.current?.getBoundingClientRect();
        if (!r) return;
        const px = ((e.clientX - r.left) / r.width) * W;
        let best = 0;
        dates.forEach((_, i) => {
          if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
        });
        setSurvol(best);
      }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        {graduations.map((g) => (
          <g key={g}>
            <line x1={G} x2={W} y1={y(g)} y2={y(g)} stroke="#d9d6da" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {bars?.map((b) => {
          const i = dates.indexOf(b.date);
          const largeur = Math.max(4, Math.min(22, ((W - G) / Math.max(1, dates.length)) * 0.55));
          const h = ((H - B - 10) * b.value) / maxB;
          return (
            <rect key={b.date} x={x(i) - largeur / 2} y={H - B - h} width={largeur} height={h} rx="3" fill={LIME} />
          );
        })}
        {series.map((s) => {
          const pts = dates
            .map((d, i) => {
              const p = s.points.find((q) => q.date === d);
              return p ? ([x(i), y(p.value)] as [number, number]) : null;
            })
            .filter(Boolean) as [number, number][];
          return (
            <path key={s.name} d={lisse(pts)} fill="none" stroke={s.color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          );
        })}
        {survol !== null && (
          <line x1={x(survol)} x2={x(survol)} y1={10} y2={H - B} stroke="#bdb8bf" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      <div className="absolute start-0 top-0 h-full pointer-events-none" style={{ width: `${(G / W) * 100}%` }}>
        {graduations.map((g) => (
          <span key={g} className="absolute end-[8px] text-[12px] text-[#3a363c] -translate-y-1/2 tabular-nums" style={{ top: `${(y(g) / H) * 100}%` }}>
            {compact(g)}
          </span>
        ))}
      </div>
      <div className="relative h-[20px] -mt-[22px]">
        {dates.map((d, i) =>
          i % pas === 0 ? (
            <span key={d} className="absolute text-[12px] text-[#3a363c] -translate-x-1/2 whitespace-nowrap" style={{ left: `${(x(i) / W) * 100}%` }}>
              {dateCourte(d)}
            </span>
          ) : null
        )}
      </div>
      {survol !== null && (
        <div
          className="absolute top-[8px] z-[5] bg-white rounded-[12px] shadow-[0_10px_30px_rgba(43,27,38,0.16)] border border-[#eee] px-[14px] py-[12px] text-[12.5px] pointer-events-none min-w-[170px]"
          style={{
            left: `${(x(survol) / W) * 100}%`,
            transform: x(survol) > W * 0.6 ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
          }}
        >
          <div className="text-[#5f5b62] mb-[8px]">{dateLongue(dates[survol])}</div>
          {bars && (
            <div className="flex items-center gap-[8px] py-[3px]">
              <span className="w-[12px] h-[12px] rounded-[3px]" style={{ background: LIME }} />
              {barsLabel}: <b className="font-[600] tabular-nums">{bars.find((b) => b.date === dates[survol])?.value ?? 0}</b>
            </div>
          )}
          {series.map((s) => {
            const p = s.points.find((q) => q.date === dates[survol]);
            return (
              <div key={s.name} className="flex items-center gap-[8px] py-[3px]">
                <span className="w-[12px] h-[12px] rounded-full" style={{ background: s.color }} />
                {s.name}: <b className="font-[600] tabular-nums">{p ? p.value.toLocaleString('en-US') : '—'}</b>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ---------- barre segmentee (Impressions) ---------- */
export const SegmentBar: FC<{ parts: { color: string; value: number; name: string }[] }> = ({ parts }) => {
  const total = parts.reduce((a, p) => a + p.value, 0);
  return (
    <div className="flex h-[10px] w-[150px] rounded-full overflow-hidden bg-[#ebe8ec]">
      {total > 0 &&
        parts.map((p) => (
          <span key={p.name} title={`${p.name}: ${p.value.toLocaleString('en-US')}`} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />
        ))}
    </div>
  );
};
