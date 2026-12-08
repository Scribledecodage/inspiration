import { useRef, useState } from 'react';
import cn from 'clsx';
import { getAvatarSrc, getBannerSrc, hasCustomBanner } from '@lib/media';
import { MainHeader } from '@components/home/main-header';
import { Button } from '@components/ui/button';
import { MaterialIcon } from '@components/ui/material-icon';
import { NextImage } from '@components/ui/next-image';
import { DefaultAvatar } from '@components/user/default-avatar';
import { Modal } from './modal';
import { ImageModal } from './image-modal';
import type { ReactNode, ChangeEvent } from 'react';
import type { User } from '@lib/types/user';
import type { ImageData } from '@lib/types/file';
import type { Variants } from 'framer-motion';

const profileMenuAnimation: Variants = {
  initial: { y: '100%' },
  animate: {
    y: 0,
    opacity: 1,
    transition: { type: 'spring', damping: 30, stiffness: 300 }
  },
  exit: { y: '100%', transition: { duration: 0.2 } }
};

type EditProfileModalProps = Pick<
  User,
  'name' | 'photoURL' | 'coverPhotoURL'
> & {
  gender?: User['gender'];
  loading: boolean;
  children: ReactNode;
  inputNameError: string;
  editImage: (
    type: 'cover' | 'profile'
  ) => ({ target: { files } }: ChangeEvent<HTMLInputElement>) => void;
  closeModal: () => void;
  updateData: () => Promise<void>;
  removeCoverImage: () => void;
  removeProfileImage: () => void;
  pageMode?: boolean;
};

export function EditProfileModal({
  name,
  gender,
  pageMode,
  loading,
  photoURL,
  children,
  coverPhotoURL,
  inputNameError,
  editImage,
  closeModal,
  updateData,
  removeCoverImage,
  removeProfileImage
}: EditProfileModalProps): JSX.Element {
  const coverInputFileRef = useRef<HTMLInputElement>(null);
  const profileInputFileRef = useRef<HTMLInputElement>(null);
  const [imageMenu, setImageMenu] = useState<'profile' | 'cover' | null>(null);
  const [profilePreviewOpen, setProfilePreviewOpen] = useState(false);
  const [bannerPreviewOpen, setBannerPreviewOpen] = useState(false);
  const avatarSrc = getAvatarSrc(photoURL, gender);
  const hasCustomAvatar = Boolean(
    photoURL && avatarSrc !== getAvatarSrc(null, gender)
  );

  const handleClick = (type: 'cover' | 'profile') => (): void => {
    if (type === 'cover') coverInputFileRef.current?.click();
    else profileInputFileRef.current?.click();
  };

  const handleSave = (): void => {
    void updateData();
  };

  return (
    <>
      {!pageMode ? (
        <header className='relative z-20 shrink-0 border-b border-light-border bg-main-background dark:border-dark-border'>
          <div className='flex items-center justify-between gap-3 px-4 pb-3 pt-1 xs:pt-3'>
            <button
              className='active:bg-main-accent/15 rounded-full px-3 py-1.5 text-[15px] font-bold text-main-accent transition hover:bg-main-accent/10 focus-visible:bg-main-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-main-accent/50'
              onClick={closeModal}
              type='button'
            >
              Annuler
            </button>
            <h2 className='section-title'>
              Modifier le profil
            </h2>
            <button
              className='enabled:active:bg-main-accent/15 rounded-full px-3 py-1.5 text-[15px] font-bold text-main-accent transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-main-accent/50 enabled:hover:bg-main-accent/10 enabled:hover:text-main-accent enabled:focus-visible:bg-main-accent/10 disabled:cursor-not-allowed disabled:opacity-40'
              disabled={!!inputNameError || loading}
              onClick={handleSave}
              type='button'
            >
              Enregistrer
            </button>
          </div>
        </header>
      ) : (
        <MainHeader
          useActionButton
          disableSticky
          iconName='arrow_back'
          tip='Retour aux paramètres'
          className='flex items-center gap-6'
          title='Personnalisation'
          action={closeModal}
        >
          <div className='ml-auto flex items-center gap-3'>
            <Button
              className='bg-main-accent px-4 py-2 font-bold text-white focus-visible:bg-main-accent/90
                         enabled:hover:bg-main-accent/90 enabled:active:bg-main-accent/80 disabled:brightness-75'
              onClick={updateData}
              disabled={!!inputNameError}
              loading={loading}
            >
              Enregistrer
            </Button>
          </div>
        </MainHeader>
      )}
      <section
        className={cn(
          'transition-opacity',
          !pageMode && 'min-h-0 flex-1 overflow-y-auto overflow-x-hidden',
          loading && 'pointer-events-none opacity-50'
        )}
      >
        <Modal
          open={profilePreviewOpen}
          closeModal={() => setProfilePreviewOpen(false)}
          className='flex items-center justify-center !overflow-hidden p-4'
          modalClassName='!overflow-hidden !rounded-none !border-0 !bg-transparent !p-0 !shadow-none'
        >
          <ImageModal
            imageData={{ src: avatarSrc, alt: name } as ImageData}
            previewCount={1}
          />
        </Modal>
        <Modal
          open={bannerPreviewOpen}
          closeModal={() => setBannerPreviewOpen(false)}
          className='flex items-center justify-center !overflow-hidden p-4'
          modalClassName='!overflow-hidden !rounded-none !border-0 !bg-transparent !p-0 !shadow-none'
        >
          <ImageModal
            imageData={{ src: getBannerSrc(coverPhotoURL), alt: name }}
            previewCount={1}
          />
        </Modal>
        <Modal
          open={imageMenu !== null}
          closeModal={() => setImageMenu(null)}
          className='flex items-end justify-center p-0 xs:items-center xs:p-4'
          modalAnimation={profileMenuAnimation}
          modalClassName='fixed inset-x-0 bottom-0 max-h-[75dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-light-border bg-main-background p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-dark-border xs:static xs:max-h-[90vh] xs:max-w-sm xs:rounded-lg xs:border xs:p-6'
          drag='y'
          dragListener={false}
          dragElastic={0.5}
          dragMomentum={true}
          dragSnapToOrigin={false}
          dragConstraints={{ top: 0 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 200 || info.velocity.y > 1000)
              setImageMenu(null);
          }}
        >
          <div className='mb-4 flex items-start justify-between gap-4'>
            <div>
              <h2 className='text-lg font-bold'>
                {imageMenu === 'cover' ? 'Bannière' : 'Photo de profil'}
              </h2>
              <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
                Voir, modifier ou supprimer votre image.
              </p>
            </div>
            <Button
              className='-mr-2 -mt-2 p-2'
              onClick={() => setImageMenu(null)}
              aria-label='Fermer le menu de l’image'
            >
              <MaterialIcon className='h-5 w-5' iconName='close' />
            </Button>
          </div>
          <div className='space-y-1'>
            {(imageMenu === 'cover'
              ? hasCustomBanner(coverPhotoURL)
              : hasCustomAvatar) && (
              <Button
                className='accent-tab min-h-12 flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-[15px] hover:bg-light-primary/5 dark:hover:bg-dark-primary/10'
                onClick={() => {
                  setImageMenu(null);
                  if (imageMenu === 'cover') setBannerPreviewOpen(true);
                  else setProfilePreviewOpen(true);
                }}
              >
                <MaterialIcon
                  className='h-5 w-5 shrink-0'
                  iconName='visibility'
                />
                Voir l’image
              </Button>
            )}
            <Button
              className='accent-tab min-h-12 flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-[15px] hover:bg-light-primary/5 dark:hover:bg-dark-primary/10'
              onClick={() => {
                const target = imageMenu;
                setImageMenu(null);
                if (target) handleClick(target)();
              }}
            >
              <MaterialIcon className='h-5 w-5 shrink-0' iconName='edit' />
              Modifier l’image
            </Button>
            {(imageMenu === 'cover'
              ? hasCustomBanner(coverPhotoURL)
              : hasCustomAvatar) && (
              <Button
                className='accent-tab min-h-12 flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-[15px] text-red-600 hover:bg-red-500/5 dark:hover:bg-red-500/10'
                onClick={() => {
                  const target = imageMenu;
                  setImageMenu(null);
                  if (target === 'cover') removeCoverImage();
                  else if (target === 'profile') removeProfileImage();
                }}
              >
                <MaterialIcon className='h-5 w-5 shrink-0' iconName='delete' />
                Supprimer l’image
              </Button>
            )}
          </div>
        </Modal>
        <div
          className={cn(
            'group relative h-36 xs:h-44 sm:h-48',
            !hasCustomBanner(coverPhotoURL) && 'bg-main-search-background'
          )}
        >
          <input
            className='hidden'
            type='file'
            accept='image/*'
            ref={coverInputFileRef}
            onChange={editImage('cover')}
          />
          {hasCustomBanner(coverPhotoURL) && (
            <NextImage
              useSkeleton
              className='relative h-full w-full'
              imgClassName='object-cover transition group-hover:brightness-75 duration-200
                            group-focus-within:brightness-75'
              src={getBannerSrc(coverPhotoURL)}
              alt={name}
              layout='fill'
            />
          )}
          <button
            aria-label='Ouvrir les options de la bannière'
            className='absolute inset-0 z-10 flex items-center justify-center bg-black/0 text-white opacity-0 transition hover:bg-black/25 hover:opacity-100 focus-visible:bg-black/25 focus-visible:opacity-100'
            onClick={() => setImageMenu('cover')}
            type='button'
          >
            <span className='rounded-full bg-black/60 p-3 shadow-lg'>
              <MaterialIcon className='h-5 w-5' iconName='edit' />
            </span>
          </button>
        </div>
        <div className='relative min-w-0 pl-4 pr-4 pt-14 xs:pt-16'>
          <input
            className='hidden'
            type='file'
            accept='image/*'
            ref={profileInputFileRef}
            onChange={editImage('profile')}
          />
          {/* La photo reste ronde et peut être remplacée depuis le menu. */}
          <div className='absolute -top-12 left-4 z-10 xs:-top-14'>
            <button
              className='main-tab group relative block h-24 w-24 overflow-hidden rounded-full border-4 border-main-background bg-main-search-background shadow-md focus-visible:ring-2 focus-visible:ring-main-accent xs:h-28 xs:w-28'
              onClick={() => setImageMenu('profile')}
              aria-label='Ouvrir les options de la photo de profil'
              type='button'
            >
              {hasCustomAvatar ? (
                <NextImage
                  useSkeleton
                  className='h-full w-full'
                  imgClassName='!h-full !w-full object-cover transition group-hover:brightness-75'
                  src={avatarSrc}
                  alt={name}
                  layout='fill'
                />
              ) : (
                <DefaultAvatar fill size={112} name={name} />
              )}
              <span className='absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100 group-focus-visible:bg-black/30 group-focus-visible:opacity-100'>
                <span className='rounded-full bg-black/60 p-2'>
                  <MaterialIcon className='h-5 w-5' iconName='edit' />
                </span>
              </span>
            </button>
          </div>
          <div className='flex flex-col gap-6 pb-4'>{children}</div>
        </div>
      </section>
    </>
  );
}
