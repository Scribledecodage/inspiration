import cn from 'clsx';
import { useTheme } from '@lib/context/theme-context';
import { hatMaskStyle } from '@lib/brand';

type SiteMarkProps = {
  className?: string;
};

/**
 * Icône du site.
 *
 * Par défaut elle reprend la couleur d'accent choisie dans Apparence (le PNG
 * sert de masque). L'interrupteur « Icône du site colorée » d'Apparence peut
 * la remettre dans ses couleurs d'origine.
 */
export function SiteMark({ className }: SiteMarkProps): JSX.Element {
  const { brandTint } = useTheme();

  if (brandTint)
    return (
      <span
        aria-hidden='true'
        className={cn('block bg-main-accent', className)}
        style={hatMaskStyle}
      />
    );

  return (
    <img
      aria-hidden='true'
      alt=''
      className={cn('block object-contain', className)}
      src='/MyEspace.png'
    />
  );
}
