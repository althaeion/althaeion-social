'use client';

// ALTHAEION (20/12) — page Reporting refaite d apres la capture du proprietaire (style Metricool), code neuf :
// en-tete (titre, « Dashboard based on N posts », boutons), trois cartes a interrupteur (Total Views, Total
// Interactions, Total Content), une rangee de pastilles (Engagement, Interactions, Impressions, Reach, Clicks, Posts),
// le graphique barres citron + courbes, puis « Top 5 best performing posts by social metric ».
// Chiffres reels : les publications parties (GET /home/report) et les statistiques de chacune donnees par son reseau
// (GET /analytics/post/:id). Ce qu un reseau ne donne pas reste a 0 et c est dit, rien n est invente.
import React, { FC, useMemo, useState } from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import Link from 'next/link';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import {
  Card,
  compact,
  couleurReseau,
  Dropdown,
  EmptyState,
  I,
  INK,
  LineChart,
  MenuRow,
  NetworkIcon,
  nomReseau,
  StatPill,
  Toggle,
} from '@gitroom/frontend/components/metricool/metricool.ui';

const PERIODES = [
  { key: 7, label: 'Last 7 days' },
  { key: 30, label: 'Last 30 days' },
  { key: 90, label: 'Last 90 days' },
];
const LUS_AU_PLUS = 40;

type Chiffres = { views: number; interactions: number; reach: number; clicks: number; lu: boolean };

const valeur = (m: any) => Math.max(0, ...((m?.data || []) as any[]).map((p) => Number(p.total) || 0));
const analyser = (liste: any[]): Chiffres => {
  if (!Array.isArray(liste) || !liste.length) return { views: 0, interactions: 0, reach: 0, clicks: 0, lu: false };
  const de = (re: RegExp) => liste.filter((m) => re.test(m.label || ''));
  const max = (re: RegExp) => Math.max(0, ...de(re).map(valeur));
  const reach = max(/reach/i);
  const views = max(/impression|view|play/i) || reach;
  const engagementTotal = liste.find((m) => /^(total )?engagements?$/i.test(m.label || ''));
  const interactions = engagementTotal
    ? valeur(engagementTotal)
    : de(/like|comment|share|repost|reblog|repl|quote|save|favou?rite|reaction|boost/i)
        .filter((m) => !/rate|%/i.test(m.label))
        .reduce((a, m) => a + valeur(m), 0);
  return { views, interactions, reach, clicks: max(/click/i), lu: true };
};

const METRIQUES = [
  { key: 'interactions', label: 'Interactions' },
  { key: 'views', label: 'Impressions' },
  { key: 'reach', label: 'Reach' },
  { key: 'engagement', label: 'Engagement rate' },
] as const;

export const MetricoolReporting: FC = () => {
  const fetch = useFetch();
  const [jours, setJours] = useState(30);
  const [compte, setCompte] = useState('all');
  const [vues, setVues] = useState(true);
  const [inter, setInter] = useState(true);
  const [contenu, setContenu] = useState(true);
  const [classement, setClassement] = useState<(typeof METRIQUES)[number]['key']>('interactions');

  const { data: rapport, isLoading } = useSWR(`metricool-report-${jours}`, async () => (await (await fetch(`/home/report?days=${jours}`)).json()), {
    revalidateOnFocus: false,
  });
  const tous: any[] = rapport?.posts || [];
  const comptes = useMemo(() => {
    const m = new Map<string, any>();
    tous.forEach((p) => p.integration && m.set(p.integration.id, p.integration));
    return [...m.values()];
  }, [tous]);
  const posts = compte === 'all' ? tous : tous.filter((p) => p.integration?.id === compte);
  const lus = posts.filter((p) => p.releaseId && p.releaseId !== 'missing').slice(0, LUS_AU_PLUS);

  const { data: chiffres, isLoading: chargeChiffres } = useSWR(
    lus.length ? `metricool-report-stats-${jours}-${lus.map((p) => p.id).join(',')}` : null,
    async () => {
      const sortie: Record<string, Chiffres> = {};
      const file = [...lus];
      const ouvrier = async () => {
        while (file.length) {
          const p = file.shift();
          if (!p) break;
          try {
            const r = await fetch(`/analytics/post/${p.id}?date=${jours}`);
            sortie[p.id] = analyser(r.ok ? await r.json() : []);
          } catch {
            sortie[p.id] = analyser([]);
          }
        }
      };
      await Promise.all([ouvrier(), ouvrier(), ouvrier(), ouvrier()]);
      return sortie;
    },
    { revalidateOnFocus: false }
  );

  const totaux = useMemo(() => {
    const t = { views: 0, interactions: 0, reach: 0, clicks: 0, mesures: 0 };
    Object.values(chiffres || {}).forEach((c) => {
      if (!c.lu) return;
      t.mesures++;
      t.views += c.views;
      t.interactions += c.interactions;
      t.reach += c.reach;
      t.clicks += c.clicks;
    });
    return t;
  }, [chiffres]);
  const engagement = totaux.views ? (totaux.interactions / totaux.views) * 100 : 0;

  const parJour = useMemo(() => {
    const m = new Map<string, { posts: number; views: number; interactions: number }>();
    for (let i = jours - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      m.set(d, { posts: 0, views: 0, interactions: 0 });
    }
    posts.forEach((p) => {
      const d = new Date(p.publishDate).toISOString().slice(0, 10);
      const x = m.get(d);
      if (!x) return;
      x.posts++;
      const c = chiffres?.[p.id];
      if (c) {
        x.views += c.views;
        x.interactions += c.interactions;
      }
    });
    return [...m.entries()].map(([date, v]) => ({ date, ...v }));
  }, [posts, chiffres, jours]);

  const top = useMemo(() => {
    const score = (p: any) => {
      const c = chiffres?.[p.id];
      if (!c) return -1;
      if (classement === 'engagement') return c.views ? c.interactions / c.views : 0;
      return (c as any)[classement] || 0;
    };
    return [...lus].filter((p) => chiffres?.[p.id]?.lu).sort((a, b) => score(b) - score(a)).slice(0, 5);
  }, [lus, chiffres, classement]);

  const nomCompte = compte === 'all' ? 'All channels' : comptes.find((c) => c.id === compte)?.name || '';

  return (
    <div className="flex-1 min-w-0 overflow-y-auto px-[28px] py-[22px] flex flex-col gap-[16px] bg-[#f6f5f7]" data-testid="reporting-page" data-oa-skip="">
      <Card className="px-[22px] py-[18px] flex flex-col gap-[16px]">
        <div className="flex items-center gap-[12px] flex-wrap">
          <h1 className="text-[17px] font-[600] text-[#1d1d1f]">Performance report · {nomCompte}</h1>
          <div className="flex-1" />
          <span className="text-[12.5px] text-[#3a363c]">
            Dashboard based on {posts.length} post{posts.length === 1 ? '' : 's'}
          </span>
          <Dropdown
            align="end"
            width={240}
            trigger={() => (
              <button type="button" className="h-[28px] px-[10px] rounded-[6px] bg-[#2b1b26] text-white text-[12px] flex items-center gap-[6px]">
                {I.filter(13)} {nomCompte}
              </button>
            )}
          >
            {(close) => (
              <>
                <MenuRow active={compte === 'all'} onClick={() => (setCompte('all'), close())}>
                  All channels
                </MenuRow>
                {comptes.map((c) => (
                  <MenuRow key={c.id} active={compte === c.id} icon={<NetworkIcon identifier={c.providerIdentifier} size={16} />} onClick={() => (setCompte(c.id), close())}>
                    {c.name}
                  </MenuRow>
                ))}
              </>
            )}
          </Dropdown>
          <Dropdown
            align="end"
            width={190}
            trigger={() => (
              <button type="button" className="h-[28px] px-[10px] rounded-[6px] bg-[#2b1b26] text-white text-[12px] flex items-center gap-[6px]">
                {PERIODES.find((p) => p.key === jours)?.label} {I.down(13)}
              </button>
            )}
          >
            {(close) =>
              PERIODES.map((p) => (
                <MenuRow key={p.key} active={p.key === jours} onClick={() => (setJours(p.key), close())}>
                  {p.label}
                </MenuRow>
              ))
            }
          </Dropdown>
          <button type="button" onClick={() => window.print()} className="h-[28px] px-[10px] rounded-[6px] bg-[#2b1b26] text-white text-[12px]">
            Print / PDF
          </button>
        </div>

        {isLoading ? (
          <div className="py-[50px] text-center text-[14px] text-[#6b6670]">Loading…</div>
        ) : !tous.length ? (
          <EmptyState
            icon={I.reporting(22)}
            title={`No published post in the ${PERIODES.find((p) => p.key === jours)?.label.toLowerCase()}`}
            text="The report adds up the views and interactions of every post that went out. Publish from Planning and come back once the networks have counted."
            action={
              <Link href="/launches" className="mt-[6px] h-[38px] px-[16px] rounded-[8px] bg-[#2b1b26] text-white text-[14.5px] flex items-center">
                Go to Planning
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-[14px]">
              {[
                { t: 'Total Views', v: compact(totaux.views), on: vues, set: setVues },
                { t: 'Total Interactions', v: compact(totaux.interactions), on: inter, set: setInter },
                { t: 'Total Content', v: String(posts.length), on: contenu, set: setContenu },
              ].map((k) => (
                <div key={k.t} className="rounded-[12px] border border-[#e4e1e5] px-[14px] py-[10px] flex items-end">
                  <div className="flex-1">
                    <div className="text-[11px] text-[#3a363c]">{k.t}</div>
                    <div className="text-[24px] text-[#1d1d1f] tabular-nums leading-[1.2]">{chargeChiffres && k.t !== 'Total Content' ? '…' : k.v}</div>
                  </div>
                  <Toggle on={k.on} onChange={k.set} label={`Show ${k.t} on the chart`} />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-[10px]">
              <StatPill value={`${engagement.toFixed(2)}%`} label="Engagement" color="#f6c1e2" muted={!totaux.views} />
              <StatPill value={compact(totaux.interactions)} label="Interactions" color="#c9c6f7" muted={!totaux.interactions} />
              <StatPill value={compact(totaux.views)} label="Impressions" color="#4caf68" active />
              <StatPill value={compact(totaux.reach)} label="Reach" color="#f7d2b4" muted={!totaux.reach} />
              <StatPill value={compact(totaux.clicks)} label="Clicks" color="#cfe0e9" muted={!totaux.clicks} />
              <StatPill value={String(posts.length)} label="Posts" color={INK} active />
            </div>
            <LineChart
              height={200}
              bars={contenu ? parJour.map((d) => ({ date: d.date, value: d.posts })) : undefined}
              barsLabel="Posts"
              series={[
                ...(inter ? [{ name: 'Interactions', color: '#4caf68', points: parJour.map((d) => ({ date: d.date, value: d.interactions })) }] : []),
                ...(vues ? [{ name: 'Views', color: INK, points: parJour.map((d) => ({ date: d.date, value: d.views })) }] : []),
              ]}
            />
            {totaux.mesures < lus.length && !chargeChiffres && (
              <p className="text-[12.5px] text-[#6b6670]">
                {lus.length - totaux.mesures} of {lus.length} posts have no figures yet: their network does not share per-post statistics, or has not counted them yet.
              </p>
            )}
            {posts.length > LUS_AU_PLUS && (
              <p className="text-[12.5px] text-[#6b6670]">Figures read for the {LUS_AU_PLUS} most recent posts.</p>
            )}
          </>
        )}
      </Card>

      {!!tous.length && (
        <Card className="px-[22px] py-[18px] flex flex-col gap-[14px]">
          <div className="flex items-center gap-[12px]">
            <h2 className="text-[14.5px] text-[#1d1d1f] flex-1">Top 5 best performing posts by social metric</h2>
            <Dropdown
              align="end"
              width={200}
              trigger={(open) => (
                <button type="button" className="h-[32px] px-[12px] rounded-[8px] border border-[#dcd9dd] text-[13.5px] flex items-center gap-[8px] bg-white">
                  {METRIQUES.find((m) => m.key === classement)?.label}
                  <span className={clsx('transition-transform', open && 'rotate-180')}>{I.down(14)}</span>
                </button>
              )}
            >
              {(close) =>
                METRIQUES.map((m) => (
                  <MenuRow key={m.key} active={m.key === classement} onClick={() => (setClassement(m.key), close())}>
                    {m.label}
                  </MenuRow>
                ))
              }
            </Dropdown>
          </div>
          {chargeChiffres ? (
            <div className="py-[30px] text-center text-[14px] text-[#6b6670]">Reading the figures of each post…</div>
          ) : !top.length ? (
            <div className="py-[30px] text-center text-[14px] text-[#6b6670]">None of these posts has figures from its network yet.</div>
          ) : (
            <div className="grid grid-cols-5 gap-[14px]">
              {top.map((p) => {
                const c = chiffres![p.id];
                const v =
                  classement === 'engagement'
                    ? `${c.views ? ((c.interactions / c.views) * 100).toFixed(1) : '0'}%`
                    : compact((c as any)[classement] || 0);
                const id = p.integration?.providerIdentifier;
                return (
                  <a
                    key={p.id}
                    href={p.releaseURL || undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-[10px] border-[2px] bg-white overflow-hidden flex flex-col hover:shadow-[0_8px_22px_rgba(43,27,38,0.14)] transition-shadow"
                    style={{ borderColor: couleurReseau(id) }}
                  >
                    <div className="px-[10px] pt-[8px] pb-[6px] flex items-start gap-[6px]">
                      <div className="flex-1 min-w-0">
                        <div className="text-[15px] text-[#1d1d1f] tabular-nums">{v}</div>
                        <div className="text-[10px] text-[#3a363c]">{METRIQUES.find((m) => m.key === classement)?.label}</div>
                      </div>
                      <NetworkIcon identifier={id} size={14} />
                    </div>
                    {p.image ? (
                      <img src={p.image} alt="" className="w-full aspect-[4/5] object-cover bg-[#f1eff2]" />
                    ) : (
                      <div className="aspect-[4/5] bg-[#f6f4f7] px-[10px] py-[10px] text-[12px] text-[#3a363c] leading-[1.45] overflow-hidden">
                        {p.excerpt || nomReseau(id)}
                      </div>
                    )}
                  </a>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
