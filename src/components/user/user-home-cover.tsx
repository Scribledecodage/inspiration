import { useState } from 'react';
import { getBannerSrc, hasCustomBanner } from '@lib/media';
import { Modal } from '@components/modal/modal';
import { ImageModal } from '@components/modal/image-modal';
import type { ImageData } from '@lib/types/file';

type UserHomeCoverProps = {
  coverData?: ImageData | null;
};

export function UserHomeCover({ coverData }: UserHomeCoverProps): JSX.Element {
  const [previewOpen, setPreviewOpen] = useState(false);

  const hasBanner = hasCustomBanner(coverData?.src);
  const bannerSrc = getBannerSrc(coverData?.src);

  return (
    <>
      <div className='mt-0.5 h-36 xs:h-48 sm:h-52'>
        {hasBanner ? (
          <button
            type='button'
            className='accent-tab relative block h-full w-full rounded-none bg-main-search-background p-0 transition hover:brightness-75'
            onClick={() => setPreviewOpen(true)}
            aria-label='Afficher la bannière en grand'
          >
            <img
              className='block h-full w-full object-cover transition-opacity duration-200 ease-out'
              src={bannerSrc}
              loading='eager'
              decoding='async'
              /* Jamais de texte (nom) à la place d'une image indisponible. */
              alt=''
              onError={(event) => {
                const image = event.currentTarget;
                if (image.dataset.fallback) return;
                image.dataset.fallback = 'true';
                image.src = '/Banniere.png';
              }}
            />
          </button>
        ) : (
          /* Pas de bannière : un fond gris neutre, sans image. */
          <div className='h-full w-full bg-main-search-background' />
        )}
      </div>
      <Modal
        open={previewOpen}
        closeModal={() => setPreviewOpen(false)}
        className='flex items-center justify-center !overflow-hidden p-4'
        modalClassName='!overflow-hidden !rounded-none !border-0 !bg-transparent !p-0 !shadow-none'
      >
        <ImageModal
          imageData={{ src: bannerSrc, alt: 'Bannière' }}
          previewCount={1}
        />
      </Modal>
    </>
  );
}
