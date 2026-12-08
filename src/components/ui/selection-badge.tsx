import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { MaterialIcon } from './material-icon';

type SelectionBadgeProps = {
  /** Affiche la case (mode sélection). */
  visible: boolean;
  /** Case cochée : elle se remplit et affiche une coche. */
  checked: boolean;
  /** Clic sur la case : coche ou décoche, sans ouvrir l'élément. */
  onToggle?: () => void;
  className?: string;
};

/**
 * Case de sélection posée sur un avatar : un rond vide (gris) qui se remplit
 * d'un coup quand on le coche. Partagée par la messagerie et les
 * notifications, pour exactement le même rendu et la même animation.
 */
export function SelectionBadge({
  visible,
  checked,
  onToggle,
  className
}: SelectionBadgeProps): JSX.Element {
  return (
    <AnimatePresence>
      {visible && (
        <motion.span
          animate={{ scale: 1, opacity: 1 }}
          className={cn(
            'absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ring-2 ring-main-background',
            checked
              ? 'border-main-accent bg-main-accent text-white'
              : 'border-light-secondary bg-main-background text-transparent hover:border-main-accent dark:border-dark-secondary',
            className
          )}
          exit={{ scale: 0, opacity: 0 }}
          initial={{ scale: 0, opacity: 0 }}
          onClick={(event) => {
            if (!onToggle) return;
            event.stopPropagation();
            onToggle();
          }}
          transition={{ type: 'spring', stiffness: 500, damping: 26 }}
        >
          <MaterialIcon className='h-3 w-3' iconName='check' solid />
        </motion.span>
      )}
    </AnimatePresence>
  );
}
