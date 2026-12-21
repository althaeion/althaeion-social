'use client';

// ALTHAEION (20/12) — systeme de design de la nouvelle interface de Social Media, copie des captures du proprietaire :
// fond gris tres clair, colonne blanche flottante, grandes cartes blanches tres arrondies, titres tres grands et serres,
// description courte a droite, onglets en pilules (la pilule active noire), vignettes en degrade bleu / sable, mode clair
// et sombre. Tout passe par des variables : une classe « oz-… » = un role, la meme en clair et en sombre.
import React, { createContext, FC, ReactNode, useContext, useEffect, useState } from 'react';
import useCookie from 'react-use-cookie';

export const OZ_CSS = `
:root:root body,.oz{--oz-bg:#f2f2f7;--oz-side:#fafafc;--oz-card:#ffffff;--oz-soft:rgba(118,118,128,.08);--oz-soft2:rgba(118,118,128,.14);--oz-ink:#1d1d1f;--oz-ink2:#3a3a3c;--oz-muted:#6e6e73;--oz-faint:#86868b;--oz-line:rgba(60,60,67,.14);--oz-line2:rgba(60,60,67,.22);--oz-inv:#1d1d1f;--oz-oninv:#ffffff;--oz-hover:rgba(118,118,128,.1);
  --oz-shadow:0 8px 32px rgba(0,0,0,.06),0 1px 3px rgba(0,0,0,.05);--oz-shadow-lift:0 8px 32px rgba(0,0,0,.12),0 1px 3px rgba(0,0,0,.08);
  --oz-good:#248a3d;--oz-bad:#d70015;--oz-warn:#a05a00;--oz-today:rgba(118,118,128,.1);--oz-past:rgba(118,118,128,.04);--oz-ease:cubic-bezier(.22,1,.36,1);--oz-ease-out:cubic-bezier(.16,1,.3,1);
  background:var(--oz-bg);color:var(--oz-ink);font-feature-settings:"ss01","cv11";-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
:root:root body.dark,.oz.oz-sombre{--oz-bg:#000000;--oz-side:#1e1e20;--oz-card:#1c1c1e;--oz-soft:rgba(118,118,128,.16);--oz-soft2:rgba(118,118,128,.26);--oz-ink:#f5f5f7;--oz-ink2:#d1d1d6;--oz-muted:#98989d;--oz-faint:#7c7c80;--oz-line:rgba(84,84,88,.4);--oz-line2:rgba(84,84,88,.6);--oz-inv:#f5f5f7;--oz-oninv:#1d1d1f;--oz-hover:rgba(118,118,128,.2);
  --oz-shadow:0 8px 32px rgba(0,0,0,.5),0 0 0 .5px rgba(255,255,255,.08);--oz-shadow-lift:0 12px 40px rgba(0,0,0,.6),0 0 0 .5px rgba(255,255,255,.1);--oz-good:#30d158;--oz-bad:#ff453a;--oz-warn:#ffd60a;--oz-today:rgba(118,118,128,.14);--oz-past:rgba(118,118,128,.06)}
@media (prefers-color-scheme:dark){:root:root body:not(.light):not(.dark){--oz-bg:#000000;--oz-side:#1e1e20;--oz-card:#1c1c1e;--oz-soft:rgba(118,118,128,.16);--oz-soft2:rgba(118,118,128,.26);--oz-ink:#f5f5f7;--oz-ink2:#d1d1d6;--oz-muted:#98989d;--oz-faint:#7c7c80;--oz-line:rgba(84,84,88,.4);--oz-line2:rgba(84,84,88,.6);--oz-inv:#f5f5f7;--oz-oninv:#1d1d1f;--oz-hover:rgba(118,118,128,.2);
  --oz-shadow:0 8px 32px rgba(0,0,0,.5),0 0 0 .5px rgba(255,255,255,.08);--oz-shadow-lift:0 12px 40px rgba(0,0,0,.6),0 0 0 .5px rgba(255,255,255,.1);--oz-good:#30d158;--oz-bad:#ff453a;--oz-warn:#ffd60a;--oz-today:rgba(118,118,128,.14);--oz-past:rgba(118,118,128,.06)}}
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
.oz-btn{height:36px;padding:0 16px;border-radius:9999px;background:var(--oz-inv);color:var(--oz-oninv);font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 1px 2px rgba(0,0,0,.12);transition:opacity .18s var(--oz-ease),transform .12s var(--oz-ease),box-shadow .2s var(--oz-ease);white-space:nowrap}
.oz-btn:hover{opacity:.9}.oz-btn:disabled{opacity:.35;cursor:not-allowed}
.oz-btn2{height:36px;padding:0 16px;border-radius:9999px;background:var(--oz-soft2);color:var(--oz-ink);font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background-color .18s var(--oz-ease),transform .12s var(--oz-ease);white-space:nowrap}
.oz-btn2:hover{background:var(--oz-hover);filter:brightness(.97)}.oz-btn2:disabled{opacity:.4;cursor:not-allowed}
.oz-icon-btn{width:32px;height:32px;border-radius:9999px;display:inline-flex;align-items:center;justify-content:center;color:var(--oz-muted);transition:background-color .18s var(--oz-ease),color .18s var(--oz-ease)}
.oz-icon-btn:hover{background:var(--oz-hover);color:var(--oz-ink)}
.oz-field{width:100%;height:38px;border-radius:12px;background:var(--oz-soft);border:1px solid transparent;padding:0 12px;font-size:13px;color:var(--oz-ink);outline:none;transition:border-color .18s var(--oz-ease),background-color .18s var(--oz-ease),box-shadow .2s var(--oz-ease)}
.oz-field::placeholder{color:var(--oz-faint)}
.oz-field:focus,.oz-field:focus-within{border-color:var(--oz-line2);background:var(--oz-card);box-shadow:0 0 0 3px rgba(118,118,128,.22)}
textarea.oz-field{height:auto;padding:10px 12px;line-height:1.5;resize:vertical}
select.oz-field{padding-right:28px}
.oz-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;border-radius:6px;background:var(--oz-soft2);color:var(--oz-faint);font-size:10.5px}
.oz,.oz *{scrollbar-width:auto!important;scrollbar-color:auto!important}
.oz ::-webkit-scrollbar,.oz-scroll::-webkit-scrollbar{width:10px;height:10px}.oz ::-webkit-scrollbar-track{background:transparent}.oz ::-webkit-scrollbar-thumb,.oz-scroll::-webkit-scrollbar-thumb{background:var(--oz-line2);border-radius:10px;border:3px solid transparent;background-clip:padding-box}.oz ::-webkit-scrollbar-button{display:none;width:0;height:0}
.oz-seg-on{background:var(--oz-card);box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}.oz.oz-sombre .oz-seg-on{background:#636366}
.oz-ico{width:15px;height:15px;flex:none;display:block}
.oz :focus-visible{outline:0;box-shadow:0 0 0 3px rgba(118,118,128,.35)}
.oz [class*="rounded-[18px]"].oz-card,.oz section.oz-card{box-shadow:var(--oz-shadow)}
.oz-entre{animation:oz-entre .32s var(--oz-ease-out) both}
@keyframes oz-entre{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.oz-skel{background:linear-gradient(90deg,var(--oz-soft) 0%,var(--oz-soft2) 50%,var(--oz-soft) 100%);background-size:200% 100%;animation:oz-skel 1.4s var(--oz-ease) infinite}
@keyframes oz-skel{from{background-position:100% 0}to{background-position:-100% 0}}
.oz-progress{position:absolute;top:0;left:8px;right:8px;height:2px;border-radius:2px;overflow:hidden;background:var(--oz-soft2)}
.oz-progress::after{content:"";position:absolute;inset:0;width:35%;border-radius:2px;background:var(--oz-ink);opacity:.55;animation:oz-progress 1.2s var(--oz-ease) infinite}
@keyframes oz-progress{from{transform:translateX(-100%)}to{transform:translateX(300%)}}

/* les couleurs de l outil d origine (editeur, fenetres, reglages) suivent le theme, en clair comme en sombre */
:root:root body,:root:root body.light,:root:root body.dark{--new-bgColor:var(--oz-bg)!important;--new-bgColorInner:var(--oz-card)!important;--new-bgLineColor:var(--oz-line)!important;--new-border:var(--oz-line)!important;--new-sep:var(--oz-line)!important;--new-settings:var(--oz-soft)!important;--new-textColor:var(--oz-ink)!important;--new-textItemBlur:var(--oz-muted)!important;--new-textItemFocused:var(--oz-ink)!important;--new-boxFocused:var(--oz-soft2)!important;--new-box-hover:var(--oz-hover)!important;--new-btn-primary:var(--oz-inv)!important;--new-btn-simple:var(--oz-soft2)!important;--new-btn-text:var(--oz-ink)!important;--new-ai-btn:var(--oz-inv)!important;--new-table-border:var(--oz-line)!important;--new-table-header:var(--oz-soft)!important;--new-table-text:var(--oz-muted)!important;--new-table-text-focused:var(--oz-ink)!important;--new-col-color:var(--oz-soft)!important;--new-big-strips:var(--oz-soft)!important;--new-small-strips:var(--oz-soft)!important;--new-menu-dots:var(--oz-muted)!important;--new-menu-hover:var(--oz-ink)!important;--new-blockSeparator:var(--oz-line)!important;--new-back-drop:rgba(0,0,0,.32)!important;
  --color-primary:var(--oz-bg)!important;--color-secondary:var(--oz-card)!important;--color-third:var(--oz-soft)!important;--color-forth:var(--oz-inv)!important;--color-fifth:var(--oz-line)!important;--color-sixth:var(--oz-card)!important;--color-seventh:var(--oz-inv)!important;--color-gray:var(--oz-muted)!important;--color-input:var(--oz-soft)!important;--color-input-text:var(--oz-ink)!important;--color-text:var(--oz-ink)!important;--color-table-border:var(--oz-line)!important;--color-modalCustom:var(--oz-card)!important;background:var(--oz-bg)!important;color:var(--oz-ink)!important}
/* fenetres (Mantine) : angles larges, ombre douce, voile neutre comme l appli, arrivee souple */
.mantine-Modal-content,.mantine-Modal-modal{border-radius:24px!important;background:var(--oz-card)!important;box-shadow:var(--oz-shadow-lift)!important;animation:oz-fondu .24s var(--oz-ease-out) both}
.mantine-Modal-overlay{background:rgba(0,0,0,.32)!important;backdrop-filter:none!important}
/* reglages : les panneaux de l outil d origine deviennent des cartes douces, sans titre en double */
[data-oz-reglages] h3.text-\\[20px\\]:first-child{display:none}
/* 21/12 : comme l appli, des cartes sans filet, une ombre douce */
[data-oz-reglages] .border{border-color:transparent!important}
[data-oz-reglages] [class*="rounded-[4px]"].border,[data-oz-reglages] [class*="rounded-[8px]"].border{box-shadow:var(--oz-shadow)}
[data-oz-reglages] [class*="rounded-[4px]"],[data-oz-reglages] [class*="rounded-[8px]"]{border-radius:16px!important}
[data-oz-reglages] select,[data-oz-reglages] input:not([type=checkbox]):not([type=radio]){border-radius:12px!important;background:var(--oz-soft)!important;border-color:transparent!important}
.oz-toast{background:var(--oz-inv);color:var(--oz-oninv);box-shadow:var(--oz-shadow-lift);animation:oz-fondu .24s var(--oz-ease-out) both}
@keyframes oz-fondu{from{opacity:0}to{opacity:1}}
.oz-menu{animation:oz-menu .2s var(--oz-ease) both;transform-origin:top center}
@keyframes oz-menu{from{opacity:0;transform:translateY(-4px) scale(.97)}to{opacity:1;transform:none}}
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
  const [mode, setMode] = useCookie('oz-mode', '');
  const [pret, setPret] = useState(false);
  const [systemeSombre, setSystemeSombre] = useState(false);
  useEffect(() => {
    setPret(true);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const f = () => setSystemeSombre(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  const sombre = mode === 'dark' || (mode !== 'light' && systemeSombre);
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
      <span className={`w-[13px] h-[13px] rounded-full flex items-center justify-center text-white text-[8px] ${ton === 'bon' ? 'bg-[#34c759]' : 'bg-[#ff3b30]'}`}>
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ton === 'bon' ? <path d="M1.6 4.2 3.3 5.8 6.4 2.4" /> : <path d="M2 2l4 4M6 2 2 6" />}</svg>
      </span>
    )}
    {children}
  </div>
);
