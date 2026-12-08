/**
 * Icône de la section « Flux » : trois vidéos verticales superposées avec un
 * bouton lecture. Material Symbols n'en propose pas d'équivalent exact, cette
 * icône est donc dessinée à la main sur la même grille de 24 px.
 */
export function FluxShortsIcon({
  className
}: {
  className?: string;
}): JSX.Element {
  return (
    <svg
      aria-hidden='true'
      className={className}
      fill='none'
      viewBox='0 0 24 24'
      xmlns='http://www.w3.org/2000/svg'
    >
      {/* Vidéo arrière */}
      <rect
        height='15'
        rx='2.5'
        stroke='currentColor'
        strokeWidth='1.5'
        width='10'
        x='10'
        y='2'
      />
      {/* Vidéo du milieu */}
      <rect
        height='15'
        rx='2.5'
        stroke='currentColor'
        strokeWidth='1.5'
        width='10'
        x='7'
        y='4.5'
      />
      {/* Vidéo avant, avec le bouton lecture évidé */}
      <path
        clipRule='evenodd'
        d='M6.5 7H11.5C12.88 7 14 8.12 14 9.5V19.5C14 20.88 12.88 22 11.5 22H6.5C5.12 22 4 20.88 4 19.5V9.5C4 8.12 5.12 7 6.5 7ZM7.6 11.8V17.2L12 14.5L7.6 11.8Z'
        fill='currentColor'
        fillRule='evenodd'
      />
    </svg>
  );
}
