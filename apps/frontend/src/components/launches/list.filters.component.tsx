'use client';

// ALTHAEION (18/12) — filtres de la vue liste, portes de Mixpost (resources/js/Components/Post/PostsFilter.vue,
// AGPL-3.0-or-later) : recherche par mot, etiquettes, comptes. Chaque changement revient a la page 1 de la liste.
import React, { FC, useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useCalendar } from '@gitroom/frontend/components/launches/calendar.context';

const Choix: FC<{
  label: string;
  items: { id: string; name: string; color?: string; picture?: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  empty: string;
}> = ({ label, items, value, onChange, empty }) => {
  const [ouvert, setOuvert] = useState(false);
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent) => {
      if (boite.current && !boite.current.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('mousedown', fermer);
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('mousedown', fermer);
      document.removeEventListener('keydown', echap);
    };
  }, [ouvert]);
  const basculer = (id: string) =>
    onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div ref={boite} className="relative">
      <button
        type="button"
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        className={clsx(
          'h-[38px] px-[12px] rounded-[8px] border border-newTableBorder text-[14px] font-[500] flex items-center gap-[6px]',
          value.length ? 'text-textItemFocused bg-boxFocused' : 'hover:bg-boxFocused'
        )}
      >
        {label}
        {!!value.length && <span className="tabular-nums opacity-70">{value.length}</span>}
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden>
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {ouvert && (
        <div className="absolute z-[50] mt-[6px] min-w-[220px] max-h-[320px] overflow-auto rounded-[12px] border border-newTableBorder bg-newBgColorInner shadow-lg p-[6px]">
          {!items.length && <div className="px-[10px] py-[8px] text-[13px] text-textItemBlur">{empty}</div>}
          {items.map((it) => (
            <label key={it.id} className="flex items-center gap-[8px] px-[10px] h-[34px] rounded-[8px] hover:bg-boxFocused cursor-pointer text-[14px]">
              <input type="checkbox" checked={value.includes(it.id)} onChange={() => basculer(it.id)} className="w-[15px] h-[15px] accent-current" />
              {it.picture ? (
                <img src={it.picture} alt="" className="w-[18px] h-[18px] rounded-full object-cover" />
              ) : it.color ? (
                <span className="w-[10px] h-[10px] rounded-full" style={{ background: it.color }} />
              ) : null}
              <span className="truncate">{it.name}</span>
            </label>
          ))}
          {!!value.length && (
            <button type="button" onClick={() => onChange([])} className="w-full text-start px-[10px] h-[32px] mt-[4px] rounded-[8px] text-[13px] text-textItemBlur hover:bg-boxFocused">
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const ListFiltersComponent: FC = () => {
  const fetch = useFetch();
  const calendar = useCalendar();
  const [mot, setMot] = useState(calendar.listSearch || '');

  // La recherche part 350 ms apres la derniere touche, pas a chaque lettre.
  useEffect(() => {
    if (mot === calendar.listSearch) return;
    const t = setTimeout(() => calendar.setListSearch(mot), 350);
    return () => clearTimeout(t);
  }, [mot]);

  const { data } = useSWR('load-tags', async () => (await fetch('/posts/tags')).json(), { revalidateOnFocus: false });
  const etiquettes = (data?.tags || []).map((t: any) => ({ id: t.id, name: t.name, color: t.color }));
  const comptes = (calendar.integrations || [])
    .filter((i: any) => !i.disabled)
    .map((i: any) => ({ id: i.id, name: i.name, picture: i.picture }));

  return (
    <div className="flex flex-row flex-wrap gap-[8px] items-center">
      <div className="relative">
        <svg className="absolute start-[10px] top-1/2 -translate-y-1/2 opacity-60" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
          <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          value={mot}
          onChange={(e) => setMot(e.target.value)}
          placeholder="Search posts"
          aria-label="Search posts"
          className="h-[38px] w-[200px] rounded-[8px] border border-newTableBorder bg-transparent ps-[30px] pe-[10px] text-[14px] outline-none focus:border-textColor"
        />
      </div>
      <Choix label="Tags" items={etiquettes} value={calendar.listTags} onChange={calendar.setListTags} empty="No tag yet" />
      <Choix label="Accounts" items={comptes} value={calendar.listIntegrations} onChange={calendar.setListIntegrations} empty="No connected account" />
    </div>
  );
};
