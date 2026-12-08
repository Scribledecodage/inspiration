import cn from 'clsx';
import { motion } from 'framer-motion';
import { MaterialIcon } from './material-icon';

type ToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
};

/**
 * Interrupteur à deux états.
 *
 * Pastille pleine quand il est actif, avec un rond blanc coché : l'état reste
 * lisible au premier regard. La couleur est celle choisie dans Apparence.
 */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
  className
}: ToggleProps): JSX.Element {
  return (
    <button
      aria-checked={checked}
      aria-label={label}
      className={cn(
        'relative flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200',
        checked ? 'bg-main-accent' : 'bg-light-border dark:bg-dark-border',
        disabled && 'cursor-not-allowed opacity-50',
        className
      )}
      disabled={disabled}
      onClick={(): void => onChange(!checked)}
      role='switch'
      type='button'
    >
      <motion.span
        animate={{ x: checked ? 20 : 0 }}
        className={cn(
          'flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-sm',
          checked ? 'text-main-accent' : 'text-transparent'
        )}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      >
        <MaterialIcon className='h-4 w-4' iconName='check' solid />
      </motion.span>
    </button>
  );
}
