import { Fragment, useEffect, useRef, useState } from 'react';
import cn from 'clsx';
import { useWindow } from '@lib/context/window-context';
import { fetchKlipyGifs } from '@lib/klipy';
import { ContainerScrollbar } from '@components/common/container-scrollbar';
import { Modal } from '@components/modal/modal';
import { Button } from '@components/ui/button';
import { CustomIcon } from '@components/ui/custom-icon';
import { MaterialIcon } from '@components/ui/material-icon';
import type { IconName } from '@components/ui/material-icon';
import type { ImagesPreview } from '@lib/types/file';

type GifPickerModalProps = {
  open: boolean;
  closeModal: () => void;
  onSelect: (gif: ImagesPreview[number]) => void;
};

type GifOption = ImagesPreview[number] & { preview?: string };

type GifTheme = {
  id: string;
  label: string;
  /** Requête envoyée à GIPHY ; vide pour les tendances. */
  query: string;
  icon: IconName;
  /** Mots-clés du titre GIPHY qui rattachent un GIF au thème. */
  pattern?: RegExp;
};

const PAGE_SIZE = 24;
/* Une case de thème s'insère dans la grille toutes les N GIFs. */
const THEME_EVERY = 6;

/* Un seul endroit à modifier pour ajouter un thème : il apparaît dans la
   liste, sur les GIFs reconnus et sert de recherche. L'ordre de la liste est
   l'ordre d'affichage : du plus général au plus spécifique. */
const gifThemes: readonly GifTheme[] = [
  { id: 'trending', label: 'Tendances', query: '', icon: 'fire' },
  {
    id: 'funny',
    label: 'Drôle',
    query: 'funny',
    icon: 'mood',
    pattern: /laugh|funny|haha|lol|joke|comedy|hilarious|mdr/i
  },
  {
    id: 'love',
    label: 'Amour',
    query: 'love',
    icon: 'favorite',
    pattern: /love|heart|kiss|romance|valentine|amour/i
  },
  {
    id: 'animals',
    label: 'Animaux',
    query: 'animals',
    icon: 'pets',
    pattern: /cat|dog|puppy|kitten|animal|bear|bird|monkey|rabbit/i
  },
  {
    id: 'anime',
    label: 'Anime',
    query: 'anime',
    icon: 'animation',
    pattern: /anime|manga|waifu|otaku/i
  },
  {
    id: 'gaming',
    label: 'Gaming',
    query: 'gaming',
    icon: 'sports_esports',
    pattern: /gaming|gamer|video game|controller|esport/i
  },
  {
    id: 'minecraft',
    label: 'Minecraft',
    query: 'minecraft',
    icon: 'view_in_ar',
    pattern: /minecraft|roblox|fortnite|among us/i
  },
  {
    id: 'backrooms',
    label: 'Backrooms',
    query: 'backrooms',
    icon: 'visibility',
    pattern: /backrooms|liminal|creepy|horror|scary/i
  },
  {
    id: 'french',
    label: 'Français',
    query: 'france',
    icon: 'translate',
    pattern: /french|france|paris|français/i
  },
  {
    id: 'american',
    label: 'Américain',
    query: 'usa',
    icon: 'public',
    pattern: /american|usa|eagle|uncle sam/i
  },
  {
    id: 'christmas',
    label: 'Noël',
    query: 'christmas',
    icon: 'redeem',
    pattern: /christmas|xmas|santa|noel|noël|snow|winter|elf/i
  },
  {
    id: 'halloween',
    label: 'Halloween',
    query: 'halloween',
    icon: 'celebration',
    pattern: /halloween|pumpkin|spooky|ghost|witch|zombie/i
  },
  {
    id: 'music',
    label: 'Musique',
    query: 'music',
    icon: 'music_note',
    pattern: /music|song|guitar|piano|sing|concert|dj/i
  },
  {
    id: 'cinema',
    label: 'Cinéma',
    query: 'movie',
    icon: 'film_slate',
    pattern: /movie|film|cinema|tv show|oscar/i
  },
  {
    id: 'sport',
    label: 'Sport',
    query: 'sport',
    icon: 'sports_soccer',
    pattern: /sport|football|soccer|basket|tennis|workout|gym|running/i
  },
  {
    id: 'food',
    label: 'Food',
    query: 'food',
    icon: 'restaurant',
    pattern: /food|pizza|burger|cake|coffee|eat|yum|cook/i
  },
  {
    id: 'travel',
    label: 'Voyage',
    query: 'travel',
    icon: 'flight',
    pattern: /travel|plane|beach|vacation|trip|airport/i
  }
];

function getGifTheme(title: string): GifTheme | null {
  return gifThemes.find(({ pattern }) => pattern?.test(title)) ?? null;
}

const ignoredWords = new Set([
  'gif',
  'gifs',
  'by',
  'the',
  'and',
  'with',
  'for',
  'from',
  'this',
  'that',
  'via',
  'giphy',
  'sticker',
  'animated',
  'animation'
]);

/* Étiquette affichée sur chaque case : un texte court tiré du titre GIPHY,
   propre à chaque GIF pour éviter les doublons d'une case à l'autre. */
function getGifLabel(title: string): string {
  const words = title
    .replace(/\s+GIF\s+by\s+.+$/i, '')
    .replace(/\s+by\s+.+$/i, '')
    .replace(/\bGIFs?\b/gi, ' ')
    .split(/\s+/)
    .filter(
      (word) =>
        /[a-zA-ZÀ-ÿ0-9]/.test(word) && !ignoredWords.has(word.toLowerCase())
    );

  const label = words.slice(0, 2).join(' ');

  if (!label) return 'GIF';

  return label.length > 20 ? `${label.slice(0, 19).trimEnd()}…` : label;
}

export function GifPickerModal({
  open,
  closeModal,
  onSelect
}: GifPickerModalProps): JSX.Element {
  const { width } = useWindow();

  /* Sur téléphone et tablette, la fenêtre est une feuille collée au bas de
     l'écran ; sur grand écran, elle est centrée. */
  const isSheet = width < 1024;
  const [query, setQuery] = useState('');
  const [themeId, setThemeId] = useState<string | null>(null);
  const [gifs, setGifs] = useState<GifOption[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);
  const requestedPreviewsRef = useRef(new Set<string>());
  const [themePreviews, setThemePreviews] = useState<Record<string, string>>(
    {}
  );

  const selectedTheme = gifThemes.find(({ id }) => id === themeId) ?? null;

  const loadGifs = async (
    nextOffset: number,
    replace: boolean
  ): Promise<void> => {
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError(false);

    try {
      const trimmedQuery = query.trim();
      const searchTerm = trimmedQuery.length
        ? trimmedQuery
        : selectedTheme?.query ?? '';
      const { gifs: results, hasMore: more } = await fetchKlipyGifs({
        query: searchTerm || undefined,
        page: nextOffset / PAGE_SIZE + 1
      });

      // Une recherche plus récente a pris la main : on ignore cette réponse.
      if (requestId !== requestIdRef.current) return;

      setGifs((current) => (replace ? results : [...current, ...results]));
      setOffset(nextOffset);
      setHasMore(more);
    } catch {
      if (requestId !== requestIdRef.current) return;

      setError(true);
      if (replace) setGifs([]);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    gridRef.current?.scrollTo({ top: 0 });

    // Petite pause pendant la frappe : on n'interroge GIPHY qu'une fois la
    // recherche stabilisée.
    const timeout = setTimeout(() => void loadGifs(0, true), query ? 300 : 0);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query, themeId]);

  useEffect(() => {
    const grid = gridRef.current;
    const sentinel = loadMoreRef.current;

    if (!open || !hasMore || loading || !grid || !sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !loadingMoreRef.current) {
          loadingMoreRef.current = true;
          void loadGifs(offset + PAGE_SIZE, false).finally(() => {
            loadingMoreRef.current = false;
          });
        }
      },
      { root: grid, rootMargin: '0px 0px 400px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
    // loadGifs uses the current query and theme from this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hasMore, loading, offset, query, themeId]);

  /* Aperçu des cases de thème : un seul GIF par thème, demandé une seule
     fois puis gardé en mémoire. */
  useEffect(() => {
    gifs.forEach((_, index) => {
      if (index === 0 || index % THEME_EVERY !== 0) return;

      const theme =
        gifThemes[(Math.floor(index / THEME_EVERY) - 1) % gifThemes.length];

      if (themePreviews[theme.id] || requestedPreviewsRef.current.has(theme.id))
        return;

      requestedPreviewsRef.current.add(theme.id);

      void fetchKlipyGifs({
        query: theme.query || undefined,
        page: 1,
        perPage: 8
      })
        .then(({ gifs: previews }) => {
          const preview = previews[0];

          if (preview)
            setThemePreviews((current) => ({
              ...current,
              [theme.id]: preview.preview ?? preview.src
            }));
        })
        .catch(() => undefined);
    });
  }, [gifs, themePreviews]);

  const handleSelect = (gif: GifOption): void => {
    const cleanGif = { ...gif };
    delete cleanGif.preview;
    onSelect(cleanGif);
    setQuery('');
    setThemeId(null);
    closeModal();
  };

  const handleSearchSubmit = (
    event: React.FormEvent<HTMLFormElement>
  ): void => {
    // Entrée ne doit jamais atteindre le formulaire de publication qui
    // entoure la fenêtre : les événements React traversent les portails.
    event.preventDefault();
    event.stopPropagation();
    void loadGifs(0, true);
  };

  const handleThemeClick = (theme: GifTheme): void => {
    setQuery('');
    setThemeId(theme.id === 'trending' ? null : theme.id);
  };

  const canGoBack = Boolean(query) || Boolean(themeId);

  const handleBack = (): void => {
    if (query) {
      setQuery('');
      return;
    }

    setThemeId(null);
  };

  const searching = Boolean(query.trim());

  /* Dans la vue générale, une case avec du texte ouvre une vue du même
     style (thème ou recherche) ; dans une vue filtrée, elle insère le GIF. */
  const handleCellClick = (
    gif: GifOption,
    theme: GifTheme | null,
    label: string
  ): void => {
    if (!themeId && !searching) {
      if (theme) handleThemeClick(theme);
      else setQuery(label);
      return;
    }

    handleSelect(gif);
  };

  return (
    <Modal
      open={open}
      closeModal={closeModal}
      className='flex items-end justify-center p-0 lg:items-center lg:p-4'
      drag={isSheet ? 'y' : undefined}
      dragListener={false}
      onDragEnd={(_, info): void => {
        if (isSheet && info.offset.y > 80) closeModal();
      }}
      modalClassName={
        isSheet
          ? 'w-full overflow-hidden rounded-t-lg border-t border-light-border bg-main-background pb-[env(safe-area-inset-bottom)] dark:border-dark-border'
          : 'w-full max-w-2xl overflow-hidden rounded-lg bg-main-background shadow-xl'
      }
      modalAnimation={
        isSheet
          ? {
              initial: { y: '100%' },
              animate: { opacity: 1, y: 0 },
              exit: { y: '100%' }
            }
          : undefined
      }
    >
      <div
        className={cn(
          'flex items-center justify-between px-4',
          isSheet ? 'pb-4 pt-2' : 'pb-3 pt-4'
        )}
      >
        <h2 className={cn('font-bold', isSheet ? 'text-lg' : 'text-xl')}>
          GIFs
        </h2>
        <Button
          className='flex h-9 w-9 items-center justify-center rounded-xl p-0 text-light-secondary transition hover:bg-light-secondary/10 focus-visible:outline-none dark:text-dark-secondary dark:hover:bg-dark-secondary/10'
          onClick={closeModal}
          aria-label='Fermer le sélecteur de GIF'
        >
          <MaterialIcon className='h-5 w-5' iconName='close' />
        </Button>
      </div>

      <div className='px-4 pb-4'>
        <div className='flex items-center gap-1'>
          {canGoBack && (
            <button
              className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl p-0 text-light-secondary transition hover:bg-light-secondary/10 dark:text-dark-secondary dark:hover:bg-dark-secondary/10'
              type='button'
              onClick={handleBack}
              aria-label='Revenir en arrière'
            >
              <MaterialIcon className='h-5 w-5' iconName='arrow_back' />
            </button>
          )}
          <form
            className='group flex flex-1 items-center justify-between gap-4 rounded-full bg-main-search-background px-4 py-2 transition focus-within:bg-main-background focus-within:ring-2 focus-within:ring-main-accent'
            onSubmit={handleSearchSubmit}
          >
            <i className='flex h-5 w-5 shrink-0 items-center justify-center'>
              <MaterialIcon
                className='h-5 w-5 text-light-secondary transition-colors group-focus-within:text-main-accent dark:text-dark-secondary'
                iconName='search'
              />
            </i>
            <input
              className='peer flex-1 bg-transparent text-[15px] outline-none placeholder:text-light-secondary dark:placeholder:text-dark-secondary'
              value={query}
              onChange={({ target: { value } }): void => setQuery(value)}
              onKeyDown={(event): void => {
                if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
                  return;

                /* ↑/↓ dans le champ font défiler la grille de GIFs plutôt
                   que de ne rien faire au curseur. */
                event.preventDefault();
                event.stopPropagation();

                const grid = gridRef.current;

                if (grid)
                  grid.scrollTop += event.key === 'ArrowDown' ? 120 : -120;
              }}
              placeholder='Rechercher avec KLIPY'
              aria-label='Rechercher un GIF avec KLIPY'
              autoFocus
            />
          </form>
        </div>
        <div className='relative mt-1 flex h-4 items-center'>
          <span className='pointer-events-none absolute inset-x-0 flex justify-center'>
            {loading && (
              <CustomIcon
                className='h-4 w-4 text-main-accent'
                iconName='SpinnerIcon'
              />
            )}
          </span>
          <p className='ml-auto flex items-center gap-1 pr-1 text-[10px] tracking-wide text-light-secondary dark:text-dark-secondary'>
            Powered by
            <span className='inline-flex items-center rounded bg-[#16181c] px-1.5 py-0.5'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className='h-2.5 w-auto' src='/Kiply.png' alt='KLIPY' />
            </span>
          </p>
        </div>

        <h3 className='mb-2 mt-3 truncate text-sm font-bold text-light-secondary dark:text-dark-secondary'>
          {searching
            ? `Résultats pour « ${query.trim()} »`
            : selectedTheme?.label ?? 'Tendances'}
        </h3>

        <div className='relative -mx-4'>
          <div
            className={cn(
              'hide-native-scrollbar overflow-y-auto overflow-x-hidden',
              isSheet ? 'max-h-[50vh]' : 'max-h-[55vh]'
            )}
            ref={gridRef}
          >
            <div className='grid grid-cols-3 gap-2 px-4 pb-1 sm:grid-cols-4 md:grid-cols-5'>
              {gifs.map((gif, index) => {
                const theme = getGifTheme(gif.alt);
                const label = getGifLabel(gif.alt);
                /* Toutes les N cases, un thème de la liste s'invite dans la
               grille : uniquement dans la vue générale, pas dans une vue
               déjà filtrée. */
                const themeCell =
                  !themeId &&
                  !searching &&
                  index > 0 &&
                  index % THEME_EVERY === 0
                    ? gifThemes[
                        (Math.floor(index / THEME_EVERY) - 1) % gifThemes.length
                      ]
                    : null;

                return (
                  <Fragment key={gif.id}>
                    {themeCell && (
                      <button
                        className={cn(
                          'relative aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-[#3f454d] to-[#1d2126] text-white transition',
                          themeCell.id === (themeId ?? 'trending') &&
                            'ring-2 ring-inset ring-white/90'
                        )}
                        type='button'
                        onClick={(): void => handleThemeClick(themeCell)}
                        aria-pressed={themeCell.id === (themeId ?? 'trending')}
                      >
                        {themePreviews[themeCell.id] && (
                          // Média KLIPY servi tel quel : next/image est interdit.
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            className='h-full w-full object-cover'
                            src={themePreviews[themeCell.id]}
                            alt=''
                            loading='lazy'
                            decoding='async'
                            onError={({ currentTarget }): void => {
                              currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                        <span className='bg-black/45 absolute inset-0' />
                        <span className='absolute inset-0 flex items-center justify-center p-2 text-center text-sm font-extrabold leading-tight'>
                          {themeCell.label}
                        </span>
                      </button>
                    )}
                    <div className='group relative aspect-square overflow-hidden rounded-xl bg-light-secondary/10 dark:bg-dark-secondary/10'>
                      <button
                        className='absolute inset-0 h-full w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-main-accent'
                        type='button'
                        onClick={(): void => handleCellClick(gif, theme, label)}
                        aria-label={`Insérer le GIF : ${gif.alt}`}
                      >
                        {/* Média KLIPY servi tel quel : next/image est interdit. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          className='h-full w-full object-cover transition duration-200 ease-out group-hover:scale-[1.04]'
                          src={gif.preview ?? gif.src}
                          alt={gif.alt}
                          loading='lazy'
                          decoding='async'
                          /* Une image KLIPY cassée est remplacée par un autre
                           GIF déjà chargé ; sinon la case est masquée. */
                          onError={({ currentTarget }): void => {
                            const replacement = gifs[(index + 1) % gifs.length];

                            if (
                              currentTarget.dataset.fallback ||
                              !replacement ||
                              replacement.src === gif.src
                            ) {
                              currentTarget.style.display = 'none';
                              return;
                            }

                            currentTarget.dataset.fallback = 'true';
                            currentTarget.src = replacement.src;
                          }}
                        />
                      </button>
                      {/* Fond gris transparent au survol, coins arrondis hérités. */}
                      <span className='pointer-events-none absolute inset-0 rounded-xl bg-black/0 transition duration-200 group-hover:bg-black/20' />
                      {/* Étiquette au milieu de la case : uniquement dans la vue
                        générale (un clic ouvre le thème du GIF ou son titre).
                        Dans une vue filtrée, les cases restent nues. */}
                      {!themeId && !searching && (
                        <span className='pointer-events-none absolute inset-0 flex items-center justify-center p-1.5'>
                          <button
                            className='pointer-events-auto max-w-full truncate text-center text-sm font-extrabold leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                            type='button'
                            onClick={(): void =>
                              theme ? handleThemeClick(theme) : setQuery(label)
                            }
                          >
                            {label}
                          </button>
                        </span>
                      )}
                    </div>
                  </Fragment>
                );
              })}
              {loading &&
                !gifs.length &&
                Array.from(
                  { length: 15 },
                  (_, index): JSX.Element => (
                    <div
                      aria-hidden='true'
                      className='aspect-square animate-pulse rounded-xl bg-light-secondary/10 dark:bg-dark-secondary/10'
                      key={index}
                    />
                  )
                )}
              {hasMore && (
                <div
                  aria-hidden='true'
                  className='col-span-full h-1'
                  ref={loadMoreRef}
                />
              )}
            </div>
          </div>
          <ContainerScrollbar targetRef={gridRef} />
        </div>

        {!loading && !gifs.length && (
          <p className='py-8 text-center text-light-secondary dark:text-dark-secondary'>
            {error
              ? 'Les GIFs sont temporairement indisponibles.'
              : 'Aucun GIF trouvé.'}
          </p>
        )}
      </div>
    </Modal>
  );
}
