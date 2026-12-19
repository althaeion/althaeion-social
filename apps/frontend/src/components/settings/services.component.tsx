'use client';

// ALTHAEION (19/12) — page « Services », portee de Mixpost (resources/js/Pages/Services.vue, AGPL-3.0) vers Postiz :
// les cles des applications de chaque reseau se saisissent ici au lieu de la configuration du serveur.
// Les secrets ne reviennent jamais du serveur : on montre seulement d ou vient chaque valeur.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';

type Champ = { env: string; label: string; secret: boolean; source: 'app' | 'config' | 'none'; value: string };
type Service = { id: string; name: string; docs: string; status: 'ready' | 'partial' | 'missing'; fields: Champ[] };

const ETAT: Record<Service['status'], string> = { ready: 'Ready', partial: 'Incomplete', missing: 'Not set up' };
const SOURCE: Record<Champ['source'], string> = { app: 'Saved here', config: 'From server settings', none: 'Not set' };

const Carte = ({ service, onSaved }: { service: Service; onSaved: (s: Service[]) => void }) => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [ouvert, setOuvert] = useState(false);
  const [valeurs, setValeurs] = useState<Record<string, string>>({});
  const [envoi, setEnvoi] = useState(false);
  const modifie = Object.values(valeurs).some((v) => v.trim());
  const saisies = service.fields.filter((f) => f.source === 'app').map((f) => f.env);

  const envoyer = useCallback(
    async (corps: { values?: Record<string, string>; clear?: string[] }, message: string) => {
      setEnvoi(true);
      try {
        const r = await fetch(`/system/services/${service.id}`, { method: 'PUT', body: JSON.stringify(corps) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          toaster.show(j?.message || 'The keys could not be saved', 'warning');
          return;
        }
        setValeurs({});
        onSaved(j.services);
        toaster.show(message, 'success');
      } finally {
        setEnvoi(false);
      }
    },
    [fetch, service.id, onSaved, toaster]
  );

  return (
    <div className="bg-sixth border-fifth border rounded-[4px] flex flex-col">
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        aria-expanded={ouvert}
        className="flex items-center gap-[12px] px-[24px] py-[16px] text-start"
      >
        <span className="flex-1 text-[15px]">{service.name}</span>
        <span
          className={clsx(
            'text-[12px] px-[10px] py-[3px] rounded-full border',
            service.status === 'ready' && 'border-green-600 text-green-500',
            service.status === 'partial' && 'border-yellow-600 text-yellow-500',
            service.status === 'missing' && 'border-newTableBorder opacity-70'
          )}
        >
          {ETAT[service.status]}
        </span>
        <span className="opacity-60 text-[12px] w-[14px]">{ouvert ? '−' : '+'}</span>
      </button>
      {ouvert && (
        <div className="px-[24px] pb-[24px] flex flex-col gap-[16px]">
          <a href={service.docs} target="_blank" rel="noreferrer" className="text-[13px] underline opacity-80 w-fit">
            Create the app on {service.name.replace(/ \(.*\)$/, '')}’s developer site
          </a>
          {service.fields.map((f) => (
            <label key={f.env} className="flex flex-col gap-[6px]">
              <span className="text-[14px] flex gap-[8px] items-baseline">
                {f.label}
                <span className="text-[12px] opacity-60">{SOURCE[f.source]}</span>
              </span>
              <span className="bg-newBgColorInner h-[42px] border-newTableBorder border rounded-[8px] flex items-center">
                <input
                  className="h-full bg-transparent outline-none flex-1 text-[14px] text-textColor px-[16px]"
                  type={f.secret ? 'password' : 'text'}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={f.secret && f.source !== 'none' ? '•••••••• (leave empty to keep)' : f.value || ''}
                  value={valeurs[f.env] || ''}
                  onChange={(e) => setValeurs({ ...valeurs, [f.env]: e.target.value })}
                />
              </span>
            </label>
          ))}
          <div className="flex gap-[12px]">
            <button
              type="button"
              disabled={!modifie || envoi}
              onClick={() => envoyer({ values: valeurs }, `${service.name} keys saved`)}
              className="h-[40px] px-[18px] rounded-[8px] bg-btnPrimary text-white disabled:opacity-40"
            >
              {envoi ? 'Saving…' : 'Save'}
            </button>
            {saisies.length > 0 && (
              <button
                type="button"
                disabled={envoi}
                onClick={() => envoyer({ clear: saisies }, `${service.name} keys removed from this page`)}
                className="h-[40px] px-[18px] rounded-[8px] border border-newTableBorder disabled:opacity-40"
              >
                Remove saved keys
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const ServicesComponent = () => {
  const fetch = useFetch();
  const [services, setServices] = useState<Service[] | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    (async () => {
      const r = await fetch('/system/services');
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErreur(j?.message || 'Services could not be loaded');
        return;
      }
      setServices(j.services);
    })();
  }, []);

  const prets = useMemo(() => (services || []).filter((s) => s.status === 'ready').length, [services]);

  return (
    <div className="flex flex-col gap-[16px]">
      <h3 className="text-[20px]">Services</h3>
      <div className="text-[14px] opacity-80 max-w-[640px]">
        Enter the keys of your own developer apps for each network. They are stored encrypted, apply to the whole
        server, and are used within 30 seconds. Keys saved here take priority over the server settings.
      </div>
      {erreur && <div className="text-red-400 text-[14px]">{erreur}</div>}
      {!services && !erreur && <div className="opacity-60 text-[14px]">Loading…</div>}
      {services && (
        <>
          <div className="text-[13px] opacity-70">
            {prets} of {services.length} services ready
          </div>
          {services.map((s) => (
            <Carte key={s.id} service={s} onSaved={setServices} />
          ))}
        </>
      )}
    </div>
  );
};
