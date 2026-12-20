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
import { PageHeader } from '@gitroom/frontend/components/orbelo/theme';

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
    <aside className="w-[260px] shrink-0 border-e oz-line px-[16px] py-[22px] flex flex-col gap-[6px] overflow-y-auto" aria-label="Channels">
      <div className="px-[6px] pb-[8px]">
        <div className="text-[16px] font-[600] oz-ink">Channels</div>
        <div className="text-[12.5px] oz-muted mt-[2px] leading-[1.45]">The agent writes and schedules for the accounts you pick.</div>
      </div>
      {!comptes.length && (
        <div className="px-[6px] text-[13px] oz-muted leading-[1.5]">
          No channel connected yet.{' '}
          <Link href="/launches" className="underline oz-ink">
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
              'h-[44px] rounded-[10px] px-[10px] flex items-center gap-[10px] text-start text-[13px] transition-colors',
              on ? 'oz-inv' : 'oz-ink oz-hover',
              c.disabled && 'opacity-50'
            )}
          >
            <NetworkIcon identifier={c.identifier} size={26} className="rounded-full" />
            <span className="flex-1 min-w-0">
              <span className="block truncate font-[500]">{c.name}</span>
              {(c.inBetweenSteps || c.refreshNeeded) && <span className={clsx('block text-[11.5px]', on ? 'text-[#ffb4b4]' : 'text-[#c62828]')}>Reconnect needed</span>}
            </span>
            <span className={clsx('w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center', on ? 'oz-card border-white oz-ink' : 'oz-line')}>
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
      <div className="flex-1 flex flex-col min-w-0 agent-neuf oz-ink" data-testid="agent-page" data-oa-skip="">
        <style>{STYLE_CHAT}</style>
        <PageHeader
          title="Agent"
          description="Ask for a post, a week of posts or a picture. The agent writes for the channels you pick and shows everything before it is scheduled."
        />
        <div className="flex min-w-0 oz-card rounded-[18px] overflow-hidden h-[calc(100vh-250px)] min-h-[540px]">
          <AgentList onChange={setProperties} />
          <div className="flex-1 min-w-0 flex">{children}</div>
          <Threads />
        </div>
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
    <aside className="w-[260px] shrink-0 border-s oz-line px-[16px] py-[22px] flex flex-col gap-[14px] overflow-y-auto" aria-label="Conversations">
      <Link
        href="/agents"
        className="oz-btn w-full"
      >
        {I.plus(16)} New chat
      </Link>
      <div className="px-[6px] text-[11px] uppercase tracking-[0.07em] oz-muted">Conversations</div>
      {!liste.length && <div className="px-[6px] text-[13px] oz-muted">Your conversations with the agent appear here.</div>}
      <div className="flex flex-col gap-[2px]">
        {liste.map((p: any) => (
          <Link
            key={p.id}
            href={`/agents/${p.id}`}
            aria-current={p.id === id ? 'page' : undefined}
            className={clsx(
              'px-[10px] py-[9px] rounded-[8px] text-[13.5px] truncate transition-colors',
              p.id === id ? 'oz-soft oz-ink font-[600]' : 'oz-ink2 oz-hover'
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
.agent-neuf .copilotKitChat,.agent-neuf .copilotKitMessages,.agent-neuf .copilotKitMessagesContainer{background:var(--oz-card)!important}
.agent-neuf .copilotKitMessages{padding:28px max(24px,calc((100% - 760px)/2)) 12px!important;gap:18px!important;display:flex!important;flex-direction:column!important}
.agent-neuf .copilotKitMessage.copilotKitAssistantMessage{background:transparent!important;color:var(--oz-ink)!important;padding:0!important;max-width:100%!important;font-size:15px!important;line-height:1.65!important;box-shadow:none!important;border:0!important}
.agent-neuf .copilotKitAssistantMessage *{color:var(--oz-ink)!important}
.agent-neuf .copilotKitAssistantMessage a{text-decoration:underline!important}
.agent-neuf .copilotKitAssistantMessage pre,.agent-neuf .copilotKitAssistantMessage code{background:var(--oz-soft)!important;border-radius:8px!important}
.agent-neuf .copilotKitMessage.copilotKitUserMessage{background:var(--oz-inv)!important;color:var(--oz-oninv)!important;border-radius:18px 18px 5px 18px!important;padding:11px 16px!important;margin-left:auto!important;max-width:72%!important;min-width:0!important;font-size:15px!important;line-height:1.55!important;box-shadow:none!important;border:0!important}
.agent-neuf .copilotKitUserMessage *{color:var(--oz-oninv)!important}
.agent-neuf .copilotKitInputContainer{background:var(--oz-card)!important;padding:8px max(24px,calc((100% - 760px)/2)) 22px!important;border:0!important}
.agent-neuf .copilotKitInput{background:var(--oz-card)!important;border:1px solid var(--oz-line2)!important;border-radius:18px!important;padding:14px 12px 10px 18px!important;box-shadow:0 6px 24px rgba(20,20,20,.07)!important;min-height:0!important}
.agent-neuf .copilotKitInput:focus-within{border-color:var(--oz-inv)!important}
.agent-neuf .copilotKitInput textarea{background:transparent!important;color:var(--oz-ink)!important;font-size:15px!important;line-height:1.5!important}
.agent-neuf .copilotKitInput textarea::placeholder{color:var(--oz-faint)!important}
.agent-neuf .copilotKitInputControls{gap:8px!important}
.agent-neuf .copilotKitInputControlButton{width:36px!important;height:36px!important;border-radius:9999px!important;background:var(--oz-inv)!important;color:var(--oz-oninv)!important;display:flex!important;align-items:center!important;justify-content:center!important;opacity:1!important}
.agent-neuf .copilotKitInputControlButton:disabled{background:var(--oz-soft2)!important;color:var(--oz-faint)!important}
.agent-neuf .copilotKitInputControlButton svg{width:18px!important;height:18px!important}
.agent-neuf .poweredBy,.agent-neuf .copilotKitHeader{display:none!important}
.agent-neuf .agent-pieces{padding:0 max(24px,calc((100% - 760px)/2))}
`;
