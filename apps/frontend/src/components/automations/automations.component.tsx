'use client';

import useSWR from 'swr';
import React, { useCallback, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { Badge, Btn, Empty, MixpostPage, Panel, Table, Td, TextInput } from '@gitroom/frontend/components/mixpost/mixpost.kit';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import clsx from 'clsx';
import { AutomationBuilder } from '@gitroom/frontend/components/automations/automation.builder';

export const AutomationsComponent = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  const load = useCallback(async (path: string) => (await (await fetch(path)).json()) ?? null, []);

  const { data: automations, isLoading, mutate } = useSWR('/automations', load, {
    revalidateOnFocus: false,
  });
  const { data: runs, mutate: mutateRuns } = useSWR(
    openId ? `/automations/${openId}/runs` : null,
    load
  );

  const act = async (id: string, action: 'activate' | 'pause' | 'run') => {
    setBusy(id + action);
    try {
      const response = await fetch(`/automations/${id}/${action}`, { method: 'POST' });
      if (!response.ok) {
        // The activate endpoint refuses an invalid graph and says why — showing
        // that reason is the whole point of validating at activation.
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || 'failed');
      }
      toaster.show(
        action === 'run' ? 'Workflow fired' : action === 'pause' ? 'Paused' : 'Active',
        'success'
      );
      mutate();
      mutateRuns();
    } catch (err: any) {
      toaster.show(err?.message || 'That did not work', 'warning');
    } finally {
      setBusy(null);
    }
  };

  const create = async () => {
    if (!newName.trim()) {
      return;
    }

    // A new workflow starts as a trigger wired to an end: a valid, inert graph
    // the builder can grow, rather than an empty object that fails validation
    // the first time anyone touches it.
    const body = {
      name: newName,
      triggerType: 'SCHEDULE',
      triggerConfig: { intervalMinutes: 1440 },
      nodes: [
        { id: 'trigger', type: 'TRIGGER', config: {}, label: 'Every day', position: { x: 0, y: 0 } },
        { id: 'end', type: 'END', config: {}, label: 'End', position: { x: 240, y: 0 } },
      ],
      edges: [{ id: 'e1', source: 'trigger', target: 'end' }],
    };

    try {
      await fetch('/automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      setNewName('');
      toaster.show('Workflow created', 'success');
      mutate();
    } catch {
      toaster.show('Could not create the workflow', 'warning');
    }
  };

  if (isLoading) {
    return <LoadingComponent />;
  }

  // ALTHAEION (20/12) — Automations reconstruite comme une page de Mixpost : bandeau (explication + creer), puis un panneau
  // avec le tableau des workflows ; l editeur et les executions s ouvrent sous leur ligne. Memes donnees, memes routes.
  const TON: Record<string, 'good' | 'warn' | 'neutral' | 'bad'> = { ACTIVE: 'good', PAUSED: 'warn', DRAFT: 'neutral', COMPLETED: 'good', FAILED: 'bad', RUNNING: 'neutral', PENDING: 'neutral' };
  const libelle = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
  const liste = automations || [];

  return (
    <MixpostPage
      description="Workflows that run on their own: a trigger, then steps that fetch a feed, call an API, branch on a condition, wait, generate copy in your brand voice, and publish. Every run is recorded step by step."
      actions={
        <form
          className="flex gap-[8px]"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
        >
          <TextInput
            aria-label="New workflow name"
            className="w-[260px]"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Daily digest to LinkedIn"
          />
          <Btn type="submit" disabled={!newName.trim()}>
            Create workflow
          </Btn>
        </form>
      }
      large
    >
      <Panel title="Workflows" description={liste.length ? `${liste.length} workflow${liste.length > 1 ? 's' : ''}` : undefined} padding={false}>
        {!liste.length ? (
          <Empty title="No workflows yet" text="Name your first workflow above and press Create workflow. It starts as a daily trigger you can shape in the editor." />
        ) : (
          <Table head={['Name', 'Status', 'Trigger', 'Next run', '']}>
            {liste.map((automation: any) => (
              <React.Fragment key={automation.id}>
                <tr>
                  <Td className="font-[500]">{automation.name}</Td>
                  <Td>
                    <Badge tone={TON[automation.status] || 'neutral'}>{libelle(automation.status)}</Badge>
                  </Td>
                  <Td className="text-black/70">{automation.triggerType.replace(/_/g, ' ').toLowerCase()}</Td>
                  <Td className="text-black/70 tabular-nums">{automation.nextRunAt ? new Date(automation.nextRunAt).toLocaleString() : '—'}</Td>
                  <Td>
                    <div className="flex justify-end gap-[6px]">
                      <Btn small variant="secondary" disabled={busy === automation.id + 'run'} onClick={() => act(automation.id, 'run')}>
                        Run now
                      </Btn>
                      {automation.status === 'ACTIVE' ? (
                        <Btn small variant="secondary" disabled={busy === automation.id + 'pause'} onClick={() => act(automation.id, 'pause')}>
                          Pause
                        </Btn>
                      ) : (
                        <Btn small disabled={busy === automation.id + 'activate'} onClick={() => act(automation.id, 'activate')}>
                          Activate
                        </Btn>
                      )}
                      <Btn small variant="quiet" aria-expanded={editId === automation.id} onClick={() => setEditId(editId === automation.id ? null : automation.id)}>
                        {editId === automation.id ? 'Close editor' : 'Edit'}
                      </Btn>
                      <Btn small variant="quiet" aria-expanded={openId === automation.id} onClick={() => setOpenId(openId === automation.id ? null : automation.id)}>
                        {openId === automation.id ? 'Hide runs' : 'Runs'}
                      </Btn>
                    </div>
                  </Td>
                </tr>
                {editId === automation.id && (
                  <tr>
                    <td colSpan={5} className="px-[24px] pb-[24px] bg-black/[0.015]">
                      <AutomationBuilder automation={automation} onSaved={() => mutate()} />
                    </td>
                  </tr>
                )}
                {openId === automation.id && (
                  <tr>
                    <td colSpan={5} className="px-[24px] py-[16px] bg-black/[0.015]">
                      {!(runs || []).length ? (
                        <p className="text-[14px] text-black/60">It has not run yet.</p>
                      ) : (
                        <div className="flex flex-col gap-[8px]">
                          {(runs || []).map((run: any) => (
                            <div key={run.id} className="bg-white border border-black/10 rounded-[6px] px-[16px] py-[12px] flex flex-col gap-[8px]">
                              <div className="flex items-center justify-between gap-[12px]">
                                <Badge tone={TON[run.status] || 'neutral'}>{libelle(run.status)}</Badge>
                                <span className="text-[13px] text-black/60 tabular-nums">{new Date(run.createdAt).toLocaleString()}</span>
                              </div>
                              {run.error ? <p className="text-[13px] text-red-700">{run.error}</p> : null}
                              <ol className="flex flex-col gap-[4px]">
                                {(run.nodeRuns || []).map((node: any) => (
                                  <li key={node.id} className="flex items-center gap-[8px] text-[13px] text-black/70">
                                    <span
                                      aria-hidden="true"
                                      className={clsx(
                                        'w-[7px] h-[7px] rounded-full',
                                        node.status === 'COMPLETED' ? 'bg-green-600' : node.status === 'FAILED' ? 'bg-red-600' : 'bg-black/30'
                                      )}
                                    />
                                    <span className="font-[500]">{node.type.charAt(0) + node.type.slice(1).toLowerCase()}</span>
                                    <span className="text-black/50">{libelle(node.status || '')}</span>
                                    {node.error ? <span className="text-red-700">{node.error}</span> : null}
                                  </li>
                                ))}
                              </ol>
                            </div>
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
