'use client';

import React, { ReactNode, useCallback } from 'react';
import { Inter } from 'next/font/google';

import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { CheckPayment } from '@gitroom/frontend/components/layout/check.payment';
import { ToolTip } from '@gitroom/frontend/components/layout/top.tip';
import { ShowMediaBoxModal } from '@gitroom/frontend/components/media/media.component';
import { ShowLinkedinCompany } from '@gitroom/frontend/components/launches/helpers/linkedin.component';
import { MediaSettingsLayout } from '@gitroom/frontend/components/launches/helpers/media.settings.component';
import { Toaster } from '@gitroom/react/toaster/toaster';
import { ShowPostSelector } from '@gitroom/frontend/components/post-url-selector/post.url.selector';
import { NewSubscription } from '@gitroom/frontend/components/layout/new.subscription';
import { Support } from '@gitroom/frontend/components/layout/support';
import { ContinueProvider } from '@gitroom/frontend/components/layout/continue.provider';
import { ContextWrapper } from '@gitroom/frontend/components/layout/user.context';
import { CopilotKit } from '@copilotkit/react-core';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Impersonate } from '@gitroom/frontend/components/layout/impersonate';
import { AnnouncementBanner } from '@gitroom/frontend/components/layout/announcement.banner';
import { PreConditionComponent } from '@gitroom/frontend/components/layout/pre-condition.component';
import { FirstBillingComponent } from '@gitroom/frontend/components/billing/first.billing.component';
import { TrialTracker } from '@gitroom/frontend/components/layout/gtm.component';
import { OzTheme } from '@gitroom/frontend/components/orbelo/theme';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { OzShell } from '@gitroom/frontend/components/orbelo/shell';

const jakartaSans = Inter({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
});

export const LayoutComponent = ({ children }: { children: ReactNode }) => {
  const fetch = useFetch();

  const { backendUrl, billingEnabled, isGeneral } = useVariables();

  // Feedback icon component attaches Sentry feedback to a top-bar icon when DSN is present
  const searchParams = useSearchParams();
  const load = useCallback(async (path: string) => {
    return await (await fetch(path)).json();
  }, []);
  const { data: user, mutate } = useSWR('/user/self', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    refreshWhenOffline: false,
    refreshWhenHidden: false,
  });

  // ALTHAEION (20/12) : pendant que le profil arrive, la coquille et des blocs doux plutot qu une page blanche
  if (!user)
    return (
      <OzTheme>
        <div className="flex min-h-screen gap-[14px] p-[14px] oz-bg" aria-busy="true">
          <div className="w-[248px] shrink-0 oz-side rounded-[22px] oz-shadow p-[14px] flex flex-col gap-[10px]">
            <div className="oz-skel h-[34px] rounded-[10px]" />
            <div className="oz-skel h-[32px] rounded-[10px]" />
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="oz-skel h-[28px] rounded-[10px]" style={{ opacity: 1 - i * 0.07 }} />
            ))}
          </div>
          <div className="flex-1 min-w-0 flex"><LoadingComponent /></div>
        </div>
      </OzTheme>
    );

  return (
    <ContextWrapper user={user}>
      <CopilotKit
        credentials="include"
        runtimeUrl={backendUrl + '/copilot/chat'}
        showDevConsole={false}
      >
        <MantineWrapper>
          <ToolTip />
          <Toaster />
          <TrialTracker />
          <CheckPayment check={searchParams.get('check') || ''} mutate={mutate}>
            <ShowMediaBoxModal />
            <ShowLinkedinCompany />
            <MediaSettingsLayout />
            <ShowPostSelector />
            <PreConditionComponent />
            <NewSubscription />
            <ContinueProvider />
            <OzTheme>
            <div
              className={clsx(
                'flex flex-col min-h-screen min-w-screen',
                jakartaSans.className
              )}
            >
              <div>{user?.admin ? <Impersonate /> : <div />}</div>
              {user.tier === 'FREE' && isGeneral && billingEnabled ? (
                <FirstBillingComponent />
              ) : (
                <>
                  <AnnouncementBanner />
                  {/* ALTHAEION (20/12) — nouvelle interface (captures du proprietaire) : colonne flottante + contenu sur gris. */}
                  <Support />
                  <OzShell>{children}</OzShell>
                </>
              )}
            </div>
            </OzTheme>
          </CheckPayment>
        </MantineWrapper>
      </CopilotKit>
    </ContextWrapper>
  );
};
