'use client';

// ALTHAEION (18/12) — section « System » (comme le menu System de Mixpost) : Status et Logs.
import React, { FC, useState } from 'react';
import { SystemStatusComponent } from '@gitroom/frontend/components/system/system-status.component';
import { SystemLogsComponent } from '@gitroom/frontend/components/system/system-logs.component';

export const SystemComponent: FC = () => {
  const [page, setPage] = useState<'status' | 'logs'>('status');
  return (
    <div className="flex flex-col gap-[16px] w-full max-w-[1100px] mx-auto">
      <div role="tablist" className="flex gap-[4px] p-[4px] rounded-[12px] bg-newBgLineColor self-start">
        {(['status', 'logs'] as const).map((p) => (
          <button
            key={p}
            role="tab"
            aria-selected={page === p}
            onClick={() => setPage(p)}
            className={`h-[32px] px-[16px] rounded-[9px] text-[13px] font-[600] ${page === p ? 'bg-newBgColorInner shadow-sm' : 'text-textItemBlur'}`}
          >
            {p === 'status' ? 'Status' : 'Logs'}
          </button>
        ))}
      </div>
      {page === 'status' ? <SystemStatusComponent /> : <SystemLogsComponent />}
    </div>
  );
};
