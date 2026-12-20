'use client';

// ALTHAEION (18/12) — section « System » (comme le menu System de Mixpost) : Status et Logs.
// 20/12 : page reconstruite avec les briques de Mixpost (bandeau, choix Status / Logs a droite).
import React, { FC, useState } from 'react';
import { SystemStatusComponent } from '@gitroom/frontend/components/system/system-status.component';
import { SystemLogsComponent } from '@gitroom/frontend/components/system/system-logs.component';
import { Btn, MixpostPage } from '@gitroom/frontend/components/mixpost/mixpost.kit';

export const SystemComponent: FC = () => {
  const [page, setPage] = useState<'status' | 'logs'>('status');
  return (
    <MixpostPage
      description="The health of every part of Social Media and its logs, for the workspace admin."
      actions={
        <div role="tablist" className="flex gap-[4px] p-[3px] rounded-[8px] border border-black/10 bg-black/[0.02]">
          {(['status', 'logs'] as const).map((p) => (
            <Btn key={p} small role="tab" aria-selected={page === p} variant={page === p ? 'secondary' : 'quiet'} onClick={() => setPage(p)}>
              {p === 'status' ? 'Status' : 'Logs'}
            </Btn>
          ))}
        </div>
      }
      large
    >
      {page === 'status' ? <SystemStatusComponent /> : <SystemLogsComponent />}
    </MixpostPage>
  );
};
