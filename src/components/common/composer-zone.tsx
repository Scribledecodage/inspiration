import { motion } from 'framer-motion';
import { Input } from '@components/input/input';

/* Zone de composition sur l'accueil : compositeur en ligne, même présentation
   que la fenêtre de publication, avec une apparition fluide. */
export function ComposerZone(): JSX.Element {
  return (
    <motion.div
      className='border-b border-light-border dark:border-dark-border'
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
    >
      <h2 className='section-title-lg min-w-0 truncate px-4 pb-1 pt-3'>
        Accueil
      </h2>
      <Input />
    </motion.div>
  );
}
