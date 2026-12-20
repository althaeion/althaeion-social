'use client';

// ALTHAEION (20/12) — page Analytics refaite d apres la capture du proprietaire (style Metricool), code neuf :
// colonne de gauche « Summary » (pilule aubergine) puis un compte par ligne avec l icone du reseau ; a droite la carte
// « Impressions » (barre en couleurs des reseaux + total), une pastille par compte, et les courbes lissees avec la bulle
// au survol. Chiffres reels : GET /analytics/:compte?date=N (les memes que l ancienne page), rien d invente.
import React, { FC, useCallback, useMemo, useState } from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import Link from 'next/link';
import { orderBy } from 'lodash';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import {
  Card,
  compact,
  couleurReseau,
  Dropdown,
  EmptyState,
  I,
  LineChart,
  MenuRow,
  NetworkIcon,
  nomReseau,
  SegmentBar,
  Serie,
  StatPill,
  Tendance,
} from '@gitroom/frontend/components/metricool/metricool.ui';

const AVEC_STATISTIQUES = [
  'facebook',
  'instagram',
  'instagram-standalone',
  'linkedin-page',
  'tiktok',
  'youtube',
  'gmb',
  'pinterest',
  'threads',
  'x',
];
const PERIODES = [
  { key: 7, label: 'Last 7 days' },
  { key: 30, label: 'Last 30 days' },
  { key: 90, label: 'Last 90 days' },
];

type Metrique = { label: string; data: { total: string; date: string }[]; percentageChange: number };

const jour = (d: string) => {
  const x = new Date(d);
  return isNaN(+x) ? d : x.toISOString().slice(0, 10);
};
const somme = (m?: Metrique) => (m?.data || []).reduce((a, p) => a + (Number(p.total) || 0), 0);
const principale = (liste: Metrique[]) =>
  liste.find((m) => /impression/i.test(m.label)) ||
  liste.find((m) => /view|reach/i.test(m.label)) ||
  liste[0];

export const MetricoolAnalytics: FC = () => {
  const fetch = useFetch();
  const { disableXAnalytics } = useVariables();
  const [choix, setChoix] = useState<string>('summary');
  const [periode, setPeriode] = useState(30);

  const { data: comptes, isLoading } = useSWR(
    'metricool-analytics-accounts',
    async () => {
      const r = await (await fetch('/integrations/list')).json();
      return orderBy(
        (r?.integrations || []).filter(
          (i: any) => AVEC_STATISTIQUES.includes(i.identifier) && !(i.identifier === 'x' && disableXAnalytics)
        ),
        ['disabled', 'identifier'],
        ['asc', 'asc']
      );
    },
    { revalidateOnFocus: false }
  );
  const actifs = useMemo(() => (comptes || []).filter((c: any) => !c.disabled && !c.refreshNeeded && !c.inBetweenSteps), [comptes]);

  const lire = useCallback(
    async (id: string) => {
      try {
        const r = await fetch(`/analytics/${id}?date=${periode}`);
        if (!r.ok) return { erreur: true, liste: [] as Metrique[] };
        const j = await r.json();
        return { erreur: false, liste: (Array.isArray(j) ? j : []) as Metrique[] };
      } catch {
        return { erreur: true, liste: [] as Metrique[] };
      }
    },
    [periode]
  );

  const { data: tout, isLoading: chargeTout } = useSWR(
    actifs.length ? `metricool-analytics-all-${periode}-${actifs.map((a: any) => a.id).join(',')}` : null,
    async () => {
      const res = await Promise.all(actifs.map(async (c: any) => ({ compte: c, ...(await lire(c.id)) })));
      return res;
    },
    { revalidateOnFocus: false }
  );

  const compteChoisi = (comptes || []).find((c: any) => c.id === choix);

  if (isLoading) {
    return <div className="flex-1 flex items-center justify-center text-[14px] text-[#6b6670]">Loading…</div>;
  }

  return (
    <div className="flex-1 flex min-w-0" data-testid="analytics-page" data-oa-skip="">
      <aside className="w-[240px] shrink-0 px-[18px] py-[22px] flex flex-col gap-[6px] border-e border-[#efedf0]" aria-label="Accounts">
        <button
          type="button"
          onClick={() => setChoix('summary')}
          aria-current={choix === 'summary' ? 'page' : undefined}
          className={clsx(
            'h-[44px] rounded-[8px] px-[14px] flex items-center gap-[12px] text-[16px] transition-colors',
            choix === 'summary' ? 'bg-[#2b1b26] text-white font-[600]' : 'text-[#1d1d1f] hover:bg-[#f5f3f5]'
          )}
        >
          {I.planning(19)}
          Summary
        </button>
        {(comptes || []).map((c: any) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setChoix(c.id)}
            aria-current={choix === c.id ? 'page' : undefined}
            className={clsx(
              'h-[52px] rounded-[8px] px-[14px] flex items-center gap-[14px] text-[15.5px] text-start transition-colors',
              choix === c.id ? 'bg-[#2b1b26] text-white font-[600]' : 'text-[#1d1d1f] hover:bg-[#f5f3f5]',
              c.disabled && 'opacity-50'
            )}
          >
            <NetworkIcon identifier={c.identifier} size={26} className="rounded-full" />
            <span className="flex-1 min-w-0">
              <span className="block truncate">{c.name}</span>
              {(c.refreshNeeded || c.inBetweenSteps) && <span className="block text-[11.5px] text-[#c62828] font-[500]">Reconnect needed</span>}
            </span>
          </button>
        ))}
        {!comptes?.length && (
          <div className="text-[13.5px] text-[#5f5b62] leading-[1.5] px-[6px] pt-[10px]">
            Analytics need a connected Instagram, Facebook, LinkedIn page, YouTube, TikTok, Threads, Pinterest, X or Google Business account.
          </div>
        )}
      </aside>

      <section className="flex-1 min-w-0 px-[28px] py-[22px] flex flex-col gap-[18px] overflow-y-auto">
        <div className="flex items-center gap-[12px]">
          <h1 className="text-[20px] font-[600] text-[#1d1d1f] flex-1">
            {choix === 'summary' ? 'Summary' : compteChoisi?.name || ''}
          </h1>
          <Dropdown
            align="end"
            width={200}
            trigger={(open) => (
              <button type="button" className="h-[38px] min-w-[170px] px-[14px] rounded-[8px] border border-[#dcd9dd] bg-white flex items-center justify-between gap-[10px] text-[14.5px]">
                {PERIODES.find((p) => p.key === periode)?.label}
                <span className={clsx('transition-transform', open && 'rotate-180')}>{I.down(16)}</span>
              </button>
            )}
          >
            {(close) =>
              PERIODES.map((p) => (
                <MenuRow key={p.key} active={p.key === periode} onClick={() => (setPeriode(p.key), close())}>
                  {p.label}
                </MenuRow>
              ))
            }
          </Dropdown>
        </div>

        {!comptes?.length ? (
          <Card>
            <EmptyState
              icon={I.analytics(22)}
              title="No account to measure yet"
              text="Connect a channel in Planning (⋮ › Add channel). Its impressions, followers and engagement appear here as soon as the network shares them."
              action={
                <Link href="/launches" className="mt-[6px] h-[38px] px-[16px] rounded-[8px] bg-[#2b1b26] text-white text-[14.5px] flex items-center">
                  Go to Planning
                </Link>
              }
            />
          </Card>
        ) : choix === 'summary' ? (
          <Resume donnees={tout} chargement={chargeTout} />
        ) : compteChoisi ? (
          <UnCompte compte={compteChoisi} lire={lire} periode={periode} />
        ) : null}
      </section>
    </div>
  );
};

const Resume: FC<{ donnees?: { compte: any; erreur: boolean; liste: Metrique[] }[]; chargement: boolean }> = ({
  donnees,
  chargement,
}) => {
  if (chargement || !donnees) return <div className="py-[60px] text-center text-[14px] text-[#6b6670]">Reading the networks…</div>;

  const lignes = donnees.map((d, i) => {
    const m = principale(d.liste);
    return {
      compte: d.compte,
      erreur: d.erreur,
      label: m?.label || '',
      total: somme(m),
      change: m?.percentageChange || 0,
      couleur: couleurReseau(d.compte.identifier, i),
      points: (m?.data || []).map((p) => ({ date: jour(p.date), value: Number(p.total) || 0 })),
    };
  });
  const total = lignes.reduce((a, l) => a + l.total, 0);
  const toutesImpressions = lignes.every((l) => !l.label || /impression/i.test(l.label));
  const series: Serie[] = lignes
    .filter((l) => l.points.length)
    .map((l) => ({ name: `${nomReseau(l.compte.identifier)}${lignes.filter((x) => x.compte.identifier === l.compte.identifier).length > 1 ? ` · ${l.compte.name}` : ''}`, color: l.couleur, points: l.points }));

  return (
    <div className="flex flex-col gap-[16px]">
      <div className="flex">
        <div className="rounded-[14px] border border-[#e4e1e5] bg-[#f7f6f8] px-[14px] py-[10px] flex flex-col gap-[6px]">
          <span className="text-[11.5px] text-[#3a363c]">{toutesImpressions ? 'Impressions' : 'Impressions, views and reach'}</span>
          <span className="flex items-center gap-[18px]">
            <SegmentBar parts={lignes.map((l) => ({ name: l.compte.name, value: l.total, color: l.couleur }))} />
            <span className="text-[19px] text-[#1d1d1f] tabular-nums flex items-center gap-[6px]">
              {compact(total)}
            </span>
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-[12px]">
        {lignes.map((l) => (
          <StatPill
            key={l.compte.id}
            value={l.erreur ? '—' : compact(l.total)}
            label={l.erreur ? `${l.compte.name} · not available` : l.compte.name}
            color={l.couleur}
            change={l.change}
            muted={l.erreur}
          />
        ))}
      </div>
      <Card className="px-[18px] pt-[18px] pb-[10px]">
        <LineChart series={series} height={280} />
      </Card>
      <p className="text-[12.5px] text-[#6b6670]">
        Each account shows the main reach figure its network shares (impressions when available, otherwise views or reach).
      </p>
    </div>
  );
};

const UnCompte: FC<{ compte: any; lire: (id: string) => Promise<{ erreur: boolean; liste: Metrique[] }>; periode: number }> = ({
  compte,
  lire,
  periode,
}) => {
  const [choisie, setChoisie] = useState(0);
  const { data, isLoading } = useSWR(`metricool-analytics-${compte.id}-${periode}`, () => lire(compte.id), {
    revalidateOnFocus: false,
  });
  if (compte.refreshNeeded || compte.inBetweenSteps) {
    return (
      <Card>
        <EmptyState
          icon={I.link(22)}
          title="This account must be reconnected"
          text="The network stopped accepting the saved sign-in. Open Planning › ⋮ › Manage channels and reconnect it, then its figures come back here."
        />
      </Card>
    );
  }
  if (isLoading || !data) return <div className="py-[60px] text-center text-[14px] text-[#6b6670]">Reading {nomReseau(compte.identifier)}…</div>;
  if (data.erreur || !data.liste.length)
    return (
      <Card>
        <EmptyState
          icon={I.analytics(22)}
          title="No figures for this period"
          text={`${nomReseau(compte.identifier)} returned nothing for the last ${periode} days. New accounts and some account types only get figures after a few days of activity.`}
        />
      </Card>
    );
  const m = data.liste[Math.min(choisie, data.liste.length - 1)];
  const couleur = couleurReseau(compte.identifier);
  return (
    <div className="flex flex-col gap-[16px]">
      <div className="flex flex-wrap gap-[12px]">
        {data.liste.map((x, i) => (
          <StatPill
            key={x.label}
            value={compact(somme(x))}
            label={x.label}
            color={i === choisie ? couleur : '#cfcbd0'}
            change={x.percentageChange}
            active={i === choisie}
            onClick={() => setChoisie(i)}
          />
        ))}
      </div>
      <Card className="px-[18px] pt-[18px] pb-[10px]">
        <div className="flex items-center gap-[10px] mb-[8px] text-[14px] text-[#3a363c]">
          <span className="w-[10px] h-[10px] rounded-full" style={{ background: couleur }} />
          {m.label}
          <span className="ms-auto flex items-center gap-[4px] tabular-nums text-[#1d1d1f]">
            {compact(somme(m))}
            <Tendance change={m.percentageChange} />
          </span>
        </div>
        <LineChart
          series={[{ name: m.label, color: couleur, points: m.data.map((p) => ({ date: jour(p.date), value: Number(p.total) || 0 })) }]}
          height={280}
        />
      </Card>
    </div>
  );
};
