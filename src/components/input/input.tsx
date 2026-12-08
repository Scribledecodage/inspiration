import Link from 'next/link';
import { useState, useEffect, useRef, useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { addDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { tweetsCollection } from '@lib/firebase/collections';
import {
  manageReply,
  manageTotalTweets,
  manageTotalPhotos,
  scheduleTweet
} from '@lib/firebase/utils';
import { getStorageErrorMessage, uploadImages } from '@lib/supabase/storage';
import { useAuth } from '@lib/context/auth-context';
import { sleep } from '@lib/utils';
import { fillImagesSizes, getImagesData } from '@lib/validation';
import { notifyUser, preview } from '@lib/notifications';
import { UserAvatar } from '@components/user/user-avatar';
import { MaterialIcon } from '@components/ui/material-icon';
import { InputForm, fromTop } from './input-form';
import { ImagePreview } from './image-preview';
import { MediaMenu } from './media-menu';
import { PollPreview } from './poll-preview';
import { SchedulePreview } from './schedule-preview';
import { LocationPreview } from './location-preview';
import { VoiceRecorder } from './voice-recorder';
import { AudioPlayer } from '@components/common/audio-player';
import { LinkPreviewCard } from '@components/common/link-preview-card';
import { findLink, fetchLinkPreview } from '@lib/link-preview';
import type { LinkPreviewData } from '@lib/link-preview';
import { GifPickerModal } from '@components/modal/gif-picker-modal';
import { PollModal } from '@components/modal/poll-modal';
import { ScheduleModal } from '@components/modal/schedule-modal';
import { LocationModal } from '@components/modal/location-modal';
import { InputOptions } from './input-options';
import { useModal } from '@lib/hooks/useModal';
import { Modal } from '@components/modal/modal';
import { Button } from '@components/ui/button';
import { saveDraft } from '@lib/drafts';
import { Dialog } from '@headlessui/react';
import type { ReactNode, FormEvent, ChangeEvent, ClipboardEvent } from 'react';
import type { WithFieldValue } from 'firebase/firestore';
import type { Variants } from 'framer-motion';
import type { User } from '@lib/types/user';
import type { Tweet, TweetPoll } from '@lib/types/tweet';
import type { FilesWithId, ImagesPreview } from '@lib/types/file';

type InputProps = {
  modal?: boolean;
  reply?: boolean;
  parent?: { id: string; username: string };
  disabled?: boolean;
  children?: ReactNode;
  replyModal?: boolean;
  closeModal?: () => void;
};

export const variants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 }
};

export function Input({
  modal,
  reply,
  parent,
  disabled,
  children,
  replyModal,
  closeModal
}: InputProps): JSX.Element {
  const [selectedImages, setSelectedImages] = useState<FilesWithId>([]);
  const [imagesPreview, setImagesPreview] = useState<ImagesPreview>([]);
  const [selectedGifs, setSelectedGifs] = useState<ImagesPreview>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [visited, setVisited] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  /* Menu des photos : il remplace le sélecteur du système, ouvert au clic
     sur l'icône image. */
  const [photosOpen, setPhotosOpen] = useState(false);
  const [poll, setPoll] = useState<TweetPoll | null>(null);
  const [pollOpen, setPollOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<Date | null>(null);
  const [tweetLocation, setTweetLocation] = useState<string | null>(null);
  const [locationOpen, setLocationOpen] = useState(false);
  /* Message vocal joint à la publication, enregistré par le même composant que
     dans la messagerie. */
  const [recordingOpen, setRecordingOpen] = useState(false);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  /* Flux micro demandé dès le clic sur le bouton : sur iOS/Safari,
     `getUserMedia` doit être appelé dans le geste utilisateur, pas dans un
     effet React déclenché après le rendu. */
  const [voiceStreamPromise, setVoiceStreamPromise] =
    useState<Promise<MediaStream> | null>(null);
  /* Aperçu du lien collé : demandé à la frappe, retiré si le lien disparaît. */
  const [linkPreview, setLinkPreview] = useState<LinkPreviewData | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const { user, isAdmin } = useAuth();
  const { name, username, photoURL, gender, avatarShape, avatarFrame } =
    user as User;

  /* Confirmation avant d'effacer la publication (icône de la poubelle,
     touche Échap). */
  const {
    open: discardOpen,
    openModal: openDiscardModal,
    closeModal: closeDiscardModal
  } = useModal();

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const previewCount = imagesPreview.length;
  const isUploadingImages = !!previewCount;

  useEffect(
    () => {
      /* `preventScroll` : sans lui, le navigateur amène le champ à l'écran
         et la page défile toute seule. */
      if (modal) inputRef.current?.focus({ preventScroll: true });
      return cleanImage;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const sendTweet = async (): Promise<void> => {
    inputRef.current?.blur();

    setLoading(true);

    const isReplying = reply ?? replyModal;
    const userId = user?.id as string;

    // Si une date est programmée, on enregistre une publication programmée
    // (elle sera envoyée automatiquement à l'heure choisie) au lieu de
    // publier immédiatement.
    if (scheduledDate) {
      let scheduledImages: Awaited<ReturnType<typeof uploadImages>> = null;

      try {
        scheduledImages = await uploadImages(userId, selectedImages);
      } catch (error) {
        setLoading(false);
        toast.error(getStorageErrorMessage(error));
        return;
      }

      const scheduledMedia = [...selectedGifs, ...(scheduledImages ?? [])];

      try {
        await scheduleTweet({
          text: inputValue.trim() || null,
          parent: isReplying && parent ? parent : null,
          images: scheduledMedia.length ? scheduledMedia : null,
          poll: poll ?? null,
          createdBy: userId,
          scheduledAt: scheduledDate,
          location: tweetLocation
        });
      } catch {
        setLoading(false);
        toast.error('Impossible de programmer la publication. Réessayez.');
        return;
      }

      toast.success(
        `Publication programmée pour le ${scheduledDate.toLocaleString(
          'fr-FR'
        )}`
      );
      discardTweet();
      setScheduledDate(null);
      setLoading(false);
      if (closeModal) closeModal();
      return;
    }

    let uploadedImages: Awaited<ReturnType<typeof uploadImages>> = null;

    try {
      uploadedImages = await uploadImages(userId, selectedImages);
    } catch (error) {
      setLoading(false);
      toast.error(getStorageErrorMessage(error));
      return;
    }

    const images = [...selectedGifs, ...(uploadedImages ?? [])];

    const tweetData: WithFieldValue<Omit<Tweet, 'id'>> = {
      text: inputValue.trim() || null,
      parent: isReplying && parent ? parent : null,
      images: images.length ? images : null,
      poll: poll ?? null,
      pollVotes: poll ? {} : null,
      location: tweetLocation,
      audioURL,
      audioDuration,
      linkPreview,
      userLikes: [],
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: null,
      userReplies: 0,
      userRetweets: []
    };

    await sleep(500);

    const [tweetRef] = await Promise.all([
      addDoc(tweetsCollection, tweetData),
      manageTotalTweets('increment', userId),
      tweetData.images && manageTotalPhotos('increment', userId),
      isReplying && manageReply('increment', parent?.id as string)
    ]);

    const { id: tweetId } = await getDoc(tweetRef);

    /* La personne dont on a repris la publication est prévenue, avec
       l'aperçu de la réponse. */
    if (parent) {
      const parentTweet = await getDoc(doc(tweetsCollection, parent.id)).catch(
        () => null
      );

      const authorId = parentTweet?.data()?.createdBy;

      if (authorId && authorId !== userId)
        void notifyUser(
          authorId,
          'reply',
          `${name} a répondu à votre publication`,
          preview(inputValue),
          { name, username, photoURL, gender }
        );
    }

    if (!modal && !replyModal) {
      discardTweet();
      setLoading(false);
    }

    if (closeModal) closeModal();

    toast.success(
      () => (
        <span className='flex gap-2'>
          Your Tweet was sent
          <Link href={`/tweet/${tweetId}`}>
            <a className='custom-underline font-bold'>Voir</a>
          </Link>
        </span>
      ),
      { duration: 6000 }
    );
  };

  /* Ajout de fichiers à la publication : que viennent du collage, du menu des
     photos ou du sélecteur du système, ils passent tous par ici. */
  const addFiles = (files: FileList | File[] | null): void => {
    const imagesData = getImagesData(files, {
      currentFiles: previewCount,
      allowUploadingVideos: true
    });

    if (!imagesData) {
      toast.error('Please choose a GIF or photo up to 4');
      return;
    }

    const { imagesPreviewData, selectedImagesData } = imagesData;

    setImagesPreview([...imagesPreview, ...imagesPreviewData]);
    setSelectedImages([...selectedImages, ...selectedImagesData]);

    /* Les dimensions des images sont relevées juste après : l'aperçu peut
       ainsi être affiché dans le bon format, sans changer de taille quand
       l'image arrive. */
    void fillImagesSizes(imagesPreviewData).then((sized) => {
      setImagesPreview((current) =>
        current.map((image) => sized.find(({ id }) => id === image.id) ?? image)
      );
    });

    inputRef.current?.focus({ preventScroll: true });
  };

  const handleImageUpload = (
    e: ChangeEvent<HTMLInputElement> | ClipboardEvent<HTMLTextAreaElement>
  ): void => {
    const isClipboardEvent = 'clipboardData' in e;

    if (isClipboardEvent) {
      const isPastingText = e.clipboardData.getData('text');
      if (isPastingText) return;
    }

    const files = isClipboardEvent ? e.clipboardData.files : e.target.files;

    addFiles(files);
  };

  const handleGifSelect = (gif: ImagesPreview[number]): void => {
    setImagesPreview([...imagesPreview, gif]);
    setSelectedGifs([...selectedGifs, gif]);
    inputRef.current?.focus({ preventScroll: true });
  };

  const removeImage = (targetId: string) => (): void => {
    setSelectedImages(selectedImages.filter(({ id }) => id !== targetId));
    setSelectedGifs(selectedGifs.filter(({ id }) => id !== targetId));
    setImagesPreview(imagesPreview.filter(({ id }) => id !== targetId));

    const image = imagesPreview.find(({ id }) => id === targetId);
    const isGif = selectedGifs.some(({ id }) => id === targetId);

    if (image && !isGif) URL.revokeObjectURL(image.src);
  };

  const cleanImage = (): void => {
    imagesPreview.forEach(({ src }) => URL.revokeObjectURL(src));

    setSelectedImages([]);
    setSelectedGifs([]);
    setImagesPreview([]);
  };

  const discardTweet = (): void => {
    setInputValue('');
    setVisited(false);
    setPoll(null);
    setScheduledDate(null);
    setTweetLocation(null);
    setAudioURL(null);
    setAudioDuration(null);
    setRecordingOpen(false);
    setVoiceStreamPromise(null);
    setLinkPreview(null);
    previewUrlRef.current = null;
    cleanImage();

    inputRef.current?.blur();
  };

  const closeComposer = (): void => {
    if (closeModal) closeModal();
    else discardTweet();
  };

  /* Fermer la fenêtre de publication abandonne le texte en cours sans
     afficher une seconde fenêtre de confirmation. */
  const handleCancel = (): void => {
    discardTweet();
    closeComposer();
  };

  const handleSaveDraft = (): void => {
    if (inputValue.trim()) {
      saveDraft(inputValue);
      toast.success('Brouillon enregistré');
    }

    discardTweet();
    closeDiscardModal();
    closeComposer();
  };

  const handleDiscard = (): void => {
    discardTweet();
    closeDiscardModal();
    closeComposer();
  };

  const handleChange = ({
    target: { value }
  }: ChangeEvent<HTMLTextAreaElement>): void => {
    setInputValue(value);

    const link = findLink(value);

    if (!link) {
      previewUrlRef.current = null;
      setLinkPreview(null);
      return;
    }

    if (link === previewUrlRef.current) return;

    previewUrlRef.current = link;
    setLinkPreview(null);

    void fetchLinkPreview(link).then((data) => {
      /* Le lien a pu changer entre-temps : on n'affiche plus rien. */
      if (previewUrlRef.current !== link) return;

      setLinkPreview(data);
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    // Rien à publier : on n'envoie jamais une publication vide (par exemple
    // quand Entrée est pressée dans un champ imbriqué).
    if (!isValidTweet) return;
    void sendTweet();
  };

  const handleFocus = (): void => setVisited(!loading);

  const formId = useId();

  /* Limite très large : de quoi écrire un texte de plusieurs milliers de
     lignes. Le compteur et l'anneau de progression restent affichés. */
  const inputLimit = isAdmin ? 100000 : 50000;

  const inputLength = inputValue.length;
  const isValidInput = !!inputValue.trim().length;
  const isCharLimitExceeded = inputLength > inputLimit;

  const isValidTweet =
    !isCharLimitExceeded &&
    (isValidInput || isUploadingImages || Boolean(poll) || Boolean(audioURL));

  /* Barre d'outils de la publication : les mêmes icônes partout. Dans la
     fenêtre, elle est posée en bas, sous une ligne de séparation ; dans la
     zone en ligne, elle reste dans la colonne de texte. */
  const inputOptions = (
    <InputOptions
      reply={reply}
      modal={modal}
      hasPoll={Boolean(poll)}
      scheduled={Boolean(scheduledDate)}
      hasLocation={Boolean(tweetLocation)}
      isValidTweet={isValidTweet}
      isCharLimitExceeded={isCharLimitExceeded}
      onPhotosClick={() => setPhotosOpen(true)}
      onGifClick={() => setGifOpen(true)}
      onPollClick={() => setPollOpen(true)}
      onLocationClick={() => setLocationOpen(true)}
    />
  );

  return (
    <form
      className={cn('flex flex-col', {
        '-mx-4': reply,
        'gap-2': replyModal,
        'cursor-not-allowed': disabled,
        'h-full': modal
      })}
      onSubmit={handleSubmit}
    >
      {/* Fermeture d'une publication en cours : elle peut être gardée en
          brouillon, supprimée, ou l'on revient simplement à l'écriture. */}
      <Modal
        modalClassName='max-w-sm bg-main-background w-full p-6 rounded-2xl'
        open={discardOpen}
        closeModal={closeDiscardModal}
      >
        <div className='flex flex-col gap-6'>
          <div className='flex flex-col gap-2'>
            <Dialog.Title className='text-xl font-bold'>
              Quitter la publication ?
            </Dialog.Title>
            <Dialog.Description className='text-light-secondary dark:text-dark-secondary'>
              Votre texte n’a pas encore été publié. Enregistrez-le en brouillon
              pour le retrouver plus tard.
            </Dialog.Description>
          </div>
          <div className='flex flex-col gap-3'>
            <button
              className='custom-button main-tab bg-main-accent font-bold text-white
                         hover:bg-main-accent/90 active:bg-main-accent/75'
              onClick={handleSaveDraft}
              type='button'
            >
              Enregistrer le brouillon
            </button>
            <button
              className='custom-button main-tab font-bold text-accent-red
                         hover:bg-accent-red/10 active:bg-accent-red/20'
              onClick={handleDiscard}
              type='button'
            >
              Supprimer
            </button>
            <Button
              className='border border-light-line-reply dark:border-light-secondary dark:text-light-border'
              onClick={closeDiscardModal}
            >
              Annuler
            </Button>
          </div>
        </div>
      </Modal>
      <GifPickerModal
        open={gifOpen}
        closeModal={() => setGifOpen(false)}
        onSelect={handleGifSelect}
      />
      <MediaMenu
        open={photosOpen}
        closeModal={(): void => setPhotosOpen(false)}
        onSelect={(files): void => {
          setPhotosOpen(false);
          addFiles(files);
        }}
        allowVideos
      />
      <PollModal
        open={pollOpen}
        poll={poll}
        closeModal={() => setPollOpen(false)}
        onApply={setPoll}
      />
      <ScheduleModal
        open={scheduleOpen}
        closeModal={() => setScheduleOpen(false)}
        onSchedule={(date) => setScheduledDate(date)}
      />
      <LocationModal
        open={locationOpen}
        closeModal={() => setLocationOpen(false)}
        onSelect={setTweetLocation}
        current={tweetLocation}
        onClear={() => setTweetLocation(null)}
      />
      {loading && (
        <motion.i className='h-1 animate-pulse bg-main-accent' {...variants} />
      )}
      {/* En-tête de la fenêtre de publication. */}
      {modal && (
        <div className='sticky top-0 z-20 flex items-center justify-between gap-2 bg-main-background px-4 pb-1 pt-2'>
          <button
            className='-ml-2 rounded-full px-2 py-1 text-[15px] font-medium text-main-accent
                       transition hover:bg-main-accent/10'
            onClick={handleCancel}
            type='button'
          >
            Annuler
          </button>
        </div>
      )}
      {children}
      {reply && visited && (
        <motion.p
          className='ml-[75px] -mb-2 mt-2 text-light-secondary dark:text-dark-secondary'
          {...fromTop}
        >
          En réponse à{' '}
          <Link href={`/user/${parent?.username as string}`}>
            <a className='custom-underline text-main-accent'>
              {parent?.username as string}
            </a>
          </Link>
        </motion.p>
      )}
      <label
        className={cn(
          'hover-animation relative grid w-full grid-cols-[auto,1fr] gap-3 px-4 py-3',
          reply
            ? 'pt-3 pb-1'
            : replyModal
            ? 'pt-0'
            : modal
            ? 'min-h-0 flex-1 content-start pb-2'
            : 'feed-divider border-b',
          (disabled || loading) && 'pointer-events-none opacity-50'
        )}
        htmlFor={formId}
      >
        {/* Effacer le brouillon : en haut à droite de la zone, à côté du
            réglage « Tout le monde », et non parmi les outils de création.
            Grise tant que la zone est vide, bleue dès qu'il y a quelque
            chose à supprimer. */}

        <UserAvatar
          src={photoURL}
          alt={name}
          username={username}
          gender={gender}
          frame={avatarFrame}
          shape={avatarShape}
        />
        <div className='flex w-full min-w-0 flex-col gap-4'>
          <InputForm
            modal={modal}
            reply={reply}
            formId={formId}
            visited={visited}
            loading={loading}
            inputRef={inputRef}
            replyModal={replyModal}
            inputValue={inputValue}
            isValidTweet={isValidTweet}
            isUploadingImages={isUploadingImages}
            sendTweet={sendTweet}
            handleFocus={handleFocus}
            discardTweet={discardTweet}
            handleChange={handleChange}
            handleImageUpload={handleImageUpload}
            recording={recordingOpen}
            onDiscardRequest={openDiscardModal}
            popupOpen={
              photosOpen || gifOpen || pollOpen || scheduleOpen || locationOpen
            }
            recorder={
              <VoiceRecorder
                active={recordingOpen}
                streamPromise={voiceStreamPromise}
                onClose={() => {
                  setRecordingOpen(false);
                  setVoiceStreamPromise(null);
                }}
                onRecorded={(url, duration) => {
                  setAudioURL(url);
                  setAudioDuration(duration);
                  setRecordingOpen(false);
                  setVoiceStreamPromise(null);
                  inputRef.current?.focus({ preventScroll: true });
                }}
                userId={user?.id as string}
              />
            }
          >
            {isUploadingImages && (
              <ImagePreview
                imagesPreview={imagesPreview}
                previewCount={previewCount}
                removeImage={!loading ? removeImage : undefined}
              />
            )}
            {poll && (
              <PollPreview
                poll={poll}
                onEdit={() => setPollOpen(true)}
                onRemove={() => setPoll(null)}
              />
            )}
            {scheduledDate && (
              <SchedulePreview
                date={scheduledDate}
                onEdit={() => setScheduleOpen(true)}
                onRemove={() => setScheduledDate(null)}
              />
            )}
            {/* Aperçu du lien collé, sous la zone de texte. */}
            {linkPreview && (
              <LinkPreviewCard
                preview={linkPreview}
                onRemove={() => {
                  previewUrlRef.current = null;
                  setLinkPreview(null);
                }}
              />
            )}
            {tweetLocation && (
              <LocationPreview
                location={tweetLocation}
                onEdit={() => setLocationOpen(true)}
                onRemove={() => setTweetLocation(null)}
              />
            )}
            {/* Message vocal : même matériel que la messagerie. L'aperçu du
                vocal joint reste sous la zone de texte. */}
            {audioURL && !recordingOpen && (
              <div className='relative rounded-2xl bg-main-search-background px-4 py-3'>
                <p className='mb-2 text-xs font-semibold text-light-secondary dark:text-dark-secondary'>
                  Message vocal joint · à écouter avant d’envoyer
                </p>
                <AudioPlayer duration={audioDuration} src={audioURL} />
                <button
                  aria-label='Retirer le message vocal'
                  className='absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full
                             text-light-secondary transition hover:bg-black/5
                             dark:text-dark-secondary dark:hover:bg-white/5'
                  onClick={() => {
                    setAudioURL(null);
                    setAudioDuration(null);
                  }}
                  title='Retirer le message vocal'
                  type='button'
                >
                  <MaterialIcon className='h-5 w-5' iconName='close' />
                </button>
              </div>
            )}
          </InputForm>
          {!modal && (
            <AnimatePresence initial={false}>
              {(reply ? reply && visited && !loading : !loading) &&
                inputOptions}
            </AnimatePresence>
          )}
        </div>
      </label>
      {/* Pied de la fenêtre de publication : le public concerné, puis les
          outils et le compteur, séparés du texte. */}
      {modal && !loading && (
        <div className='sticky bottom-0 border-t border-light-border bg-main-background px-4 py-2 dark:border-dark-border'>
          {inputOptions}
        </div>
      )}
    </form>
  );
}
