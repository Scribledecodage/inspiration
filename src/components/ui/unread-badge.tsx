import cn from 'clsx';

type UnreadBadgeProps = {
  /** Nombre affiché dans la pastille (1 par défaut). */
  count?: number;
  /** Petite pastille ronde, sans nombre. */
  dot?: boolean;
  className?: string;
};

/**
 * Pastille des contenus non vus.
 *
 * Elle reste bleue, comme l'accent du site, et se pose toujours à l'extérieur
 * de l'élément (icône ou avatar) avec un liseré de la couleur du fond : elle
 * ne dépend donc pas de la taille de l'icône et reste lisible sur les photos.
 */
export function UnreadBadge({
  count = 1,
  dot,
  className
}: UnreadBadgeProps): JSX.Element {
  if (dot)
    return (
      <span
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-main-background bg-main-accent',
          className
        )}
      />
    );

  return (
    <span
      aria-hidden='true'
      className={cn(
        `pointer-events-none absolute -right-1 -top-1 flex h-[18px] min-w-[18px]
         items-center justify-center rounded-full border-2 border-main-background
         bg-main-accent px-1 text-[10px] font-bold leading-none text-white shadow-sm`,
        className
      )}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}
