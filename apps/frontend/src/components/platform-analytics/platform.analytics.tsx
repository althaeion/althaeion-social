'use client';

import useSWR from 'swr';
import { useCallback, useMemo, useState } from 'react';
import { capitalize, orderBy } from 'lodash';
import clsx from 'clsx';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import SafeImage from '@gitroom/react/helpers/safe.image';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { RenderAnalytics } from '@gitroom/frontend/components/platform-analytics/render.analytics';
import { useRouter } from 'next/navigation';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { Badge, Btn, Empty, MixpostPage, Panel, Select as MixSelect } from '@gitroom/frontend/components/mixpost/mixpost.kit';
const allowedIntegrations = [
  'facebook',
  'instagram',
  'instagram-standalone',
  'linkedin-page',
  'tiktok',
  'youtube',
  'gmb',
  'pinterest',
  'threads',
  'x',
];
export const PlatformAnalytics = () => {
  const fetch = useFetch();
  const t = useT();
  const router = useRouter();
  const { disableXAnalytics } = useVariables();

  const [current, setCurrent] = useState(0);
  const [key, setKey] = useState(7);
  const [refresh, setRefresh] = useState(false);
  const toaster = useToaster();
  const load = useCallback(async () => {
    const int = (
      await (await fetch('/integrations/list')).json()
    ).integrations.filter((f: any) => {
      if (f.identifier === 'x' && disableXAnalytics) {
        return false;
      }
      return true;
    });
    return int.filter((f: any) => allowedIntegrations.includes(f.identifier));
  }, []);
  const { data, isLoading } = useSWR('analytics-list', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
    fallbackData: [],
  });
  const sortedIntegrations = useMemo(() => {
    return orderBy(
      data,
      ['type', 'disabled', 'identifier'],
      ['desc', 'asc', 'asc']
    );
  }, [data]);
  const currentIntegration = useMemo(() => {
    return sortedIntegrations[current];
  }, [current, sortedIntegrations]);
  const options = useMemo(() => {
    if (!currentIntegration) {
      return [];
    }
    const arr = [];
    if (
      [
        'facebook',
        'instagram',
        'instagram-standalone',
        'linkedin-page',
        'pinterest',
        'youtube',
        'threads',
        'gmb',
        'x',
        'tiktok',
      ].indexOf(currentIntegration.identifier) !== -1
    ) {
      arr.push({
        key: 7,
        value: t('7_days', '7 Days'),
      });
    }
    if (
      [
        'facebook',
        'instagram',
        'instagram-standalone',
        'linkedin-page',
        'pinterest',
        'youtube',
        'threads',
        'gmb',
        'x',
        'tiktok',
      ].indexOf(currentIntegration.identifier) !== -1
    ) {
      arr.push({
        key: 30,
        value: t('30_days', '30 Days'),
      });
    }
    if (
      ['facebook', 'linkedin-page', 'pinterest', 'youtube', 'x', 'gmb'].indexOf(
        currentIntegration.identifier
      ) !== -1
    ) {
      arr.push({
        key: 90,
        value: t('90_days', '90 Days'),
      });
    }
    return arr;
  }, [currentIntegration]);
  const keys = useMemo(() => {
    if (!currentIntegration) {
      return 7;
    }
    if (options.find((p) => p.key === key)) {
      return key;
    }
    return options[0]?.key;
  }, [key, currentIntegration]);

  if (isLoading) {
    return (
      <div className="bg-newBgColorInner p-[20px] flex flex-1 flex-col gap-[15px] transition-all items-center justify-center">
        <LoadingComponent />
      </div>
    );
  }

  // ALTHAEION (20/12) — Analytics reconstruite comme la page Analytics de Mixpost : une colonne « Accounts » (avatar + reseau +
  // nom) a gauche, et a droite l en-tete du compte choisi avec la periode, puis ses graphiques. Meme logique qu avant.
  if (!sortedIntegrations.length && !isLoading) {
    return (
      <MixpostPage description="Followers, reach and engagement of each connected account.">
        <Panel>
          <Empty
            title="Can't show analytics yet"
            text={`Connect an account first. Supported: ${allowedIntegrations.map((p) => capitalize(p)).join(', ')}.`}
            action={<Btn onClick={() => router.push('/launches')}>Go to the calendar to add accounts</Btn>}
          />
        </Panel>
      </MixpostPage>
    );
  }

  return (
    <div className="flex-1 min-w-0 flex bg-newBgColorInner">
      <aside aria-label="Accounts" className="w-[288px] flex-none border-e border-black/10 bg-white overflow-y-auto">
        <div className="px-[24px] pt-[24px] pb-[8px] text-[13px] font-[500] text-black/60">Accounts</div>
        <ul className="flex flex-col gap-[2px] px-[12px] pb-[24px]">
          {sortedIntegrations.map((integration, index) => {
            const actif = currentIntegration?.id === integration.id;
            return (
              <li key={integration.id}>
                <button
                  type="button"
                  aria-current={actif ? 'page' : undefined}
                  onClick={() => {
                    if (integration.refreshNeeded) {
                      toaster.show('Please refresh the integration from the calendar', 'warning');
                      return;
                    }
                    setRefresh(true);
                    setTimeout(() => setRefresh(false), 10);
                    setCurrent(index);
                  }}
                  className={clsx(
                    'w-full flex items-center gap-[12px] px-[12px] py-[10px] rounded-[6px] text-start transition-colors',
                    actif ? 'bg-black/[0.05]' : 'hover:bg-black/[0.03]',
                    integration.disabled && 'opacity-50'
                  )}
                >
                  <span className="relative flex-none">
                    <ImageWithFallback
                      fallbackSrc={`/icons/platforms/${integration.identifier}.png`}
                      src={integration.picture}
                      className="rounded-full"
                      alt=""
                      width={36}
                      height={36}
                    />
                    <SafeImage
                      src={`/icons/platforms/${integration.identifier}.png`}
                      className="rounded-full absolute -bottom-[2px] -end-[2px] border-2 border-white"
                      alt={integration.identifier}
                      width={18}
                      height={18}
                    />
                  </span>
                  <span className="flex-1 min-w-0 truncate text-[15px] text-black/90">{integration.name}</span>
                  {(integration.inBetweenSteps || integration.refreshNeeded) && <Badge tone="bad">Reconnect</Badge>}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between gap-[16px] px-[32px] h-[64px] border-b border-black/10 bg-white">
          <h2 className="text-[16px] font-[500] text-black/90 truncate">{currentIntegration?.name || 'Overview'}</h2>
          {!!options.length && (
            <MixSelect aria-label="Period" className="w-[180px]" value={String(keys)} onChange={(e) => setKey(+e.target.value)}>
              {options.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.value}
                </option>
              ))}
            </MixSelect>
          )}
        </div>
        <div className="p-[32px] flex-1">
          {!options.length ? (
            <Panel>
              <Empty title="No analytics for this account" text="This network does not share its statistics." />
            </Panel>
          ) : (
            !!keys && !!currentIntegration && !refresh && <RenderAnalytics integration={currentIntegration} date={keys} />
          )}
        </div>
      </div>
    </div>
  );
};
