'use client';

import useSWR from 'swr';
import { useCallback, useMemo, useState } from 'react';
import { orderBy } from 'lodash';
import clsx from 'clsx';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import SafeImage from '@gitroom/react/helpers/safe.image';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useRouter } from 'next/navigation';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { PlugsContext } from '@gitroom/frontend/components/plugs/plugs.context';
import { Plug } from '@gitroom/frontend/components/plugs/plug';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { Badge, Btn, Empty, MixpostPage, Panel } from '@gitroom/frontend/components/mixpost/mixpost.kit';
export const Plugs = () => {
  const fetch = useFetch();
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [refresh, setRefresh] = useState(false);
  const toaster = useToaster();
  const load = useCallback(async () => {
    return (await (await fetch('/integrations/list')).json()).integrations;
  }, []);
  const load2 = useCallback(async (path: string) => {
    return await (await fetch(path)).json();
  }, []);
  const { data: plugList, isLoading: plugLoading } = useSWR(
    '/integrations/plug/list',
    load2,
    {
      fallbackData: [],
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
      revalidateOnMount: true,
      refreshWhenHidden: false,
      refreshWhenOffline: false,
    }
  );
  const { data, isLoading } = useSWR('analytics-list', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
    fallbackData: [],
  });


  const t = useT();

  const sortedIntegrations = useMemo(() => {
    return orderBy(
      data.filter((integration: any) =>
        plugList?.plugs?.some(
          (f: any) => f.identifier === integration.identifier
        )
      ),
      // data.filter((integration) => !integration.disabled),
      ['type', 'disabled', 'identifier'],
      ['desc', 'asc', 'asc']
    );
  }, [data, plugList]);
  const currentIntegration = useMemo(() => {
    return sortedIntegrations[current];
  }, [current, sortedIntegrations]);
  const currentIntegrationPlug = useMemo(() => {
    const plug = plugList?.plugs?.find(
      (f: any) => f?.identifier === currentIntegration?.identifier
    );
    if (!plug) {
      return null;
    }
    return {
      providerId: currentIntegration.id,
      ...plug,
    };
  }, [currentIntegration, plugList]);

  if (isLoading || plugLoading) {
    return (
      <div className="bg-newBgColorInner p-[20px] flex flex-1 flex-col gap-[15px] transition-all items-center justify-center">
        <LoadingComponent />
      </div>
    );
  }

  // ALTHAEION (20/12) — Plugs reconstruite sur la mise en page Analytics de Mixpost : la colonne « Accounts » a gauche, a droite
  // l en-tete du compte choisi puis ses automatismes. Meme logique qu avant.
  if (!sortedIntegrations.length && !isLoading) {
    return (
      <MixpostPage description="Small automatic actions on your posts, such as reposting or replying once a post reaches a number of likes.">
        <Panel>
          <Empty
            title="No plugs for your accounts yet"
            text="Plugs work with X, LinkedIn Page, Threads and Bluesky. Connect one of them first."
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
        <div className="flex items-center px-[32px] h-[64px] border-b border-black/10 bg-white">
          <h2 className="text-[16px] font-[500] text-black/90 truncate">{currentIntegration?.name}</h2>
        </div>
        <div className="p-[32px] flex-1">
          <PlugsContext.Provider value={currentIntegrationPlug}>
            <Plug />
          </PlugsContext.Provider>
        </div>
      </div>
    </div>
  );
};
