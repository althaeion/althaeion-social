'use client';

// ALTHAEION (19/12) — double authentification, portee de Mixpost (Profile.vue > Two-factor authentication, AGPL-3.0).
import React, { useCallback, useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';

type Etat = { enabled: boolean; pending: boolean; codesLeft: number };

const Champ = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div className="bg-newBgColorInner h-[42px] border-newTableBorder border rounded-[8px] flex items-center max-w-[320px]">
    <input
      className="h-full bg-transparent outline-none flex-1 text-[14px] text-textColor px-[16px]"
      autoComplete="one-time-code"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const Bouton = ({ children, onClick, disabled, principal }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; principal?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={
      principal
        ? 'h-[40px] px-[18px] rounded-[8px] bg-btnPrimary text-white disabled:opacity-40 w-fit'
        : 'h-[40px] px-[18px] rounded-[8px] border border-newTableBorder disabled:opacity-40 w-fit'
    }
  >
    {children}
  </button>
);

const Codes = ({ codes }: { codes: string[] }) => (
  <div className="flex flex-col gap-[8px]">
    <div className="text-[14px]">
      Recovery codes — save them somewhere safe. Each one works once if you lose your phone. They will not be shown again.
    </div>
    <div className="grid grid-cols-2 gap-[6px] max-w-[320px] font-mono text-[14px] bg-newBgColorInner border border-newTableBorder rounded-[8px] p-[12px]">
      {codes.map((c) => (
        <span key={c}>{c}</span>
      ))}
    </div>
  </div>
);

export const TwoFactorComponent = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [etat, setEtat] = useState<Etat | null>(null);
  const [mise, setMise] = useState<{ secret: string; qr: string; otpauth: string } | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const r = await fetch('/two-factor');
    if (r.ok) setEtat(await r.json());
  }, [fetch]);

  useEffect(() => {
    charger();
  }, []);

  const appel = async (chemin: string, corps?: object) => {
    setEnvoi(true);
    try {
      const r = await fetch(chemin, { method: 'POST', body: JSON.stringify(corps || {}) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        toaster.show(j?.message || 'Something went wrong', 'warning');
        return null;
      }
      return j;
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="flex flex-col gap-[16px]">
      <h3 className="text-[20px]">Security</h3>
      <div className="bg-sixth border-fifth border rounded-[4px] p-[24px] flex flex-col gap-[16px]">
        <div className="flex items-center gap-[12px]">
          <div className="flex-1 text-[15px]">Two-factor authentication</div>
          {etat && (
            <span className={etat.enabled ? 'text-[12px] px-[10px] py-[3px] rounded-full border border-green-600 text-green-500' : 'text-[12px] px-[10px] py-[3px] rounded-full border border-newTableBorder opacity-70'}>
              {etat.enabled ? 'On' : 'Off'}
            </span>
          )}
        </div>
        <div className="text-[14px] opacity-80 max-w-[640px]">
          When it is on, signing in with your password also asks for a 6-digit code from an authenticator app on your phone.
        </div>

        {codes && <Codes codes={codes} />}

        {etat && !etat.enabled && !mise && (
          <Bouton
            principal
            disabled={envoi}
            onClick={async () => {
              const j = await appel('/two-factor/enable');
              if (j) {
                setMise(j);
                setCode('');
                setCodes(null);
              }
            }}
          >
            Turn on
          </Bouton>
        )}

        {mise && (
          <div className="flex flex-col gap-[12px]">
            <div className="text-[14px]">1. Scan this code with your authenticator app, or enter the key by hand.</div>
            <img src={mise.qr} alt="QR code for your authenticator app" width={180} height={180} className="rounded-[8px] bg-white p-[6px]" />
            <div className="font-mono text-[13px] break-all max-w-[420px] select-all">{mise.secret}</div>
            <div className="text-[14px]">2. Enter the 6-digit code the app shows.</div>
            <Champ value={code} onChange={setCode} placeholder="123456" />
            <div className="flex gap-[12px]">
              <Bouton
                principal
                disabled={envoi || code.trim().length < 6}
                onClick={async () => {
                  const j = await appel('/two-factor/confirm', { code: code.trim() });
                  if (j) {
                    setMise(null);
                    setCode('');
                    setCodes(j.recoveryCodes);
                    toaster.show('Two-factor authentication is on', 'success');
                    charger();
                  }
                }}
              >
                Confirm
              </Bouton>
              <Bouton
                disabled={envoi}
                onClick={async () => {
                  await appel('/two-factor/disable');
                  setMise(null);
                  setCode('');
                  charger();
                }}
              >
                Cancel
              </Bouton>
            </div>
          </div>
        )}

        {etat?.enabled && (
          <div className="flex flex-col gap-[12px]">
            <div className="text-[13px] opacity-70">{etat.codesLeft} recovery codes left</div>
            <div className="text-[14px]">Enter a code from your app (or a recovery code) to change these settings.</div>
            <Champ value={code} onChange={setCode} placeholder="Code" />
            <div className="flex gap-[12px] flex-wrap">
              <Bouton
                disabled={envoi || !code.trim()}
                onClick={async () => {
                  const j = await appel('/two-factor/recovery-codes', { code: code.trim() });
                  if (j) {
                    setCode('');
                    setCodes(j.recoveryCodes);
                    toaster.show('New recovery codes created', 'success');
                    charger();
                  }
                }}
              >
                New recovery codes
              </Bouton>
              <Bouton
                disabled={envoi || !code.trim()}
                onClick={async () => {
                  const j = await appel('/two-factor/disable', { code: code.trim() });
                  if (j) {
                    setCode('');
                    setCodes(null);
                    toaster.show('Two-factor authentication is off', 'success');
                    charger();
                  }
                }}
              >
                Turn off
              </Bouton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
