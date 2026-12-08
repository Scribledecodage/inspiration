import { useEffect, useRef, useState } from 'react';
import {
  orderBy,
  query,
  limit,
  startAfter,
  getDocs,
  where,
  updateDoc
} from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import cn from 'clsx';
import { useAuth } from '@lib/context/auth-context';
import { userNotificationsCollection } from '@lib/firebase/collections';
import { deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { MainLayout } from '@components/layout/main-layout';
import { ProtectedLayout } from '@components/layout/common-layout';
import { MainContainer } from '@components/home/main-container';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MaterialIcon } from '@components/ui/material-icon';
import { SelectionBadge } from '@components/ui/selection-badge';
import { DefaultAvatar } from '@components/user/default-avatar';
import { UserAvatar } from '@components/user/user-avatar';
import { useWindow } from '@lib/context/window-context';
import { getAvatarSrc, hasCustomAvatar } from '@lib/media';
import { motion } from 'framer-motion';
import type { Notification, NotificationActor } from '@lib/types/notification';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import type { ReactElement, ReactNode } from 'react';

const PAGE_SIZE = 20;
const WELCOME_TITLE = 'Bienvenue sur My Espace';
const WELCOME_BODY =
  "Bonjour et bienvenue !\n\nVotre compte est prêt. Vous pouvez dès maintenant partager vos idées, échanger avec la communauté et découvrir de nouvelles personnes.\n\nPour bien démarrer :\n• complétez votre profil (photo, nom, bio) ;\n• suivez quelques personnes pour enrichir votre fil ;\n• publiez votre premier message ou créez un groupe.\n\nUne question ? Notre équipe est là pour vous aider.\n\nÀ très vite,";

type NotificationIconProps = {
  notif: Notification;
  /** Diamètre du rond : 44 px dans la liste, 64 px dans le détail. */
  size?: number;
};

/* Un avatar rond : la photo si elle existe, sinon la lettre colorée. */
function RoundAvatar({
  person,
  box
}: {
  person: NotificationActor;
  box: string;
}): JSX.Element {
  return (
    <span
      className={cn(
        'block shrink-0 overflow-hidden rounded-full bg-main-search-background',
        box
      )}
    >
      {hasCustomAvatar(person.photoURL) ? (
        <img
          alt={person.name}
          className='h-full w-full object-cover'
          src={getAvatarSrc(person.photoURL, person.gender)}
        />
      ) : (
        <DefaultAvatar fill name={person.username ?? person.name} size={44} />
      )}
    </span>
  );
}

/* L'avatar de la notification : celui de la personne qui a déclenché l'action
   (réponse, mention, message), sinon le vrai logo du site. Jamais d'icône. */
function NotificationIcon({
  notif,
  size = 44
}: NotificationIconProps): JSX.Element {
  const box =
    size >= 64
      ? 'h-16 w-16'
      : size >= 48
      ? 'h-12 w-12'
      : size >= 40
      ? 'h-11 w-11'
      : 'h-8 w-8';
  const logo =
    size >= 64 ? 'h-10 w-10' : size >= 40 ? 'h-7 w-7' : 'h-5 w-5';

  if (notif.actor) return <RoundAvatar box={box} person={notif.actor} />;

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm',
        'ring-1 ring-black/[0.06] dark:ring-white/20',
        box
      )}
    >
      <img
        alt='My Espace'
        className={cn('object-contain', logo)}
        src='/MyEspace.png'
      />
    </span>
  );
}

type NotificationThreadProps = {
  notif: Notification;
  onBack: () => void;
};

/* Fermeture du détail : la croix pivote et s'efface, comme pour fermer une
   conversation dans la messagerie. */
function CloseThreadButton({ onClose }: { onClose: () => void }): JSX.Element {
  const [closing, setClosing] = useState(false);

  return (
    <motion.button
      aria-label='Fermer la notification'
      className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-light-primary transition-colors hover:bg-light-primary/10 active:bg-light-primary/20 dark:text-dark-primary dark:hover:bg-dark-primary/10'
      onClick={() => {
        if (closing) return;
        setClosing(true);
        window.setTimeout(onClose, 170);
      }}
      type='button'
      whileTap={{ scale: 0.86 }}
    >
      <motion.span
        animate={
          closing
            ? { rotate: 90, scale: 0.5, opacity: 0 }
            : { rotate: 0, scale: 1, opacity: 1 }
        }
        className='flex'
        transition={{ duration: 0.16, ease: 'easeIn' }}
      >
        <MaterialIcon className='h-5 w-5' iconName='close' />
      </motion.span>
    </motion.button>
  );
}

/* La notification affichée à côté de la liste, présentée comme une
   conversation : l'expéditeur en haut, le message dans une bulle. */
function NotificationThread({
  notif,
  onBack
}: NotificationThreadProps): JSX.Element {
  return (
    <motion.div
      animate={{ opacity: 1, x: 0 }}
      className='flex h-full min-h-0 flex-col'
      initial={{ opacity: 0, x: 24 }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
    >
      <header className='flex items-center gap-3 border-b border-light-border px-4 py-3 dark:border-dark-border'>
        <h2 className='min-w-0 flex-1 whitespace-normal break-words text-base font-bold text-light-primary dark:text-dark-primary'>
          {notif.title}
        </h2>
        <CloseThreadButton onClose={onBack} />
      </header>

      <div className='min-h-0 flex-1 overflow-y-auto px-4 py-5'>
        {/* Feuille simple : le texte puis la signature, sans fond arrondi. */}
        <div>
          <div className='flex items-start gap-3'>
            <NotificationIcon notif={notif} size={48} />
            <div className='min-w-0 flex-1'>
              <div className='flex items-baseline justify-between gap-3'>
                <p className='break-words text-xl font-bold text-light-primary dark:text-dark-primary'>
                  {notif.title}
                </p>
                <time className='shrink-0 text-xs text-light-secondary dark:text-dark-secondary'>
                  {new Date(notif.createdAt).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short'
                  })}
                </time>
              </div>
              <p className='mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-light-primary dark:text-dark-primary'>
                {notif.body}
              </p>
            </div>
          </div>

          {notif.type === 'welcome' && (
            <p
              className='mt-4 text-right text-[1.7rem] leading-none text-main-accent'
              style={{ fontFamily: "'Great Vibes', cursive" }}
            >
              My Espace
            </p>
          )}

          {/* Le lien de la notification (téléchargement de l'application
              de bureau…). Il est interne au site : le téléchargement se
              fait sans quitter la page. */}
          {notif.link && (
            <a
              className='mt-4 flex w-fit items-center gap-2 rounded-full bg-main-accent px-4 py-2 text-sm font-bold text-white transition hover:brightness-90'
              download
              href={notif.link}
              rel='noopener noreferrer'
            >
              <MaterialIcon className='h-4 w-4' iconName='download' />
              {notif.linkLabel ?? 'Télécharger'}
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function Notifications(): JSX.Element {
  const { user } = useAuth();
  const { width } = useWindow();
  const isMobile = width < 768;
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [cursor, setCursor] =
    useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* Un appui long ouvre la sélection ; le clic qui suit ne doit pas ouvrir la
     notification. */
  const suppressClickRef = useRef(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  /* Quand la section est ouverte, tout ce qui est déjà arrivé est lu. Le
     listener temps réel de la barre latérale reçoit la mise à jour et la
     pastille s'efface sans recharger la page. On laisse un court instant à
     la notification de bienvenue pour être créée avant de balayer. */
  useEffect(() => {
    if (!user?.id) return undefined;

    let cancelled = false;

    const timeoutId = setTimeout(() => {
      void (async () => {
        try {
          const snap = await getDocs(
            query(
              userNotificationsCollection(user.id),
              where('read', '==', false)
            )
          );

          if (cancelled || snap.empty) return;

          await Promise.all(
            snap.docs.map((document) =>
              updateDoc(document.ref, { read: true })
            )
          );

          if (cancelled) return;

          setNotifications((current) =>
            current.map((notification) =>
              notification.read === true
                ? notification
                : { ...notification, read: true }
            )
          );
        } catch {
          /* La pastille s'effacera à la prochaine visite. */
        }
      })();
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [user?.id]);

  // Garantit la notification de bienvenue.
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    void (async () => {
      try {
        const ref = doc(userNotificationsCollection(user.id), 'welcome');
        const snap = await getDoc(ref);
        if (cancelled) return;
        if (snap.exists()) {
          const current = snap.data();
          if (
            current.title !== WELCOME_TITLE ||
            current.body !== WELCOME_BODY ||
            current.type !== 'welcome'
          )
            await updateDoc(ref, {
              title: WELCOME_TITLE,
              body: WELCOME_BODY,
              type: 'welcome'
            });
          return;
        }
        const createdMs =
          typeof user.createdAt === 'number'
            ? user.createdAt
            : user.createdAt &&
              typeof (user.createdAt as { toMillis?: () => number })
                .toMillis === 'function'
            ? (user.createdAt as { toMillis: () => number }).toMillis()
            : Date.now();
        await setDoc(ref, {
          id: 'welcome',
          title: WELCOME_TITLE,
          body: WELCOME_BODY,
          type: 'welcome',
          createdAt: createdMs,
          read: true
        });
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Charge la première page.
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    void (async () => {
      try {
        const q = query(
          userNotificationsCollection(user.id),
          orderBy('createdAt', 'desc'),
          limit(PAGE_SIZE)
        );
        const snap = await getDocs(q);
        if (cancelled) return;
        const docs = snap.docs.map((d) => d.data());
        setNotifications(docs);
        setCursor(snap.docs[snap.docs.length - 1] ?? null);
        setHasMore(snap.docs.length === PAGE_SIZE);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const loadMore = async (): Promise<void> => {
    if (!user?.id || !cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const q = query(
        userNotificationsCollection(user.id),
        orderBy('createdAt', 'desc'),
        startAfter(cursor),
        limit(PAGE_SIZE)
      );
      const snap = await getDocs(q);
      const docs = snap.docs.map((d) => d.data());
      setNotifications((prev) => [...prev, ...docs]);
      setCursor(snap.docs[snap.docs.length - 1] ?? null);
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch {
      // ignore
    } finally {
      setLoadingMore(false);
    }
  };

  // Défilement infini : charge la page suivante quand le sentinel est visible.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMore && hasMore) {
          void loadMore();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, notifications.length]);

  /* Retrait immédiat, avec un toast « Annuler » au lieu d'une popup. */
  const deleteNotificationsWithUndo = async (ids: string[]): Promise<void> => {
    if (!user?.id || !ids.length) return;

    const ownerId = user.id;
    const removed = notifications.filter((item) => ids.includes(item.id));

    if (selectedId && ids.includes(selectedId)) setSelectedId(null);
    setSelectedIds(new Set());

    await Promise.all(
      ids.map((id) =>
        deleteDoc(doc(userNotificationsCollection(ownerId), id)).catch(
          () => null
        )
      )
    );
    setNotifications((prev) =>
      prev.filter((item) => !ids.includes(item.id))
    );

    toast(
      (t) => (
        <span className='flex items-center gap-3 text-sm'>
          <span>
            {ids.length > 1
              ? `${ids.length} notifications retirées`
              : 'Notification retirée'}
          </span>
          <button
            className='font-bold text-main-accent'
            onClick={() => {
              removed.forEach((item) => {
                void setDoc(
                  doc(userNotificationsCollection(ownerId), item.id),
                  item
                );
              });
              setNotifications((prev) => [...removed, ...prev]);
              toast.dismiss(t.id);
            }}
            type='button'
          >
            Annuler
          </button>
        </span>
      ),
      { duration: 6000 }
    );
  };

  /* Les messages privés ont leur propre boîte de réception ; leurs alertes
     n'ont pas besoin de se répéter ici. Les réponses à une publication sont
     déjà visibles sous la publication : on ne les double pas non plus. */
  const sorted = notifications
    .filter(
      (notification) =>
        notification.type !== 'message' && notification.type !== 'reply'
    )
    .map((notification) =>
    notification.id === 'welcome'
      ? { ...notification, title: WELCOME_TITLE, body: WELCOME_BODY }
      : notification
  );
  const selected = sorted.find((n) => n.id === selectedId) ?? null;

  return (
    <MainContainer className='!max-w-6xl !pb-20 xs:!pb-0'>
      <SEO title='Notifications / My Espace' />
      <MainHeader
        title='Notifications'
        useMobileSidebar
        className='min-h-14 flex items-center justify-between'
      >
        <div className='flex items-center gap-2'>
          {selectionMode && selectedIds.size > 0 && (
            <button
              className='flex h-10 w-32 items-center justify-center rounded-full bg-[#e5484d] px-3 text-sm font-bold text-white shadow-sm transition hover:brightness-90 active:scale-95'
              onClick={() => void deleteNotificationsWithUndo([...selectedIds])}
              type='button'
            >
              Retirer ({selectedIds.size})
            </button>
          )}
          <button
            aria-pressed={selectionMode}
            className={cn(
              'flex h-10 w-32 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-colors active:scale-95',
              selectionMode
                ? 'bg-main-accent text-white shadow-sm'
                : 'bg-main-search-background text-light-secondary hover:bg-main-search-background/80 dark:text-dark-secondary'
            )}
            onClick={() => {
              if (selectionMode) {
                setSelectionMode(false);
                setSelectedIds(new Set());
              } else {
                setSelectionMode(true);
              }
            }}
            type='button'
          >
            <MaterialIcon
              className='h-5 w-5'
              iconName={selectionMode ? 'close' : 'cleaning_services'}
            />
            {selectionMode ? 'Annuler' : 'Nettoyer'}
          </button>
        </div>
      </MainHeader>

      <section className='flex min-h-0 flex-1'>
        {selected && isMobile ? (
          <NotificationThread
            notif={selected}
            onBack={(): void => setSelectedId(null)}
          />
        ) : (
          <div className='flex min-h-0 min-w-0 flex-1'>
            {(!selected || !isMobile) && (
              <div className='flex min-w-0 flex-1 flex-col md:w-[48%] md:flex-none md:border-r md:border-light-border md:dark:border-dark-border'>
            <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain'>
              {loading && sorted.length === 0 ? (
                <div className='flex justify-center py-8'>
                  <span className='inline-block h-6 w-6 animate-spin rounded-full border-2 border-main-accent border-t-transparent' />
                </div>
              ) : sorted.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-3 px-6 py-16 text-center'>
                  <span className='flex h-12 w-12 items-center justify-center rounded-2xl bg-main-search-background text-light-secondary dark:text-dark-secondary'>
                    <MaterialIcon className='h-6 w-6' iconName='notifications' />
                  </span>
                  <p className='text-base font-bold text-light-primary dark:text-dark-primary'>
                    Pas de notifications pour le moment
                  </p>
                  <p className='max-w-sm text-sm leading-5 text-light-secondary dark:text-dark-secondary'>
                    Vous trouverez ici les nouveautés de votre compte.
                  </p>
                </div>
              ) : (
                <div className='flex flex-col'>
                  {sorted.map((notif) => {
                    const preview = notif.body.replace(/\s+/g, ' ').trim();
                    const date = new Date(notif.createdAt);
                    const today =
                      new Date().toDateString() === date.toDateString();
                    const dateLabel = today
                      ? date.toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : date.toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short'
                        });

                    return (
                      <div
                        className={cn(
                          'group mx-2 my-1 flex min-h-16 cursor-pointer items-center gap-3 rounded-3xl px-3 transition-[background-color,box-shadow,transform] duration-200 sm:px-4',
                          selectedIds.has(notif.id)
                            ? '-translate-y-0.5 bg-main-accent/10 shadow-sm ring-1 ring-inset ring-main-accent/30'
                            : selectedId === notif.id
                            ? 'bg-main-search-background'
                            : notif.read !== true
                            ? 'bg-main-search-background/60 hover:bg-main-search-background'
                            : 'hover:bg-main-search-background/60'
                        )}
                        data-notif-row={notif.id}
                        key={notif.id}
                        onClick={() => {
                          if (suppressClickRef.current) {
                            suppressClickRef.current = false;
                            return;
                          }
                          if (!selectionMode) return;
                          setSelectedIds((current) => {
                            const next = new Set(current);
                            if (next.has(notif.id)) next.delete(notif.id);
                            else next.add(notif.id);
                            return next;
                          });
                        }}
                        onPointerCancel={() => {
                          if (longPressTimerRef.current) {
                            clearTimeout(longPressTimerRef.current);
                            longPressTimerRef.current = null;
                          }
                        }}
                        onPointerDown={() => {
                          if (longPressTimerRef.current)
                            clearTimeout(longPressTimerRef.current);
                          longPressTimerRef.current = setTimeout(() => {
                            suppressClickRef.current = true;
                            setSelectionMode(true);
                            setSelectedIds((current) => {
                              const next = new Set(current);
                              next.add(notif.id);
                              return next;
                            });
                            longPressTimerRef.current = null;
                          }, 600);
                        }}
                        onPointerUp={() => {
                          if (longPressTimerRef.current) {
                            clearTimeout(longPressTimerRef.current);
                            longPressTimerRef.current = null;
                          } else if (suppressClickRef.current) {
                            /* Le clic suit immédiatement l'appui : on le
                               laisse passer, puis on réarme. */
                            window.setTimeout(() => {
                              suppressClickRef.current = false;
                            }, 350);
                          }
                        }}
                      >
                        <span className='relative flex shrink-0'>
                          <NotificationIcon notif={notif} size={40} />
                          <SelectionBadge
                            checked={selectedIds.has(notif.id)}
                            visible={selectionMode}
                          />
                        </span>
                        <button
                          className='flex min-w-0 flex-1 flex-col py-3.5 pr-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-main-accent'
                          onClick={() => {
                            if (selectionMode) return;
                            /* Recliquer sur la notification déjà ouverte la
                               referme et retire le fond gris. */
                            if (selectedId === notif.id) {
                              setSelectedId(null);
                              return;
                            }
                            setSelectedId(notif.id);
                            if (notif.read !== true) {
                              void (async () => {
                                try {
                                  const { updateDoc } = await import(
                                    'firebase/firestore'
                                  );
                                  await updateDoc(
                                    doc(
                                      userNotificationsCollection(user!.id),
                                      notif.id
                                    ),
                                    { read: true }
                                  );
                                  setNotifications((current) =>
                                    current.map((item) =>
                                      item.id === notif.id
                                        ? { ...item, read: true }
                                        : item
                                    )
                                  );
                                } catch {
                                  // ignore
                                }
                              })();
                            }
                          }}
                          type='button'
                        >
                          <span className='flex items-baseline justify-between gap-2'>
                            <span
                              className={cn(
                                'min-w-0 truncate text-[15px]',
                                notif.read !== true
                                  ? 'font-bold text-light-primary dark:text-dark-primary'
                                  : 'font-semibold text-light-primary dark:text-dark-primary'
                              )}
                            >
                              {notif.title}
                            </span>
                            <time className='shrink-0 text-[11px] text-light-secondary dark:text-dark-secondary'>
                              {dateLabel}
                            </time>
                          </span>
                          <span className='mt-0.5 block truncate text-sm text-light-secondary dark:text-dark-secondary'>
                            {preview}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                  {hasMore && (
                    <div ref={sentinelRef} className='flex justify-center py-4'>
                      {loadingMore && (
                        <span className='inline-block h-5 w-5 animate-spin rounded-full border-2 border-main-accent border-t-transparent' />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
              </div>
            )}
            {selected ? (
              <div className='min-w-0 flex-1'>
                <NotificationThread
                  notif={selected}
                  onBack={(): void => setSelectedId(null)}
                />
              </div>
            ) : (
              <div className='hidden flex-1 flex-col items-center justify-center gap-5 px-10 py-12 md:flex'>
                <UserAvatar
                  userId={user?.id}
                  alt={user?.name ?? ''}
                  className='!self-center'
                  defaultName={user?.username ?? user?.name}
                  frame={user?.avatarFrame}
                  gender={user?.gender}
                  shape={user?.avatarShape}
                  size={72}
                  src={user?.photoURL ?? ''}
                />
                <div className='max-w-sm text-center'>
                  <p className='text-xl font-bold text-light-primary dark:text-dark-primary'>
                    Bienvenue{user?.name ? `, ${user.name}` : ''}
                  </p>
                  <p className='mt-2 text-sm leading-6 text-light-secondary dark:text-dark-secondary'>
                    Choisissez une notification à gauche pour lire son contenu
                    détaillé.
                  </p>
                </div>
                <div className='flex max-w-sm items-start gap-3 rounded-2xl bg-main-search-background px-4 py-3 text-left'>
                  <MaterialIcon
                    className='mt-0.5 h-5 w-5 shrink-0 text-main-accent'
                    iconName='info'
                  />
                  <p className='text-sm leading-5 text-light-secondary dark:text-dark-secondary'>
                    <span className='font-semibold text-light-primary dark:text-dark-primary'>
                      Astuce :
                    </span>{' '}
                    appuyez longuement sur une notification pour la
                    sélectionner, ou utilisez « Nettoyer » pour en gérer
                    plusieurs d’un coup.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

    </MainContainer>
  );
}

Notifications.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>{page}</MainLayout>
  </ProtectedLayout>
);
