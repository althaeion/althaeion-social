'use client';

import useSWR from 'swr';
import { useCallback, useMemo, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { ActionSection, Btn, Chip, Field, MixpostPage, Table, Td, TextArea, TextInput } from '@gitroom/frontend/components/mixpost/mixpost.kit';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';

interface BrandRow {
  name?: string | null;
  website?: string | null;
  description?: string | null;
  audience?: string | null;
  tone?: string | null;
  voice?: string | null;
  language?: string | null;
  colors?: string | null;
  keywords?: string | null;
  avoid?: string | null;
  analyzedAt?: string | null;
}

const list = (value?: string | null): string[] => {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

export const BrandComponent = () => {
  const fetch = useFetch();
  const toaster = useToaster();

  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [form, setForm] = useState<Record<string, any> | null>(null);

  const load = useCallback(async (path: string) => (await (await fetch(path)).json()) ?? null, []);

  const { data: brand, isLoading, mutate } = useSWR<BrandRow>('/brand', load, {
    revalidateOnFocus: false,
  });
  const { data: options } = useSWR('/brand/voice-options', load, { revalidateOnFocus: false });
  const { data: usage } = useSWR('/brand/usage', load, { revalidateOnFocus: false });

  // The saved row is the source of truth until the operator edits something;
  // seeding state from it on every render would fight their typing.
  const state = useMemo(
    () =>
      form ?? {
        name: brand?.name ?? '',
        website: brand?.website ?? '',
        description: brand?.description ?? '',
        audience: brand?.audience ?? '',
        tone: brand?.tone ?? '',
        language: brand?.language ?? 'en',
        voice: list(brand?.voice),
        keywords: list(brand?.keywords),
        avoid: list(brand?.avoid),
        colors: list(brand?.colors),
      },
    [form, brand]
  );

  const set = (key: string, value: any) => setForm({ ...state, [key]: value });

  const toggleTrait = (group: string, trait: string, single: boolean) => {
    const current: string[] = state.voice || [];
    const groupTraits: string[] = options?.groups?.[group] || [];

    if (current.includes(trait)) {
      set('voice', current.filter((t) => t !== trait));
      return;
    }

    // A single-select dimension replaces its own value: asking a model to be
    // both formal and casual makes the output drift, so the UI cannot express it.
    const cleaned = single ? current.filter((t) => !groupTraits.includes(t)) : current;
    set('voice', [...cleaned, trait]);
  };

  const save = async () => {
    setSaving(true);
    try {
      await fetch('/brand', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      toaster.show('Brand profile saved', 'success');
      setForm(null);
      mutate();
    } catch {
      toaster.show('Could not save the brand profile', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const analyze = async () => {
    if (!state.website) {
      toaster.show('Add your website address first', 'warning');
      return;
    }

    setAnalyzing(true);
    try {
      const response = await fetch('/brand/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ website: state.website }),
      });

      if (!response.ok) {
        throw new Error('analyze failed');
      }

      toaster.show('Read your site and filled the profile', 'success');
      setForm(null);
      mutate();
    } catch {
      toaster.show('That page could not be read', 'warning');
    } finally {
      setAnalyzing(false);
    }
  };

  if (isLoading) {
    return <LoadingComponent />;
  }

  // ALTHAEION (20/12) — la page Brand reconstruite comme une page de Mixpost : bandeau (explication + Save), puis des
  // sections « titre a gauche, panneau a droite » (ActionSection). Memes donnees et memes routes qu avant.
  const enregistrer = (
    <Btn onClick={save} disabled={saving}>
      {saving ? 'Saving…' : 'Save'}
    </Btn>
  );

  return (
    <MixpostPage
      description={
        <>
          Everything the AI writes reads this first: posts, captions, ads and anything the autopilot queues. Filling it in is
          the difference between copy that sounds like you and copy that sounds like a model.
          {brand?.analyzedAt ? (
            <span className="block mt-[6px] text-[13px]">Read from your site on {new Date(brand.analyzedAt).toLocaleDateString()}.</span>
          ) : null}
        </>
      }
      actions={enregistrer}
    >
      <ActionSection title="Your brand" description="Start from your website: the AI reads it and fills in the profile. You can edit every field afterwards.">
        <div className="flex flex-col gap-[20px]">
          <Field label="Website" htmlFor="brand-website">
            <div className="flex gap-[8px]">
              <TextInput
                id="brand-website"
                value={state.website}
                onChange={(e) => set('website', e.target.value)}
                placeholder="yourbrand.com"
              />
              <Btn variant="secondary" onClick={analyze} disabled={analyzing}>
                {analyzing ? 'Reading your site…' : 'Fill from my site'}
              </Btn>
            </div>
          </Field>
          <Field label="Brand name" htmlFor="brand-name">
            <TextInput id="brand-name" value={state.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="What it does" htmlFor="brand-description">
            <TextArea id="brand-description" value={state.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <Field label="Audience" htmlFor="brand-audience" help="Who you write for: the people who read your posts.">
            <TextArea id="brand-audience" value={state.audience} onChange={(e) => set('audience', e.target.value)} />
          </Field>
        </div>
      </ActionSection>

      <ActionSection title="Voice" description="How your posts sound. Rows marked « one » take a single value: picking another replaces it.">
        <div className="flex flex-col gap-[20px]">
          {Object.entries(options?.groups || {}).map(([group, traits]) => {
            const single = (options?.singleSelect || []).includes(group);
            return (
              <div key={group} className="flex flex-col gap-[10px]">
                <div className="text-[13px] font-[500] text-black/60 capitalize">
                  {group} {single ? '· one' : ''}
                </div>
                <div className="flex flex-wrap gap-[8px]">
                  {(traits as string[]).map((trait) => (
                    <Chip key={trait} active={(state.voice || []).includes(trait)} onClick={() => toggleTrait(group, trait, single)}>
                      {trait.replace(/_/g, ' ')}
                    </Chip>
                  ))}
                </div>
              </div>
            );
          })}
          {!Object.keys(options?.groups || {}).length && <p className="text-[14px] text-black/60">Loading the voice options…</p>}
        </div>
      </ActionSection>

      <ActionSection title="Vocabulary" description="Words the AI should use, words it must never use, and the language it writes in.">
        <div className="flex flex-col gap-[20px]">
          <Field label="Words it uses" htmlFor="brand-keywords" help="Separate them with commas.">
            <TextInput
              id="brand-keywords"
              value={(state.keywords || []).join(', ')}
              onChange={(e) => set('keywords', e.target.value.split(',').map((x: string) => x.trim()).filter(Boolean))}
            />
          </Field>
          <Field label="Never use" htmlFor="brand-avoid" help="Separate them with commas.">
            <TextInput
              id="brand-avoid"
              value={(state.avoid || []).join(', ')}
              onChange={(e) => set('avoid', e.target.value.split(',').map((x: string) => x.trim()).filter(Boolean))}
            />
          </Field>
          <Field label="Writes in" htmlFor="brand-language" help="A language code, for example en, fr or es.">
            <TextInput id="brand-language" className="max-w-[160px]" value={state.language} onChange={(e) => set('language', e.target.value)} />
          </Field>
        </div>
      </ActionSection>

      {usage ? (
        <ActionSection title="AI spend" description="What the AI used over the last 30 days, by feature.">
          <div className="flex flex-col gap-[16px]">
            <div className="flex items-baseline gap-[8px]">
              <span className="text-[32px] font-[600] tabular-nums leading-none">{usage.total}</span>
              <span className="text-[14px] text-black/60">credits</span>
            </div>
            {(usage.breakdown || []).length ? (
              <div className="-mx-[24px] -mb-[24px] border-t border-black/10">
                <Table head={['Feature', 'Calls', 'Credits']}>
                  {(usage.breakdown || []).map((row: any, i: number) => (
                    <tr key={i}>
                      <Td>{row.feature || row.kind}</Td>
                      <Td className="tabular-nums">{row.calls}</Td>
                      <Td className="tabular-nums">{row.credits}</Td>
                    </tr>
                  ))}
                </Table>
              </div>
            ) : (
              <p className="text-[14px] text-black/60">Nothing spent yet.</p>
            )}
          </div>
        </ActionSection>
      ) : null}

      <div className="flex justify-end">{enregistrer}</div>
    </MixpostPage>
  );
};
