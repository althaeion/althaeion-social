'use client';

// ALTHAEION (18/12) — page « Logs », portee de Mixpost (resources/js/Pages/System/Logs.vue, AGPL-3.0-or-later) :
// la liste des journaux a gauche, le journal choisi a droite (lecture seule, police a chasse fixe), « Download » et
// « Clean up » (avec confirmation). En plus de Mixpost : recherche dans le journal, suivre la fin, rafraichir.
import React, { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';

interface LogFile {
  name: string;
  size: number;
  sizeLabel: string;
  updatedAt: string;
  truncated: boolean;
  warning: string;
  contents: string;
}

export const SystemLogsComponent: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [actif, setActif] = useState<string | null>(null);
  const [filtre, setFiltre] = useState('');
  const zone = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    const res = await fetch('/system/logs');
    if (!res.ok) {
      throw new Error(res.status === 403 ? 'Only workspace admins can read the logs.' : `The logs could not be loaded (${res.status}).`);
    }
    return (await res.json()) as { directory: string; logs: LogFile[] };
  }, []);
  const { data, error, isLoading, mutate, isValidating } = useSWR('system-logs', load, { revalidateOnFocus: false });

  useEffect(() => {
    if (data?.logs?.length && !data.logs.find((l) => l.name === actif)) setActif(data.logs[0].name);
  }, [data]);

  const journal = useMemo(() => data?.logs.find((l) => l.name === actif), [data, actif]);
  const texte = useMemo(() => {
    if (!journal) return '';
    if (!filtre.trim()) return journal.contents;
    const f = filtre.toLowerCase();
    return journal.contents.split('\n').filter((l) => l.toLowerCase().includes(f)).join('\n');
  }, [journal, filtre]);

  // Toujours montrer la FIN (les lignes les plus recentes) quand on change de journal ou qu on rafraichit.
  useEffect(() => {
    if (zone.current) zone.current.scrollTop = zone.current.scrollHeight;
  }, [texte]);

  const telecharger = useCallback(async () => {
    if (!journal) return;
    const res = await fetch(`/system/logs/${encodeURIComponent(journal.name)}/download`);
    if (!res.ok) {
      toaster.show('The log could not be downloaded', 'warning');
      return;
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = journal.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }, [journal]);

  const vider = useCallback(async () => {
    if (!journal) return;
    if (!(await deleteDialog(`Clean up ${journal.name}? Its content will be erased.`, 'Clean up'))) return;
    const res = await fetch(`/system/logs/${encodeURIComponent(journal.name)}`, { method: 'DELETE' });
    if (!res.ok) {
      toaster.show('The log could not be cleaned up', 'warning');
      return;
    }
    toaster.show('Log file cleaned up', 'success');
    mutate();
  }, [journal]);

  if (isLoading) return <div className="p-[30px] flex justify-center"><LoadingComponent /></div>;
  if (error) return <div className="p-[20px] text-[14px] text-[#d64545]">{String(error.message || error)}</div>;

  return (
    <div className="flex gap-[16px] mobile:flex-col min-h-[60vh]">
      <div className="flex flex-col gap-[4px] w-[220px] mobile:w-full">
        <div className="text-[13px] font-[500] text-black/60 px-[12px] pb-[4px]">Logs</div>
        {data!.logs.map((l) => (
          <button
            key={l.name}
            onClick={() => setActif(l.name)}
            title={l.name}
            className={`flex items-center justify-between gap-[8px] text-start h-[40px] px-[12px] rounded-[6px] text-[14px] ${
              actif === l.name ? 'bg-black/[0.05] text-black/90 font-[500]' : 'text-black/70 hover:bg-black/[0.03]'
            }`}
          >
            <span className="truncate">{l.name}</span>
            <span className="text-[11px] tabular-nums text-textItemBlur shrink-0">{l.sizeLabel}</span>
          </button>
        ))}
        {!data!.logs.length && <p className="px-[12px] text-[13px] text-textItemBlur">The list is empty.</p>}
      </div>

      <div className="flex-1 min-w-0 flex flex-col bg-white rounded-[8px] border border-black/10 overflow-hidden">
        <div className="flex items-center gap-[8px] px-[24px] h-[64px] border-b border-black/10">
          <span className="min-w-0 truncate font-[600] flex-1">{journal?.name || 'No log'}</span>
          {!!journal && (
            <>
              <input
                value={filtre}
                onChange={(e) => setFiltre(e.target.value)}
                placeholder="Filter lines"
                className="h-[32px] w-[180px] mobile:w-[120px] rounded-[6px] border border-black/15 bg-white px-[10px] text-[13px] outline-none focus:border-black/60"
              />
              <button onClick={() => mutate()} disabled={isValidating} className="h-[32px] px-[12px] rounded-[6px] bg-white border border-black/15 text-[13px] font-[500] hover:bg-black/[0.03] disabled:opacity-40">
                {isValidating ? 'Loading…' : 'Refresh'}
              </button>
              <button onClick={telecharger} className="h-[32px] px-[12px] rounded-[6px] bg-[#111111] text-white text-[13px] font-[500] hover:bg-black">
                Download
              </button>
              <button onClick={vider} className="h-[32px] px-[12px] rounded-[6px] bg-white text-red-700 border border-red-200 text-[13px] font-[500] hover:bg-red-50">
                Clean up
              </button>
            </>
          )}
        </div>
        {journal ? (
          <div className="flex-1 flex flex-col p-[14px] gap-[10px]">
            {!!journal.warning && (
              <div className="rounded-[10px] px-[12px] py-[8px] text-[13px] bg-[#d98a00]/15 text-[#b87500]">{journal.warning}</div>
            )}
            <textarea
              ref={zone}
              readOnly
              value={texte || (filtre ? 'No line matches this filter.' : 'This log is empty.')}
              className="flex-1 min-h-[55vh] w-full resize-none rounded-[6px] bg-black/[0.03] border border-black/10 p-[12px] font-mono text-[12px] leading-[18px] text-black/80 outline-none"
            />
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[14px] text-textItemBlur p-[30px]">There are no logs.</div>
        )}
      </div>
    </div>
  );
};
