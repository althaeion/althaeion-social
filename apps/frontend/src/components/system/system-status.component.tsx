'use client';

// ALTHAEION (18/12) — page « System status », portee de Mixpost (resources/js/Pages/System/Status.vue, AGPL-3.0-or-later) :
// trois onglets (Health, Versions, Server & drivers), un badge colore par ligne, et « Copy report » qui copie
// le meme rapport texte que Mixpost pour un ticket d aide.
import React, { FC, useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';

type Variant = 'success' | 'warning' | 'error';
interface HealthRow { key: string; label: string; variant: Variant; message: string; hint?: string }
interface KV { label: string; value: string }
interface StatusResponse { checkedAt: string; health: HealthRow[]; versions: KV[]; drivers: KV[] }

const TABS = [
  { key: 'health', label: 'Health' },
  { key: 'versions', label: 'Versions' },
  { key: 'drivers', label: 'Server & drivers' },
] as const;

const PASTILLE: Record<Variant, string> = {
  // 20/12 : couleurs foncees pour un contraste d au moins 4,5:1 sur leur fond (audit : le vert etait a 2,95).
  success: 'bg-[#1f9d55]/15 text-[#15693a]',
  warning: 'bg-[#d98a00]/15 text-[#8a5300]',
  error: 'bg-[#d64545]/15 text-[#b42318]',
};

const Badge: FC<{ variant: Variant; children: React.ReactNode }> = ({ variant, children }) => (
  <span className={`inline-flex items-center gap-[6px] rounded-full px-[10px] h-[24px] text-[12px] font-[600] whitespace-nowrap ${PASTILLE[variant]}`}>
    <span className="w-[6px] h-[6px] rounded-full bg-current" />
    {children}
  </span>
);

export const SystemStatusComponent: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('health');

  const load = useCallback(async () => {
    const res = await fetch('/system/status');
    if (!res.ok) {
      throw new Error(res.status === 403 ? 'Only workspace admins can see the system status.' : `The status could not be loaded (${res.status}).`);
    }
    return (await res.json()) as StatusResponse;
  }, []);

  const { data, error, isLoading, mutate, isValidating } = useSWR('system-status', load, { revalidateOnFocus: false });

  const rapport = useMemo(() => {
    if (!data) return '';
    let s = '## Describe your issue\n\n---\n## Health\n\n';
    for (const h of data.health) s += `**${h.label}**: ${h.message}\n`;
    s += '\n## Versions\n\n';
    for (const v of data.versions) s += `**${v.label}**: ${v.value}\n`;
    s += '\n## Server & drivers\n\n';
    for (const d of data.drivers) s += `**${d.label}**: ${d.value}\n`;
    return s;
  }, [data]);

  const copier = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(rapport);
      toaster.show('System status copied to clipboard', 'success');
    } catch {
      toaster.show('The report could not be copied to the clipboard', 'warning');
    }
  }, [rapport]);

  const resume = useMemo(() => {
    const h = data?.health || [];
    return {
      error: h.filter((x) => x.variant === 'error').length,
      warning: h.filter((x) => x.variant === 'warning').length,
    };
  }, [data]);

  return (
    <div className="flex flex-col gap-[24px] w-full">
      <div className="flex items-center gap-[12px]">
        <div className="flex flex-col flex-1">
          <h2 className="text-[18px] font-[500] text-black/90">Status</h2>
          <div className="text-[14px] text-black/60">
            {data
              ? resume.error
                ? `${resume.error} problem(s) need attention`
                : resume.warning
                ? `Everything works, ${resume.warning} warning(s)`
                : 'Everything works'
              : 'Checking the services…'}
            {data && ` · checked ${new Date(data.checkedAt).toLocaleTimeString()}`}
          </div>
        </div>
        <button
          type="button"
          onClick={() => mutate()}
          disabled={isValidating}
          className="h-[40px] px-[16px] rounded-[6px] bg-white border border-black/15 text-[14px] font-[500] text-black/90 hover:bg-black/[0.03] disabled:opacity-40"
        >
          {isValidating ? 'Checking…' : 'Check again'}
        </button>
        <button
          type="button"
          onClick={copier}
          disabled={!data}
          className="h-[40px] px-[16px] rounded-[6px] bg-[#111111] text-white text-[14px] font-[500] hover:bg-black disabled:opacity-40"
        >
          Copy report
        </button>
      </div>

      <div className="flex gap-[16px] mobile:flex-col">
        <div role="tablist" className="flex flex-col gap-[2px] w-[220px] mobile:w-full mobile:flex-row">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`text-start h-[40px] px-[12px] rounded-[6px] text-[15px] ${
                tab === t.key ? 'bg-black/[0.05] text-black/90 font-[500]' : 'text-black/70 hover:bg-black/[0.03]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-w-0 bg-white rounded-[8px] border border-black/10 overflow-hidden">
          {isLoading ? (
            <div className="p-[30px] flex justify-center"><LoadingComponent /></div>
          ) : error ? (
            <div className="p-[20px] text-[14px] text-[#d64545]">{String(error.message || error)}</div>
          ) : tab === 'health' ? (
            <table className="w-full text-[14px]">
              <tbody>
                {data!.health.map((h) => (
                  <tr key={h.key} className="border-b border-black/[0.06] last:border-b-0 hover:bg-black/[0.015]">
                    <td className="px-[24px] py-[12px] w-[230px] align-top"><Badge variant={h.variant}>{h.label}</Badge></td>
                    <td className="px-[24px] py-[12px]">
                      <div>{h.message}</div>
                      {!!h.hint && <div className="text-[13px] text-black/60 mt-[2px] break-words">{h.hint}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-[14px]">
              <tbody>
                {(tab === 'versions' ? data!.versions : data!.drivers).map((v) => (
                  <tr key={v.label} className="border-b border-black/[0.06] last:border-b-0 hover:bg-black/[0.015]">
                    <td className="px-[24px] py-[12px] w-[230px] font-[600]">{v.label}</td>
                    <td className="px-[24px] py-[12px] break-all tabular-nums">{v.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
