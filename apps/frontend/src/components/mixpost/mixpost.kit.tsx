'use client';

// ALTHAEION (20/12) — les briques de page, redessinees pour la nouvelle interface (captures du proprietaire) : l en-tete
// de page (tres grand titre a gauche, texte court a droite), de grandes cartes blanches tres arrondies sur fond gris,
// champs gris doux, boutons en pilule (le principal noir), pastilles. Memes noms et memes proprietes qu avant : les pages
// qui s en servent changent toutes d un coup. Les couleurs passent par les variables du theme (clair et sombre).
import React, { FC, ReactNode } from 'react';
import clsx from 'clsx';
import { PageHeader } from '@gitroom/frontend/components/orbelo/theme';
import { useSectionCourante } from '@gitroom/frontend/components/orbelo/shell';

/** Une page : l en-tete (titre de la page, description, actions) puis le contenu. */
export const MixpostPage: FC<{ description?: ReactNode; actions?: ReactNode; children: ReactNode; large?: boolean; title?: ReactNode }> = ({
  description,
  actions,
  children,
  large,
  title,
}) => {
  const { section, sous } = useSectionCourante();
  return (
    <div className="flex-1 min-w-0">
      <div className={clsx('mx-auto w-full flex flex-col gap-[14px]', large ? 'max-w-[1400px]' : 'max-w-[1200px]')}>
        <PageHeader title={title || sous?.label || section?.label || ''} description={description} actions={actions} />
        {children}
      </div>
    </div>
  );
};

/** Une carte : titre, description, action a droite, puis le contenu. */
export const Panel: FC<{ title?: ReactNode; description?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string; padding?: boolean }> = ({
  title,
  description,
  action,
  children,
  className,
  padding = true,
}) => (
  <section className={clsx('oz-card rounded-[18px] oz-ink min-w-0', className)}>
    {(title || action || description) && (
      <div className={clsx('px-[22px] pt-[20px]', children ? 'pb-[12px]' : 'pb-[20px]')}>
        {(title || action) && (
          <div className="flex items-center justify-between gap-[12px]">
            {title && (
              <div role="heading" aria-level={2} className="text-[14px] font-[500] oz-ink">
                {title}
              </div>
            )}
            {action && <div className="flex items-center gap-[8px]">{action}</div>}
          </div>
        )}
        {description && <p className="mt-[3px] text-[12.5px] oz-muted leading-[1.55]">{description}</p>}
      </div>
    )}
    {children && <div className={clsx(padding && 'px-[22px] pb-[22px]', !(title || action || description) && padding && 'pt-[22px]')}>{children}</div>}
  </section>
);

/** Section : titre et explication a gauche, la carte a droite. */
export const ActionSection: FC<{ title: ReactNode; description?: ReactNode; children: ReactNode }> = ({ title, description, children }) => (
  <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-[14px] items-start">
    <div className="px-[8px] pt-[18px]">
      <h3 className="oz-h2">{title}</h3>
      {description && <p className="mt-[8px] text-[12.5px] leading-[1.6] oz-muted max-w-[340px]">{description}</p>}
    </div>
    <div className="mt-[14px] md:mt-0">
      <Panel>{children}</Panel>
    </div>
  </div>
);

export const SectionBorder: FC = () => <div className="h-px oz-soft2 my-[8px]" />;

/** Champ : libelle au-dessus, aide en dessous. */
export const Field: FC<{ label: ReactNode; help?: ReactNode; htmlFor?: string; children: ReactNode }> = ({ label, help, htmlFor, children }) => (
  <div className="flex flex-col gap-[7px]">
    <label htmlFor={htmlFor} className="text-[12.5px] font-[500] oz-ink">
      {label}
    </label>
    {children}
    {help && <p className="text-[11.5px] oz-muted leading-[1.5]">{help}</p>}
  </div>
);

export const TextInput: FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...p }) => <input {...p} className={clsx('oz-field', className)} />;

export const TextArea: FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...p }) => (
  <textarea {...p} className={clsx('oz-field min-h-[110px]', className)} />
);

export const Select: FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className, children, ...p }) => (
  <select {...p} className={clsx('oz-field', className)}>
    {children}
  </select>
);

/** Boutons en pilule : principal (noir), secondaire (bordure), discret (texte), danger. */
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
      variant === 'primary' && 'oz-btn',
      variant === 'secondary' && 'oz-btn2',
      variant === 'quiet' && 'h-[34px] px-[12px] rounded-full text-[13px] oz-muted oz-hover inline-flex items-center gap-[6px] disabled:opacity-40',
      variant === 'danger' && 'oz-btn2 !text-[color:var(--oz-bad)]',
      small && '!h-[28px] !px-[11px] !text-[12px]',
      className
    )}
  />
);

/** Pastille a choisir (un trait de voix, un filtre). */
export const Chip: FC<{ active?: boolean; onClick?: () => void; children: ReactNode }> = ({ active, onClick, children }) => (
  <button type="button" aria-pressed={!!active} onClick={onClick} className="oz-pill !h-[30px] !px-[13px] !text-[12.5px]">
    {children}
  </button>
);

/** Etat : neutre, bon, alerte, echec (un point de couleur + le mot). */
export const Badge: FC<{ tone?: 'neutral' | 'good' | 'warn' | 'bad'; children: ReactNode }> = ({ tone = 'neutral', children }) => (
  <span className="inline-flex items-center gap-[6px] h-[22px] px-[9px] rounded-full text-[11.5px] font-[500] oz-soft oz-ink2">
    <span
      className={clsx(
        'w-[6px] h-[6px] rounded-full',
        tone === 'neutral' && 'bg-[color:var(--oz-faint)]',
        tone === 'good' && 'bg-[color:var(--oz-good)]',
        tone === 'warn' && 'bg-[color:var(--oz-warn)]',
        tone === 'bad' && 'bg-[color:var(--oz-bad)]'
      )}
    />
    {children}
  </span>
);

/** Chiffre cle. */
export const Stat: FC<{ label: ReactNode; value: ReactNode; hint?: ReactNode }> = ({ label, value, hint }) => (
  <Panel>
    <div className="text-[12px] oz-muted">{label}</div>
    <div className="mt-[10px] text-[34px] font-[500] tracking-[-0.03em] leading-none tabular-nums oz-ink">{value}</div>
    {hint && <div className="mt-[8px] text-[12px] oz-muted">{hint}</div>}
  </Panel>
);

/** Etat vide : une phrase, une action. */
export const Empty: FC<{ title: ReactNode; text?: ReactNode; action?: ReactNode }> = ({ title, text, action }) => (
  <div className="flex flex-col items-center text-center gap-[8px] py-[44px] px-[24px]">
    <div className="text-[15px] font-[500] oz-ink">{title}</div>
    {text && <p className="text-[12.5px] oz-muted max-w-[420px] leading-[1.6]">{text}</p>}
    {action && <div className="mt-[8px]">{action}</div>}
  </div>
);

/** Tableau : en-tete discret, lignes separees par un trait fin. */
export const Table: FC<{ head: ReactNode[]; children: ReactNode }> = ({ head, children }) => (
  <div className="overflow-x-auto oz-scroll">
    <table className="w-full text-[13px] oz-ink">
      <thead>
        <tr className="text-start oz-faint">
          {head.map((h, i) => (
            <th key={i} className="text-start font-[500] text-[11.5px] px-[22px] py-[10px] whitespace-nowrap border-b oz-line">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="[&>tr]:border-b [&>tr]:border-[color:var(--oz-line)] [&>tr:last-child]:border-0 [&>tr:hover]:bg-[color:var(--oz-hover)]">{children}</tbody>
    </table>
  </div>
);
export const Td: FC<{ children?: ReactNode; className?: string }> = ({ children, className }) => (
  <td className={clsx('px-[22px] py-[12px] align-middle', className)}>{children}</td>
);
