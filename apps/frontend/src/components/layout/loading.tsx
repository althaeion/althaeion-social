'use client';

// ALTHAEION (20/12) — chargement calme (regles d Apple sur les indicateurs de progression : il avance toujours, il reste au
// meme endroit, pas de libelle vague). Plus de rond violet : un petit indicateur neutre pour l interieur des boutons, et pour
// une page, une barre fine qui avance en haut du contenu et des blocs gris doux a la place de ce qui arrive.
import { FC } from 'react';

const Spinner: FC<{
  type?: string;
  color?: string;
  width?: number;
  height?: number;
}> = ({ color = 'currentColor', width = 18, height = 18 }) => {
  const size = Math.min(width, height, 28);
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" role="status" aria-label="In progress" style={{ animation: 'spin 1s cubic-bezier(.45,.05,.55,.95) infinite' }}>
      <circle cx="10" cy="10" r="8" stroke={color} strokeOpacity=".18" strokeWidth="2" />
      <path d="M10 2a8 8 0 018 8" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export { Spinner as default };

export const LoadingComponent: FC<{
  width?: number;
  height?: number;
}> = () => {
  return (
    <div className="flex-1 flex flex-col gap-[14px] relative" role="status" aria-label="Opening the page" data-testid="oz-loading">
      <div className="oz-progress" />
      <div className="flex items-end justify-between gap-[40px] px-[8px] pt-[34px] pb-[22px]">
        <div className="oz-skel h-[44px] w-[260px] rounded-[14px]" />
        <div className="flex flex-col gap-[8px] w-[360px] max-w-[40%]">
          <div className="oz-skel h-[10px] rounded-full" />
          <div className="oz-skel h-[10px] w-[70%] rounded-full" />
        </div>
      </div>
      <div className="oz-skel h-[380px] rounded-[22px]" />
    </div>
  );
};
