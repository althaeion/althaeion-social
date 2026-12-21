'use client';

// ALTHAEION (20/12) — la coquille de la nouvelle interface (copie des captures du proprietaire) : a gauche une colonne
// blanche flottante (vignette + nom, « Search », sections avec miniature en degrade et nombre, sous-pages reliees par un
// trait, bascule Light / Dark, signature), a droite le contenu sur fond gris clair, et en bas une pastille flottante
// « ‹ Social Media / Page ← → › » pour passer d une page a l autre.
import React, { FC, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import NotificationComponent from '@gitroom/frontend/components/notifications/notification.component';
import { useOz, VIGNETTES } from '@gitroom/frontend/components/orbelo/theme';

type Sous = { label: string; href: string; cle: string };
type Section = { label: string; path: string; sous?: Sous[]; admin?: boolean };

export const useSections = (): Section[] => {
  const user = useUser() as any;
  const { billingEnabled } = useVariables();
  const admin = ['ADMIN', 'SUPERADMIN'].includes(user?.role);
  const t = user?.tier || {};
  const reglages: Sous[] = [
    { label: 'Global settings', href: '/settings?tab=global_settings', cle: 'global_settings' },
    ...(t.webhooks ? [{ label: 'Webhooks', href: '/settings?tab=webhooks', cle: 'webhooks' }] : []),
    ...(t.autoPost ? [{ label: 'Auto post', href: '/settings?tab=autopost', cle: 'autopost' }] : []),
    ...(t.current !== 'FREE' ? [{ label: 'Sets', href: '/settings?tab=sets', cle: 'sets' }] : []),
    ...(t.current !== 'FREE' ? [{ label: 'Signatures', href: '/settings?tab=signatures', cle: 'signatures' }] : []),
    { label: 'Approved apps', href: '/settings?tab=approved_apps', cle: 'approved_apps' },
    ...(admin ? [{ label: 'Services', href: '/settings?tab=services', cle: 'services' }] : []),
  ];
  return [
    { label: 'Overview', path: '/home' },
    {
      label: 'Planning',
      path: '/launches',
      sous: [
        { label: 'Calendar', href: '/launches?tab=calendar', cle: 'calendar' },
        { label: 'List', href: '/launches?tab=list', cle: 'list' },
        { label: 'Autolists', href: '/launches?tab=autolists', cle: 'autolists' },
      ],
    },
    { label: 'Analytics', path: '/analytics' },
    { label: 'Reporting', path: '/reporting' },
    { label: 'Inbox', path: '/inbox' },
    { label: 'Agent', path: '/agents' },
    { label: 'Media', path: '/media' },
    { label: 'Brand', path: '/brand' },
    { label: 'Ads', path: '/ads' },
    { label: 'Automations', path: '/automations' },
    { label: 'Autopilot', path: '/autopilot' },
    { label: 'Plugs', path: '/plugs' },
    { label: 'Integrations', path: '/third-party' },
    { label: 'Settings', path: '/settings', sous: reglages },
    ...(admin ? [{ label: 'System', path: '/system', admin: true }] : []),
    ...(billingEnabled && !user?.isLifetime && admin ? [{ label: 'Billing', path: '/billing' }] : []),
  ];
};

/* icones fines au trait, comme celles de l appli (plus de glyphes ☀ ☾ ‹ ›) */
const Trait: FC<{ children: ReactNode }> = ({ children }) => (
  <svg className="oz-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const IcoSoleil = () => (<Trait><circle cx="8" cy="8" r="2.8" /><path d="M8 1.6v1.3M8 13.1v1.3M1.6 8h1.3M13.1 8h1.3M3.5 3.5l.9.9M11.6 11.6l.9.9M3.5 12.5l.9-.9M11.6 4.4l.9-.9" /></Trait>);
const IcoLune = () => (<Trait><path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8Z" /></Trait>);
const IcoGauche = () => (<Trait><path d="M9.8 3.6 5.4 8l4.4 4.4" /></Trait>);
const IcoDroite = () => (<Trait><path d="M6.2 3.6 10.6 8l-4.4 4.4" /></Trait>);

const Vignette: FC<{ i: number; taille?: number }> = ({ i, taille = 22 }) => (
  <span
    className="shrink-0 rounded-[6px] shadow-[inset_0_0_0_1px_rgba(255,255,255,.25)]"
    style={{ width: taille, height: taille, background: VIGNETTES[i % VIGNETTES.length] }}
    aria-hidden
  />
);

const Marque: FC<{ taille?: number }> = ({ taille = 34 }) => (
  <span className="shrink-0 rounded-[9px] bg-[#0e0e10] text-white flex items-center justify-center" style={{ width: taille, height: taille }} aria-hidden>
    <svg width={taille * 0.56} height={taille * 0.56} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <ellipse cx="12" cy="8.2" rx="6.2" ry="4.2" />
      <ellipse cx="12" cy="15.8" rx="6.2" ry="4.2" />
      <ellipse cx="8.2" cy="12" rx="4.2" ry="6.2" />
      <ellipse cx="15.8" cy="12" rx="4.2" ry="6.2" />
    </svg>
  </span>
);

export const useSectionCourante = () => {
  const sections = useSections();
  const pathname = usePathname() || '';
  const params = useSearchParams();
  const i = sections.findIndex((s) => pathname === s.path || pathname.startsWith(s.path + '/'));
  const section = i >= 0 ? sections[i] : undefined;
  const tab = params?.get('tab') || section?.sous?.[0]?.cle || '';
  const sous = section?.sous?.find((s) => s.cle === tab);
  return { sections, i, section, sous, tab };
};

export const OzShell: FC<{ children: ReactNode }> = ({ children }) => {
  const { sombre, setSombre } = useOz();
  const user = useUser() as any;
  const router = useRouter();
  const { sections, i, section, sous, tab } = useSectionCourante();
  const [recherche, setRecherche] = useState('');
  const [replie, setReplie] = useState(false);
  const champ = useRef<HTMLInputElement>(null);

  const visibles = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) => s.label.toLowerCase().includes(q) || s.sous?.some((x) => x.label.toLowerCase().includes(q)));
  }, [sections, recherche]);

  const aller = (sens: 1 | -1) => {
    const n = sections[(Math.max(0, i) + sens + sections.length) % sections.length];
    router.push(n.sous ? n.sous[0].href : n.path);
  };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement;
      const ecrit = cible && (cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA' || cible.isContentEditable);
      if (e.key === '/' && !ecrit) {
        e.preventDefault();
        setReplie(false);
        setTimeout(() => champ.current?.focus(), 0);
      }
      if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !ecrit) {
        e.preventDefault();
        aller(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [i, sections]);

  return (
    <div className="flex min-h-screen gap-[14px] p-[14px] oz-bg" data-testid="oz-shell">
      {/* colonne */}
      <aside
        className={clsx('shrink-0 oz-side rounded-[22px] oz-shadow flex flex-col sticky top-[14px] h-[calc(100vh-28px)] transition-[width] duration-300', replie ? 'w-[64px]' : 'w-[248px]')}
        aria-label="Navigation"
        data-testid="oz-sidebar"
      >
        <div className={clsx('flex items-center gap-[10px] pt-[14px] pb-[10px]', replie ? 'px-[15px] flex-col' : 'px-[14px]')}>
          <Marque />
          {!replie && (
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-[600] oz-ink leading-tight truncate">Social Media</div>
              <div className="text-[11px] oz-muted truncate">{user?.name || 'Workspace'} · v1.0</div>
            </div>
          )}
          <button type="button" className="oz-icon-btn" onClick={() => setReplie(!replie)} aria-label={replie ? 'Expand the sidebar' : 'Collapse the sidebar'} title={replie ? 'Expand' : 'Collapse'}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
              <rect x="2" y="2.5" width="12" height="11" rx="2" />
              <path d="M6 2.5v11" />
            </svg>
          </button>
        </div>

        {!replie && (
          <div className="px-[12px] pb-[8px]">
            <label className="oz-field flex items-center gap-[8px] h-[32px] !rounded-[9px]">
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="oz-faint shrink-0">
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13 13l4 4" />
              </svg>
              <input
                ref={champ}
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Search"
                aria-label="Search pages"
                className="flex-1 min-w-0 bg-transparent outline-none text-[12px] oz-ink placeholder:text-[color:var(--oz-faint)]"
              />
              <span className="oz-kbd">/</span>
            </label>
          </div>
        )}

        <nav className="flex-1 min-h-0 overflow-y-auto oz-scroll px-[8px] pb-[8px] flex flex-col gap-[2px]" aria-label="Pages">
          {visibles.map((s) => {
            const n = sections.indexOf(s);
            const actif = n === i;
            return (
              <div key={s.path}>
                <Link
                  href={s.sous ? s.sous[0].href : s.path}
                  aria-current={actif ? 'page' : undefined}
                  title={s.label}
                  className={clsx(
                    'flex items-center gap-[10px] h-[36px] rounded-[12px] transition-[background-color,box-shadow] duration-200',
                    replie ? 'justify-center px-0' : 'px-[8px]',
                    actif ? 'oz-soft2 oz-ink font-[500]' : 'oz-hover'
                  )}
                >
                  <Vignette i={n} />
                  {!replie && (
                    <>
                      <span className={clsx('flex-1 min-w-0 truncate text-[12.5px]', actif ? 'oz-ink font-[500]' : 'oz-ink2')}>{s.label}</span>
                      {s.sous && <span className="text-[10.5px] oz-faint tabular-nums">{s.sous.length}</span>}
                    </>
                  )}
                </Link>
                {actif && s.sous && !replie && (
                  <div className="ms-[19px] ps-[14px] border-s oz-line flex flex-col py-[4px]">
                    {s.sous.map((x) => (
                      <Link
                        key={x.cle}
                        href={x.href}
                        aria-current={tab === x.cle ? 'page' : undefined}
                        className={clsx('h-[26px] flex items-center text-[11.5px] rounded-[6px] px-[6px] transition-colors', tab === x.cle ? 'oz-ink font-[500]' : 'oz-muted hover:text-[color:var(--oz-ink)]')}
                      >
                        {x.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {!visibles.length && <div className="px-[10px] py-[8px] text-[12px] oz-muted">No page matches “{recherche}”.</div>}
        </nav>

        <div className={clsx('pt-[8px] pb-[12px] flex flex-col gap-[10px]', replie ? 'px-[10px]' : 'px-[12px]')}>
          {replie ? (
            <button type="button" className="oz-icon-btn mx-auto" onClick={() => setSombre(!sombre)} aria-label={sombre ? 'Light mode' : 'Dark mode'}>
              {sombre ? <IcoSoleil /> : <IcoLune />}
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-[2px] p-[2px] rounded-[9px] oz-soft" role="radiogroup" aria-label="Appearance">
              {[
                { v: false, l: 'Light', i: <IcoSoleil /> },
                { v: true, l: 'Dark', i: <IcoLune /> },
              ].map((x) => (
                <button
                  key={x.l}
                  type="button"
                  role="radio"
                  aria-checked={sombre === x.v}
                  onClick={() => setSombre(x.v)}
                  className={clsx('h-[28px] rounded-[8px] text-[11.5px] flex items-center justify-center gap-[6px] transition-colors', sombre === x.v ? 'oz-seg-on oz-ink' : 'oz-muted')}
                >
                  <span aria-hidden>{x.i}</span>
                  {x.l}
                </button>
              ))}
            </div>
          )}
          {!replie && (
            <div className="flex items-center gap-[8px] text-[10.5px] oz-faint px-[2px]">
              <span className="w-[14px] h-[14px] rounded-full" style={{ background: VIGNETTES[2] }} />
              <span className="flex-1 truncate">Made by Althaeion</span>
              <span className="[&_svg]:w-[15px] [&_svg]:h-[15px] oz-muted">
                <NotificationComponent />
              </span>
            </div>
          )}
        </div>
      </aside>

      {/* contenu */}
      <main className="flex-1 min-w-0 flex flex-col relative" data-testid="oz-main">
        {/* chaque page arrive en fondu leger (court, une fois par navigation, jamais sur les gestes repetes) */}
        <div key={(section?.path || '') + (sous?.cle || '')} className="flex-1 min-w-0 flex flex-col pb-[76px] oz-entre">{children}</div>

        {/* pastille flottante */}
        <div className="fixed bottom-[18px] z-[35] -translate-x-1/2 oz-card oz-shadow-lift rounded-full h-[42px] ps-[6px] pe-[6px] flex items-center gap-[8px]" style={{ left: `calc(50% + ${replie ? 39 : 131}px)` }} data-testid="oz-crumb">
          <button type="button" className="oz-icon-btn !w-[28px] !h-[28px]" onClick={() => aller(-1)} aria-label="Previous page" title="Previous page (Alt+←)">
            <IcoGauche />
          </button>
          <Vignette i={Math.max(0, i)} taille={18} />
          <span className="text-[12px] oz-muted">Social Media</span>
          <span className="text-[12px] oz-faint">/</span>
          <span className="text-[12px] oz-ink font-[600]">{sous ? sous.label : section?.label || 'Page'}</span>
          <span className="oz-kbd">←</span>
          <span className="oz-kbd">→</span>
          <button type="button" className="oz-icon-btn !w-[28px] !h-[28px]" onClick={() => aller(1)} aria-label="Next page" title="Next page (Alt+→)">
            <IcoDroite />
          </button>
        </div>
      </main>
    </div>
  );
};
