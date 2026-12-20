'use client';

// ALTHAEION (20/12) — barre du haut des captures : bandeau aubergine aux coins arrondis, liens icone + libelle,
// le lien actif en blanc plein, la bande degradee dessous ; a droite les notifications et l avatar, dont le menu
// donne toutes les autres pages (rien n est perdu par rapport a l ancienne barre laterale).
import React, { FC, useEffect } from 'react';
import useCookie from 'react-use-cookie';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useMenuItem } from '@gitroom/frontend/components/layout/top.menu';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import NotificationComponent from '@gitroom/frontend/components/notifications/notification.component';
import { OrganizationSelector } from '@gitroom/frontend/components/layout/organization.selector';
import { Dropdown, I } from '@gitroom/frontend/components/metricool/metricool.ui';

const PRINCIPAUX = [
  { label: 'Analytics', path: '/analytics', icon: I.analytics },
  { label: 'Reporting', path: '/reporting', icon: I.reporting },
  { label: 'Planning', path: '/launches', icon: I.planning },
  { label: 'Inbox', path: '/inbox', icon: I.inbox },
  { label: 'Agent', path: '/agents', icon: I.agent },
  { label: 'Ads', path: '/ads', icon: I.ads },
];

export const MetricoolTopBar: FC = () => {
  const pathname = usePathname() || '';
  const user = useUser();
  const { billingEnabled } = useVariables();
  const { firstMenu, secondMenu } = useMenuItem();
  // le design des captures est clair : on pose le theme clair (avant, le bouton jour/nuit de l en-tete le faisait)
  const [mode, setMode] = useCookie('mode', 'light');
  useEffect(() => {
    if (mode !== 'light') setMode('light');
    document.body.classList.remove('dark');
    document.body.classList.add('light');
  }, [mode]);

  const actif = (path: string) => pathname === path || pathname.startsWith(path + '/');
  const pris = new Set(PRINCIPAUX.map((p) => p.path));
  const autres = [...firstMenu, ...secondMenu].filter((f: any) => {
    if (pris.has(f.path) || f.path === '#' || /^https?:/.test(f.path)) return false;
    if (f.hide) return false;
    if (f.requireBilling && !billingEnabled) return false;
    if (f.name === 'Billing' && user?.isLifetime) return false;
    if (f.role) return f.role.includes(user?.role!);
    return true;
  });
  const autreActif = autres.some((a: any) => actif(a.path));
  const initiale = String(user?.name || user?.email || 'A').trim().charAt(0).toUpperCase();

  return (
    <header className="shrink-0 rounded-t-[18px] overflow-hidden" data-testid="metricool-top-bar" data-oa-skip="">
      <div className="bg-[#2b1b26] h-[64px] flex items-center px-[20px] gap-[6px]">
        <Link href="/home" className="text-white font-[700] text-[16px] tracking-[-0.01em] me-[18px] whitespace-nowrap">
          Social Media
        </Link>
        <nav className="flex items-center gap-[2px] flex-1 min-w-0 overflow-x-auto" aria-label="Main">
          {PRINCIPAUX.map((p) => (
            <Link
              key={p.path}
              href={p.path}
              aria-current={actif(p.path) ? 'page' : undefined}
              className={clsx(
                'flex items-center gap-[9px] h-[40px] px-[14px] rounded-[10px] text-[15px] whitespace-nowrap transition-colors',
                actif(p.path) ? 'text-white font-[600]' : 'text-white/70 hover:text-white'
              )}
            >
              {p.icon(19)}
              {p.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-[14px] text-white/80 [&_svg]:text-current">
          <div className="[&_select]:bg-transparent [&_select]:text-white">
            <OrganizationSelector />
          </div>
          <div className="hover:text-white">
            <NotificationComponent />
          </div>
          <Dropdown
            align="end"
            width={250}
            trigger={(open) => (
              <button
                type="button"
                aria-label="Account and more pages"
                className={clsx('flex items-center gap-[8px] rounded-full ps-[2px] pe-[6px] py-[2px]', (open || autreActif) && 'bg-white/10')}
              >
                <span className="w-[36px] h-[36px] rounded-full bg-[#f7a1c4] text-[#2b1b26] font-[700] flex items-center justify-center text-[15px]">
                  {initiale}
                </span>
                <span className={clsx('transition-transform text-white', open && 'rotate-180')}>{I.down(18)}</span>
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="px-[14px] pt-[6px] pb-[10px] border-b border-[#eee] mb-[6px]">
                  <div className="text-[14px] font-[600] text-[#1d1d1f] truncate">{user?.name || 'Your account'}</div>
                  {user?.email && <div className="text-[12.5px] text-[#6b6670] truncate">{user.email}</div>}
                </div>
                {autres.map((a: any) => (
                  <Link
                    key={a.path}
                    href={a.path}
                    onClick={close}
                    className={clsx(
                      'flex items-center gap-[10px] px-[14px] py-[9px] text-[14px] [&_svg]:w-[18px] [&_svg]:h-[18px]',
                      actif(a.path) ? 'bg-[#f4eef2] text-[#2b1b26] font-[600]' : 'text-[#2f2b31] hover:bg-[#f5f3f5]'
                    )}
                  >
                    <span className="flex text-[#6b6670] w-[18px] h-[18px] items-center justify-center overflow-hidden">{a.icon}</span>
                    {a.name}
                  </Link>
                ))}
              </>
            )}
          </Dropdown>
        </div>
      </div>
      <div className="h-[4px] bg-[linear-gradient(90deg,#9fc3e6_0%,#b7e34a_45%,#f2d86d_75%,#f7a1c4_100%)]" />
    </header>
  );
};
