'use client';

// ALTHAEION (20/12) — page Planning refaite d apres les captures du proprietaire (style Metricool), code neuf :
// onglets Calendar / List / Autolists soulignes, barre d outils (recherche, This week, periode, filtre, ⋮, Best times,
// medias, + Create post), grille de la semaine : jours passes en gris, aujourd hui en rose, cartes blanches a bordure
// gauche couleur du reseau (icone, heure, titre gras, extrait). Memes donnees et memes actions qu avant (contexte du
// calendrier, editeur, deplacement par glisser-deposer -> PUT /posts/:id/date).
import React, { FC, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import Link from 'next/link';
import useSWR from 'swr';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCalendar } from '@gitroom/frontend/components/launches/calendar.context';
import { ListView, usePostActions } from '@gitroom/frontend/components/launches/calendar';
import { useCreatePost } from '@gitroom/frontend/components/launches/new.post';
import { debutSemaine, finSemaine } from '@gitroom/frontend/components/launches/helpers/week.start.utils';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { stripHtmlValidation } from '@gitroom/helpers/utils/strip.html.validation';
import {
  couleurReseau,
  Dropdown,
  EmptyState,
  I,
  MenuRow,
  NetworkIcon,
  nomReseau,
  PrimaryButton,
  SearchInput,
  TODAY,
  ToolButton,
  UnderlineTabs,
} from '@gitroom/frontend/components/metricool/metricool.ui';

dayjs.extend(utc);

const HAUTEUR = 78;
const PASSE = '#f3f2f4';
const MEILLEUR = '#f2fad8';

const texte = (html: string) => {
  // un paragraphe = une ligne (le titre est la premiere, l extrait la suite)
  const avecLignes = String(html || '').replace(/<\/p>\s*<p[^>]*>/gi, '</p>\n<p>').replace(/<br\s*\/?>/gi, '\n');
  try {
    return stripHtmlValidation('none', avecLignes, false, true, false) || '';
  } catch {
    return avecLignes.replace(/<[^>]+>/g, ' ');
  }
};
const titreEtExtrait = (html: string) => {
  const t = texte(html).replace(/\r/g, '').trim();
  const lignes = t.split('\n').map((l) => l.trim()).filter(Boolean);
  const titre = lignes[0] || '';
  return { titre: titre.length > 80 ? titre.slice(0, 80) + '…' : titre, extrait: lignes.slice(1).join(' ') };
};
const heure = (d: dayjs.Dayjs) => d.format('h:mm a');
const datePost = (p: any) => dayjs.utc(p.actualDate || p.publishDate).local();

const ETATS: Record<string, { label: string; color: string } | undefined> = {
  ERROR: { label: 'Failed', color: '#c62828' },
  PUBLISHED: { label: 'Published', color: '#2e7d4f' },
};

/* ---------------- carte d une publication ---------------- */
const PostCard: FC<{
  post: any;
  compact?: boolean;
  onOpen: () => void;
  onDragStart?: (e: React.DragEvent) => void;
}> = ({ post, compact, onOpen, onDragStart }) => {
  const d = datePost(post);
  const { titre, extrait } = titreEtExtrait(post.content);
  const id = post.integration?.providerIdentifier;
  const etat = post.status === 'draft' || post.state === 'DRAFT' ? { label: 'Draft', color: '#8a6d00' } : ETATS[post.state];
  return (
    <div
      role="button"
      tabIndex={0}
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen();
      }}
      title={texte(post.content).slice(0, 300)}
      className={clsx(
        'bg-white rounded-[6px] shadow-[0_2px_8px_rgba(43,27,38,0.12)] border border-[#eceaec] border-s-[3px] text-start cursor-pointer hover:shadow-[0_6px_18px_rgba(43,27,38,0.18)] transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-[#2b1b26]',
        compact ? 'px-[7px] py-[5px]' : 'px-[9px] py-[7px]'
      )}
      style={{ borderInlineStartColor: couleurReseau(id) }}
      data-testid="planning-card"
    >
      <div className="flex items-center gap-[6px]">
        <NetworkIcon identifier={id} size={compact ? 12 : 14} />
        {etat && (
          <span className="text-[10px] font-[600] uppercase tracking-[0.04em]" style={{ color: etat.color }}>
            {etat.label}
          </span>
        )}
        <span className={clsx('ms-auto text-[#3a363c] tabular-nums', compact ? 'text-[10.5px]' : 'text-[11.5px]')}>{heure(d)}</span>
      </div>
      {!compact ? (
        <>
          <div className="mt-[5px] text-[12.5px] font-[700] text-[#1d1d1f] leading-[1.25] line-clamp-2">{titre || 'Untitled post'}</div>
          {extrait && <div className="mt-[3px] text-[10.5px] text-[#4b464e] leading-[1.35] line-clamp-3">{extrait}</div>}
        </>
      ) : (
        <div className="mt-[2px] text-[11.5px] font-[600] text-[#1d1d1f] truncate">{titre || 'Untitled post'}</div>
      )}
    </div>
  );
};

/* ---------------- la page ---------------- */
export const PlanningPage: FC<{ channelsPanel: ReactNode; addChannel: () => void }> = ({ channelsPanel, addChannel }) => {
  const calendar = useCalendar();
  const { integrations, posts, display, startDate, endDate, customer, setFilters, reloadCalendarView } = calendar;
  const createPost = useCreatePost();
  const { editPost } = usePostActions();
  const fetch = useFetch();
  const toaster = useToaster();
  const router = useRouter();
  const params = useSearchParams();

  const [onglet, setOnglet] = useState<'calendar' | 'list' | 'autolists'>(display === 'list' ? 'list' : 'calendar');
  const [vue, setVue] = useState<'day' | 'week' | 'month'>(display === 'list' ? 'week' : (display as any) || 'week');
  const [canaux, setCanaux] = useState(false);
  const [meilleur, setMeilleur] = useState<string>('');
  const [recherche, setRecherche] = useState('');

  // ?new=1 (bouton « New post » d ailleurs) : l editeur s ouvre une fois
  const ouvert = useRef(false);
  useEffect(() => {
    if (ouvert.current || params?.get('new') !== '1' || !integrations.length) return;
    ouvert.current = true;
    router.replace('/launches');
    createPost();
  }, [params, integrations, createPost]);

  useEffect(() => {
    const t = setTimeout(() => calendar.setListSearch(recherche), 350);
    return () => clearTimeout(t);
  }, [recherche]);

  const aller = useCallback(
    (v: 'day' | 'week' | 'month' | 'list', ref?: dayjs.Dayjs) => {
      const d = ref || dayjs(startDate);
      const r =
        v === 'day'
          ? { startDate: d.format('YYYY-MM-DD'), endDate: d.format('YYYY-MM-DD') }
          : v === 'month'
          ? { startDate: d.startOf('month').format('YYYY-MM-DD'), endDate: d.endOf('month').format('YYYY-MM-DD') }
          : { startDate: debutSemaine(d).format('YYYY-MM-DD'), endDate: finSemaine(d).format('YYYY-MM-DD') };
      setFilters({ ...r, display: v, customer });
    },
    [startDate, customer, setFilters]
  );

  const changerOnglet = (k: string) => {
    setOnglet(k as any);
    if (k === 'list') aller('list');
    else if (k === 'calendar' && display === 'list') aller(vue, dayjs());
  };
  const changerVue = (v: 'day' | 'week' | 'month') => {
    setVue(v);
    aller(v, v === 'day' ? (dayjs().isBefore(dayjs(startDate)) || dayjs().isAfter(dayjs(endDate)) ? dayjs(startDate) : dayjs()) : dayjs(startDate));
  };
  const decaler = (sens: 1 | -1) => {
    const d = dayjs(startDate);
    aller(vue, vue === 'day' ? d.add(sens, 'day') : vue === 'month' ? d.add(sens, 'month') : d.add(sens, 'week'));
  };

  const libellePeriode = useMemo(() => {
    const a = dayjs(startDate);
    const b = dayjs(endDate);
    if (vue === 'day') return a.format('ddd, MMM D');
    if (vue === 'month') return a.format('MMMM YYYY');
    return a.month() === b.month() ? `${a.format('MMM D')} – ${b.format('D')}` : `${a.format('MMM D')} – ${b.format('MMM D')}`;
  }, [startDate, endDate, vue]);
  const maintenant =
    vue === 'day' ? 'Today' : vue === 'month' ? 'This month' : 'This week';

  // heures conseillees (« Best times ») = les creneaux reglés sur chaque compte (Preferences > Time slots)
  const heuresConseillees = useMemo(() => {
    const s = new Set<number>();
    integrations
      .filter((i: any) => !i.disabled && (meilleur === 'all' || i.id === meilleur))
      .forEach((i: any) =>
        (i.time || []).forEach((t: any) => s.add(dayjs.utc().startOf('day').add(t.time, 'minute').local().hour()))
      );
    return s;
  }, [integrations, meilleur]);

  const { data: tags } = useSWR('planning-tags', async () => (await (await fetch('/posts/tags')).json())?.tags || [], {
    revalidateOnFocus: false,
  });
  const filtresActifs = calendar.listIntegrations.length + calendar.listTags.length;

  const deplacer = useCallback(
    async (id: string, quand: dayjs.Dayjs) => {
      const post = posts.find((p: any) => p.id === id) as any;
      if (!post) return;
      if (post.state === 'PUBLISHED') {
        toaster.show('A published post cannot be moved', 'warning');
        return;
      }
      if (!post.intervalInDays) calendar.changeDate(id, quand);
      const { status } = await fetch(`/posts/${id}/date`, {
        method: 'PUT',
        body: JSON.stringify({ date: quand.utc().format('YYYY-MM-DDTHH:mm:ss'), action: 'schedule' }),
      });
      if (status >= 400) toaster.show('The post could not be moved', 'warning');
      reloadCalendarView();
    },
    [posts]
  );

  return (
    <div className="flex-1 flex flex-col min-w-0 px-[44px] pt-[34px] pb-[20px] gap-[18px] relative" data-testid="planning-page" data-oa-skip="">
      <UnderlineTabs
        tabs={[
          { key: 'calendar', label: 'Calendar' },
          { key: 'list', label: 'List' },
          { key: 'autolists', label: 'Autolists' },
        ]}
        value={onglet}
        onChange={changerOnglet}
      />

      {onglet !== 'autolists' && (
        <div className="flex items-center gap-[10px] flex-wrap">
          <SearchInput value={recherche} onChange={setRecherche} className="w-[200px]" />
          {onglet === 'calendar' && (
            <>
              <ToolButton onClick={() => aller(vue, dayjs())}>{maintenant}</ToolButton>
              <div className="h-[38px] rounded-[8px] border border-[#dcd9dd] bg-white flex items-center">
                <button type="button" aria-label="Previous" onClick={() => decaler(-1)} className="w-[38px] h-full flex items-center justify-center hover:bg-[#f5f3f5] rounded-s-[8px]">
                  {I.left(18)}
                </button>
                <span className="px-[14px] min-w-[140px] text-center text-[15px] border-x border-[#e6e3e7] h-full flex items-center justify-center whitespace-nowrap">
                  {libellePeriode}
                </span>
                <button type="button" aria-label="Next" onClick={() => decaler(1)} className="w-[38px] h-full flex items-center justify-center hover:bg-[#f5f3f5] rounded-e-[8px]">
                  {I.right(18)}
                </button>
              </div>
            </>
          )}
          <div className="h-[38px] rounded-[8px] border border-[#dcd9dd] bg-white flex items-center">
            <Dropdown
              width={260}
              trigger={() => (
                <button type="button" aria-label="Filter" className={clsx('w-[40px] h-[36px] flex items-center justify-center relative', filtresActifs && 'text-[#2b1b26]')}>
                  {I.filter(18)}
                  {!!filtresActifs && <span className="absolute top-[6px] end-[6px] w-[7px] h-[7px] rounded-full bg-[#f27ccf]" />}
                </button>
              )}
            >
              {() => (
                <>
                  <div className="px-[14px] py-[6px] text-[11px] uppercase tracking-[0.06em] text-[#6b6670]">Channels</div>
                  {integrations.length === 0 && <div className="px-[14px] py-[6px] text-[13px] text-[#6b6670]">No channel connected</div>}
                  {integrations.map((i: any) => {
                    const on = calendar.listIntegrations.includes(i.id);
                    return (
                      <MenuRow
                        key={i.id}
                        active={on}
                        icon={<NetworkIcon identifier={i.identifier} size={16} />}
                        onClick={() =>
                          calendar.setListIntegrations(on ? calendar.listIntegrations.filter((x) => x !== i.id) : [...calendar.listIntegrations, i.id])
                        }
                      >
                        {i.name}
                      </MenuRow>
                    );
                  })}
                  {!!tags?.length && (
                    <>
                      <div className="px-[14px] pt-[10px] pb-[6px] text-[11px] uppercase tracking-[0.06em] text-[#6b6670] border-t border-[#eee] mt-[6px]">Tags</div>
                      {tags.map((t: any) => {
                        const on = calendar.listTags.includes(t.name);
                        return (
                          <MenuRow
                            key={t.id || t.name}
                            active={on}
                            icon={<span className="w-[10px] h-[10px] rounded-full" style={{ background: t.color || '#ccc' }} />}
                            onClick={() => calendar.setListTags(on ? calendar.listTags.filter((x) => x !== t.name) : [...calendar.listTags, t.name])}
                          >
                            {t.name}
                          </MenuRow>
                        );
                      })}
                    </>
                  )}
                  {!!filtresActifs && (
                    <div className="border-t border-[#eee] mt-[6px] pt-[4px]">
                      <MenuRow
                        onClick={() => {
                          calendar.setListIntegrations([]);
                          calendar.setListTags([]);
                        }}
                      >
                        Clear filters
                      </MenuRow>
                    </div>
                  )}
                </>
              )}
            </Dropdown>
            <span className="w-px h-[22px] bg-[#e6e3e7]" />
            <Dropdown
              width={230}
              trigger={() => (
                <button type="button" aria-label="More options" className="w-[38px] h-[36px] flex items-center justify-center">
                  {I.more(18)}
                </button>
              )}
            >
              {(close) => (
                <>
                  {onglet === 'calendar' && (
                    <>
                      <div className="px-[14px] py-[6px] text-[11px] uppercase tracking-[0.06em] text-[#6b6670]">View</div>
                      {(['day', 'week', 'month'] as const).map((v) => (
                        <MenuRow
                          key={v}
                          active={vue === v}
                          onClick={() => {
                            changerVue(v);
                            close();
                          }}
                        >
                          {v === 'day' ? 'Day' : v === 'week' ? 'Week' : 'Month'}
                        </MenuRow>
                      ))}
                      <div className="border-t border-[#eee] my-[6px]" />
                    </>
                  )}
                  <MenuRow
                    icon={I.settings(16)}
                    onClick={() => {
                      setCanaux(true);
                      close();
                    }}
                  >
                    Manage channels
                  </MenuRow>
                  <MenuRow
                    icon={I.plus(16)}
                    onClick={() => {
                      addChannel();
                      close();
                    }}
                  >
                    Add channel
                  </MenuRow>
                </>
              )}
            </Dropdown>
          </div>
          {onglet === 'calendar' && (
            <Dropdown
              width={260}
              trigger={(open) => (
                <button
                  type="button"
                  className={clsx(
                    'h-[38px] min-w-[170px] px-[14px] rounded-[8px] border bg-white flex items-center justify-between gap-[10px] text-[15px]',
                    meilleur ? 'border-[#2b1b26]' : 'border-[#dcd9dd]'
                  )}
                >
                  <span className="truncate">
                    {meilleur ? (meilleur === 'all' ? 'Best times: all' : `Best times: ${integrations.find((i: any) => i.id === meilleur)?.name || ''}`) : 'Best times'}
                  </span>
                  <span className={clsx('transition-transform', open && 'rotate-180')}>{I.down(16)}</span>
                </button>
              )}
            >
              {(close) => (
                <>
                  <div className="px-[14px] py-[6px] text-[12.5px] text-[#6b6670] leading-[1.4]">
                    Highlights the time slots set on each channel (channel preferences).
                  </div>
                  <MenuRow active={!meilleur} onClick={() => (setMeilleur(''), close())}>
                    Off
                  </MenuRow>
                  <MenuRow active={meilleur === 'all'} onClick={() => (setMeilleur('all'), close())}>
                    All channels
                  </MenuRow>
                  {integrations
                    .filter((i: any) => !i.disabled)
                    .map((i: any) => (
                      <MenuRow
                        key={i.id}
                        active={meilleur === i.id}
                        icon={<NetworkIcon identifier={i.identifier} size={16} />}
                        onClick={() => (setMeilleur(i.id), close())}
                      >
                        {i.name}
                      </MenuRow>
                    ))}
                </>
              )}
            </Dropdown>
          )}
          <Link href="/media" title="Media library" aria-label="Media library" className="h-[38px] w-[46px] rounded-[8px] border border-[#dcd9dd] bg-white flex items-center justify-center hover:border-[#a9a4ab]">
            {I.media(20)}
          </Link>
          <div className="flex-1" />
          <PrimaryButton
            onClick={() => (integrations.length ? createPost() : addChannel())}
          >
            <span className="text-[18px] leading-none">+</span>
            {integrations.length ? 'Create post' : 'Add a channel'}
          </PrimaryButton>
        </div>
      )}

      {onglet === 'calendar' && integrations.length === 0 && (
        <div className="rounded-[12px] border border-[#ebe8ec] bg-[#faf9fa] px-[18px] py-[14px] flex items-center gap-[14px]">
          <div className="flex-1 text-[14px] text-[#3a363c]">
            <b className="font-[600] text-[#1d1d1f]">No channel connected yet.</b> Connect Instagram, LinkedIn, Mastodon or any other network to plan posts here.
          </div>
          <ToolButton onClick={addChannel}>Connect a channel</ToolButton>
        </div>
      )}

      {onglet === 'calendar' && vue !== 'month' && (
        <GrilleJours
          debut={dayjs(startDate)}
          jours={vue === 'day' ? 1 : 7}
          posts={posts}
          conseillees={heuresConseillees}
          onOpen={(p) => editPost(p)()}
          onCreate={(d) => (integrations.length ? createPost(d) : addChannel())}
          onMove={deplacer}
        />
      )}
      {onglet === 'calendar' && vue === 'month' && (
        <GrilleMois
          debut={dayjs(startDate)}
          posts={posts}
          onOpen={(p) => editPost(p)()}
          onCreate={(d) => (integrations.length ? createPost(d) : addChannel())}
          onDay={(d) => {
            setVue('day');
            aller('day', d);
          }}
          onMove={deplacer}
        />
      )}
      {onglet === 'list' && (
        <div className="flex-1 flex flex-col min-h-0 gap-[14px]">
          <div className="flex gap-[8px] flex-wrap">
            {(['all', 'scheduled', 'draft', 'published', 'failed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => calendar.setListState(s)}
                className={clsx(
                  'h-[32px] px-[14px] rounded-full text-[13.5px] border transition-colors',
                  calendar.listState === s ? 'bg-[#2b1b26] text-white border-[#2b1b26]' : 'bg-white text-[#2f2b31] border-[#dcd9dd] hover:border-[#a9a4ab]'
                )}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
                {calendar.listCounts && <span className="ms-[6px] opacity-70 tabular-nums">{calendar.listCounts[s] ?? 0}</span>}
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 overflow-auto rounded-[12px] border border-[#ebe8ec]">
            <ListView />
          </div>
        </div>
      )}
      {onglet === 'autolists' && <Autolists onOpen={(p) => editPost(p)()} />}

      {canaux && (
        <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-label="Channels">
          <div className="absolute inset-0 bg-[rgba(29,19,26,0.35)]" onClick={() => setCanaux(false)} />
          <div className="relative w-[340px] max-w-[92vw] h-full bg-white shadow-[-12px_0_40px_rgba(43,27,38,0.2)] flex flex-col">
            <div className="flex items-center px-[20px] h-[60px] border-b border-[#eee]">
              <div className="flex-1 text-[17px] font-[600]">Channels</div>
              <button type="button" aria-label="Close" onClick={() => setCanaux(false)} className="w-[34px] h-[34px] rounded-full flex items-center justify-center hover:bg-[#f4f1f3]">
                {I.close(18)}
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">{channelsPanel}</div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- grille jour / semaine ---------------- */
const GrilleJours: FC<{
  debut: dayjs.Dayjs;
  jours: number;
  posts: any[];
  conseillees: Set<number>;
  onOpen: (p: any) => void;
  onCreate: (d: dayjs.Dayjs) => void;
  onMove: (id: string, d: dayjs.Dayjs) => void;
}> = ({ debut, jours, posts, conseillees, onOpen, onCreate, onMove }) => {
  const defile = useRef<HTMLDivElement>(null);
  const [cible, setCible] = useState<string | null>(null);
  const colonnes = Array.from({ length: jours }, (_, i) => debut.add(i, 'day'));
  const aujourdhui = dayjs();
  useEffect(() => {
    if (defile.current) defile.current.scrollTop = HAUTEUR * 8;
  }, []);

  const parCase = useMemo(() => {
    const m = new Map<string, any[]>();
    for (const p of posts) {
      const d = datePost(p);
      const k = `${d.format('YYYY-MM-DD')}:${d.hour()}`;
      m.set(k, [...(m.get(k) || []), p].sort((a, b) => +datePost(a) - +datePost(b)));
    }
    return m;
  }, [posts]);

  const fond = (jour: dayjs.Dayjs) =>
    jour.isSame(aujourdhui, 'day') ? TODAY : jour.isBefore(aujourdhui, 'day') ? PASSE : '#ffffff';
  const gabarit = `84px repeat(${jours}, minmax(0, 1fr))`;

  return (
    <div className="flex-1 min-h-[420px] flex flex-col rounded-[2px]" data-testid="planning-grid">
      <div className="grid gap-x-[2px]" style={{ gridTemplateColumns: gabarit }}>
        <div />
        {colonnes.map((j) => (
          <div key={j.format('YYYY-MM-DD')} className="rounded-t-[4px] px-[10px] pt-[8px] pb-[6px]" style={{ background: fond(j) }} data-today={j.isSame(aujourdhui, 'day') || undefined}>
            <div className="text-[9.5px] uppercase tracking-[0.08em] text-[#3a363c]">{j.format('ddd')}</div>
            <div className="text-[22px] leading-[1.1] text-[#1d1d1f] tabular-nums">{j.format('DD')}</div>
          </div>
        ))}
      </div>
      <div ref={defile} className="flex-1 min-h-0 overflow-y-auto border-t border-[#e6e3e7]" style={{ maxHeight: 'calc(100vh - 290px)' }}>
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} className="grid gap-x-[2px] border-b border-[#ecebed]" style={{ gridTemplateColumns: gabarit, minHeight: HAUTEUR }}>
            <div className="text-[11px] text-[#3a363c] pt-[8px] ps-[4px] tabular-nums">{dayjs().hour(h).minute(0).format('h:mm a')}</div>
            {colonnes.map((j) => {
              const cle = `${j.format('YYYY-MM-DD')}:${h}`;
              const quand = j.hour(h).minute(0).second(0);
              const passe = quand.add(1, 'hour').isBefore(aujourdhui);
              const conseille = !passe && conseillees.has(h);
              const liste = parCase.get(cle) || [];
              return (
                <div
                  key={cle}
                  className={clsx('relative p-[5px] flex flex-col gap-[5px] group/case', !passe && 'cursor-pointer')}
                  style={{
                    background: cible === cle ? '#efe3ea' : conseille && !j.isSame(aujourdhui, 'day') ? MEILLEUR : fond(j),
                  }}
                  onClick={() => !passe && onCreate(quand.isBefore(aujourdhui) ? aujourdhui.add(10, 'minute') : quand)}
                  onDragOver={(e) => {
                    if (passe) return;
                    e.preventDefault();
                    setCible(cle);
                  }}
                  onDragLeave={() => setCible((c) => (c === cle ? null : c))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setCible(null);
                    const id = e.dataTransfer.getData('text/post');
                    if (id && !passe) {
                      const p = posts.find((x) => x.id === id);
                      const min = p ? datePost(p).minute() : 0;
                      onMove(id, quand.minute(min));
                    }
                  }}
                >
                  {conseille && (
                    <span className="absolute top-[4px] end-[6px] text-[9.5px] font-[600] uppercase tracking-[0.05em] text-[#5b7a12]">Best time</span>
                  )}
                  {liste.map((p) => (
                    <PostCard
                      key={p.id + (p.actualDate || '')}
                      post={p}
                      onOpen={() => onOpen(p)}
                      onDragStart={
                        p.state === 'PUBLISHED'
                          ? undefined
                          : (e) => {
                              e.dataTransfer.setData('text/post', p.id);
                              e.dataTransfer.effectAllowed = 'move';
                            }
                      }
                    />
                  ))}
                  {!passe && !liste.length && (
                    <span className="m-auto opacity-0 group-hover/case:opacity-100 text-[#6b5a66] transition-opacity">{I.plus(16)}</span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- grille du mois ---------------- */
const GrilleMois: FC<{
  debut: dayjs.Dayjs;
  posts: any[];
  onOpen: (p: any) => void;
  onCreate: (d: dayjs.Dayjs) => void;
  onDay: (d: dayjs.Dayjs) => void;
  onMove: (id: string, d: dayjs.Dayjs) => void;
}> = ({ debut, posts, onOpen, onCreate, onDay, onMove }) => {
  const aujourdhui = dayjs();
  const premier = debutSemaine(debut.startOf('month'));
  const dernier = finSemaine(debut.endOf('month'));
  const jours: dayjs.Dayjs[] = [];
  for (let d = premier; !d.isAfter(dernier, 'day'); d = d.add(1, 'day')) jours.push(d);
  const parJour = useMemo(() => {
    const m = new Map<string, any[]>();
    for (const p of posts) {
      const k = datePost(p).format('YYYY-MM-DD');
      m.set(k, [...(m.get(k) || []), p].sort((a, b) => +datePost(a) - +datePost(b)));
    }
    return m;
  }, [posts]);
  return (
    <div className="flex-1 flex flex-col min-h-0" data-testid="planning-month">
      <div className="grid grid-cols-7 gap-[2px]">
        {jours.slice(0, 7).map((j) => (
          <div key={j.day()} className="text-[10px] uppercase tracking-[0.08em] text-[#3a363c] px-[10px] pb-[6px]">
            {j.format('ddd')}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-[2px] flex-1 auto-rows-[minmax(118px,1fr)]">
        {jours.map((j) => {
          const k = j.format('YYYY-MM-DD');
          const liste = parJour.get(k) || [];
          const passe = j.isBefore(aujourdhui, 'day');
          const auj = j.isSame(aujourdhui, 'day');
          const horsMois = j.month() !== debut.month();
          return (
            <div
              key={k}
              className={clsx('p-[6px] flex flex-col gap-[4px] min-w-0', !passe && 'cursor-pointer', horsMois && 'opacity-55')}
              style={{ background: auj ? TODAY : passe ? PASSE : '#fff', boxShadow: 'inset 0 0 0 1px #ecebed' }}
              onClick={() => !passe && onCreate(auj ? aujourdhui.add(10, 'minute') : j.hour(9).minute(0))}
              onDragOver={(e) => !passe && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/post');
                const p = posts.find((x) => x.id === id);
                if (id && p && !passe) onMove(id, j.hour(datePost(p).hour()).minute(datePost(p).minute()));
              }}
            >
              <div className={clsx('text-[13px] tabular-nums', auj ? 'font-[700] text-[#2b1b26]' : 'text-[#3a363c]')}>{j.format('D')}</div>
              {liste.slice(0, 3).map((p) => (
                <PostCard
                  key={p.id + (p.actualDate || '')}
                  post={p}
                  compact
                  onOpen={() => onOpen(p)}
                  onDragStart={
                    p.state === 'PUBLISHED'
                      ? undefined
                      : (e) => {
                          e.dataTransfer.setData('text/post', p.id);
                        }
                  }
                />
              ))}
              {liste.length > 3 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDay(j);
                  }}
                  className="text-[11.5px] text-[#2b1b26] font-[600] text-start hover:underline"
                >
                  +{liste.length - 3} more
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- Autolists : les publications qui se repetent ---------------- */
const Autolists: FC<{ onOpen: (p: any) => void }> = ({ onOpen }) => {
  const fetch = useFetch();
  const { data, isLoading } = useSWR(
    'planning-autolists',
    async () => {
      const r = await (await fetch('/home/autolists')).json();
      return Array.isArray(r) ? r : [];
    },
    { revalidateOnFocus: false }
  );
  if (isLoading) return <div className="py-[40px] text-center text-[14px] text-[#6b6670]">Loading…</div>;
  if (!data?.length)
    return (
      <EmptyState
        icon={I.planning(22)}
        title="No autolist yet"
        text="An autolist is a post that publishes again on its own, every few days. Open the editor, write the post and choose “Repeat post every…”."
      />
    );
  return (
    <div className="rounded-[12px] border border-[#ebe8ec] overflow-hidden">
      <table className="w-full text-[14px]">
        <thead className="bg-[#faf9fa] text-[#5f5b62] text-[12px] uppercase tracking-[0.05em]">
          <tr>
            <th className="text-start font-[500] px-[16px] py-[10px]">Post</th>
            <th className="text-start font-[500] px-[16px] py-[10px]">Channel</th>
            <th className="text-start font-[500] px-[16px] py-[10px]">Repeats</th>
            <th className="text-start font-[500] px-[16px] py-[10px]">Since</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p: any) => {
            const { titre } = titreEtExtrait(p.content);
            return (
              <tr key={p.id} className="border-t border-[#efedf0] hover:bg-[#fbfafb] cursor-pointer" onClick={() => onOpen(p)}>
                <td className="px-[16px] py-[12px] font-[600] text-[#1d1d1f] max-w-[420px] truncate">{titre || 'Untitled post'}</td>
                <td className="px-[16px] py-[12px]">
                  <span className="flex items-center gap-[8px]">
                    <NetworkIcon identifier={p.integration?.providerIdentifier} size={16} />
                    {p.integration?.name || nomReseau(p.integration?.providerIdentifier)}
                  </span>
                </td>
                <td className="px-[16px] py-[12px]">Every {p.intervalInDays} day{p.intervalInDays > 1 ? 's' : ''}</td>
                <td className="px-[16px] py-[12px] tabular-nums">{datePost(p).format('MMM D, YYYY')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
