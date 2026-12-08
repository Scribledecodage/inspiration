import { motion } from 'framer-motion';
import cn from 'clsx';
import { Button } from '@components/ui/button';
import { MaterialIcon } from '@components/ui/material-icon';
import { ToolTip } from '@components/ui/tooltip';
import { variants } from './input';
import type { IconName } from '@components/ui/material-icon';

type Options = {
  name: string;
  iconName: IconName;
  disabled: boolean;
  active?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}[];

const buildOptions = (
  onGifClick: () => void,
  onPollClick: () => void,
  onLocationClick: () => void,
  onPhotosClick: () => void,
  hasPoll: boolean,
  hasLocation: boolean
): Readonly<Options> => [
  {
    name: 'Ajouter une photo ou une vidéo',
    iconName: 'upload_file',
    disabled: false,
    onClick: onPhotosClick
  },
  {
    name: 'GIF',
    iconName: 'sticker',
    disabled: false,
    onClick: onGifClick
  },
  {
    name: hasPoll ? 'Modifier le sondage' : 'Sondage',
    iconName: 'ballot',
    disabled: false,
    active: hasPoll,
    onClick: onPollClick
  },
  {
    name: hasLocation ? 'Modifier la localisation' : 'Localisation',
    iconName: 'my_location',
    disabled: false,
    active: hasLocation,
    onClick: onLocationClick
  }
];

type InputOptionsProps = {
  reply?: boolean;
  modal?: boolean;
  isValidTweet: boolean;
  isCharLimitExceeded: boolean;
  /** Un sondage est déjà attaché à la publication. */
  hasPoll: boolean;
  /** Une date de publication est programmée. */
  scheduled: boolean;
  /** Un lieu est déjà attaché à la publication. */
  hasLocation: boolean;
  onPhotosClick: () => void;
  onGifClick: () => void;
  onPollClick: () => void;
  onLocationClick: () => void;
};

export function InputOptions({
  reply,
  modal,
  isValidTweet,
  isCharLimitExceeded,
  hasPoll,
  scheduled,
  hasLocation,
  onPhotosClick,
  onGifClick,
  onPollClick,
  onLocationClick
}: InputOptionsProps): JSX.Element {
  let filteredOptions = buildOptions(
    onGifClick,
    onPollClick,
    onLocationClick,
    onPhotosClick,
    hasPoll,
    hasLocation
  );

  /* La localisation n'est pas proposée dans une réponse. */
  if (reply)
    filteredOptions = filteredOptions.filter(
      ({ iconName }) => iconName !== 'my_location' && iconName !== 'upload_file'
    );

  return (
    <motion.div
      className={cn(
        'flex min-w-0 items-center justify-between gap-2',
        modal && 'w-full'
      )}
      {...variants}
    >
      {/* Les outils restent sur une seule ligne, sans barre de défilement. */}
      <div className='flex min-w-0 flex-nowrap items-center gap-1 text-light-primary/80 dark:text-dark-primary/80 sm:gap-1.5'>
        {filteredOptions.map(
          ({ name, iconName, disabled, active, onClick }) => (
            <Button
              className={cn(
                'group relative flex h-10 w-10 shrink-0 items-center justify-center !rounded-full !bg-transparent !p-0 transition-colors hover:!bg-light-primary/10 dark:hover:!bg-dark-primary/10 sm:h-9 sm:w-9',
                active
                  ? 'text-main-accent'
                  : 'text-light-secondary dark:text-dark-secondary'
              )}
              onClick={(event): void => onClick?.(event)}
              disabled={disabled}
              key={name}
            >
              <MaterialIcon className='h-5 w-5' iconName={iconName} />
              <ToolTip tip={name} modal={modal} />
            </Button>
          )
        )}
      </div>
      <div className='flex shrink-0 items-center gap-2 xs:gap-3'>
        {modal ? (
          <>
            <Button
              type='submit'
              className={cn(
                'accent-tab rounded-full px-5 py-2 font-bold text-white',
                isValidTweet
                  ? 'bg-main-accent enabled:hover:bg-main-accent/90 enabled:active:bg-main-accent/75'
                  : 'bg-main-accent/50'
              )}
              disabled={!isValidTweet || isCharLimitExceeded}
            >
              {scheduled ? 'Programmer' : 'Publier'}
            </Button>
          </>
        ) : (
          <>
            <Button
              type='submit'
              className={cn(
                'accent-tab rounded-full bg-main-accent px-4 py-1.5 font-bold text-white',
                isValidTweet
                  ? 'enabled:hover:bg-main-accent/90 enabled:active:bg-main-accent/75'
                  : 'opacity-50'
              )}
              disabled={!isValidTweet}
            >
              {reply ? 'Répondre' : scheduled ? 'Programmer' : 'Publier'}
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
}
