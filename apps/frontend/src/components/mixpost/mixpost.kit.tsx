'use client';

// ALTHAEION (20/12) — les briques de page de Mixpost (github.com/inovector/mixpost, AGPL-3.0 : Components/Surface/Panel.vue,
// ActionSection.vue, DataDisplay/PageHeader.vue, Form/*) reecrites en React. Mesures de Mixpost (theme.css) : marge de base
// 24 px, petite 12 px, tres petite 8 px ; texte 16 px ; bordure noire a 10 % ; texte secondaire noir a 60 %. Bordures fines
// arrondies a 8 px (style OpenAnalytics d Althaeion) ; jamais de bleu ni de violet : l action principale est noire.
import React, { FC, ReactNode } from 'react';
import clsx from 'clsx';

/** Une page : bandeau d actions (description a gauche, boutons a droite) puis le contenu, sur fond blanc. */
export const MixpostPage: FC<{ description?: ReactNode; actions?: ReactNode; children: ReactNode; large?: boolean }> = ({
  description,
  actions,
  children,
  large,
}) => (
  <div className="flex-1 min-w-0 bg-newBgColorInner overflow-y-auto">
    <div className={clsx('mx-auto w-full px-[40px] py-[32px] flex flex-col gap-[24px]', large ? 'max-w-[1400px]' : 'max-w-[1120px]')}>
      {(description || actions) && (
        <div className="flex items-start justify-between gap-[24px]">
          <div className="text-[15px] leading-[1.6] text-black/60 max-w-[720px]">{description}</div>
          {actions && <div className="flex items-center gap-[8px] flex-none">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  </div>
);

/** Panel de Mixpost : titre, description, action a droite, puis le contenu. */
export const Panel: FC<{ title?: ReactNode; description?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string; padding?: boolean }> = ({
  title,
  description,
  action,
  children,
  className,
  padding = true,
}) => (
  <section className={clsx('bg-white border border-black/10 rounded-[8px] text-black/90 min-w-0', className)}>
    {(title || action || description) && (
      <div className={clsx('px-[24px] pt-[24px]', children ? 'pb-[12px]' : 'pb-[24px]')}>
        {(title || action) && (
          <div className="flex items-center justify-between gap-[12px]">
            {title && (
              <div role="heading" aria-level={2} className="text-[16px] font-[500]">
                {title}
              </div>
            )}
            {action && <div className="flex items-center gap-[8px]">{action}</div>}
          </div>
        )}
        {description && <p className="mt-[4px] text-[14px] text-black/60 leading-[1.55]">{description}</p>}
      </div>
    )}
    {children && <div className={clsx(padding && 'px-[24px] pb-[24px]', !(title || action || description) && padding && 'pt-[24px]')}>{children}</div>}
  </section>
);

/** ActionSection de Mixpost : titre et explication a gauche (1/3), le panneau a droite (2/3). */
export const ActionSection: FC<{ title: ReactNode; description?: ReactNode; children: ReactNode }> = ({ title, description, children }) => (
  <div className="md:grid md:grid-cols-3 md:gap-[24px]">
    <div className="md:col-span-1">
      <h3 className="text-[18px] font-[500] text-black/90">{title}</h3>
      {description && <p className="mt-[8px] text-[14px] leading-[1.6] text-black/60">{description}</p>}
    </div>
    <div className="mt-[24px] md:mt-0 md:col-span-2">
      <Panel>{children}</Panel>
    </div>
  </div>
);

export const SectionBorder: FC = () => <div className="h-px bg-black/10 my-[8px]" />;

/** Champ de Mixpost : libelle au-dessus, aide en dessous. */
export const Field: FC<{ label: ReactNode; help?: ReactNode; htmlFor?: string; children: ReactNode }> = ({ label, help, htmlFor, children }) => (
  <div className="flex flex-col gap-[8px]">
    <label htmlFor={htmlFor} className="text-[14px] font-[500] text-black/90">
      {label}
    </label>
    {children}
    {help && <p className="text-[13px] text-black/60 leading-[1.5]">{help}</p>}
  </div>
);

const CHAMP =
  'w-full bg-white border border-black/15 rounded-[6px] px-[12px] text-[14px] text-black/90 placeholder:text-black/40 outline-none focus:border-black/60 focus:ring-2 focus:ring-black/10 transition-colors';

export const TextInput: FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...p }) => (
  <input {...p} className={clsx(CHAMP, 'h-[40px]', className)} />
);

export const TextArea: FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...p }) => (
  <textarea {...p} className={clsx(CHAMP, 'py-[10px] min-h-[110px] leading-[1.5] resize-y', className)} />
);

export const Select: FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className, children, ...p }) => (
  <select {...p} className={clsx(CHAMP, 'h-[40px] pe-[32px]', className)}>
    {children}
  </select>
);

/** Boutons de Mixpost : principal (plein, noir), secondaire (bordure), discret (texte). */
export const Btn: FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'quiet' | 'danger'; small?: boolean }> = ({
  variant = 'primary',
  small,
  className,
  type = 'button',
  ...p
}) => (
  <button
    type={type}
    {...p}
    className={clsx(
      'inline-flex items-center justify-center gap-[6px] rounded-[6px] font-[500] whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30',
      small ? 'h-[32px] px-[12px] text-[13px]' : 'h-[40px] px-[16px] text-[14px]',
      variant === 'primary' && 'bg-[#111111] text-white hover:bg-black',
      variant === 'secondary' && 'bg-white text-black/90 border border-black/15 hover:bg-black/[0.03]',
      variant === 'quiet' && 'text-black/70 hover:text-black hover:bg-black/[0.04]',
      variant === 'danger' && 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
      className
    )}
  />
);

/** Pastille a choisir (un trait de voix, un filtre). */
export const Chip: FC<{ active?: boolean; onClick?: () => void; children: ReactNode }> = ({ active, onClick, children }) => (
  <button
    type="button"
    aria-pressed={!!active}
    onClick={onClick}
    className={clsx(
      'h-[32px] px-[12px] rounded-full text-[13px] border transition-colors',
      active ? 'bg-[#111111] border-[#111111] text-white' : 'bg-white border-black/15 text-black/70 hover:border-black/40'
    )}
  >
    {children}
  </button>
);

/** Etat (badge) : neutre, bon, alerte, echec. */
export const Badge: FC<{ tone?: 'neutral' | 'good' | 'warn' | 'bad'; children: ReactNode }> = ({ tone = 'neutral', children }) => (
  <span
    className={clsx(
      'inline-flex items-center h-[22px] px-[8px] rounded-full text-[12px] font-[500] border',
      tone === 'neutral' && 'border-black/15 text-black/70',
      tone === 'good' && 'border-green-600/40 text-green-700 bg-green-50',
      tone === 'warn' && 'border-amber-500/40 text-amber-700 bg-amber-50',
      tone === 'bad' && 'border-red-500/40 text-red-700 bg-red-50'
    )}
  >
    {children}
  </span>
);

/** Chiffre cle (Mixpost Analytics : Followers, Posts published…). */
export const Stat: FC<{ label: ReactNode; value: ReactNode; hint?: ReactNode }> = ({ label, value, hint }) => (
  <Panel>
    <div className="text-[15px] text-black/70">{label}</div>
    <div className="mt-[10px] text-[32px] font-[600] leading-none tabular-nums text-black/90">{value}</div>
    {hint && <div className="mt-[8px] text-[13px] text-black/60">{hint}</div>}
  </Panel>
);

/** Etat vide de Mixpost : une phrase, une action. */
export const Empty: FC<{ title: ReactNode; text?: ReactNode; action?: ReactNode }> = ({ title, text, action }) => (
  <div className="flex flex-col items-center text-center gap-[8px] py-[40px] px-[24px]">
    <div className="text-[16px] font-[500] text-black/90">{title}</div>
    {text && <p className="text-[14px] text-black/60 max-w-[420px] leading-[1.6]">{text}</p>}
    {action && <div className="mt-[8px]">{action}</div>}
  </div>
);

/** Tableau de Mixpost : en-tete gris clair, lignes separees par un trait fin. */
export const Table: FC<{ head: ReactNode[]; children: ReactNode }> = ({ head, children }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-[14px]">
      <thead>
        <tr className="text-start text-black/60 border-b border-black/10">
          {head.map((h, i) => (
            <th key={i} className="text-start font-[500] px-[24px] py-[10px] whitespace-nowrap">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="[&>tr]:border-b [&>tr]:border-black/[0.06] [&>tr:last-child]:border-0">{children}</tbody>
    </table>
  </div>
);
export const Td: FC<{ children?: ReactNode; className?: string }> = ({ children, className }) => (
  <td className={clsx('px-[24px] py-[12px] align-middle', className)}>{children}</td>
);
