import cn from 'clsx';
import { Button } from '@components/ui/button';
import { MaterialIcon } from '@components/ui/material-icon';
import { MobileMenuButton } from '@components/common/mobile-menu-button';
import { ToolTip } from '@components/ui/tooltip';
import type { ReactNode } from 'react';
import type { IconName } from '@components/ui/material-icon';

type HomeHeaderProps = {
  tip?: string;
  title?: string;
  children?: ReactNode;
  iconName?: IconName;
  className?: string;
  disableSticky?: boolean;
  useActionButton?: boolean;
  useMobileSidebar?: boolean;
  beforeTitle?: ReactNode;
  action?: () => void;
};

export function MainHeader({
  tip,
  title,
  children,
  iconName,
  className,
  disableSticky,
  useActionButton,
  beforeTitle,
  action
}: HomeHeaderProps): JSX.Element {
  return (
    <header
      className={cn(
        'hover-animation glass-header z-20 flex min-h-[var(--header-height)] items-center gap-3 border-b border-light-border px-4 py-3 transition-colors dark:border-dark-border',
        !disableSticky && 'sticky top-0',
        className ?? 'flex items-center gap-3'
      )}
    >
      {/* Menu général sur mobile : la barre du bas n'a que cinq onglets,
          le reste (listes, réglages, apparence…) vit dans ce menu. */}
      {!useActionButton && <MobileMenuButton className='-ml-2 xs:hidden' />}
      {useActionButton && (
        <Button
          className='dark-bg-tab group relative p-3 hover:bg-light-primary/10 active:bg-light-primary/20
                     dark:hover:bg-dark-primary/10 dark:active:bg-dark-primary/20'
          onClick={action}
        >
          <MaterialIcon
            className='h-6 w-6'
            iconName={iconName ?? 'arrow_back'}
          />
          <ToolTip tip={tip ?? 'Retour'} />
        </Button>
      )}
      {beforeTitle}
      {title && (
        /* Titre de page : petit et net. Il indique la page courante, il
           n'a pas besoin de pontifier le contenu. */
        <h2 className='section-title-lg min-w-0 truncate' key={title}>
          {title}
        </h2>
      )}
      {children && (
        <div className='ml-auto flex items-center gap-2'>{children}</div>
      )}
    </header>
  );
}
