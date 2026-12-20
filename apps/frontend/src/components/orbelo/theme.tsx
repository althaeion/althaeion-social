'use client';

// ALTHAEION (20/12) — systeme de design de la nouvelle interface de Social Media, copie des captures du proprietaire :
// fond gris tres clair, colonne blanche flottante, grandes cartes blanches tres arrondies, titres tres grands et serres,
// description courte a droite, onglets en pilules (la pilule active noire), vignettes en degrade bleu / sable, mode clair
// et sombre. Tout passe par des variables : une classe « oz-… » = un role, la meme en clair et en sombre.
import React, { createContext, FC, ReactNode, useContext, useEffect, useState } from 'react';
import useCookie from 'react-use-cookie';

export const OZ_CSS = `
:root:root body,.oz{--oz-bg:#efede9;--oz-side:#faf9f6;--oz-card:#fffefc;--oz-soft:#f5f3ef;--oz-soft2:#ebe8e2;--oz-ink:#161514;--oz-ink2:#34322f;--oz-muted:#6c6862;--oz-faint:#8f8b84;--oz-line:#e8e5df;--oz-line2:#dad6ce;--oz-inv:#1d1c1a;--oz-oninv:#fffefc;--oz-hover:#f3f1ec;
  --oz-shadow:0 0 0 .5px rgba(40,33,22,.05),0 1px 2px rgba(40,33,22,.04),0 10px 30px -12px rgba(40,33,22,.13);--oz-shadow-lift:0 0 0 .5px rgba(40,33,22,.06),0 2px 4px rgba(40,33,22,.05),0 18px 44px -14px rgba(40,33,22,.2);
  --oz-good:#2f7a4c;--oz-bad:#b9443b;--oz-warn:#8a6420;--oz-today:#fbe9ef;--oz-past:#f4f2ee;--oz-ease:cubic-bezier(.22,.8,.24,1);--oz-ease-out:cubic-bezier(.16,1,.3,1);
  background:var(--oz-bg);color:var(--oz-ink);font-feature-settings:"ss01","cv11";-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
:root:root body.dark,.oz.oz-sombre{--oz-bg:#141312;--oz-side:#1b1a18;--oz-card:#1f1e1c;--oz-soft:#262522;--oz-soft2:#2e2c29;--oz-ink:#f3f1ec;--oz-ink2:#d9d5cd;--oz-muted:#a6a199;--oz-faint:#827d75;--oz-line:#2d2b28;--oz-line2:#3a3834;--oz-inv:#f3f1ec;--oz-oninv:#161514;--oz-hover:#272623;
  --oz-shadow:0 0 0 .5px rgba(255,255,255,.04),0 1px 2px rgba(0,0,0,.4),0 12px 32px -12px rgba(0,0,0,.55);--oz-shadow-lift:0 0 0 .5px rgba(255,255,255,.06),0 2px 4px rgba(0,0,0,.4),0 20px 46px -14px rgba(0,0,0,.65);--oz-good:#6fcf97;--oz-bad:#f08a80;--oz-warn:#e2b35e;--oz-today:#3a2730;--oz-past:#1d1c1a}
.oz,.oz *{transition-timing-function:var(--oz-ease)}
.oz-bg{background:var(--oz-bg)}.oz-side{background:var(--oz-side)}.oz-card{background:var(--oz-card)}.oz-soft{background:var(--oz-soft)}.oz-soft2{background:var(--oz-soft2)}
.oz-ink{color:var(--oz-ink)}.oz-ink2{color:var(--oz-ink2)}.oz-muted{color:var(--oz-muted)}.oz-faint{color:var(--oz-faint)}
.oz-line{border-color:var(--oz-line)}.oz-line2{border-color:var(--oz-line2)}
.oz-inv{background:var(--oz-inv);color:var(--oz-oninv)}.oz-inv *{color:inherit}
.oz-shadow{box-shadow:var(--oz-shadow)}
.oz-hover{transition:background-color .18s var(--oz-ease)}.oz-hover:hover{background:var(--oz-hover)}
.oz-today{background:var(--oz-today)}.oz-past{background:var(--oz-past)}
.oz-good{color:var(--oz-good)}.oz-bad{color:var(--oz-bad)}.oz-warn{color:var(--oz-warn)}
.oz-h1{font-size:46px;line-height:1.02;font-weight:500;letter-spacing:-.038em;color:var(--oz-ink)}
.oz-h2{font-size:21px;line-height:1.18;font-weight:500;letter-spacing:-.02em;color:var(--oz-ink)}
.oz-desc{font-size:13px;line-height:1.6;color:var(--oz-ink2)}
.oz-pill{height:28px;padding:0 12px;border-radius:9999px;font-size:12px;background:var(--oz-soft2);color:var(--oz-muted);display:inline-flex;align-items:center;gap:6px;transition:background-color .2s var(--oz-ease),color .2s var(--oz-ease),transform .12s var(--oz-ease);white-space:nowrap}
.oz-pill:hover{color:var(--oz-ink)}
.oz-pill:active,.oz-btn:active,.oz-btn2:active{transform:scale(.97)}
.oz-pill[aria-pressed="true"],.oz-pill[aria-selected="true"],.oz-pill.on{background:var(--oz-inv);color:var(--oz-oninv)}
.oz-btn{height:36px;padding:0 16px;border-radius:9999px;background:var(--oz-inv);color:var(--oz-oninv);font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 1px 2px rgba(22,21,20,.12),inset 0 1px 0 rgba(255,255,255,.08);transition:opacity .18s var(--oz-ease),transform .12s var(--oz-ease),box-shadow .2s var(--oz-ease);white-space:nowrap}
.oz-btn:hover{opacity:.9}.oz-btn:disabled{opacity:.35;cursor:not-allowed}
.oz-btn2{height:36px;padding:0 16px;border-radius:9999px;background:var(--oz-card);color:var(--oz-ink);box-shadow:0 0 0 .5px var(--oz-line2),0 1px 2px rgba(40,33,22,.05);font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background-color .18s var(--oz-ease),transform .12s var(--oz-ease);white-space:nowrap}
.oz-btn2:hover{background:var(--oz-hover)}.oz-btn2:disabled{opacity:.4;cursor:not-allowed}
.oz-icon-btn{width:32px;height:32px;border-radius:9999px;display:inline-flex;align-items:center;justify-content:center;color:var(--oz-muted);transition:background-color .18s var(--oz-ease),color .18s var(--oz-ease)}
.oz-icon-btn:hover{background:var(--oz-hover);color:var(--oz-ink)}
.oz-field{width:100%;height:38px;border-radius:12px;background:var(--oz-soft);border:1px solid transparent;padding:0 12px;font-size:13px;color:var(--oz-ink);outline:none;transition:border-color .18s var(--oz-ease),background-color .18s var(--oz-ease),box-shadow .2s var(--oz-ease)}
.oz-field::placeholder{color:var(--oz-faint)}
.oz-field:focus,.oz-field:focus-within{border-color:var(--oz-line2);background:var(--oz-card);box-shadow:0 0 0 4px rgba(120,110,95,.1)}
textarea.oz-field{height:auto;padding:10px 12px;line-height:1.5;resize:vertical}
select.oz-field{padding-right:28px}
.oz-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;border-radius:6px;background:var(--oz-soft2);color:var(--oz-faint);font-size:10.5px}
.oz-scroll::-webkit-scrollbar{width:8px;height:8px}.oz-scroll::-webkit-scrollbar-thumb{background:var(--oz-line2);border-radius:8px}.oz-scroll::-webkit-scrollbar-track{background:transparent}
.oz :focus-visible{outline:2px solid var(--oz-ink);outline-offset:2px}
.oz [class*="rounded-[18px]"].oz-card,.oz section.oz-card{box-shadow:var(--oz-shadow)}
.oz-entre{animation:oz-entre .32s var(--oz-ease-out) both}
@keyframes oz-entre{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.oz-skel{background:linear-gradient(90deg,var(--oz-soft) 0%,var(--oz-soft2) 50%,var(--oz-soft) 100%);background-size:200% 100%;animation:oz-skel 1.4s var(--oz-ease) infinite}
@keyframes oz-skel{from{background-position:100% 0}to{background-position:-100% 0}}
.oz-progress{position:absolute;top:0;left:8px;right:8px;height:2px;border-radius:2px;overflow:hidden;background:var(--oz-soft2)}
.oz-progress::after{content:"";position:absolute;inset:0;width:35%;border-radius:2px;background:var(--oz-ink);opacity:.55;animation:oz-progress 1.2s var(--oz-ease) infinite}
@keyframes oz-progress{from{transform:translateX(-100%)}to{transform:translateX(300%)}}

/* les couleurs de l outil d origine (editeur, fenetres, reglages) suivent le theme, en clair comme en sombre */
:root:root body,:root:root body.light,:root:root body.dark{--new-bgColor:var(--oz-bg)!important;--new-bgColorInner:var(--oz-card)!important;--new-bgLineColor:var(--oz-line)!important;--new-border:var(--oz-line)!important;--new-sep:var(--oz-line)!important;--new-settings:var(--oz-soft)!important;--new-textColor:var(--oz-ink)!important;--new-textItemBlur:var(--oz-muted)!important;--new-textItemFocused:var(--oz-ink)!important;--new-boxFocused:var(--oz-soft2)!important;--new-box-hover:var(--oz-hover)!important;--new-btn-primary:var(--oz-inv)!important;--new-btn-simple:var(--oz-soft2)!important;--new-btn-text:var(--oz-ink)!important;--new-ai-btn:var(--oz-inv)!important;--new-table-border:var(--oz-line)!important;--new-table-header:var(--oz-soft)!important;--new-table-text:var(--oz-muted)!important;--new-table-text-focused:var(--oz-ink)!important;--new-col-color:var(--oz-soft)!important;--new-big-strips:var(--oz-soft)!important;--new-small-strips:var(--oz-soft)!important;--new-menu-dots:var(--oz-muted)!important;--new-menu-hover:var(--oz-ink)!important;--new-blockSeparator:var(--oz-line)!important;--new-back-drop:rgba(20,18,15,.38)!important;
  --color-primary:var(--oz-bg)!important;--color-secondary:var(--oz-card)!important;--color-third:var(--oz-soft)!important;--color-forth:var(--oz-inv)!important;--color-fifth:var(--oz-line)!important;--color-sixth:var(--oz-card)!important;--color-seventh:var(--oz-inv)!important;--color-gray:var(--oz-muted)!important;--color-input:var(--oz-soft)!important;--color-input-text:var(--oz-ink)!important;--color-text:var(--oz-ink)!important;--color-table-border:var(--oz-line)!important;--color-modalCustom:var(--oz-card)!important;background:var(--oz-bg)!important;color:var(--oz-ink)!important}
/* fenetres (Mantine) : angles larges, ombre douce, fond voile chaud, arrivee souple */
.mantine-Modal-content,.mantine-Modal-modal{border-radius:24px!important;background:var(--oz-card)!important;box-shadow:var(--oz-shadow-lift)!important;animation:oz-fondu .24s var(--oz-ease-out) both}
.mantine-Modal-overlay{background:rgba(20,18,15,.38)!important;backdrop-filter:none!important}
/* reglages : les panneaux de l outil d origine deviennent des cartes douces, sans titre en double */
[data-oz-reglages] h3.text-\\[20px\\]:first-child{display:none}
[data-oz-reglages] .border{border-color:var(--oz-line)!important}
[data-oz-reglages] [class*="rounded-[4px]"],[data-oz-reglages] [class*="rounded-[8px]"]{border-radius:16px!important}
[data-oz-reglages] select,[data-oz-reglages] input:not([type=checkbox]):not([type=radio]){border-radius:12px!important;background:var(--oz-soft)!important;border-color:transparent!important}
.oz-toast{background:var(--oz-inv);color:var(--oz-oninv);box-shadow:var(--oz-shadow-lift);animation:oz-fondu .24s var(--oz-ease-out) both}
@keyframes oz-fondu{from{opacity:0}to{opacity:1}}
.oz-toast svg{flex:none}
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
