import { useState } from 'react';
import cn from 'clsx';
import { useTheme } from '@lib/context/theme-context';
import { getAvatarSrc, hasCustomAvatar } from '@lib/media';
import { getAvatarShapeClass } from '@lib/avatar-shape';
import { Modal } from '@components/modal/modal';
import { ImageModal } from '@components/modal/image-modal';
import { DefaultAvatar } from './default-avatar';
import { AvatarDecoration } from './avatar-frame';
import type { ImageData } from '@lib/types/file';
import type { AvatarShape, AvatarFrame } from '@lib/types/theme';

type UserHomeAvatarProps = {
  isOwner?: boolean;
  profileData?:
    | (ImageData & {
        id?: string;
        username?: string;
        gender?: 'homme' | 'femme' | 'autre';
        avatarShape?: AvatarShape;
        avatarFrame?: AvatarFrame;
      })
    | null;
};

export function UserHomeAvatar({
  profileData,
  isOwner
}: UserHomeAvatarProps): JSX.Element {
  const [previewOpen, setPreviewOpen] = useState(false);
  const { avatarShape: globalShape, avatarFrame: globalFrame } = useTheme();

  /* La forme / cadre choisi dans « Personnalisation » n'est appliqué qu'à
     notre propre profil : sur le profil de quelqu'un d'autre, on affiche sa
     forme à lui (ou un rond par défaut). */
  const selectedShape =
    profileData?.avatarShape ?? (isOwner ? globalShape : undefined) ?? 'circle';
  const selectedFrame =
    profileData?.avatarFrame ?? (isOwner ? globalFrame : undefined) ?? 'none';

  const shapeClass = getAvatarShapeClass(selectedShape);

  // Avatar par défaut (homme/femme) et repli si la photo choisie est
  // indisponible (anciennes photos hébergées sur un service hors ligne).
  const fallbackAvatar = getAvatarSrc(null, profileData?.gender);
  const avatarSrc = getAvatarSrc(profileData?.src, profileData?.gender);
  const hasPhoto = hasCustomAvatar(profileData?.src);

  return (
    <div className='relative mb-8 xs:mb-14 sm:mb-16'>
      <div className='absolute -mt-3 -translate-y-1/2'>
        {/* La décoration d'avatar est posée autour de la photo : elle est
            deux fois plus grande, son centre transparent laisse voir
            l'avatar. */}
        <div className='relative h-24 w-24 shrink-0 xs:h-32 xs:w-32 sm:h-36 sm:w-36'>
          <AvatarDecoration frame={hasPhoto ? selectedFrame : 'none'} />
          <button
            type='button'
            onClick={() => setPreviewOpen(true)}
            aria-label={
              hasPhoto
                ? 'Afficher la photo de profil en grand'
                : 'Afficher l’avatar par défaut en grand'
            }
            className={cn(
              'accent-tab relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden',
              hasPhoto ? shapeClass : 'rounded-full',
              'ring-0 focus-visible:ring-0 outline-none border-4 border-white'
            )}
          >
            {hasPhoto ? (
              <img
                className='block h-full w-full bg-main-background object-cover transition-opacity duration-200 ease-out'
                src={avatarSrc}
                loading='eager'
                decoding='async'
                /* Jamais de texte (nom) à la place d'une photo indisponible. */
                alt=''
                onError={(event) => {
                  const image = event.currentTarget;
                  if (image.dataset.fallback) return;
                  image.dataset.fallback = 'true';
                  image.src = fallbackAvatar;
                }}
              />
            ) : (
              /* Pas de photo : le rond bleu avec l'arobase. */
              <DefaultAvatar fill size={144} name={profileData?.username} />
            )}
          </button>
        </div>
      </div>
      <Modal
        open={previewOpen}
        closeModal={() => setPreviewOpen(false)}
        className='flex items-center justify-center !overflow-hidden p-4'
        modalClassName='!overflow-hidden !rounded-none !border-0 !bg-transparent !p-0 !shadow-none'
      >
        <ImageModal
          imageData={{ src: avatarSrc, alt: 'Photo de profil' }}
          previewCount={1}
        />
      </Modal>
    </div>
  );
}
