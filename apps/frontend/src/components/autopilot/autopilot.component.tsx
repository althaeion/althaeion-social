'use client';

import useSWR from 'swr';
import { useCallback, useMemo, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { ActionSection, Badge, Btn, Chip, Empty, Field, MixpostPage, Panel, Table, Td, TextInput } from '@gitroom/frontend/components/mixpost/mixpost.kit';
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

export const AutopilotComponent = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, any> | null>(null);

  const load = useCallback(async (path: string) => (await (await fetch(path)).json()) ?? null, []);

  const { data: settings, isLoading, mutate } = useSWR('/ads/autopilot/settings', load, {
    revalidateOnFocus: false,
  });
  const { data: runs } = useSWR('/ads/autopilot/runs', load, { revalidateOnFocus: false });
  const { data: integrations } = useSWR('/integrations/list', load, {
    revalidateOnFocus: false,
  });

  const state = useMemo(
    () =>
      form ?? {
        integrations: list(settings?.integrations),
        postsPerWeek: settings?.postsPerWeek ?? 5,
        horizonDays: settings?.horizonDays ?? 14,
        slots: list(settings?.slots),
        topics: list(settings?.topics),
        autoApprove: settings?.autoApprove ?? false,
        weeklyCreditCap: settings?.weeklyCreditCap ?? 0,
      },
    [form, settings]
  );

  const set = (key: string, value: any) => setForm({ ...state, [key]: value });

  const save = async () => {
    setSaving(true);
    try {
      await fetch('/ads/autopilot/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      toaster.show('Autopilot settings saved', 'success');
      setForm(null);
      mutate();
    } catch {
      toaster.show('Could not save', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    try {
      await fetch('/ads/autopilot/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !settings?.active }),
      });
      mutate();
    } catch {
      toaster.show('Could not switch the autopilot', 'warning');
    }
  };

  if (isLoading) {
    return <LoadingComponent />;
  }

  const channels = integrations?.integrations || [];
  const liste = (v: string) => v.split(',').map((s: string) => s.trim()).filter(Boolean);

  // ALTHAEION (20/12) — Autopilot reconstruite comme une page de Mixpost : l etat et ses boutons dans le bandeau, les reglages en
  // sections « titre a gauche, panneau a droite », puis le tableau des passages. Memes donnees, memes routes.
  return (
    <MixpostPage
      description={
        <>
          Keeps the calendar filled without being asked. It counts what is already queued and only tops up the gap, so a busy week
          costs nothing. It writes <strong className="font-[600] text-black/80">drafts</strong> unless you turn that off, and it stops
          at a credit ceiling you set.
        </>
      }
      actions={
        <>
          <Badge tone={settings?.active ? 'good' : 'neutral'}>{settings?.active ? 'On' : 'Off'}</Badge>
          <Btn variant="secondary" onClick={toggleActive}>
            {settings?.active ? 'Switch off' : 'Switch on'}
          </Btn>
          <Btn onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Btn>
        </>
      }
    >
      <ActionSection title="Channels" description="The accounts the autopilot keeps filled.">
        {channels.length ? (
          <div className="flex flex-wrap gap-[8px]">
            {channels.map((integration: any) => {
              const active = state.integrations.includes(integration.id);
              return (
                <Chip
                  key={integration.id}
                  active={active}
                  onClick={() =>
                    set('integrations', active ? state.integrations.filter((i: string) => i !== integration.id) : [...state.integrations, integration.id])
                  }
                >
                  {integration.name}
                </Chip>
              );
            })}
          </div>
        ) : (
          <p className="text-[14px] text-black/60">Connect an account first, from the calendar.</p>
        )}
      </ActionSection>

      <ActionSection title="Schedule" description="How many posts it aims for, how far ahead it fills, and at what times.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[20px]">
          <Field label="Posts per week" htmlFor="ap-week">
            <TextInput id="ap-week" type="number" min={0} value={String(state.postsPerWeek)} onChange={(e) => set('postsPerWeek', Number(e.target.value))} />
          </Field>
          <Field label="Days ahead" htmlFor="ap-days">
            <TextInput id="ap-days" type="number" min={1} value={String(state.horizonDays)} onChange={(e) => set('horizonDays', Number(e.target.value))} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Time slots" htmlFor="ap-slots" help="Separate them with commas, for example 09:30, 17:00.">
              <TextInput id="ap-slots" value={state.slots.join(', ')} onChange={(e) => set('slots', liste(e.target.value))} />
            </Field>
          </div>
        </div>
      </ActionSection>

      <ActionSection title="Topics" description="It rotates through these subjects, in your brand voice.">
        <Field label="Topics" htmlFor="ap-topics" help="Separate them with commas.">
          <TextInput id="ap-topics" value={state.topics.join(', ')} onChange={(e) => set('topics', liste(e.target.value))} />
        </Field>
      </ActionSection>

      <ActionSection title="Limits" description="What it may spend and whether anything leaves without you.">
        <div className="flex flex-col gap-[20px]">
          <Field label="Weekly credit ceiling" htmlFor="ap-cap" help="0 means no ceiling.">
            <TextInput id="ap-cap" type="number" min={0} className="max-w-[200px]" value={String(state.weeklyCreditCap)} onChange={(e) => set('weeklyCreditCap', Number(e.target.value))} />
          </Field>
          <label className="flex items-start gap-[12px] cursor-pointer">
            <input type="checkbox" className="mt-[3px] w-[16px] h-[16px] accent-black" checked={!!state.autoApprove} onChange={(e) => set('autoApprove', e.target.checked)} />
            <span className="text-[14px] text-black/90">
              Publish without review
              <span className="block text-[13px] text-black/60">Off by default. With this on, posts go out unattended.</span>
            </span>
          </label>
        </div>
      </ActionSection>

      <Panel title="Recent passes" padding={false}>
        {!(runs || []).length ? (
          <Empty title="It has not run yet" text="Switch it on and it checks the calendar on its own." />
        ) : (
          <Table head={['When', 'Created', 'Already queued', 'Problem']}>
            {(runs || []).map((run: any) => (
              <tr key={run.id}>
                <Td className="tabular-nums text-black/70">{new Date(run.createdAt).toLocaleString()}</Td>
                <Td className="tabular-nums">{run.created}</Td>
                <Td className="tabular-nums">{run.skipped}</Td>
                <Td className={run.error ? 'text-red-700' : 'text-black/40'}>{run.error || '—'}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </MixpostPage>
  );
};
