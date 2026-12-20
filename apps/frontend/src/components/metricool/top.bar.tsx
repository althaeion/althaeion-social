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

// toutes les pages restent a un clic : les principales dans la barre, les autres dans « More », Settings et System en icones
const PRINCIPAUX = [
  { label: 'Home', path: '/home', icon: I.home },
  { label: 'Planning', path: '/launches', icon: I.planning },
  { label: 'Analytics', path: '/analytics', icon: I.analytics },
  { label: 'Reporting', path: '/reporting', icon: I.reporting },
  { label: 'Inbox', path: '/inbox', icon: I.inbox },
  { label: 'Agent', path: '/agents', icon: I.agent },
  { label: 'Ads', path: '/ads', icon: I.ads },
  { label: 'Media', path: '/media', icon: I.media },
];
const EN_ICONE = ['/settings', '/system'];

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
  const plus = autres.filter((a: any) => !EN_ICONE.includes(a.path));
  const icones = autres.filter((a: any) => EN_ICONE.includes(a.path));
  const autreActif = plus.some((a: any) => actif(a.path));
  const initiale = String(user?.name || user?.email || 'A').trim().charAt(0).toUpperCase();

  return (
    <header className="shrink-0 relative z-[30]" data-testid="metricool-top-bar" data-oa-skip="">
      <div className="bg-[#141414] h-[64px] flex items-center px-[16px] gap-[4px] rounded-t-[18px]">
        <nav className="flex items-center gap-[2px] min-w-0" aria-label="Main">
          {PRINCIPAUX.map((p) => (
            <Link
              key={p.path}
              href={p.path}
              title={p.label}
              aria-current={actif(p.path) ? 'page' : undefined}
              className={clsx(
                'flex items-center gap-[8px] h-[40px] my-[12px] px-[12px] rounded-[10px] text-[14.5px] whitespace-nowrap transition-colors',
                actif(p.path) ? 'text-white font-[600] bg-white/10' : 'text-white/70 hover:text-white hover:bg-white/5'
              )}
            >
              {p.icon(19)}
              <span className="hidden min-[1180px]:inline">{p.label}</span>
            </Link>
          ))}
        </nav>
        {!!plus.length && (
          <Dropdown
            width={230}
            trigger={(open) => (
              <button
                type="button"
                aria-label="More pages"
                className={clsx(
                  'flex items-center gap-[6px] h-[40px] px-[12px] rounded-[10px] text-[14.5px] whitespace-nowrap transition-colors',
                  open || autreActif ? 'text-white bg-white/10 font-[600]' : 'text-white/70 hover:text-white hover:bg-white/5'
                )}
              >
                More
                <span className={clsx('transition-transform', open && 'rotate-180')}>{I.down(16)}</span>
              </button>
            )}
          >
            {(close) =>
              plus.map((a: any) => (
                <Link
                  key={a.path}
                  href={a.path}
                  onClick={close}
                  className={clsx(
                    'flex items-center gap-[10px] px-[14px] py-[9px] text-[14px] [&_svg]:w-[18px] [&_svg]:h-[18px]',
                    actif(a.path) ? 'bg-[#f1f1f2] text-[#141414] font-[600]' : 'text-[#2f2b31] hover:bg-[#f5f3f5]'
                  )}
                >
                  <span className="flex text-[#6b6670] w-[18px] h-[18px] items-center justify-center overflow-hidden">{a.icon}</span>
                  {a.name}
                </Link>
              ))
            }
          </Dropdown>
        )}
        <div className="flex-1" />
        {icones.map((a: any) => (
          <Link
            key={a.path}
            href={a.path}
            title={a.name}
            aria-label={a.name}
            aria-current={actif(a.path) ? 'page' : undefined}
            className={clsx(
              'w-[38px] h-[38px] rounded-[10px] flex items-center justify-center [&_svg]:w-[19px] [&_svg]:h-[19px] transition-colors',
              actif(a.path) ? 'text-white bg-white/10' : 'text-white/70 hover:text-white hover:bg-white/5'
            )}
          >
            {a.icon}
          </Link>
        ))}
        <div className="flex items-center gap-[12px] ms-[6px] text-white/80 [&_svg]:text-current">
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
                <span className="w-[36px] h-[36px] rounded-full bg-[#f7a1c4] text-[#141414] font-[700] flex items-center justify-center text-[15px]">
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
                      actif(a.path) ? 'bg-[#f1f1f2] text-[#141414] font-[600]' : 'text-[#2f2b31] hover:bg-[#f5f3f5]'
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
