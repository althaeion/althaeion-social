'use client';

// ALTHAEION (20/12) — systeme de design de la nouvelle interface de Social Media, copie des captures du proprietaire :
// fond gris tres clair, colonne blanche flottante, grandes cartes blanches tres arrondies, titres tres grands et serres,
// description courte a droite, onglets en pilules (la pilule active noire), vignettes en degrade bleu / sable, mode clair
// et sombre. Tout passe par des variables : une classe « oz-… » = un role, la meme en clair et en sombre.
import React, { createContext, FC, ReactNode, useContext, useEffect, useState } from 'react';
import useCookie from 'react-use-cookie';

export const OZ_CSS = `
.oz{--oz-bg:#ececee;--oz-side:#f8f8f9;--oz-card:#ffffff;--oz-soft:#f3f3f4;--oz-soft2:#ececee;--oz-ink:#0e0e10;--oz-ink2:#2c2c30;--oz-muted:#66666c;--oz-faint:#8b8b91;--oz-line:#e6e6e9;--oz-line2:#d9d9de;--oz-inv:#0e0e10;--oz-oninv:#ffffff;--oz-hover:#f1f1f3;--oz-shadow:0 1px 2px rgba(14,14,16,.04),0 8px 28px rgba(14,14,16,.06);--oz-good:#1f7a43;--oz-bad:#c4302b;--oz-warn:#8a6100;--oz-today:#fde8f2;--oz-past:#f4f4f6;
  background:var(--oz-bg);color:var(--oz-ink);font-feature-settings:"ss01","cv11";}
.oz.oz-sombre{--oz-bg:#0b0b0c;--oz-side:#141416;--oz-card:#18181b;--oz-soft:#202024;--oz-soft2:#26262a;--oz-ink:#f4f4f5;--oz-ink2:#d6d6da;--oz-muted:#a1a1a8;--oz-faint:#7c7c84;--oz-line:#2a2a2f;--oz-line2:#36363c;--oz-inv:#f4f4f5;--oz-oninv:#0e0e10;--oz-hover:#222226;--oz-shadow:0 1px 2px rgba(0,0,0,.4),0 8px 28px rgba(0,0,0,.35);--oz-good:#5bc98a;--oz-bad:#ff7b72;--oz-warn:#e3b341;--oz-today:#3a2030;--oz-past:#1c1c1f;}
.oz-bg{background:var(--oz-bg)}.oz-side{background:var(--oz-side)}.oz-card{background:var(--oz-card)}.oz-soft{background:var(--oz-soft)}.oz-soft2{background:var(--oz-soft2)}
.oz-ink{color:var(--oz-ink)}.oz-ink2{color:var(--oz-ink2)}.oz-muted{color:var(--oz-muted)}.oz-faint{color:var(--oz-faint)}
.oz-line{border-color:var(--oz-line)}.oz-line2{border-color:var(--oz-line2)}
.oz-inv{background:var(--oz-inv);color:var(--oz-oninv)}.oz-inv *{color:inherit}
.oz-shadow{box-shadow:var(--oz-shadow)}
.oz-hover:hover{background:var(--oz-hover)}
.oz-today{background:var(--oz-today)}.oz-past{background:var(--oz-past)}
.oz-good{color:var(--oz-good)}.oz-bad{color:var(--oz-bad)}.oz-warn{color:var(--oz-warn)}
.oz-h1{font-size:44px;line-height:1.02;font-weight:500;letter-spacing:-.035em;color:var(--oz-ink)}
.oz-h2{font-size:22px;line-height:1.15;font-weight:500;letter-spacing:-.02em;color:var(--oz-ink)}
.oz-desc{font-size:13px;line-height:1.55;color:var(--oz-ink2)}
.oz-pill{height:26px;padding:0 11px;border-radius:9999px;font-size:11.5px;background:var(--oz-soft2);color:var(--oz-muted);display:inline-flex;align-items:center;gap:6px;transition:background .15s,color .15s;white-space:nowrap}
.oz-pill:hover{color:var(--oz-ink)}
.oz-pill[aria-pressed="true"],.oz-pill[aria-selected="true"],.oz-pill.on{background:var(--oz-inv);color:var(--oz-oninv)}
.oz-btn{height:34px;padding:0 14px;border-radius:9999px;background:var(--oz-inv);color:var(--oz-oninv);font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:opacity .15s;white-space:nowrap}
.oz-btn:hover{opacity:.86}.oz-btn:disabled{opacity:.35;cursor:not-allowed}
.oz-btn2{height:34px;padding:0 14px;border-radius:9999px;background:var(--oz-card);color:var(--oz-ink);border:1px solid var(--oz-line2);font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background .15s;white-space:nowrap}
.oz-btn2:hover{background:var(--oz-hover)}.oz-btn2:disabled{opacity:.4;cursor:not-allowed}
.oz-icon-btn{width:32px;height:32px;border-radius:9999px;display:inline-flex;align-items:center;justify-content:center;color:var(--oz-muted);transition:background .15s,color .15s}
.oz-icon-btn:hover{background:var(--oz-hover);color:var(--oz-ink)}
.oz-field{width:100%;height:38px;border-radius:10px;background:var(--oz-soft);border:1px solid transparent;padding:0 12px;font-size:13px;color:var(--oz-ink);outline:none;transition:border-color .15s,background .15s}
.oz-field::placeholder{color:var(--oz-faint)}
.oz-field:focus,.oz-field:focus-within{border-color:var(--oz-line2);background:var(--oz-card)}
textarea.oz-field{height:auto;padding:10px 12px;line-height:1.5;resize:vertical}
select.oz-field{padding-right:28px}
.oz-tile{border-radius:12px;background:var(--oz-card)}
.oz-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;border-radius:5px;background:var(--oz-soft2);color:var(--oz-faint);font-size:10.5px}
.oz-scroll::-webkit-scrollbar{width:8px;height:8px}.oz-scroll::-webkit-scrollbar-thumb{background:var(--oz-line2);border-radius:8px}.oz-scroll::-webkit-scrollbar-track{background:transparent}
.oz :focus-visible{outline:2px solid var(--oz-ink);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.oz *{transition:none!important;animation:none!important}}
`;

/* vignettes en degrade, comme les miniatures de la colonne des captures */
export const VIGNETTES = [
  'linear-gradient(160deg,#cfe2f7 0%,#4f8fdd 45%,#1d5cbf 100%)',
  'linear-gradient(160deg,#e9d7a6 0%,#9fbfe3 55%,#2f6fcf 100%)',
  'linear-gradient(160deg,#5b8fd6 0%,#2a5fb8 50%,#0f2f6b 100%)',
  'linear-gradient(170deg,#f1d996 0%,#c9d6e2 50%,#5f93d6 100%)',
  'linear-gradient(160deg,#1d2433 0%,#3d5f95 55%,#9bbbe0 100%)',
  'linear-gradient(160deg,#a9cbf0 0%,#6aa0e3 40%,#e8c873 100%)',
  'linear-gradient(160deg,#3a78d8 0%,#7eb0ec 60%,#f0dca0 100%)',
];
export const GRAND_DEGRADE =
  'radial-gradient(120% 90% at 70% 35%,rgba(240,206,120,.85) 0%,rgba(240,206,120,0) 45%),linear-gradient(135deg,#7fb6ee 0%,#4a8fe0 35%,#2a6fd1 65%,#1f5bbd 100%)';

type Theme = { sombre: boolean; setSombre: (v: boolean) => void };
const Ctx = createContext<Theme>({ sombre: false, setSombre: () => undefined });
export const useOz = () => useContext(Ctx);

export const OzTheme: FC<{ children: ReactNode }> = ({ children }) => {
  const [mode, setMode] = useCookie('oz-mode', 'light');
  const [pret, setPret] = useState(false);
  const sombre = mode === 'dark';
  useEffect(() => setPret(true), []);
  // l ancien theme de l outil (fenetres de l editeur…) suit le meme choix
  useEffect(() => {
    document.body.classList.remove(sombre ? 'light' : 'dark');
    document.body.classList.add(sombre ? 'dark' : 'light');
    document.cookie = `mode=${sombre ? 'dark' : 'light'}; path=/; max-age=31536000`;
  }, [sombre]);
  return (
    <Ctx.Provider value={{ sombre, setSombre: (v) => setMode(v ? 'dark' : 'light') }}>
      <style>{OZ_CSS}</style>
      <div className={`oz ${sombre && pret ? 'oz-sombre' : ''} min-h-screen`} data-oa-skip="" data-testid="oz-root">
        {children}
      </div>
    </Ctx.Provider>
  );
};

/* l en-tete de page des captures : tres grand titre a gauche, texte court a droite, actions dessous */
export const PageHeader: FC<{ title: ReactNode; description?: ReactNode; actions?: ReactNode; children?: ReactNode }> = ({
  title,
  description,
  actions,
  children,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-[1fr_minmax(0,440px)] gap-x-[48px] gap-y-[14px] items-end px-[8px] pt-[34px] pb-[26px]">
    <h1 className="oz-h1">{title}</h1>
    <div className="flex flex-col gap-[12px] lg:pb-[6px]">
      {description && <div className="oz-desc">{description}</div>}
      {actions && <div className="flex items-center gap-[8px] flex-wrap">{actions}</div>}
    </div>
    {children && <div className="lg:col-span-2">{children}</div>}
  </div>
);

/* onglets en pilules (Geometry / Grid / Clearspace) */
export const Pills: FC<{ items: { key: string; label: ReactNode }[]; value: string; onChange: (k: string) => void; className?: string }> = ({
  items,
  value,
  onChange,
  className,
}) => (
  <div className={`flex items-center gap-[6px] flex-wrap ${className || ''}`} role="tablist">
    {items.map((i) => (
      <button key={i.key} type="button" role="tab" aria-selected={value === i.key} className="oz-pill" onClick={() => onChange(i.key)}>
        {i.label}
      </button>
    ))}
  </div>
);

/* une grande carte blanche (les panneaux des captures) */
export const Carte: FC<{ children: ReactNode; className?: string; padding?: boolean }> = ({ children, className, padding = true }) => (
  <section className={`oz-card rounded-[18px] ${padding ? 'p-[22px]' : ''} ${className || ''}`}>{children}</section>
);

/* petit libelle sous une carte (« ✕ Don't stretch it ») */
export const Legende: FC<{ children: ReactNode; ton?: 'neutre' | 'bon' | 'mauvais' }> = ({ children, ton = 'neutre' }) => (
  <div className="flex items-center gap-[6px] text-[11.5px] oz-ink2">
    {ton !== 'neutre' && (
      <span className={`w-[13px] h-[13px] rounded-full flex items-center justify-center text-white text-[8px] ${ton === 'bon' ? 'bg-[#1f7a43]' : 'bg-[#d9534f]'}`}>
        {ton === 'bon' ? '✓' : '✕'}
      </span>
    )}
    {children}
  </div>
);
