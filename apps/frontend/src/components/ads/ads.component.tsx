'use client';

// ALTHAEION (20/12) — page Ads refaite d apres la capture du proprietaire (style Metricool), code neuf :
// la liste des campagnes, et « Create campaign » dans une grande fenetre a etapes (CONFIGURATION > AUDIENCE > DESIGN >
// SUMMARY), bouton rond de fermeture, champs a bord fin, objectif dans une barre aubergine, une carte par reseau avec
// son interrupteur. Memes routes qu avant : /ads/options, POST /ads (l IA ecrit les variantes), /ads/:id, DELETE, regenerate.
import useSWR from 'swr';
import React, { FC, useCallback, useState } from 'react';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import {
  Card,
  couleurReseau,
  EmptyState,
  I,
  NetworkIcon,
  nomReseau,
  PrimaryButton,
  Toggle,
} from '@gitroom/frontend/components/metricool/metricool.ui';

const list = (value?: string | null): string[] => {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};
const libelle = (s: string) => (s || '').replace(/[_-]/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
const RESEAUX_PAR_DEFAUT = ['facebook', 'instagram', 'linkedin', 'x', 'tiktok', 'youtube'];
const ETAPES = ['Configuration', 'Audience', 'Design', 'Summary'];

const VIDE = {
  name: '',
  objective: '',
  product: '',
  audience: '',
  offer: '',
  platforms: [] as string[],
  angles: [] as string[],
  stages: [] as string[],
};

export const AdsComponent = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [fenetre, setFenetre] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async (path: string) => (await (await fetch(path)).json()) ?? null, []);
  const { data: options } = useSWR('/ads/options', load, { revalidateOnFocus: false });
  const { data: campaigns, isLoading, mutate } = useSWR('/ads', load, { revalidateOnFocus: false });
  const { data: integrations } = useSWR('/integrations/list', load, { revalidateOnFocus: false });
  const { data: open, mutate: mutateOpen } = useSWR(openId ? `/ads/${openId}` : null, load);

  const connectes = Array.from(
    new Set((integrations?.integrations || []).map((i: any) => String(i.identifier || '').replace(/-page$|-standalone$|-custom$/, '')).filter(Boolean))
  ) as string[];
  const reseaux = connectes.length ? connectes : RESEAUX_PAR_DEFAUT;
  const liste = campaigns || [];

  const supprimer = async (id: string) => {
    if (!window.confirm('Delete this campaign and its variants?')) return;
    const r = await fetch(`/ads/${id}`, { method: 'DELETE' });
    if (!r.ok) return toaster.show('The campaign was not deleted', 'warning');
    if (openId === id) setOpenId(null);
    toaster.show('Campaign deleted', 'success');
    mutate();
  };
  const regenerer = async (id: string) => {
    toaster.show('Writing new variants…', 'success');
    const r = await fetch(`/ads/${id}/regenerate`, { method: 'POST' });
    if (!r.ok) return toaster.show('The variants could not be written', 'warning');
    mutateOpen();
    mutate();
  };

  return (
    <div className="flex-1 min-w-0 overflow-y-auto px-[36px] py-[28px] flex flex-col gap-[18px] bg-[#f6f5f7]" data-testid="ads-page" data-oa-skip="">
      <div className="flex items-center gap-[14px]">
        <div className="flex-1">
          <h1 className="text-[20px] font-[600] text-[#1d1d1f]">Campaigns</h1>
          <p className="text-[13.5px] text-[#5f5b62] mt-[2px]">
            A brief goes in, a matrix of ad variants comes out: one per angle and funnel stage, for each network, in your brand voice. Nothing is published without you.
          </p>
        </div>
        <PrimaryButton onClick={() => setFenetre(true)}>
          <span className="text-[18px] leading-none">+</span> Create campaign
        </PrimaryButton>
      </div>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="py-[50px] text-center text-[14px] text-[#6b6670]">Loading…</div>
        ) : !liste.length ? (
          <EmptyState
            icon={I.ads(22)}
            title="No campaign yet"
            text="Create a campaign: name it, describe who it is for and what you offer, pick the networks. The AI writes the variants."
            action={
              <PrimaryButton className="mt-[6px]" onClick={() => setFenetre(true)}>
                Create campaign
              </PrimaryButton>
            }
          />
        ) : (
          <table className="w-full text-[14px]">
            <thead className="bg-[#faf9fa] text-[#5f5b62] text-[11.5px] uppercase tracking-[0.06em]">
              <tr>
                <th className="text-start font-[500] px-[20px] py-[12px]">Campaign</th>
                <th className="text-start font-[500] px-[20px] py-[12px]">Objective</th>
                <th className="text-start font-[500] px-[20px] py-[12px]">Variants</th>
                <th className="text-start font-[500] px-[20px] py-[12px]">Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {liste.map((c: any) => (
                <React.Fragment key={c.id}>
                  <tr className="border-t border-[#efedf0]">
                    <td className="px-[20px] py-[14px] font-[600] text-[#1d1d1f]">{c.name}</td>
                    <td className="px-[20px] py-[14px]">{libelle(c.objective)}</td>
                    <td className="px-[20px] py-[14px] tabular-nums">{c._count?.variants ?? 0}</td>
                    <td className="px-[20px] py-[14px]">
                      <span className="inline-flex h-[24px] px-[10px] rounded-full bg-[#f1eff2] text-[12.5px] items-center">{libelle(c.status)}</span>
                    </td>
                    <td className="px-[20px] py-[14px]">
                      <div className="flex justify-end gap-[8px]">
                        <button
                          type="button"
                          aria-expanded={openId === c.id}
                          onClick={() => setOpenId(openId === c.id ? null : c.id)}
                          className="h-[32px] px-[12px] rounded-[8px] border border-[#dcd9dd] text-[13px] hover:border-[#a9a4ab]"
                        >
                          {openId === c.id ? 'Hide variants' : 'Open'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${c.name}`}
                          onClick={() => supprimer(c.id)}
                          className="h-[32px] w-[32px] rounded-[8px] border border-[#dcd9dd] flex items-center justify-center text-[#6b6670] hover:text-[#c62828] hover:border-[#e5b3b3]"
                        >
                          {I.close(14)}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {openId === c.id && (
                    <tr>
                      <td colSpan={5} className="px-[20px] pb-[20px] pt-[4px] bg-[#fbfafb]">
                        {!open?.variants ? (
                          <p className="text-[14px] text-[#6b6670] py-[10px]">Loading the variants…</p>
                        ) : (
                          <>
                            <div className="flex justify-end py-[8px]">
                              <button type="button" onClick={() => regenerer(c.id)} className="h-[30px] px-[12px] rounded-[8px] border border-[#dcd9dd] text-[12.5px] bg-white hover:border-[#a9a4ab]">
                                Write the variants again
                              </button>
                            </div>
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-[12px]">
                              {open.variants.map((v: any) => (
                                <article
                                  key={v.id}
                                  className="bg-white rounded-[10px] border border-[#eceaec] border-s-[3px] p-[14px] flex flex-col gap-[6px]"
                                  style={{ borderInlineStartColor: couleurReseau(v.platform) }}
                                >
                                  <div className="flex items-center gap-[8px] flex-wrap">
                                    <NetworkIcon identifier={v.platform} size={15} />
                                    <span className="text-[12px] text-[#5f5b62]">
                                      {libelle(v.angle)} · {libelle(v.stage)}
                                    </span>
                                    <span className="ms-auto text-[12px] tabular-nums text-[#5f5b62]">{v.score}/100</span>
                                  </div>
                                  <h4 className="text-[14.5px] font-[700] text-[#1d1d1f]">{v.headline}</h4>
                                  <p className="text-[13.5px] text-[#3a363c] whitespace-pre-wrap leading-[1.55]">{v.primary}</p>
                                  {v.cta ? <p className="text-[12.5px] font-[600] text-[#2b1b26]">{v.cta}</p> : null}
                                  {list(v.hashtags).length ? <p className="text-[12px] text-[#6b6670]">{list(v.hashtags).map((h) => `#${h}`).join(' ')}</p> : null}
                                </article>
                              ))}
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {fenetre && (
        <CreerCampagne
          options={options}
          reseaux={reseaux}
          connectes={connectes.length > 0}
          onClose={() => setFenetre(false)}
          onCreated={(id) => {
            setFenetre(false);
            setOpenId(id);
            mutate();
          }}
        />
      )}
    </div>
  );
};

const Champ: FC<{ label: string; children: React.ReactNode; aide?: string }> = ({ label, children, aide }) => (
  <label className="flex flex-col gap-[6px] flex-1 min-w-0">
    <span className="text-[12.5px] text-[#1d1d1f]">{label}</span>
    {children}
    {aide && <span className="text-[11.5px] text-[#6b6670]">{aide}</span>}
  </label>
);
const champ = 'h-[38px] rounded-[6px] border border-[#2f2b31] px-[10px] text-[13px] outline-none focus:ring-2 focus:ring-[#2b1b26]/20 bg-white';
const zone = 'min-h-[84px] rounded-[6px] border border-[#2f2b31] px-[10px] py-[8px] text-[13px] outline-none focus:ring-2 focus:ring-[#2b1b26]/20 resize-y bg-white';

const CreerCampagne: FC<{
  options: any;
  reseaux: string[];
  connectes: boolean;
  onClose: () => void;
  onCreated: (id: string | null) => void;
}> = ({ options, reseaux, connectes, onClose, onCreated }) => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [etape, setEtape] = useState(0);
  const [brief, setBrief] = useState({ ...VIDE, platforms: reseaux.slice(0, 2) });
  const [objectifOuvert, setObjectifOuvert] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const objectifs: string[] = options?.objectives || [];
  const angles = Object.entries(options?.angles || {}) as [string, any][];
  const stades = Object.entries(options?.stages || {}) as [string, any][];
  const basculer = (cle: 'platforms' | 'angles' | 'stages', v: string) =>
    setBrief((b) => {
      const l = b[cle];
      return { ...b, [cle]: l.includes(v) ? l.filter((x) => x !== v) : [...l, v] } as typeof b;
    });

  const manque = (n: number) => {
    if (n === 0) {
      if (!brief.name.trim()) return 'Give the campaign a name';
      if (!brief.objective) return 'Select an objective';
      if (!brief.platforms.length) return 'Turn on at least one network';
    }
    if (n === 1 && !brief.product.trim() && !brief.audience.trim()) return 'Describe what you sell or who it is for';
    return '';
  };
  const suivant = () => {
    const m = manque(etape);
    if (m) return toaster.show(m, 'warning');
    setEtape(Math.min(etape + 1, ETAPES.length - 1));
  };
  const creer = async () => {
    for (let n = 0; n < 2; n++) {
      const m = manque(n);
      if (m) {
        setEtape(n);
        return toaster.show(m, 'warning');
      }
    }
    setEnvoi(true);
    try {
      const r = await fetch('/ads', {
        method: 'POST',
        body: JSON.stringify({
          name: brief.name.trim(),
          objective: brief.objective,
          product: brief.product,
          audience: brief.audience,
          offer: brief.offer,
          platforms: brief.platforms,
          ...(brief.angles.length ? { angles: brief.angles } : {}),
          ...(brief.stages.length ? { stages: brief.stages } : {}),
        }),
      });
      if (!r.ok) throw new Error();
      const c = await r.json();
      toaster.show('Variants written', 'success');
      onCreated(c?.id || null);
    } catch {
      toaster.show('The variants could not be written. Check the AI connection in Settings.', 'warning');
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-[24px]" role="dialog" aria-label="Create campaign">
      <div className="absolute inset-0 bg-[rgba(43,27,38,0.88)]" onClick={onClose} />
      <div className="relative w-full max-w-[860px] max-h-[92vh] flex flex-col bg-white rounded-[14px] shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute -top-[16px] -end-[16px] w-[40px] h-[40px] rounded-full bg-[#2b1b26] border-[2px] border-white text-white flex items-center justify-center"
        >
          {I.close(18)}
        </button>
        <div className="px-[24px] pt-[18px] pb-[12px] flex items-center gap-[16px] border-b border-[#d9d6da] mx-[10px]">
          <h2 className="text-[14px] text-[#1d1d1f] flex-1">Create campaign</h2>
          <ol className="flex items-center gap-[6px] text-[10px] uppercase tracking-[0.04em]">
            {ETAPES.map((e, i) => (
              <li key={e} className="flex items-center gap-[6px]">
                <button
                  type="button"
                  onClick={() => (i < etape || !manque(etape) ? setEtape(i) : toaster.show(manque(etape), 'warning'))}
                  className={clsx(i === etape ? 'text-[#1d1d1f] font-[600]' : i < etape ? 'text-[#5f5b62]' : 'text-[#77727a]')}
                >
                  {e}
                </button>
                {i < ETAPES.length - 1 && <span className="text-[#77727a]">&gt;</span>}
              </li>
            ))}
          </ol>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-[34px] py-[22px] flex flex-col gap-[20px]">
          {etape === 0 && (
            <>
              <div className="flex gap-[16px]">
                <Champ label="Campaign name">
                  <input className={champ} value={brief.name} maxLength={120} placeholder="New campaign" onChange={(e) => setBrief({ ...brief, name: e.target.value })} />
                </Champ>
                <Champ label="Objective">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setObjectifOuvert(!objectifOuvert)}
                      className="w-full h-[38px] rounded-[6px] bg-[#2b1b26] text-white px-[10px] text-[13px] flex items-center justify-between"
                    >
                      {brief.objective ? libelle(brief.objective) : 'Select an objective'}
                      <span className={clsx('transition-transform', !objectifOuvert && 'rotate-180')}>{I.down(15)}</span>
                    </button>
                    {objectifOuvert && (
                      <div className="absolute top-[calc(100%+4px)] start-0 end-0 z-[5] bg-white rounded-[6px] shadow-[0_10px_30px_rgba(43,27,38,0.2)] py-[4px]">
                        {objectifs.map((o) => (
                          <button
                            key={o}
                            type="button"
                            onClick={() => {
                              setBrief({ ...brief, objective: o });
                              setObjectifOuvert(false);
                            }}
                            className={clsx('w-full text-start px-[16px] py-[8px] text-[12.5px] hover:bg-[#eef3ee]', brief.objective === o && 'bg-[#eef3ee] font-[600]')}
                          >
                            {libelle(o)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </Champ>
              </div>
              <div>
                <div className="text-[14px] text-[#1d1d1f]">Networks</div>
                <div className="text-[12px] text-[#3a363c] mt-[4px]">
                  {connectes ? 'Choose the networks to write ads for (your connected accounts).' : 'Choose the networks to write ads for.'}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-[14px]">
                {reseaux.map((r) => {
                  const on = brief.platforms.includes(r);
                  return (
                    <div key={r} className={clsx('rounded-[12px] border overflow-hidden transition-colors', on ? 'border-[#2f2b31]' : 'border-[#cfcbd0]')}>
                      <div className="h-[44px] flex items-center justify-center gap-[8px] text-[15px] text-[#1d1d1f] border-b border-inherit">
                        <NetworkIcon identifier={r} size={17} /> {nomReseau(r)}
                      </div>
                      <div className="h-[40px] flex items-center justify-between px-[14px] text-[12.5px]">
                        {on ? 'Included' : 'Not included'}
                        <Toggle on={on} onChange={() => basculer('platforms', r)} label={`Write ads for ${nomReseau(r)}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {etape === 1 && (
            <>
              <Champ label="What you sell" aide="The product or service, in a sentence or two.">
                <textarea className={zone} maxLength={1000} value={brief.product} onChange={(e) => setBrief({ ...brief, product: e.target.value })} />
              </Champ>
              <Champ label="Who it is for" aide="The people the ads must speak to.">
                <textarea className={zone} maxLength={1000} value={brief.audience} onChange={(e) => setBrief({ ...brief, audience: e.target.value })} />
              </Champ>
              <Champ label="The offer" aide="Price, trial, discount, deadline… and the page to send people to.">
                <textarea className={zone} maxLength={1000} value={brief.offer} onChange={(e) => setBrief({ ...brief, offer: e.target.value })} />
              </Champ>
            </>
          )}

          {etape === 2 && (
            <>
              <div>
                <div className="text-[14px] text-[#1d1d1f]">Angles</div>
                <div className="text-[12px] text-[#3a363c] mt-[4px]">Each angle is a different argument. Leave all off to test every angle.</div>
                <div className="flex flex-wrap gap-[8px] mt-[10px]">
                  {angles.map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      title={typeof v === 'string' ? v : v?.description || ''}
                      onClick={() => basculer('angles', k)}
                      className={clsx('h-[32px] px-[12px] rounded-full border text-[12.5px]', brief.angles.includes(k) ? 'bg-[#2b1b26] text-white border-[#2b1b26]' : 'border-[#cfcbd0] hover:border-[#2f2b31]')}
                    >
                      {libelle(k)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[14px] text-[#1d1d1f]">Funnel stages</div>
                <div className="text-[12px] text-[#3a363c] mt-[4px]">From people who never heard of you to people ready to buy. Leave all off for every stage.</div>
                <div className="flex flex-wrap gap-[8px] mt-[10px]">
                  {stades.map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      title={typeof v === 'string' ? v : v?.description || ''}
                      onClick={() => basculer('stages', k)}
                      className={clsx('h-[32px] px-[12px] rounded-full border text-[12.5px]', brief.stages.includes(k) ? 'bg-[#2b1b26] text-white border-[#2b1b26]' : 'border-[#cfcbd0] hover:border-[#2f2b31]')}
                    >
                      {libelle(k)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {etape === 3 && (
            <dl className="grid grid-cols-[160px_1fr] gap-x-[18px] gap-y-[12px] text-[13.5px]">
              <dt className="text-[#5f5b62]">Campaign</dt>
              <dd className="text-[#1d1d1f] font-[600]">{brief.name}</dd>
              <dt className="text-[#5f5b62]">Objective</dt>
              <dd>{libelle(brief.objective)}</dd>
              <dt className="text-[#5f5b62]">Networks</dt>
              <dd className="flex flex-wrap gap-[10px]">
                {brief.platforms.map((p) => (
                  <span key={p} className="inline-flex items-center gap-[5px]">
                    <NetworkIcon identifier={p} size={14} /> {nomReseau(p)}
                  </span>
                ))}
              </dd>
              <dt className="text-[#5f5b62]">What you sell</dt>
              <dd className="whitespace-pre-wrap">{brief.product || '—'}</dd>
              <dt className="text-[#5f5b62]">Who it is for</dt>
              <dd className="whitespace-pre-wrap">{brief.audience || '—'}</dd>
              <dt className="text-[#5f5b62]">Offer</dt>
              <dd className="whitespace-pre-wrap">{brief.offer || '—'}</dd>
              <dt className="text-[#5f5b62]">Angles</dt>
              <dd>{brief.angles.length ? brief.angles.map(libelle).join(', ') : 'All'}</dd>
              <dt className="text-[#5f5b62]">Stages</dt>
              <dd>{brief.stages.length ? brief.stages.map(libelle).join(', ') : 'All'}</dd>
            </dl>
          )}
        </div>

        <div className="px-[24px] py-[14px] border-t border-[#efedf0] flex items-center gap-[10px]">
          {etape > 0 && (
            <button type="button" onClick={() => setEtape(etape - 1)} className="h-[38px] px-[16px] rounded-[8px] border border-[#dcd9dd] text-[14px] hover:border-[#a9a4ab]">
              Back
            </button>
          )}
          <div className="flex-1" />
          {etape < ETAPES.length - 1 ? (
            <PrimaryButton onClick={suivant}>Next</PrimaryButton>
          ) : (
            <PrimaryButton onClick={creer} disabled={envoi}>
              {envoi ? 'Writing variants…' : 'Generate variants'}
            </PrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
};
