import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '@lib/context/theme-context';
import { Modal } from '@components/modal/modal';
import { MaterialIcon } from '@components/ui/material-icon';
import { Toggle } from '@components/ui/toggle';
import type { Theme, Accent } from '@lib/types/theme';

type AppearanceModalProps = {
  open: boolean;
  closeModal: () => void;
};

/* Les trois ambiances : clair, sombre (bleu nuit) et très sombre (noir).
   « auto » reste disponible pour suivre le système. Les aperçus sont
   volontairement distincts : bleu nuit clair d'un côté, noir pur de l'autre. */
const themeOptions: { value: Theme; label: string; preview: string }[] = [
  { value: 'light', label: 'Clair', preview: '#ffffff' },
  { value: 'dim', label: 'Sombre', preview: '#26404f' },
  { value: 'dark', label: 'Très sombre', preview: '#000000' }
];

/* Couleur globale du site : tout ce qui est bleu (bouton Publier, liens,
   pastilles, icône du site…) suit cette teinte. Le noir n'est jamais touché.
   Bleu = le bleu du chapeau (110 173 224). */
const accentOptions: { value: Accent; label: string; css: string }[] = [
  { value: 'blue', label: 'Bleu', css: 'var(--accent-blue)' },
  { value: 'orange', label: 'Orange', css: 'var(--accent-orange)' },
  { value: 'purple', label: 'Violet', css: 'var(--accent-purple)' },
  { value: 'pink', label: 'Rose', css: 'var(--accent-pink)' },
  { value: 'red', label: 'Rouge', css: 'var(--accent-red)' },
  { value: 'green', label: 'Vert', css: 'var(--accent-green)' }
];

/* Interrupteur de l'apparence : même composant que partout ailleurs. */

export function AppearanceModal({
  open,
  closeModal
}: AppearanceModalProps): JSX.Element {
  const {
    theme,
    accent,
    customAccent,
    syncEnabled,
    brandTint,
    setTheme,
    setAccent,
    setCustomAccent,
    setSyncEnabled,
    setBrandTint
  } = useTheme();
  const colorInputRef = useRef<HTMLInputElement>(null);
  const [accentSelection, setAccentSelection] = useState(false);

  /* L'interrupteur « texte sélectionné » est mémorisé sur l'appareil : on
     relit le choix après le premier rendu (pas pendant, pour éviter un
     décalage d'hydratation). */
  useEffect(() => {
    setAccentSelection(
      document.documentElement.classList.contains('selection-accent')
    );
  }, []);

  const toggleAccentSelection = (): void => {
    const next = !accentSelection;
    setAccentSelection(next);
    document.documentElement.classList.toggle('selection-accent', next);
    localStorage.setItem('selection-accent', next ? '1' : '0');
  };

  return (
    <Modal
      className='flex items-end justify-center p-0 xs:items-center xs:p-4'
      modalClassName='fixed inset-x-0 bottom-0 w-full rounded-t-3xl border-t border-light-border
                       bg-main-background p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl
                       dark:border-dark-border xs:static xs:max-w-md xs:rounded-2xl xs:border'
      open={open}
      closeModal={closeModal}
    >
      <div className='flex items-center justify-between'>
        <h2 className='text-xl font-bold text-light-primary dark:text-dark-primary'>
          Apparence
        </h2>
        {/* Croix : fond transparent au repos, carré arrondi gris très
            transparent au survol. */}
        <button
          aria-label='Fermer'
          className='flex h-9 w-9 items-center justify-center rounded-xl text-light-primary
                     transition-colors hover:bg-black/10 focus-visible:ring-2
                     focus-visible:ring-main-accent dark:text-dark-primary dark:hover:bg-white/10'
          onClick={closeModal}
          type='button'
        >
          <MaterialIcon className='h-5 w-5' iconName='close' />
        </button>
      </div>

      <section className='mt-5'>
        <h3 className='text-sm font-semibold text-light-primary dark:text-dark-primary'>
          Mode
        </h3>
        <div className='mt-2 grid grid-cols-3 gap-2'>
          {themeOptions.map((option) => {
            const active = theme === option.value;
            const darkPreview = option.value !== 'light';
            return (
              <button
                aria-pressed={active}
                className={`group flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 ${
                  active
                    ? 'border-main-accent bg-main-accent/10'
                    : 'hover:bg-light-search-background/50 border-light-border hover:border-main-accent/40 dark:border-dark-border dark:hover:bg-dark-primary/10'
                }`}
                key={option.value}
                onClick={(): void => setTheme(option.value)}
                type='button'
              >
                {/* Même taille pour tous les aperçus. */}
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-transform duration-200 group-hover:scale-105 ${
                    darkPreview ? 'border-white/20' : 'border-light-line-reply'
                  }`}
                  style={{ backgroundColor: option.preview }}
                >
                  {active && (
                    <MaterialIcon
                      className={`h-5 w-5 ${
                        darkPreview ? 'text-white' : 'text-light-primary'
                      }`}
                      iconName='check'
                    />
                  )}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    active
                      ? 'text-main-accent'
                      : 'text-light-primary group-hover:text-main-accent dark:text-dark-primary'
                  }`}
                >
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
        <button
          className={`mt-2 text-xs font-semibold transition-colors ${
            theme === 'auto'
              ? 'text-main-accent'
              : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary dark:hover:text-dark-primary'
          }`}
          onClick={(): void => setTheme('auto')}
          type='button'
        >
          Suivre le réglage du système
        </button>
      </section>

      <section className='mt-6'>
        <h3 className='text-sm font-semibold text-light-primary dark:text-dark-primary'>
          Couleur d’accent
        </h3>
        <div className='mt-3 flex flex-wrap items-center gap-3'>
          {accentOptions.map((option) => {
            const active = accent === option.value;
            return (
              <motion.button
                aria-label={option.label}
                aria-pressed={active}
                className='flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-offset-2'
                key={option.value}
                onClick={(): void => setAccent(option.value)}
                style={{
                  backgroundColor: `rgb(${option.css})`,
                  boxShadow: active
                    ? `0 0 0 3px rgb(${option.css} / 0.35)`
                    : undefined
                }}
                type='button'
                whileTap={{ scale: 0.9 }}
              >
                {active && (
                  <MaterialIcon
                    className='h-5 w-5 text-white'
                    iconName='check'
                  />
                )}
              </motion.button>
            );
          })}

          {/* Couleur personnalisée : « + » qui ouvre le sélecteur système,
              puis la pastille créée. Un petit « + » permet de la modifier. */}
          <button
            aria-label={
              customAccent
                ? 'Choisir ma couleur personnalisée'
                : 'Ajouter une couleur personnalisée'
            }
            aria-pressed={accent === 'custom'}
            className='relative flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-light-secondary/60 text-light-secondary transition-transform hover:scale-110 dark:border-dark-secondary/60 dark:text-dark-secondary'
            onClick={(): void => {
              if (customAccent) setAccent('custom');
              else colorInputRef.current?.click();
            }}
            style={
              customAccent
                ? {
                    backgroundColor: customAccent,
                    borderColor: customAccent,
                    boxShadow:
                      accent === 'custom'
                        ? `0 0 0 3px ${customAccent}59`
                        : undefined
                  }
                : undefined
            }
            type='button'
          >
            {customAccent ? (
              accent === 'custom' && (
                <MaterialIcon className='h-5 w-5 text-white' iconName='check' />
              )
            ) : (
              <MaterialIcon className='h-5 w-5' iconName='add' />
            )}
            {customAccent && (
              <span
                aria-hidden='true'
                className='absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-light-border bg-main-background text-light-primary dark:border-dark-border dark:text-dark-primary'
                onClick={(event): void => {
                  event.stopPropagation();
                  colorInputRef.current?.click();
                }}
              >
                <MaterialIcon className='h-3 w-3' iconName='add' />
              </span>
            )}
          </button>
          <input
            aria-hidden='true'
            className='absolute h-0 w-0 opacity-0'
            onChange={(event): void => setCustomAccent(event.target.value)}
            ref={colorInputRef}
            tabIndex={-1}
            type='color'
            value={customAccent ?? '#6eade0'}
          />
        </div>
        <p className='mt-2 text-xs text-light-secondary dark:text-dark-secondary'>
          Cette couleur s’applique aux titres de section, au bouton Publier, aux
          liens et à l’icône du site. Par défaut : bleu.
        </p>
      </section>

      <section className='mt-6 rounded-2xl border border-light-border p-3 dark:border-dark-border'>
        <div className='flex items-center justify-between gap-4'>
          <div className='min-w-0'>
            <p className='text-sm font-semibold text-light-primary dark:text-dark-primary'>
              Icône du site colorée
            </p>
            <p className='text-xs text-light-secondary dark:text-dark-secondary'>
              L’icône du site reprend la couleur d’accent. Désactivez pour
              retrouver ses couleurs d’origine.
            </p>
          </div>
          <Toggle
            checked={brandTint}
            label='Colorer l’icône du site avec la couleur d’accent'
            onChange={(checked): void => setBrandTint(checked)}
          />
        </div>
      </section>

      <section className='mt-6 rounded-2xl border border-light-border p-3 dark:border-dark-border'>
        <div className='flex items-center justify-between gap-4'>
          <div className='min-w-0'>
            <p className='text-sm font-semibold text-light-primary dark:text-dark-primary'>
              Synchroniser l’apparence
            </p>
            <p className='text-xs text-light-secondary dark:text-dark-secondary'>
              Vos réglages suivent votre compte sur tous vos appareils.
            </p>
          </div>
          <Toggle
            checked={syncEnabled}
            label='Synchroniser l’apparence sur tous vos appareils'
            onChange={(checked): void => setSyncEnabled(checked)}
          />
        </div>
      </section>

      <section className='mt-6 rounded-2xl border border-light-border p-3 dark:border-dark-border'>
        <div className='flex items-center justify-between gap-4'>
          <div className='min-w-0'>
            <p className='text-sm font-semibold text-light-primary dark:text-dark-primary'>
              Couleur sur le texte sélectionné
            </p>
            <p className='text-xs text-light-secondary dark:text-dark-secondary'>
              Le texte que vous sélectionnez prend la couleur d’accent.
            </p>
          </div>
          <Toggle
            checked={accentSelection}
            label='Appliquer la couleur d’accent au texte sélectionné'
            onChange={(): void => toggleAccentSelection()}
          />
        </div>
      </section>
    </Modal>
  );
}
