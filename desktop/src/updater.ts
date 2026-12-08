import { check, type Update } from '@tauri-apps/plugin-updater';
import { exit, relaunch } from '@tauri-apps/plugin-process';
import { getVersion } from '@tauri-apps/api/app';
import { listen } from '@tauri-apps/api/event';
import { UPDATE_MANIFEST } from './site-url';

export type UpdateInfo = {
  version: string;
  notes: string;
  date: string;
};

export type UpdateState = {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'downloading'
    | 'ready'
    | 'error';
  info?: UpdateInfo;
  progress?: number;
  error?: string;
  /** Afficher la fenêtre de proposition d'installation. */
  prompt?: boolean;
  /** L'utilisateur a demandé plus tard : installation à la fermeture. */
  deferred?: boolean;
  /** La vérification vient d'un clic : on peut annoncer « à jour ». */
  manual?: boolean;
  upToDate?: boolean;
};

const listeners = new Set<(state: UpdateState) => void>();

let state: UpdateState = { status: 'idle' };

/* La mise à jour annoncée par le serveur. On garde l'objet pour ne pas
   relancer une vérification au moment de l'installation. */
let pending: Update | null = null;

/* L'utilisateur a refusé l'installation immédiate : la mise à jour sera
   posée à la fermeture de l'application. */
let deferred = false;

let promptTimer: ReturnType<typeof setTimeout> | null = null;

/* Délai avant de reproposer une mise à jour refusée. */
const RE_PROMPT_DELAY = 30 * 60 * 1000;

function emit(next: UpdateState): void {
  state = next;
  listeners.forEach((listener) => listener(next));
}

export function getUpdateState(): UpdateState {
  return state;
}

export function onUpdateState(
  listener: (state: UpdateState) => void
): () => void {
  listeners.add(listener);
  listener(state);

  return () => listeners.delete(listener);
}

function infoOf(update: Update): UpdateInfo {
  return {
    version: update.version,
    notes: update.body ?? '',
    date: update.date ?? ''
  };
}

async function disposePending(): Promise<void> {
  if (!pending) return;

  const current = pending;
  pending = null;

  try {
    await current.close();
  } catch {
    /* La ressource a peut-être déjà été libérée par l'installation. */
  }
}

/**
 * Vérifie si une mise à jour est disponible.
 *
 * Les paquets sont signés : l'application refuse d'installer une mise à
 * jour dont la signature ne correspond pas à la clé publique embarquée.
 */
export async function checkForUpdates(manual = false): Promise<void> {
  emit({ status: 'checking', manual, upToDate: false });

  try {
    const update = await check();

    if (!update) {
      await disposePending();
      deferred = false;

      emit({
        status: 'idle',
        manual,
        upToDate: manual
      });

      return;
    }

    /* Le serveur a pu annoncer une autre version entre-temps : on remplace
       l'ancienne ressource pour ne pas garder deux paquets en mémoire. */
    if (pending && pending.version !== update.version) await disposePending();

    pending = update;
    deferred = false;

    emit({
      status: 'available',
      info: infoOf(update),
      prompt: true,
      manual
    });
  } catch (error) {
    emit({
      status: 'error',
      manual,
      error:
        error instanceof Error ? error.message : 'Vérification impossible.'
    });
  }
}

/**
 * Télécharge et installe la mise à jour.
 *
 * `restart` vaut vrai pour une installation demandée par l'utilisateur :
 * l'application se ferme, l'installateur travaille, puis l'application se
 * rouvre. À la fermeture (`restart = false`), on installe sans relancer.
 */
async function downloadAndInstall(restart: boolean): Promise<boolean> {
  const update = pending ?? (await check());

  if (!update) {
    emit({ status: 'idle', upToDate: true, manual: true });
    return false;
  }

  pending = update;

  let downloaded = 0;
  let total = 0;

  const info = infoOf(update);

  emit({
    status: 'downloading',
    info,
    progress: 0,
    manual: state.manual
  });

  try {
    await update.downloadAndInstall(
      (event) => {
        switch (event.event) {
          case 'Started':
            total = event.data.contentLength ?? 0;
            break;
          case 'Progress':
            downloaded += event.data.chunkLength;
            emit({
              status: 'downloading',
              info,
              progress: total
                ? Math.min(100, Math.round((downloaded / total) * 100))
                : 0,
              manual: state.manual
            });
            break;
          case 'Finished':
            emit({
              status: 'ready',
              info,
              progress: 100,
              manual: state.manual
            });
            break;
        }
      },
      { restartAfterInstall: restart }
    );

    pending = null;
    deferred = false;

    /* Sous Windows, l'installateur ferme déjà l'application. Ce relancement
       ne concerne donc que les autres systèmes, et ne gêne pas s'il n'est
       jamais atteint. */
    if (restart) await relaunch();

    return true;
  } catch (error) {
    emit({
      status: 'error',
      info,
      manual: true,
      error:
        error instanceof Error
          ? error.message
          : 'Installation impossible.'
    });

    return false;
  }
}

/** Installe tout de suite, puis laisse l'installateur relancer l'app. */
export async function installUpdate(): Promise<void> {
  await downloadAndInstall(true);
}

/** Refuse l'installation immédiate : elle se fera à la fermeture. */
export function deferUpdate(): void {
  if (!pending || !state.info) return;

  deferred = true;

  emit({
    status: 'available',
    info: state.info,
    prompt: false,
    deferred: true
  });

  if (promptTimer) clearTimeout(promptTimer);

  /* La proposition revient après un moment, comme demandé. Si
     l'application est fermée entre-temps, la mise à jour sera posée à la
     fermeture. */
  promptTimer = setTimeout(() => {
    promptTimer = null;

    if (!deferred || !pending || !state.info) return;

    emit({
      status: 'available',
      info: state.info,
      prompt: true,
      deferred: true
    });
  }, RE_PROMPT_DELAY);
}

export function dismissUpdatePrompt(): void {
  emit({
    ...state,
    prompt: false,
    error: undefined,
    status: state.info ? 'available' : 'idle'
  });
}

/**
 * Ferme l'application. Si une mise à jour a été refusée plus tôt, elle est
 * installée silencieusement avant la sortie.
 */
export async function quitApplication(): Promise<void> {
  if (deferred && pending) {
    await downloadAndInstall(false);
  }

  if (promptTimer) clearTimeout(promptTimer);

  try {
    await exit(0);
  } catch {
    /* Rien de plus à faire : le système fermera le processus. */
  }
}

/**
 * Vérification automatique.
 *
 * Une fois au démarrage (après un court délai, pour ne pas ralentir
 * l'ouverture), puis toutes les six heures. Le menu de l'icône de la zone
 * de notification peut demander une vérification immédiate, et « Quitter »
 * passe par l'interface pour installer une mise à jour en attente.
 */
export function startUpdateWatcher(): () => void {
  const timer = setTimeout(() => {
    void checkForUpdates();
  }, 10_000);

  const interval = setInterval(() => {
    void checkForUpdates();
  }, 6 * 60 * 60 * 1000);

  const stops = [
    listen('menu://update', () => {
      void checkForUpdates(true);
    }),
    listen('menu://quit', () => {
      void quitApplication();
    }),
    listen('window://close', () => {
      /* La fenêtre est déjà masquée par Rust. Une mise à jour refusée doit
         être installée maintenant : c'est la fermeture demandée par
         l'utilisateur. */
      if (deferred && pending) void downloadAndInstall(false).then(() => exit(0));
    })
  ];

  return () => {
    clearTimeout(timer);
    clearInterval(interval);
    if (promptTimer) clearTimeout(promptTimer);
    stops.forEach((stop) => void stop.then((off) => off()));
  };
}

export async function currentVersion(): Promise<string> {
  try {
    return await getVersion();
  } catch {
    return '1.0.0';
  }
}

/** Code de version lisible : 1.2.3 devient 10203. */
export function versionCode(version: string): string {
  const [major = 0, minor = 0, patch = 0] = version
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10) || 0);

  return String(major * 10_000 + minor * 100 + patch);
}

/** Compare deux versions semver. Renvoie 1, 0 ou -1. */
export function compareVersions(left: string, right: string): number {
  const parse = (value: string): number[] =>
    value
      .split(/[.+-]/)
      .slice(0, 3)
      .map((part) => Number.parseInt(part, 10) || 0);

  const a = parse(left);
  const b = parse(right);

  for (let index = 0; index < 3; index += 1) {
    const one = a[index] ?? 0;
    const two = b[index] ?? 0;

    if (one > two) return 1;
    if (one < two) return -1;
  }

  return 0;
}

/**
 * Version annoncée par le manifeste distant (celle de la dernière version
 * publiée). Sert à afficher l'état du système de mise à jour dans la barre
 * d'outils.
 */
export async function latestPublishedVersion(): Promise<string | null> {
  try {
    const response = await fetch(UPDATE_MANIFEST, { cache: 'no-store' });

    if (!response.ok) return null;

    const manifest = (await response.json()) as { version?: string };

    return manifest.version ?? null;
  } catch {
    return null;
  }
}
