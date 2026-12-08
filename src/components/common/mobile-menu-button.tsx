import cn from 'clsx';
import { MaterialIcon } from '@components/ui/material-icon';
import { SiteMark } from '@components/common/site-mark';

type MobileMenuButtonProps = {
  className?: string;
};

/**
 * Bouton du menu mobile : le chapeau du site, peint avec la couleur choisie
 * dans Apparence, se transforme en icône de barre latérale à l'ouverture.
 */
export function MobileMenuButton({
  className
}: MobileMenuButtonProps): JSX.Element {
  return (
    <button
      aria-label='Ouvrir le menu'
      className={cn(
        'relative flex h-12 w-12 items-center justify-center rounded-full text-light-primary transition-colors hover:bg-light-primary/10 focus-visible:ring-2 focus-visible:ring-[#878a8c] dark:text-dark-primary dark:hover:bg-dark-primary/10',
        className
      )}
      onClick={(): void => {
        window.dispatchEvent(new CustomEvent('netblog:menu'));
      }}
      type='button'
    >
      <SiteMark className='mobile-menu-mark h-11 w-11 transition-[opacity,transform] duration-200 ease-out' />
      <span
        aria-hidden='true'
        className='mobile-menu-panel absolute inset-0 flex rotate-90 scale-50 items-center justify-center opacity-0 transition-[opacity,transform] duration-200 ease-out'
      >
        <MaterialIcon
          className='h-7 w-7 text-main-accent'
          iconName='panel_close'
        />
      </span>
    </button>
  );
}
