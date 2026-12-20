'use client';

import useSWR from 'swr';
import React, { useCallback, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { ActionSection, Badge, Btn, Chip, Empty, Field, MixpostPage, Panel, Table, Td, TextArea, TextInput } from '@gitroom/frontend/components/mixpost/mixpost.kit';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';

const list = (value?: string | null): string[] => {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

export const AdsComponent = () => {
  const fetch = useFetch();
  const toaster = useToaster();

  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [brief, setBrief] = useState({
    name: '',
    objective: 'leads',
    product: '',
    audience: '',
    offer: '',
    platforms: ['linkedin'] as string[],
  });

  const load = useCallback(async (path: string) => (await (await fetch(path)).json()) ?? null, []);

  const { data: options } = useSWR('/ads/options', load, { revalidateOnFocus: false });
  const { data: campaigns, isLoading, mutate } = useSWR('/ads', load, {
    revalidateOnFocus: false,
  });
  const { data: integrations } = useSWR('/integrations/list', load, {
    revalidateOnFocus: false,
  });
  const { data: open } = useSWR(openId ? `/ads/${openId}` : null, load);

  const create = async () => {
    if (!brief.name.trim()) {
      toaster.show('Give the campaign a name', 'warning');
      return;
    }

    setCreating(true);
    try {
      const response = await fetch('/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brief),
      });

      if (!response.ok) {
        throw new Error('failed');
      }

      const created = await response.json();
      toaster.show('Variants generated', 'success');
      setOpenId(created?.id || null);
      mutate();
    } catch {
      toaster.show('The variants could not be generated', 'warning');
    } finally {
      setCreating(false);
    }
  };

  const togglePlatform = (key: string) => {
    setBrief({
      ...brief,
      platforms: brief.platforms.includes(key)
        ? brief.platforms.filter((p) => p !== key)
        : [...brief.platforms, key],
    });
  };

  if (isLoading) {
    return <LoadingComponent />;
  }

  const platforms = Array.from(
    new Set((integrations?.integrations || []).map((i: any) => i.identifier).filter(Boolean))
  ) as string[];

  // ALTHAEION (20/12) — Ads reconstruite comme une page de Mixpost : le brief dans une section « titre a gauche, panneau a
  // droite », puis le tableau des campagnes ; les variantes s ouvrent sous leur ligne. Memes donnees, memes routes.
  const libelle = (s: string) => (s || '').replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
  const liste = campaigns || [];

  return (
    <MixpostPage
      description="A brief goes in, a matrix of variants comes out: each takes a different angle at a different stage of the funnel, so a test tells you which argument works. Written in your brand voice, scored, and never published without you."
      large
    >
      <ActionSection title="New campaign" description="Describe what you sell, to whom, and the offer. The AI writes one variant per angle and stage, for each network you pick.">
        <div className="flex flex-col gap-[20px]">
          <Field label="Campaign name" htmlFor="ads-name">
            <TextInput id="ads-name" value={brief.name} onChange={(e) => setBrief({ ...brief, name: e.target.value })} />
          </Field>
          <Field label="Objective">
            <div className="flex flex-wrap gap-[8px]">
              {(options?.objectives || []).map((objective: string) => (
                <Chip key={objective} active={brief.objective === objective} onClick={() => setBrief({ ...brief, objective })}>
                  {libelle(objective)}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="What you sell" htmlFor="ads-product">
            <TextArea id="ads-product" value={brief.product} onChange={(e) => setBrief({ ...brief, product: e.target.value })} />
          </Field>
          <Field label="Who it is for" htmlFor="ads-audience">
            <TextArea id="ads-audience" value={brief.audience} onChange={(e) => setBrief({ ...brief, audience: e.target.value })} />
          </Field>
          <Field label="The offer" htmlFor="ads-offer">
            <TextArea id="ads-offer" value={brief.offer} onChange={(e) => setBrief({ ...brief, offer: e.target.value })} />
          </Field>
          {platforms.length ? (
            <Field label="Write for" help="Networks of your connected accounts.">
              <div className="flex flex-wrap gap-[8px]">
                {platforms.map((key) => (
                  <Chip key={key} active={brief.platforms.includes(key)} onClick={() => togglePlatform(key)}>
                    {key}
                  </Chip>
                ))}
              </div>
            </Field>
          ) : null}
          <div className="flex justify-end">
            <Btn onClick={create} disabled={creating}>
              {creating ? 'Writing variants…' : 'Generate variants'}
            </Btn>
          </div>
        </div>
      </ActionSection>

      <Panel title="Campaigns" description={liste.length ? `${liste.length} campaign${liste.length > 1 ? 's' : ''}` : undefined} padding={false}>
        {!liste.length ? (
          <Empty title="No campaigns yet" text="Fill in the brief above and press Generate variants." />
        ) : (
          <Table head={['Name', 'Objective', 'Variants', 'Status', '']}>
            {liste.map((campaign: any) => (
              <React.Fragment key={campaign.id}>
                <tr>
                  <Td className="font-[500]">{campaign.name}</Td>
                  <Td className="text-black/70">{libelle(campaign.objective)}</Td>
                  <Td className="tabular-nums">{campaign._count?.variants ?? 0}</Td>
                  <Td>
                    <Badge>{libelle(campaign.status)}</Badge>
                  </Td>
                  <Td>
                    <div className="flex justify-end">
                      <Btn small variant="secondary" aria-expanded={openId === campaign.id} onClick={() => setOpenId(openId === campaign.id ? null : campaign.id)}>
                        {openId === campaign.id ? 'Hide variants' : 'Open'}
                      </Btn>
                    </div>
                  </Td>
                </tr>
                {openId === campaign.id && (
                  <tr>
                    <td colSpan={5} className="px-[24px] py-[16px] bg-black/[0.015]">
                      {!open?.variants ? (
                        <p className="text-[14px] text-black/60">Loading the variants…</p>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[12px]">
                          {open.variants.map((variant: any) => (
                            <article key={variant.id} className="bg-white border border-black/10 rounded-[8px] p-[16px] flex flex-col gap-[8px]">
                              <div className="flex items-center gap-[8px] flex-wrap">
                                <Badge>{variant.platform}</Badge>
                                <span className="text-[12px] text-black/60">
                                  {libelle(variant.angle)} · {libelle(variant.stage)}
                                </span>
                                <span className="ms-auto text-[12px] tabular-nums text-black/60">{variant.score}/100</span>
                              </div>
                              <h4 className="text-[15px] font-[500] text-black/90">{variant.headline}</h4>
                              <p className="text-[14px] text-black/70 whitespace-pre-wrap leading-[1.55]">{variant.primary}</p>
                              {variant.cta ? <p className="text-[13px] font-[500]">{variant.cta}</p> : null}
                              {list(variant.hashtags).length ? (
                                <p className="text-[12px] text-black/50">{list(variant.hashtags).map((h) => `#${h}`).join(' ')}</p>
                              ) : null}
                            </article>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </Table>
        )}
      </Panel>
    </MixpostPage>
  );
};
