'use client';

// ALTHAEION (20/12) — page Agent refaite (demande du proprietaire : « elle ne change jamais avec son vieux chat ») dans le
// style des nouvelles pages : colonne des comptes a gauche (le compte choisi en pilule noire), la conversation au centre
// (accueil + suggestions, bulles, champ arrondi a bouton rond), l historique a droite avec « New chat ». Le moteur ne
// change pas : CopilotKit, /copilot/agent, /copilot/list, les memes actions (manualPosting) et le meme envoi des comptes.
import React, { createContext, FC, useCallback, useMemo, useState, ReactNode } from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import { orderBy } from 'lodash';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useWaitForClass } from '@gitroom/helpers/utils/use.wait.for.class';
import { MultiMediaComponent } from '@gitroom/frontend/components/media/media.component';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { I, NetworkIcon } from '@gitroom/frontend/components/metricool/metricool.ui';

export const MediaPortal: FC<{
  media: { path: string; id: string }[];
  value: string;
  setMedia: (event: {
    target: {
      name: string;
      value?: {
        id: string;
        path: string;
        alt?: string;
        thumbnail?: string;
        thumbnailTimestamp?: number;
      }[];
    };
  }) => void;
}> = ({ media, setMedia, value }) => {
  const waitForClass = useWaitForClass('copilotKitMessages');
  const t = useT();
  if (!waitForClass) return null;
  return (
    <div className="agent-pieces whitespace-nowrap editor rm-bg">
      <MultiMediaComponent
        allData={[{ content: value }]}
        text={value}
        label={t('attachments', 'Attachments')}
        description=""
        value={media}
        dummy={false}
        name="image"
        onChange={setMedia}
        onOpen={() => {}}
        onClose={() => {}}
      />
    </div>
  );
};

export const AgentList: FC<{ onChange: (arr: any[]) => void }> = ({ onChange }) => {
  const fetch = useFetch();
  const [selected, setSelected] = useState<any[]>([]);
  const load = useCallback(async () => (await (await fetch('/integrations/list')).json()).integrations, []);
  const { data } = useSWR('integrations', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
    fallbackData: [],
  });
  const comptes = useMemo(() => orderBy(data || [], ['type', 'disabled', 'identifier'], ['desc', 'asc', 'asc']), [data]);
  const basculer = (c: any) => {
    const n = selected.some((p) => p.id === c.id) ? selected.filter((p) => p.id !== c.id) : [...selected, c];
    setSelected(n);
    onChange(n);
  };

  return (
    <aside className="w-[260px] shrink-0 border-e border-[#efedf0] px-[16px] py-[22px] flex flex-col gap-[6px] overflow-y-auto" aria-label="Channels">
      <div className="px-[6px] pb-[8px]">
        <div className="text-[16px] font-[600] text-[#1d1d1f]">Channels</div>
        <div className="text-[12.5px] text-[#6b6670] mt-[2px] leading-[1.45]">The agent writes and schedules for the accounts you pick.</div>
      </div>
      {!comptes.length && (
        <div className="px-[6px] text-[13px] text-[#5f5b62] leading-[1.5]">
          No channel connected yet.{' '}
          <Link href="/launches" className="underline text-[#141414]">
            Connect one in Planning
          </Link>
          .
        </div>
      )}
      {comptes.map((c: any) => {
        const on = selected.some((p) => p.id === c.id);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => basculer(c)}
            aria-pressed={on}
            className={clsx(
              'h-[50px] rounded-[10px] px-[12px] flex items-center gap-[12px] text-start text-[14.5px] transition-colors',
              on ? 'bg-[#141414] text-white' : 'text-[#1d1d1f] hover:bg-[#f4f4f5]',
              c.disabled && 'opacity-50'
            )}
          >
            <NetworkIcon identifier={c.identifier} size={26} className="rounded-full" />
            <span className="flex-1 min-w-0">
              <span className="block truncate font-[500]">{c.name}</span>
              {(c.inBetweenSteps || c.refreshNeeded) && <span className={clsx('block text-[11.5px]', on ? 'text-[#ffb4b4]' : 'text-[#c62828]')}>Reconnect needed</span>}
            </span>
            <span className={clsx('w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center', on ? 'bg-white border-white text-[#141414]' : 'border-[#cfcbd0]')}>
              {on && I.check(13)}
            </span>
          </button>
        );
      })}
    </aside>
  );
};

export const PropertiesContext = createContext({ properties: [] as any[] });

export const Agent: FC<{ children: ReactNode }> = ({ children }) => {
  const [properties, setProperties] = useState<any[]>([]);
  return (
    <PropertiesContext.Provider value={{ properties }}>
      <div className="flex-1 flex min-w-0 agent-neuf" data-testid="agent-page" data-oa-skip="">
        <style>{STYLE_CHAT}</style>
        <AgentList onChange={setProperties} />
        <div className="flex-1 min-w-0 flex">{children}</div>
        <Threads />
      </div>
    </PropertiesContext.Provider>
  );
};

const Threads: FC = () => {
  const fetch = useFetch();
  const { id } = useParams<{ id: string }>();
  const { data } = useSWR('threads', async () => (await fetch('/copilot/list')).json());
  const liste = data?.threads || [];
  return (
    <aside className="w-[260px] shrink-0 border-s border-[#efedf0] px-[16px] py-[22px] flex flex-col gap-[14px] overflow-y-auto" aria-label="Conversations">
      <Link
        href="/agents"
        className="h-[40px] rounded-[8px] bg-[#141414] text-white text-[14.5px] font-[500] flex items-center justify-center gap-[8px] hover:bg-[#2e2e2e]"
      >
        {I.plus(16)} New chat
      </Link>
      <div className="px-[6px] text-[11px] uppercase tracking-[0.07em] text-[#6b6670]">Conversations</div>
      {!liste.length && <div className="px-[6px] text-[13px] text-[#6b6670]">Your conversations with the agent appear here.</div>}
      <div className="flex flex-col gap-[2px]">
        {liste.map((p: any) => (
          <Link
            key={p.id}
            href={`/agents/${p.id}`}
            aria-current={p.id === id ? 'page' : undefined}
            className={clsx(
              'px-[10px] py-[9px] rounded-[8px] text-[13.5px] truncate transition-colors',
              p.id === id ? 'bg-[#f1f1f2] text-[#141414] font-[600]' : 'text-[#3a363c] hover:bg-[#f6f6f7]'
            )}
          >
            {p.title || 'Untitled chat'}
          </Link>
        ))}
      </div>
    </aside>
  );
};

// La conversation CopilotKit, mise au dessin des nouvelles pages (prioritaire sur l habillage de l ancien chat).
const STYLE_CHAT = `
.agent-neuf .copilotKitChat,.agent-neuf .copilotKitMessages,.agent-neuf .copilotKitMessagesContainer{background:#fff!important}
.agent-neuf .copilotKitMessages{padding:28px max(24px,calc((100% - 760px)/2)) 12px!important;gap:18px!important;display:flex!important;flex-direction:column!important}
.agent-neuf .copilotKitMessage.copilotKitAssistantMessage{background:transparent!important;color:#1d1d1f!important;padding:0!important;max-width:100%!important;font-size:15px!important;line-height:1.65!important;box-shadow:none!important;border:0!important}
.agent-neuf .copilotKitAssistantMessage *{color:#1d1d1f!important}
.agent-neuf .copilotKitAssistantMessage a{text-decoration:underline!important}
.agent-neuf .copilotKitAssistantMessage pre,.agent-neuf .copilotKitAssistantMessage code{background:#f4f4f5!important;border-radius:8px!important}
.agent-neuf .copilotKitMessage.copilotKitUserMessage{background:#141414!important;color:#fff!important;border-radius:18px 18px 5px 18px!important;padding:11px 16px!important;margin-left:auto!important;max-width:72%!important;min-width:0!important;font-size:15px!important;line-height:1.55!important;box-shadow:none!important;border:0!important}
.agent-neuf .copilotKitUserMessage *{color:#fff!important}
.agent-neuf .copilotKitInputContainer{background:#fff!important;padding:8px max(24px,calc((100% - 760px)/2)) 22px!important;border:0!important}
.agent-neuf .copilotKitInput{background:#fff!important;border:1px solid #d9d6da!important;border-radius:18px!important;padding:14px 12px 10px 18px!important;box-shadow:0 6px 24px rgba(20,20,20,.07)!important;min-height:0!important}
.agent-neuf .copilotKitInput:focus-within{border-color:#141414!important}
.agent-neuf .copilotKitInput textarea{background:transparent!important;color:#1d1d1f!important;font-size:15px!important;line-height:1.5!important}
.agent-neuf .copilotKitInput textarea::placeholder{color:#77727a!important}
.agent-neuf .copilotKitInputControls{gap:8px!important}
.agent-neuf .copilotKitInputControlButton{width:36px!important;height:36px!important;border-radius:9999px!important;background:#141414!important;color:#fff!important;display:flex!important;align-items:center!important;justify-content:center!important;opacity:1!important}
.agent-neuf .copilotKitInputControlButton:disabled{background:#e4e2e5!important;color:#8a868c!important}
.agent-neuf .copilotKitInputControlButton svg{width:18px!important;height:18px!important}
.agent-neuf .poweredBy,.agent-neuf .copilotKitHeader{display:none!important}
.agent-neuf .agent-pieces{padding:0 max(24px,calc((100% - 760px)/2))}
`;
