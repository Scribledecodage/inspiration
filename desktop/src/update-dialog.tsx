import { useEffect } from 'react';
import { SiteLogo } from '@components/common/site-logo';
import {
  deferUpdate,
  dismissUpdatePrompt,
  installUpdate,
  type UpdateState
} from './updater';

type UpdateDialogProps = {
  state: UpdateState;
  version: string | null;
};

/**
 * Fenêtre de proposition de mise à jour.
 *
 * Elle remplace le bandeau qui occupait le haut de l'écran : l'utilisateur
 * voit clairement la version proposée, peut l'installer tout de suite, ou
 * demander « Plus tard ». Dans ce dernier cas, la mise à jour sera installée
 * à la fermeture de l'application.
 */
export function UpdateDialog({ state, version }: UpdateDialogProps): JSX.Element | null {
  const isAvailable = state.status === 'available' && Boolean(state.prompt);
  const isWorking = state.status === 'downloading' || state.status === 'ready';
  const isError = state.status === 'error' && Boolean(state.manual);
  const open = isAvailable || isWorking || isError;

  useEffect(() => {
    if (!open) return undefined;

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || isWorking) return;

      if (isAvailable) deferUpdate();
      else dismissUpdatePrompt();
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isAvailable, isWorking]);

  if (!open) return null;

  const info = state.info;
  const progress = state.progress ?? 0;

  return (
    <div
      aria-labelledby='update-dialog-title'
      aria-modal='true'
      className='update-dialog'
      role='dialog'
    >
      <div
        className='update-dialog-backdrop'
        onClick={
          isWorking
            ? undefined
            : isAvailable
            ? deferUpdate
            : dismissUpdatePrompt
        }
      />

      <div className='update-dialog-card'>
        <header className='update-dialog-header'>
          <span className='update-dialog-logo'>
            <SiteLogo size={40} />
          </span>
          <div className='min-w-0 flex-1'>
            <h2 className='update-dialog-title' id='update-dialog-title'>
              {isWorking
                ? 'Installation de la mise à jour'
                : isError
                ? 'Mise à jour impossible'
                : 'Une nouvelle version est disponible'}
            </h2>
            <p className='update-dialog-subtitle'>
              {info
                ? `My Space ${info.version}${
                    version ? ` · vous utilisez ${version}` : ''
                  }`
                : 'My Space'}
            </p>
          </div>
        </header>

        {isError ? (
          <p className='update-dialog-text text-accent-red' role='alert'>
            {state.error ?? 'La mise à jour n’a pas pu être installée.'}
          </p>
        ) : isWorking ? (
          <div className='update-dialog-progress-block'>
            <p className='update-dialog-text'>
              {state.status === 'ready'
                ? 'La mise à jour est prête. My Space va se fermer puis se rouvrir.'
                : `Téléchargement en cours… ${progress} %`}
            </p>
            <div
              aria-label='Progression du téléchargement'
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={progress}
              className='update-dialog-progress'
              role='progressbar'
            >
              <i style={{ width: `${progress}%` }} />
            </div>
            <p className='update-dialog-hint'>
              Vous pouvez continuer à utiliser My Space pendant le
              téléchargement.
            </p>
          </div>
        ) : (
          <>
            <p className='update-dialog-text'>
              Cette version apporte des corrections et des améliorations.
              L’installation ferme puis rouvre l’application.
            </p>

            {info?.notes && (
              <div className='update-dialog-notes'>
                <p className='update-dialog-notes-title'>Nouveautés</p>
                <p className='update-dialog-notes-body'>{info.notes}</p>
              </div>
            )}

            <p className='update-dialog-hint'>
              Si vous choisissez « Plus tard », la mise à jour sera installée
              à la fermeture de My Space.
            </p>
          </>
        )}

        <footer className='update-dialog-actions'>
          {isWorking ? (
            state.status === 'ready' ? (
              <span className='update-dialog-pill'>Redémarrage…</span>
            ) : (
              <span className='update-dialog-pill'>{progress} %</span>
            )
          ) : isError ? (
            <>
              <button
                className='update-dialog-button update-dialog-button-secondary'
                onClick={dismissUpdatePrompt}
                type='button'
              >
                Fermer
              </button>
              <button
                className='update-dialog-button update-dialog-button-primary'
                onClick={() => void installUpdate()}
                type='button'
              >
                Réessayer
              </button>
            </>
          ) : (
            <>
              <button
                className='update-dialog-button update-dialog-button-secondary'
                onClick={deferUpdate}
                type='button'
              >
                Plus tard
              </button>
              <button
                className='update-dialog-button update-dialog-button-primary'
                onClick={() => void installUpdate()}
                type='button'
              >
                Installer maintenant
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
