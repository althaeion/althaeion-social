'use client';

// ALTHAEION (20/12) — page « Home », portee de Mixpost (resources/js/Pages/Home.vue et Components/Widgets/* :
// AttentionBar, ContentRunway, ScheduleTimeline, ConsistencyHeatmap ; AGPL-3.0) vers Postiz, aux couleurs d Althaeion.
import React, { FC, useEffect, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import dayjs from 'dayjs';
import timezonePlugin from 'dayjs/plugin/timezone';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';

dayjs.extend(timezonePlugin);

type Compte = { id?: string; name: string; provider: string; picture?: string | null };
type Jour = { date: string; label: string; count: number };
type Element = { id: string; time: string; status: string; excerpt: string; image: string | null; accounts: Compte[] };
type Apercu = {
  timezone: string;
  attention: { failed_posts: number; unauthorized_accounts: Compte[] };
  runway: { days: Jour[]; runway_days: number; total: number; never_scheduled: boolean };
  timeline: Array<{ date: string; is_today: boolean; label: string; items: Element[] }>;
  consistency: { weeks: Array<{ days: Array<Jour | null> }>; weekdays: string[]; active_days: number; total_days: number; current_streak: number };
};

const Carte: FC<{ titre: string; sous?: string; children: React.ReactNode; className?: string }> = ({ titre, sous, children, className }) => (
  <section className={clsx('bg-sixth border-fifth border rounded-[8px] p-[24px] flex flex-col gap-[16px] min-w-0', className)}>
    <div className="flex flex-col gap-[4px]">
      <h2 className="text-[16px] font-[600]">{titre}</h2>
      {sous && <p className="text-[13px] opacity-70">{sous}</p>}
    </div>
    {children}
  </section>
);

const Avatar: FC<{ c: Compte }> = ({ c }) => (
  <span className="relative inline-flex w-[26px] h-[26px] flex-none" title={c.name}>
    {c.picture ? (
      <img src={c.picture} alt="" className="w-[26px] h-[26px] rounded-full object-cover bg-newBgLineColor" />
    ) : (
      <span className="w-[26px] h-[26px] rounded-full bg-newBgLineColor flex items-center justify-center text-[11px] font-[600]">
        {(c.name || '?').slice(0, 1).toUpperCase()}
      </span>
    )}
    <img src={`/icons/platforms/${c.provider}.png`} alt="" className="absolute -bottom-[3px] -end-[3px] w-[13px] h-[13px] rounded-full" />
  </span>
);

const ETAT: Record<string, { texte: string; classe: string }> = {
  QUEUE: { texte: 'Scheduled', classe: 'border-newTableBorder opacity-80' },
  PUBLISHED: { texte: 'Published', classe: 'border-green-600 text-green-500' },
  ERROR: { texte: 'Failed', classe: 'border-red-500 text-red-400' },
};

const Attention: FC<{ a: Apercu['attention'] }> = ({ a }) => {
  if (!a.failed_posts && !a.unauthorized_accounts.length) return null;
  return (
    <div role="status" className="bg-sixth border border-yellow-600/60 rounded-[8px] px-[20px] py-[14px] flex flex-wrap items-center gap-x-[24px] gap-y-[8px] text-[14px]">
      <span className="font-[600]">Needs your attention</span>
      {a.failed_posts > 0 && (
        <Link href="/launches" className="underline">
          {a.failed_posts} post{a.failed_posts > 1 ? 's' : ''} failed in the last 14 days
        </Link>
      )}
      {a.unauthorized_accounts.length > 0 && (
        <span className="flex items-center gap-[8px] flex-wrap">
          Reconnect:
          {a.unauthorized_accounts.map((c) => (
            <Link key={c.id || c.name} href="/launches" className="flex items-center gap-[6px] underline">
              <Avatar c={c} /> {c.name}
            </Link>
          ))}
        </span>
      )}
    </div>
  );
};

const Runway: FC<{ r: Apercu['runway'] }> = ({ r }) => {
  const max = Math.max(1, ...r.days.map((d) => d.count));
  return (
    <Carte titre="Content runway" sous="Days ahead that already have something going out, from today" className="lg:col-span-2">
      {r.never_scheduled ? (
        <div className="flex flex-col items-start gap-[12px] py-[12px]">
          <p className="text-[14px] opacity-80">Nothing is scheduled yet. Plan your first post and it will show here.</p>
          <Link href="/launches?new=1" className="h-[38px] px-[16px] rounded-[8px] bg-btnPrimary text-white flex items-center text-[14px]">
            New post
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-baseline gap-[10px]">
            <span className="text-[36px] font-[600] tabular-nums leading-none">{r.runway_days}</span>
            <span className="text-[14px] opacity-80">
              {r.runway_days === 1 ? 'day' : 'days'} covered in a row · {r.total} post{r.total === 1 ? '' : 's'} in the next 14 days
            </span>
          </div>
          <div className="grid gap-[6px]" style={{ gridTemplateColumns: `repeat(${r.days.length}, minmax(0, 1fr))` }}>
            {r.days.map((d, i) => (
              <div key={d.date} className="flex flex-col items-center gap-[6px]" title={`${d.label}: ${d.count} post${d.count === 1 ? '' : 's'}`}>
                <div className="h-[90px] w-full flex items-end">
                  <div
                    className={clsx('w-full rounded-[4px]', d.count ? 'bg-newTextColor' : 'bg-newBgLineColor')}
                    style={{ height: d.count ? `${Math.max(14, (d.count / max) * 100)}%` : '6px', opacity: d.count ? 0.85 : 1 }}
                  />
                </div>
                <span className={clsx('text-[11px] tabular-nums', i === 0 ? 'font-[600]' : 'opacity-60')}>{i === 0 ? 'Today' : d.label.split(',')[0]}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Carte>
  );
};

const Timeline: FC<{ t: Apercu['timeline'] }> = ({ t }) => (
  <Carte titre="Schedule" sous="Today and tomorrow">
    <div className="flex flex-col gap-[18px]">
      {t.map((jour) => (
        <div key={jour.date} className="flex flex-col gap-[10px]">
          <div className="text-[12px] font-[600] uppercase tracking-[0.04em] opacity-60">{jour.is_today ? 'Today' : 'Tomorrow'} · {jour.label}</div>
          {jour.items.length === 0 ? (
            <div className="text-[13px] opacity-60">Nothing planned.</div>
          ) : (
            jour.items.map((p) => (
              <div key={p.id} className="flex gap-[12px] items-start">
                <span className="text-[13px] font-[600] tabular-nums w-[42px] flex-none pt-[4px]">{p.time}</span>
                {p.image && <img src={p.image} alt="" className="w-[40px] h-[40px] rounded-[6px] object-cover flex-none" />}
                <div className="flex-1 min-w-0 flex flex-col gap-[6px]">
                  <p className="text-[13px] leading-[1.4] line-clamp-2">{p.excerpt || 'No text'}</p>
                  <div className="flex items-center gap-[6px] flex-wrap">
                    {p.accounts.slice(0, 5).map((c, i) => (
                      <Avatar key={i} c={c} />
                    ))}
                    {ETAT[p.status] && (
                      <span className={clsx('text-[11px] px-[8px] py-[1px] rounded-full border ms-auto', ETAT[p.status].classe)}>{ETAT[p.status].texte}</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ))}
    </div>
  </Carte>
);

const niveau = (n: number) => (n <= 0 ? 0 : n === 1 ? 0.35 : n <= 3 ? 0.6 : 0.9);

const Regularite: FC<{ c: Apercu['consistency'] }> = ({ c }) => (
  <Carte titre="Consistency" sous="Days with at least one published post, over the last year">
    <div className="flex gap-[24px] text-[14px]">
      <span>
        <strong className="tabular-nums">{c.active_days}</strong> active days of {c.total_days}
      </span>
      <span>
        Current streak: <strong className="tabular-nums">{c.current_streak}</strong> {c.current_streak === 1 ? 'day' : 'days'}
      </span>
    </div>
    <div className="flex gap-[8px] overflow-x-auto pb-[4px]">
      <div className="flex flex-col gap-[3px] text-[10px] opacity-60 pt-[1px]">
        {c.weekdays.map((w, i) => (
          <span key={w} className="h-[11px] leading-[11px]">{i % 2 === 0 ? w : ''}</span>
        ))}
      </div>
      <div className="flex gap-[3px]">
        {c.weeks.map((s, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {s.days.map((d, j) =>
              d ? (
                <span
                  key={j}
                  title={`${d.label}: ${d.count} post${d.count === 1 ? '' : 's'}`}
                  className={clsx('w-[11px] h-[11px] rounded-[2px]', d.count ? 'bg-newTextColor' : 'bg-newBgLineColor')}
                  style={d.count ? { opacity: niveau(d.count) } : undefined}
                />
              ) : (
                <span key={j} className="w-[11px] h-[11px]" />
              )
            )}
          </div>
        ))}
      </div>
    </div>
  </Carte>
);

export const HomeComponent: FC = () => {
  const fetch = useFetch();
  const [apercu, setApercu] = useState<Apercu | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    const tz = (typeof window !== 'undefined' && localStorage.getItem('timezone')) || dayjs.tz.guess();
    const ws = typeof window !== 'undefined' && localStorage.getItem('weekStart') === '0' ? '0' : '1';
    fetch(`/home/overview?tz=${encodeURIComponent(tz)}&weekStart=${ws}`)
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok || !j) throw new Error((j && j.message) || 'Home could not be loaded');
        setApercu(j);
      })
      .catch((e) => setErreur(String(e.message || e)));
  }, []);

  return (
    <div className="flex flex-col gap-[16px] w-full max-w-[1280px] mx-auto">
      <div className="flex items-center gap-[12px]">
        {/* Le titre « Home » est deja dans l en-tete de la page : ici, seulement le bouton. */}
        <span className="flex-1" />
        <Link href="/launches?new=1" className="h-[38px] px-[16px] rounded-[8px] bg-btnPrimary text-white flex items-center gap-[6px] text-[14px]">
          <span aria-hidden="true">+</span> New post
        </Link>
      </div>
      {erreur && <div className="text-red-400 text-[14px]">{erreur}</div>}
      {!apercu && !erreur && <div className="text-[14px] opacity-60">Loading…</div>}
      {apercu && (
        <>
          <Attention a={apercu.attention} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-[16px]">
            <Runway r={apercu.runway} />
            <Timeline t={apercu.timeline} />
          </div>
          <Regularite c={apercu.consistency} />
        </>
      )}
    </div>
  );
};
