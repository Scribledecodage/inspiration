import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { toast } from 'react-hot-toast';
import cn from 'clsx';
import { useUser } from '@lib/context/user-context';
import { useModal } from '@lib/hooks/useModal';
import { updateUserData } from '@lib/firebase/utils';
import { getStorageErrorMessage, uploadImages } from '@lib/supabase/storage';
import { sleep } from '@lib/utils';
import { getBannerSrc } from '@lib/media';
import { getImagesData } from '@lib/validation';
import { Modal } from '@components/modal/modal';
import { EditProfileModal } from '@components/modal/edit-profile-modal';
import { Button } from '@components/ui/button';
import { InputField } from '@components/input/input-field';
import type { ChangeEvent, KeyboardEvent } from 'react';
import type { Variants } from 'framer-motion';
import type { FilesWithId } from '@lib/types/file';
import type { User, EditableData, EditableUserData } from '@lib/types/user';
import type { InputFieldProps } from '@components/input/input-field';

type RequiredInputFieldProps = Omit<InputFieldProps, 'handleChange'> & {
  inputId: EditableData;
};

type UserImages = Record<
  Extract<EditableData, 'photoURL' | 'coverPhotoURL'>,
  FilesWithId
>;

type TrimmedTexts = Pick<
  EditableUserData,
  Exclude<EditableData, 'photoURL' | 'coverPhotoURL' | 'birthDate' | 'website'>
>;

type UserEditProfileProps = {
  hide?: boolean;
  pageMode?: boolean;
};

export function UserEditProfile({
  hide,
  pageMode
}: UserEditProfileProps): JSX.Element {
  const { user } = useUser();
  const { push } = useRouter();
  const { open, openModal, closeModal } = useModal();
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    bio,
    name,
    website,
    photoURL,
    coverPhotoURL,
    gender,
    userStatus,
    statusEmoji,
    pronouns,
    customBadge,
    phoneNumber,
    location,
    birthDate
  } = user as User;

  const initialData: EditableUserData = {
    bio,
    name,
    website,
    photoURL: photoURL?.trim() ? photoURL : '',
    coverPhotoURL: getBannerSrc(coverPhotoURL),
    /* Les photos de profil sont toujours rondes : on réécrit ces deux
       champs à l'enregistrement pour remettre les anciens profils d'aplomb. */
    avatarShape: 'circle',
    avatarFrame: 'none',
    userStatus: userStatus ?? null,
    statusEmoji: statusEmoji ?? null,
    pronouns: pronouns ?? null,
    customBadge: customBadge ?? null,
    phoneNumber: phoneNumber ?? null,
    location: location ?? null,
    birthDate: birthDate ?? null
  };

  const [editUserData, setEditUserData] =
    useState<EditableUserData>(initialData);

  const [userImages, setUserImages] = useState<UserImages>({
    photoURL: [],
    coverPhotoURL: []
  });

  const handleCloseModal = (): void => {
    [editUserData.photoURL, editUserData.coverPhotoURL].forEach((image) =>
      URL.revokeObjectURL(image ?? '')
    );
    setEditUserData(initialData);
    setUserImages({ photoURL: [], coverPhotoURL: [] });
    setExpanded(false);
    closeModal();
  };

  const handlePageClose = (): void => {
    handleCloseModal();
    void push('/settings');
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => cleanImage, []);

  const inputNameError = !editUserData.name?.trim()
    ? 'Saisissez un nom pour votre profil.'
    : '';
  const updateData = async (): Promise<void> => {
    if (inputNameError) return;
    setLoading(true);
    const userId = user?.id as string;
    const { photoURL: photoImage, coverPhotoURL: coverURL } = userImages;

    try {
      const [newPhotoURL, newCoverPhotoURL] = await Promise.all(
        [photoImage, coverURL].map((image) =>
          uploadImages(userId, image, 'Infini')
        )
      );

      const newImages: Partial<Pick<User, 'photoURL' | 'coverPhotoURL'>> = {};

      // Only overwrite the stored images when a new file was actually
      // uploaded, otherwise saving the profile would erase the current
      // picture and banner.
      if (newPhotoURL?.[0]?.src) newImages.photoURL = newPhotoURL[0].src;
      if (newCoverPhotoURL?.[0]?.src)
        newImages.coverPhotoURL = newCoverPhotoURL[0].src;

      const trimmedKeys: Readonly<EditableData[]> = [
        'name',
        'bio',
        'location',
        'userStatus',
        'statusEmoji',
        'pronouns',
        'customBadge'
      ];

      const trimmedTexts: TrimmedTexts = {
        ...trimmedKeys.reduce(
          (acc, curr) => ({
            ...acc,
            [curr]: editUserData[curr]?.trim() ?? null
          }),
          {} as TrimmedTexts
        )
      };

      const newUserData: Readonly<EditableUserData> = {
        ...editUserData,
        photoURL: editUserData.photoURL?.trim() ? editUserData.photoURL : '',
        coverPhotoURL: editUserData.coverPhotoURL
          ? getBannerSrc(editUserData.coverPhotoURL)
          : null,
        ...trimmedTexts,
        ...newImages
      };

      await sleep(500);
      await updateUserData(userId, newUserData);

      setEditUserData(newUserData);
      cleanImage();
      if (!pageMode) closeModal();
      toast.success('Profil mis à jour');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : getStorageErrorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  };

  /* Photo de profil choisie depuis l'appareil : l'aperçu s'affiche tout de
     suite, l'envoi du fichier se fait à l'enregistrement du profil. */
  const applyProfilePhoto = (files: FileList | null): void => {
    const imagesData = getImagesData(files);

    if (!imagesData) {
      toast.error('Choisissez une image ou un GIF valide (20 Mo maximum).');
      return;
    }

    setEditUserData({
      ...editUserData,
      photoURL: imagesData.imagesPreviewData[0].src
    });

    setUserImages({
      ...userImages,
      photoURL: imagesData.selectedImagesData
    });
  };

  const editImage =
    (type: 'cover' | 'profile') =>
    ({ target: { files } }: ChangeEvent<HTMLInputElement>): void => {
      if (type === 'profile') {
        applyProfilePhoto(files);
        return;
      }

      const imagesData = getImagesData(files);

      if (!imagesData) {
        toast.error('Choisissez une image ou un GIF valide (20 Mo maximum).');
        return;
      }

      const { imagesPreviewData, selectedImagesData } = imagesData;
      const newImage = imagesPreviewData[0].src;

      setEditUserData({
        ...editUserData,
        coverPhotoURL: newImage
      });

      setUserImages({
        ...userImages,
        coverPhotoURL: selectedImagesData
      });
    };

  const removeProfileImage = (): void => {
    setEditUserData({ ...editUserData, photoURL: '' });
    setUserImages({ ...userImages, photoURL: [] });
    URL.revokeObjectURL(editUserData.photoURL ?? '');
  };

  const removeCoverImage = (): void => {
    setEditUserData({ ...editUserData, coverPhotoURL: null });
    setUserImages({ ...userImages, coverPhotoURL: [] });
    URL.revokeObjectURL(editUserData.coverPhotoURL ?? '');
  };

  const cleanImage = (): void => {
    const imagesKey: Readonly<Partial<EditableData>[]> = [
      'photoURL',
      'coverPhotoURL'
    ];

    imagesKey.forEach((image) =>
      URL.revokeObjectURL(editUserData[image] ?? '')
    );

    setUserImages({
      photoURL: [],
      coverPhotoURL: []
    });
  };

  const handleChange =
    (key: EditableData) =>
    ({
      target: { value }
    }: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setEditUserData({ ...editUserData, [key]: value });

  const handleKeyboardShortcut = ({
    key,
    target,
    ctrlKey
  }: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    if (ctrlKey && key === 'Enter' && !inputNameError) {
      target.blur();
      void updateData();
    }
  };

  const handleOpenModal = (): void => {
    setExpanded(false);
    openModal();
  };

  const sheetAnimation: Variants = {
    initial: { y: '100%' },
    animate: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', damping: 30, stiffness: 300 }
    },
    exit: { y: '100%', transition: { duration: 0.2 } }
  };

  const inputFields: Readonly<RequiredInputFieldProps[]> = [
    {
      label: 'Nom d’affichage',
      inputId: 'name',
      inputValue: editUserData.name,
      inputLimit: 50,
      inputPlaceholder: 'ex. Alice Nomdefamille',
      errorMessage: inputNameError,
      filled: true
    },
    {
      label: 'Biographie',
      inputId: 'bio',
      inputValue: editUserData.bio,
      inputLimit: 160,
      inputPlaceholder: 'Dites-nous en un peu plus sur vous',
      useTextArea: true,
      filled: true
    },
    {
      label: 'Lieu',
      inputId: 'location',
      inputValue: editUserData.location,
      inputLimit: 50,
      inputPlaceholder: 'ex. Paris, France',
      filled: true
    }
  ];

  const editProfileContent = (
    <EditProfileModal
      pageMode={pageMode}
      name={name}
      loading={loading}
      photoURL={editUserData.photoURL}
      gender={gender}
      coverPhotoURL={editUserData.coverPhotoURL}
      inputNameError={inputNameError}
      editImage={editImage}
      closeModal={pageMode ? handlePageClose : handleCloseModal}
      updateData={updateData}
      removeCoverImage={removeCoverImage}
      removeProfileImage={removeProfileImage}
    >
      {/* Nom & description */}
      {inputFields.map((inputData) => (
        <InputField
          {...inputData}
          handleChange={handleChange(inputData.inputId)}
          handleKeyboardShortcut={handleKeyboardShortcut}
          key={inputData.inputId}
        />
      ))}
    </EditProfileModal>
  );

  if (pageMode)
    return <div className='flex flex-1 flex-col'>{editProfileContent}</div>;

  return (
    <form className={cn(hide && 'hidden md:block')}>
      <Modal
        className='flex items-end justify-center p-0 xs:items-center xs:p-4'
        modalAnimation={sheetAnimation}
        modalClassName={`fixed inset-x-0 bottom-0 flex w-full max-w-xl flex-col overflow-x-hidden overflow-y-hidden border-t border-light-border bg-main-background shadow-2xl dark:border-dark-border xs:relative xs:my-auto xs:max-h-[85vh] xs:rounded-2xl xs:border xs:shadow-2xl ${
          expanded
            ? 'h-[100dvh] max-h-[100dvh] rounded-none pt-[max(1rem,env(safe-area-inset-top))] xs:h-auto'
            : 'h-[88dvh] max-h-[88dvh] rounded-t-md xs:h-auto'
        }`}
        drag={false}
        open={open}
        closeModal={handleCloseModal}
      >
        {editProfileContent}
      </Modal>
      <Button
        className='dark-bg-tab self-start border border-light-line-reply px-4 py-1.5 font-bold
                   hover:bg-light-primary/10 active:bg-light-primary/20 dark:border-light-secondary 
                   dark:hover:bg-dark-primary/10 dark:active:bg-dark-primary/20'
        onClick={handleOpenModal}
      >
        Modifier
      </Button>
    </form>
  );
}
