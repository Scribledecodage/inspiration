import { useEffect, useMemo, useState } from 'react';
import { MaterialIcon } from '@components/ui/material-icon';
import {
  applyCustomCss,
  readCustomCss,
  readToolbarVisible,
  writeCustomCss,
  writeToolbarVisible
} from './preferences';
import {
  checkForUpdates,
  compareVersions,
  latestPublishedVersion,
  versionCode,
  type UpdateState
} from './updater';

type DesktopToolbarProps = {
  version: string | null;
  update: UpdateState;
};

const PLACEHOLDER = `/* Personnalisez l'application ici.
   Exemple : agrandir le texte des publications. */
.tweet-text {
  font-size: 16px;
}`;

/**
 * Barre d'outils de l'application de bureau.
 *
 * Discrète, en bas de la fenêtre, elle indique la version et son code,
 * l'état des mises à jour, et ouvre un éditeur de CSS personnel. Le CSS est
 * enregistré sur cet appareil et s'applique immédiatement à toute
 * l'application — y compris à cette barre.
 */
export function DesktopToolbar({
  version,
  update
}: DesktopToolbarProps): JSX.Element {
  const [visible, setVisible] = useState(readToolbarVisible);
  const [editorOpen, setEditorOpen] = useState(false);
  const [css, setCss] = useState(readCustomCss);
  const [latest, setLatest] = useState<string | null>(null);
  const [latestLoading, setLatestLoading] = useState(false);

  const code = useMemo(() => versionCode(version ?? '0.0.0'), [version]);

  useEffect(() => {
    applyCustomCss(css);
    writeCustomCss(css);
  }, [css]);

  useEffect(() => {
    writeToolbarVisible(visible);
    document.documentElement.classList.toggle('has-desktop-toolbar', visible);

    return () =>
      document.documentElement.classList.remove('has-desktop-toolbar');
  }, [visible]);

  useEffect(() => {
    let cancelled = false;

    setLatestLoading(true);

    void latestPublishedVersion().then((remote) => {
      if (cancelled) return;

      setLatest(remote);
      setLatestLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [update.status]);

  const availableVersion = update.info?.version ?? latest;

  const stateLabel = useMemo(() => {
    if (update.status === 'checking') return 'Vérification…';

    if (update.status === 'downloading')
      return `Téléchargement ${update.progress ?? 0} %`;

    if (update.status === 'ready') return 'Prêt à installer';

    if (update.status === 'error') return 'Vérification impossible';

    if (update.info)
      return update.deferred
        ? `v${update.info.version} en attente`
        : `v${update.info.version} disponible`;

    if (latestLoading) return 'Recherche…';

    if (latest && version) {
      const difference = compareVersions(latest, version);

      if (difference > 0) return `v${latest} disponible`;

      return 'À jour';
    }

    return 'Hors ligne';
  }, [
    update.status,
    update.progress,
    update.info,
    update.deferred,
    latest,
    latestLoading,
    version
  ]);

  const stateTone =
    update.status === 'error'
      ? 'error'
      : update.info
      ? 'available'
      : latest && version && compareVersions(latest, version) <= 0
      ? 'ok'
      : 'neutral';

  if (!visible)
    return (
      <button
        aria-label='Afficher la barre d’outils'
        className='desktop-toolbar-reopen'
        onClick={() => setVisible(true)}
        title={`Barre d’outils · version ${version ?? '…'} (${code})`}
        type='button'
      >
        <MaterialIcon className='h-4 w-4' iconName='settings' />
        <span>v{version ?? '…'}</span>
      </button>
    );

  return (
    <>
      {editorOpen && (
        <section
          aria-label='Personnalisation CSS'
          className='desktop-toolbar-panel'
        >
          <header className='desktop-toolbar-panel-header'>
            <div className='min-w-0'>
              <h2 className='desktop-toolbar-panel-title'>
                CSS personnalisé
              </h2>
              <p className='desktop-toolbar-panel-subtitle'>
                Appliqué en direct, uniquement sur cet appareil.
              </p>
            </div>
            <button
              aria-label='Fermer l’éditeur CSS'
              className='desktop-toolbar-icon-button'
              onClick={() => setEditorOpen(false)}
              type='button'
            >
              <MaterialIcon className='h-4 w-4' iconName='close' />
            </button>
          </header>

          <textarea
            aria-label='Votre CSS personnalisé'
            className='desktop-toolbar-editor'
            onChange={(event) => setCss(event.target.value)}
            placeholder={PLACEHOLDER}
            spellCheck={false}
            value={css}
          />

          <footer className='desktop-toolbar-panel-footer'>
            <span className='desktop-toolbar-panel-count'>
              {css.trim().length} caractère{css.trim().length > 1 ? 's' : ''}
            </span>
            <button
              className='desktop-toolbar-text-button'
              onClick={() => setCss('')}
              type='button'
            >
              Réinitialiser
            </button>
            <button
              className='desktop-toolbar-text-button desktop-toolbar-text-button-accent'
              onClick={() => setEditorOpen(false)}
              type='button'
            >
              Terminé
            </button>
          </footer>
        </section>
      )}

      <div aria-label='Barre d’outils My Space' className='desktop-toolbar'>
        <button
          className='desktop-toolbar-brand'
          onClick={() => setEditorOpen((open) => !open)}
          title='Personnaliser le CSS'
          type='button'
        >
          <MaterialIcon className='h-4 w-4' iconName='palette' />
          <span>CSS</span>
        </button>

        <span className='desktop-toolbar-separator' aria-hidden='true' />

        <span className='desktop-toolbar-version' title='Version installée'>
          v{version ?? '…'}
          <span className='desktop-toolbar-code'>code {code}</span>
        </span>

        <span
          aria-live='polite'
          className={`desktop-toolbar-state desktop-toolbar-state-${stateTone}`}
        >
          {stateLabel}
        </span>

        <span className='desktop-toolbar-spacer' />

        {availableVersion && update.info && update.status === 'available' && (
          <span className='desktop-toolbar-note'>
            Mise à jour prête à être installée
          </span>
        )}

        <button
          className='desktop-toolbar-icon-button'
          onClick={() => void checkForUpdates(true)}
          title='Rechercher des mises à jour'
          type='button'
        >
          <MaterialIcon
            className={`h-4 w-4 ${
              update.status === 'checking' ? 'animate-spin' : ''
            }`}
            iconName='refresh'
          />
        </button>

        <button
          aria-label='Masquer la barre d’outils'
          className='desktop-toolbar-icon-button'
          onClick={() => {
            setEditorOpen(false);
            setVisible(false);
          }}
          title='Masquer la barre d’outils'
          type='button'
        >
          <MaterialIcon className='h-4 w-4' iconName='keyboard_arrow_down' />
        </button>
      </div>
    </>
  );
}
