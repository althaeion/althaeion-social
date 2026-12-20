'use client';

// ALTHAEION (20/12) — page Inbox refaite d apres la capture du proprietaire (style Metricool), code neuf, trois colonnes :
// 1) icones des reseaux, « Search conversation… », filtre, onglets Unresolved / Unread / All, la liste des personnes ;
// 2) le fil avec la personne, la zone de reponse et ses reponses rapides (fenetre « Thanks for sharing! »…) ;
// 3) la fiche de la personne et les notes de l equipe (« Add a note » + Save).
// Donnees reelles : GET /inbox (mentions et reponses Mastodon et Bluesky), POST /inbox/reply (envoye sur le reseau).
import React, { FC, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import Link from 'next/link';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { Avatar, Dropdown, EmptyState, I, MenuRow, NetworkIcon, nomReseau } from '@gitroom/frontend/components/metricool/metricool.ui';

type Conv = {
  key: string;
  integration: { id: string; name: string; identifier: string; picture: string };
  author: { id: string; name: string; handle: string; avatar: string; url?: string };
  messages: { id: string; text: string; date: string; url?: string; kind: string; reply: Record<string, string> }[];
  sent: { id: string; text: string; date: string; url?: string }[];
  lastDate: string;
  lastText: string;
  unread: boolean;
  resolved: boolean;
  notes: number;
};

const quand = (d: string) => {
  const x = new Date(d);
  if (isNaN(+x)) return '';
  const diff = (Date.now() - +x) / 1000;
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))} min`;
  if (diff < 86400) return `${Math.round(diff / 3600)} h`;
  return x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
const heureLongue = (d: string) =>
  new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export const MetricoolInbox: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [onglet, setOnglet] = useState<'unresolved' | 'unread' | 'all'>('unresolved');
  const [recherche, setRecherche] = useState('');
  const [reseau, setReseau] = useState<string>('');
  const [choisie, setChoisie] = useState<string | null>(null);
  const [fiche, setFiche] = useState(true);

  const { data, isLoading, mutate } = useSWR('metricool-inbox', async () => (await (await fetch('/inbox')).json()), {
    revalidateOnFocus: false,
    refreshInterval: 120000,
  });
  const conversations: Conv[] = data?.conversations || [];

  const reseaux = useMemo(() => {
    const s = new Set<string>();
    (data?.read || []).forEach((r: any) => s.add(r.identifier === 'mastodon-custom' ? 'mastodon' : r.identifier));
    return [...s];
  }, [data]);

  const visibles = conversations.filter((c) => {
    const id = c.integration.identifier === 'mastodon-custom' ? 'mastodon' : c.integration.identifier;
    if (reseau && id !== reseau) return false;
    if (onglet === 'unresolved' && c.resolved) return false;
    if (onglet === 'unread' && !c.unread) return false;
    const q = recherche.trim().toLowerCase();
    if (q && !`${c.author.name} ${c.author.handle} ${c.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const conv = conversations.find((c) => c.key === choisie) || null;

  const etat = async (key: string, body: Record<string, boolean>) => {
    await fetch('/inbox/state', { method: 'POST', body: JSON.stringify({ key, ...body }) });
    mutate();
  };

  useEffect(() => {
    if (conv && conv.unread) etat(conv.key, { read: true });
  }, [conv?.key]);

  const aucunCompte = !isLoading && !(data?.read || []).length;

  return (
    <div className="flex-1 flex min-w-0 gap-[14px] p-[14px] bg-[#f6f5f7]" data-testid="inbox-page" data-oa-skip="">
      {/* 1. liste */}
      <div className="w-[330px] shrink-0 bg-white rounded-[14px] border border-[#ebe8ec] flex flex-col min-h-0">
        <div className="px-[16px] pt-[14px] flex items-center justify-center gap-[10px]">
          {reseaux.length ? (
            reseaux.map((r) => (
              <button
                key={r}
                type="button"
                title={nomReseau(r)}
                onClick={() => setReseau(reseau === r ? '' : r)}
                className={clsx('rounded-full p-[2px] transition-opacity', reseau && reseau !== r && 'opacity-35', reseau === r && 'ring-2 ring-[#141414]')}
              >
                <NetworkIcon identifier={r} size={24} className="rounded-full" />
              </button>
            ))
          ) : (
            <span className="text-[12.5px] text-[#6b6670]">No inbox channel connected</span>
          )}
        </div>
        <div className="px-[14px] pt-[12px] flex gap-[8px]">
          <label className="flex-1 h-[36px] rounded-[8px] border border-[#2f2b31] flex items-center gap-[8px] px-[10px]">
            <span className="text-[#3a363c]">{I.search(15)}</span>
            <input
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Search conversation…"
              className="flex-1 min-w-0 bg-transparent outline-none text-[13.5px] placeholder:text-[#6b6670]"
            />
          </label>
          <button
            type="button"
            aria-label="Show every network"
            title="Show every network"
            onClick={() => setReseau('')}
            className={clsx('w-[40px] h-[36px] rounded-[8px] border border-[#2f2b31] flex items-center justify-center', reseau && 'bg-[#141414] text-white')}
          >
            {I.filter(16)}
          </button>
        </div>
        <div className="px-[14px] pt-[10px] flex items-center gap-[18px] border-b border-[#efedf0] bg-[#f3f2f4] mt-[10px]">
          {(['unresolved', 'unread', 'all'] as const).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOnglet(o)}
              className={clsx('pb-[8px] pt-[2px] text-[13px] relative', onglet === o ? 'text-[#1d1d1f] font-[600]' : 'text-[#5f5b62]')}
            >
              {o.charAt(0).toUpperCase() + o.slice(1)}
              {onglet === o && <span className="absolute start-0 end-0 -bottom-[1px] h-[2px] bg-[#1d1d1f]" />}
            </button>
          ))}
          <div className="flex-1" />
          <button type="button" title="Refresh" aria-label="Refresh" onClick={() => mutate()} className="pb-[8px] text-[#3a363c]">
            {I.more(16)}
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto">
          {isLoading && <div className="p-[20px] text-[13.5px] text-[#6b6670]">Reading your networks…</div>}
          {(data?.errors || []).map((e: any) => (
            <div key={e.integration} className="mx-[12px] mt-[10px] rounded-[8px] bg-[#fdf0f0] text-[#8e1f1f] text-[12.5px] px-[10px] py-[8px]">
              <b className="font-[600]">{e.integration}</b>: {e.message}
            </div>
          ))}
          {!isLoading && !visibles.length && !aucunCompte && (
            <div className="p-[24px] text-center text-[13.5px] text-[#6b6670]">
              {onglet === 'unresolved' ? 'Nothing left to answer.' : onglet === 'unread' ? 'Everything is read.' : 'No mention or reply yet.'}
            </div>
          )}
          {visibles.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setChoisie(c.key)}
              className={clsx(
                'w-full text-start px-[14px] py-[11px] flex gap-[12px] border-b border-[#efedf0] transition-colors',
                choisie === c.key ? 'bg-[#f1f1f2]' : 'hover:bg-[#faf9fa]'
              )}
            >
              <Avatar src={c.author.avatar} name={c.author.name} identifier={c.integration.identifier} size={38} />
              <span className="flex-1 min-w-0">
                <span className="flex items-center gap-[6px]">
                  <span className={clsx('truncate text-[13.5px] text-[#1d1d1f]', c.unread ? 'font-[700]' : 'font-[600]')}>{c.author.name}</span>
                  <span className="ms-auto text-[11px] text-[#6b6670] shrink-0">{quand(c.lastDate)}</span>
                </span>
                <span className="flex items-center gap-[5px] text-[12px] text-[#4b464e] mt-[2px]">
                  <span className="shrink-0 text-[#6b6670]">{I.comment(13)}</span>
                  <span className="truncate">{c.lastText || '(no text)'}</span>
                  {c.unread && <span className="w-[8px] h-[8px] rounded-full bg-[#f27ccf] shrink-0" />}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. fil */}
      <div className="flex-1 min-w-0 bg-white rounded-[14px] border border-[#ebe8ec] flex flex-col min-h-0">
        {conv ? (
          <Fil conv={conv} onSent={() => mutate()} onResolve={(v) => etat(conv.key, { resolved: v })} onProfil={() => setFiche(!fiche)} />
        ) : aucunCompte ? (
          <EmptyState
            icon={I.inbox(22)}
            title="Connect a channel to receive messages here"
            text="The inbox gathers the mentions and replies your Mastodon and Bluesky accounts receive, and lets you answer without leaving the app."
            action={
              <Link href="/launches" className="mt-[6px] h-[38px] px-[16px] rounded-[8px] bg-[#141414] text-white text-[14.5px] flex items-center">
                Connect in Planning
              </Link>
            }
          />
        ) : (
          <EmptyState icon={I.inbox(22)} title="Select a conversation" text="Pick someone on the left to read what they wrote and answer them." />
        )}
        {!!(data?.notSupported || []).length && (
          <div className="border-t border-[#efedf0] px-[16px] py-[10px] text-[12px] text-[#6b6670] flex items-center gap-[8px] flex-wrap">
            Not in the inbox yet:
            {(data.notSupported as any[]).map((n) => (
              <span key={n.id} className="inline-flex items-center gap-[4px]">
                <NetworkIcon identifier={n.identifier} size={13} /> {n.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 3. fiche */}
      {conv && fiche && <Fiche conv={conv} onClose={() => setFiche(false)} />}
    </div>
  );
};

const Fil: FC<{ conv: Conv; onSent: () => void; onResolve: (v: boolean) => void; onProfil: () => void }> = ({
  conv,
  onSent,
  onResolve,
  onProfil,
}) => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [rapides, setRapides] = useState(false);
  const [filtreRapide, setFiltreRapide] = useState('');
  const bas = useRef<HTMLDivElement>(null);
  const { data: enregistrees, mutate } = useSWR('metricool-inbox-saved', async () => (await (await fetch('/inbox/saved')).json()), {
    revalidateOnFocus: false,
  });
  const limite = conv.integration.identifier === 'bluesky' ? 300 : 500;

  const fil = useMemo(
    () =>
      [
        ...conv.messages.map((m) => ({ ...m, moi: false })),
        ...conv.sent.map((s) => ({ ...s, kind: 'sent', reply: {}, moi: true })),
      ].sort((a, b) => +new Date(a.date) - +new Date(b.date)),
    [conv]
  );
  useEffect(() => {
    bas.current?.scrollIntoView({ block: 'end' });
    setTexte('');
  }, [conv.key]);

  const dernier = conv.messages[conv.messages.length - 1];
  const envoyer = async () => {
    if (!texte.trim() || !dernier) return;
    setEnvoi(true);
    try {
      const r = await fetch('/inbox/reply', {
        method: 'POST',
        body: JSON.stringify({ key: conv.key, text: texte.trim(), reply: dernier.reply }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.message || 'The reply was not sent');
      }
      toaster.show(`Reply sent on ${nomReseau(conv.integration.identifier)}`, 'success');
      setTexte('');
      onSent();
    } catch (e: any) {
      toaster.show(e?.message || 'The reply was not sent', 'warning');
    } finally {
      setEnvoi(false);
    }
  };

  const enregistrer = async () => {
    if (!texte.trim()) return;
    await fetch('/inbox/saved', { method: 'POST', body: JSON.stringify({ text: texte.trim() }) });
    toaster.show('Saved as a quick reply', 'success');
    mutate();
  };

  return (
    <>
      <div className="px-[18px] h-[62px] flex items-center gap-[12px] border-b border-[#efedf0] bg-[#faf9fa] rounded-t-[14px]">
        <button type="button" onClick={onProfil} className="flex items-center gap-[12px] min-w-0 text-start">
          <Avatar src={conv.author.avatar} name={conv.author.name} identifier={conv.integration.identifier} size={34} />
          <span className="min-w-0">
            <span className="block text-[14px] font-[600] text-[#1d1d1f] truncate">{conv.author.name}</span>
            <span className="flex items-center gap-[4px] text-[10.5px] uppercase tracking-[0.05em] text-[#3a363c]">
              {I.comment(12)} {dernier?.kind === 'mention' ? 'Mention' : dernier?.kind === 'quote' ? 'Quote' : 'Comment'}
            </span>
          </span>
        </button>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => onResolve(!conv.resolved)}
          className={clsx(
            'h-[32px] px-[12px] rounded-[8px] text-[13px] flex items-center gap-[6px] border',
            conv.resolved ? 'bg-[#eef6ef] border-[#cfe5d3] text-[#24683a]' : 'border-[#dcd9dd] hover:border-[#a9a4ab]'
          )}
        >
          {I.check(15)} {conv.resolved ? 'Resolved' : 'Mark as resolved'}
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-[22px] py-[18px] flex flex-col gap-[12px]">
        {fil.map((m) => (
          <div key={m.id} className={clsx('flex flex-col max-w-[72%]', m.moi ? 'self-end items-end' : 'self-start items-start')}>
            <div
              className={clsx(
                'rounded-[14px] px-[14px] py-[10px] text-[13.5px] leading-[1.5] whitespace-pre-wrap break-words',
                m.moi ? 'bg-[#141414] text-white rounded-br-[4px]' : 'bg-[#f1eff2] text-[#1d1d1f] rounded-bl-[4px]'
              )}
            >
              {m.text || '(no text)'}
            </div>
            <div className="text-[11px] text-[#6b6670] mt-[4px] flex items-center gap-[8px]">
              {heureLongue(m.date)}
              {m.url && (
                <a href={m.url} target="_blank" rel="noreferrer" className="underline hover:text-[#141414]">
                  Open on {nomReseau(conv.integration.identifier)}
                </a>
              )}
            </div>
          </div>
        ))}
        <div ref={bas} />
      </div>
      <div className="p-[14px] border-t border-[#efedf0] relative">
        {rapides && (
          <>
            <div className="fixed inset-0 z-[30]" onClick={() => setRapides(false)} />
            <div className="absolute bottom-[calc(100%-6px)] start-[60px] z-[31] w-[300px] bg-white rounded-[16px] shadow-[0_16px_40px_rgba(20,20,20,0.2)] border border-[#eee] overflow-hidden">
              <div className="flex items-center gap-[8px] p-[12px] border-b border-[#efedf0]">
                <label className="flex-1 h-[30px] rounded-[6px] border border-[#cfcbd0] flex items-center gap-[6px] px-[8px]">
                  <span className="text-[#6b6670]">{I.search(13)}</span>
                  <input value={filtreRapide} onChange={(e) => setFiltreRapide(e.target.value)} placeholder="Search" className="flex-1 min-w-0 outline-none text-[12.5px]" />
                </label>
                <button
                  type="button"
                  title="Save the current text as a quick reply"
                  aria-label="Save the current text as a quick reply"
                  onClick={enregistrer}
                  disabled={!texte.trim()}
                  className="w-[30px] h-[30px] rounded-[6px] bg-[#141414] text-white flex items-center justify-center disabled:opacity-40"
                >
                  {I.plus(15)}
                </button>
              </div>
              <div className="max-h-[260px] overflow-y-auto">
                {(enregistrees || [])
                  .filter((r: any) => !filtreRapide || `${r.title} ${r.text}`.toLowerCase().includes(filtreRapide.toLowerCase()))
                  .map((r: any) => (
                    <div key={r.id} className="group flex items-start border-b border-[#f1eff2] hover:bg-[#eef3ee]">
                      <button
                        type="button"
                        className="flex-1 text-start px-[16px] py-[10px]"
                        onClick={() => {
                          setTexte((t) => (t ? t + ' ' : '') + r.text);
                          setRapides(false);
                        }}
                      >
                        <div className="text-[13px] font-[600] text-[#1d1d1f]">{r.title}</div>
                        <div className="text-[11px] text-[#6b6670] truncate">{r.text}</div>
                      </button>
                      <button
                        type="button"
                        aria-label="Delete this quick reply"
                        onClick={async () => {
                          await fetch(`/inbox/saved/${r.id}`, { method: 'DELETE' });
                          mutate();
                        }}
                        className="opacity-0 group-hover:opacity-100 p-[10px] text-[#6b6670] hover:text-[#c62828]"
                      >
                        {I.close(13)}
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}
        <div className="rounded-[12px] border border-[#e4e1e5] bg-[#faf9fa] focus-within:border-[#141414]">
          <textarea
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) envoyer();
            }}
            rows={3}
            maxLength={limite}
            placeholder={`Reply to ${conv.author.name}…`}
            className="w-full resize-none bg-transparent outline-none px-[14px] pt-[12px] text-[13.5px] text-[#1d1d1f] placeholder:text-[#6b6670]"
          />
          <div className="flex items-center gap-[10px] px-[12px] pb-[10px] text-[#3a363c]">
            <button type="button" title="Quick replies" aria-label="Quick replies" onClick={() => setRapides(!rapides)} className="hover:text-[#141414]">
              {I.comment(17)}
            </button>
            <button type="button" title="Add an emoji" aria-label="Add an emoji" onClick={() => setTexte((t) => t + ' 🙂')} className="hover:text-[#141414]">
              {I.smile(17)}
            </button>
            <div className="flex-1" />
            <span className="text-[11px] text-[#6b6670] tabular-nums">
              {texte.length}/{limite}
            </span>
            <button
              type="button"
              onClick={envoyer}
              disabled={envoi || !texte.trim()}
              className="h-[30px] px-[12px] rounded-[8px] bg-[#141414] text-white text-[12.5px] flex items-center gap-[6px] disabled:opacity-40"
            >
              {envoi ? 'Sending…' : 'Send'} {I.send(14)}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

const Fiche: FC<{ conv: Conv; onClose: () => void }> = ({ conv, onClose }) => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [note, setNote] = useState('');
  const { data: notes, mutate } = useSWR(`metricool-inbox-notes-${conv.key}`, async () => (await (await fetch(`/inbox/notes/${encodeURIComponent(conv.key)}`)).json()), {
    revalidateOnFocus: false,
  });
  const ajouter = async () => {
    if (!note.trim()) return;
    const r = await fetch(`/inbox/notes/${encodeURIComponent(conv.key)}`, { method: 'POST', body: JSON.stringify({ text: note.trim() }) });
    if (!r.ok) {
      toaster.show('The note was not saved', 'warning');
      return;
    }
    setNote('');
    mutate();
  };
  return (
    <div className="w-[290px] shrink-0 bg-white rounded-[14px] border border-[#ebe8ec] flex flex-col min-h-0">
      <div className="relative flex flex-col items-center pt-[18px] pb-[14px] bg-[#faf9fa] rounded-t-[14px] border-b border-[#efedf0]">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute top-[10px] end-[10px] text-[#3a363c] hover:text-[#1d1d1f]">
          {I.close(16)}
        </button>
        <Avatar src={conv.author.avatar} name={conv.author.name} identifier={conv.integration.identifier} size={44} />
        <div className="mt-[8px] text-[14px] font-[600] text-[#1d1d1f] text-center px-[16px] truncate max-w-full">{conv.author.name}</div>
        <div className="text-[12px] text-[#6b6670] truncate max-w-full px-[16px]">{conv.author.handle}</div>
        {conv.author.url && (
          <a href={conv.author.url} target="_blank" rel="noreferrer" className="mt-[6px] text-[12px] underline text-[#3a363c] hover:text-[#141414]">
            View profile
          </a>
        )}
        <div className="mt-[8px] text-[11.5px] text-[#6b6670] flex items-center gap-[5px]">
          <NetworkIcon identifier={conv.integration.identifier} size={13} /> via {conv.integration.name}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-[14px] py-[14px] flex flex-col gap-[10px]">
        {!(notes || []).length && <div className="text-[12.5px] text-[#6b6670] text-center pt-[10px]">No note about this person yet.</div>}
        {(notes || []).map((n: any) => (
          <div key={n.id} className="group self-end max-w-[92%] flex items-start gap-[6px]">
            <div className="rounded-[10px] bg-[#e9f0e8] text-[#1d1d1f] text-[12.5px] px-[12px] py-[8px] leading-[1.45] whitespace-pre-wrap">{n.text}</div>
            <button
              type="button"
              aria-label="Delete this note"
              onClick={async () => {
                await fetch(`/inbox/notes/${encodeURIComponent(conv.key)}/${n.id}`, { method: 'DELETE' });
                mutate();
              }}
              className="opacity-0 group-hover:opacity-100 text-[#6b6670] hover:text-[#c62828] pt-[6px]"
            >
              {I.close(12)}
            </button>
          </div>
        ))}
      </div>
      <div className="p-[12px] border-t border-[#efedf0]">
        <div className="rounded-[12px] border border-[#cfcbd0] focus-within:border-[#141414]">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Add a note"
            className="w-full resize-none bg-transparent outline-none px-[12px] pt-[10px] text-[12.5px] placeholder:text-[#77727a]"
          />
          <div className="flex items-center px-[10px] pb-[8px]">
            <span className="text-[#6b6670]">{I.smile(15)}</span>
            <div className="flex-1" />
            <button type="button" onClick={ajouter} disabled={!note.trim()} className="h-[26px] px-[10px] rounded-[6px] bg-[#141414] text-white text-[12px] disabled:bg-[#e6e3e7] disabled:text-[#6b6670]">
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
