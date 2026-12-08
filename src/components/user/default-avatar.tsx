import cn from 'clsx';
import { useEffect, useState } from 'react';

type DefaultAvatarProps = {
  /** Diamètre en pixels (le glyphe suit la taille). */
  size: number;
  /** Remplit le conteneur parent au lieu de fixer une taille. */
  fill?: boolean;
  className?: string;
  /** Pseudo (ou nom) : la couleur et la lettre sont tirées de lui. */
  name?: string | null;
};

/* Palette d'avatars : des teintes vives et variées (violet, turquoise, bleu,
   rose, magenta, indigo, cyan, vert, lime, orange, rouge…), sans marron.
   Elles restent assez soutenues pour qu'une lettre blanche soit lisible. */
const AVATAR_COLORS = [
  '#6D28D9',
  '#0D9488',
  '#64748B',
  '#334155',
  '#DB2777',
  '#BE185D',
  '#4F46E5',
  '#2563EB',
  '#1E3A8A',
  '#0E7490',
  '#0F766E',
  '#14532D',
  '#4D7C0F',
  '#15803D',
  '#C2410C',
  '#DC2626',
  '#EA580C',
  '#475569'
] as const;

/* Les avatars sont déterministes : le même compte garde la même couleur et le
   même PNG après une actualisation ou une navigation. */
const avatarPngs = new Map<string, string>();

function getAvatarColor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1)
    hash = (hash * 31 + seed.charCodeAt(index)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function createAvatarPng(initial: string, color: string): string | null {
  const cacheKey = `${initial}:${color}`;
  const cached = avatarPngs.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;

  context.fillStyle = color;
  context.beginPath();
  context.arc(128, 128, 128, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ffffff';
  context.font = '600 144px Inter, system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(initial, 128, 132, 210);

  const png = canvas.toDataURL('image/png');
  avatarPngs.set(cacheKey, png);
  return png;
}

/**
 * Avatar de profil sans photo : la première lettre du pseudo, en majuscule,
 * sur un disque coloré (une couleur déterministe par pseudo).
 */
export function DefaultAvatar({
  size,
  fill,
  className,
  name
}: DefaultAvatarProps): JSX.Element {
  const seed = name?.trim().replace(/^@+/, '') ?? '';
  const initial = seed.charAt(0).toUpperCase();
  const color = initial ? getAvatarColor(seed.toLowerCase()) : '';
  const [png, setPng] = useState<string | null>(null);

  useEffect(() => {
    setPng(initial ? createAvatarPng(initial, color) : null);
  }, [initial, color]);

  if (png)
    return (
      <img
        aria-hidden='true'
        className={cn('block shrink-0 select-none rounded-full object-cover', className)}
        src={png}
        alt=''
        width={fill ? undefined : size}
        height={fill ? undefined : size}
        style={fill ? { width: '100%', height: '100%' } : undefined}
      />
    );

  return (
    <span
      aria-hidden='true'
      className={cn(
        'flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full',
        initial
          ? 'text-white'
          : 'border border-light-border bg-main-search-background dark:border-dark-border',
        fill && 'h-full w-full',
        className
      )}
      style={{
        ...(fill ? {} : { width: size, height: size }),
        ...(initial ? { backgroundColor: color } : {})
      }}
    >
      {initial ? (
        <span
          className='font-semibold leading-none'
          style={{
            fontSize: `${Math.max(10, Math.round(size * 0.45))}px`,
            fontFamily: 'var(--font-main, Inter, system-ui, sans-serif)'
          }}
        >
          {initial}
        </span>
      ) : (
        <svg
          className='h-[58%] w-[58%] text-light-secondary/70 dark:text-dark-secondary'
          fill='currentColor'
          viewBox='0 0 24 24'
        >
          <circle cx='12' cy='8' r='4' />
          <path d='M4.5 21a7.5 7.5 0 0 1 15 0H4.5Z' />
        </svg>
      )}
    </span>
  );
}
