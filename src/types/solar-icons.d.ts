/* Déclarations locales pour Solar Icons : le paquet utilise les « exports »
   modernes, que TypeScript ne résout pas avec la configuration « node »
   imposée par Next 12. Le rendu, lui, fonctionne via webpack. */
declare module '@solar-icons/react/linear' {
  import type {
    ComponentPropsWithoutRef,
    ForwardRefExoticComponent,
    RefAttributes
  } from 'react';

  type SolarIconProps = ComponentPropsWithoutRef<'svg'> & {
    alt?: string;
    color?: string;
    size?: string | number;
    strokeWidth?: string | number;
    secondaryColor?: string;
    secondaryOpacity?: number;
    isolated?: boolean;
  };

  type SolarIcon = ForwardRefExoticComponent<
    Omit<SolarIconProps, 'ref'> & RefAttributes<SVGSVGElement>
  >;

  export const AccessibilityIcon: SolarIcon;
  export const AddCircleIcon: SolarIcon;
  export const AddIcon: SolarIcon;
  export const AltArrowDownIcon: SolarIcon;
  export const AltArrowLeftIcon: SolarIcon;
  export const AltArrowRightIcon: SolarIcon;
  export const AltArrowUpIcon: SolarIcon;
  export const ArrowRightUpIcon: SolarIcon;
  export const ArrowUpIcon: SolarIcon;
  export const BellIcon: SolarIcon;
  export const BoltIcon: SolarIcon;
  export const BookmarkIcon: SolarIcon;
  export const BookmarkOpenedIcon: SolarIcon;
  export const BoxIcon: SolarIcon;
  export const BroomIcon: SolarIcon;
  export const CalendarIcon: SolarIcon;
  export const CameraIcon: SolarIcon;
  export const CardIcon: SolarIcon;
  export const Chart2Icon: SolarIcon;
  export const ChartIcon: SolarIcon;
  export const ChartSquareIcon: SolarIcon;
  export const ChatRoundDotsIcon: SolarIcon;
  export const ChatRoundIcon: SolarIcon;
  export const ChatRoundLineIcon: SolarIcon;
  export const ChatSquareIcon: SolarIcon;
  export const CheckCircleIcon: SolarIcon;
  export const CheckIcon: SolarIcon;
  export const ChecklistIcon: SolarIcon;
  export const ChefHatIcon: SolarIcon;
  export const ClapperboardIcon: SolarIcon;
  export const ClockCircleIcon: SolarIcon;
  export const CloseCircleIcon: SolarIcon;
  export const CloseIcon: SolarIcon;
  export const CloudIcon: SolarIcon;
  export const CloudRainIcon: SolarIcon;
  export const CloudSnowfallIcon: SolarIcon;
  export const CloudStormIcon: SolarIcon;
  export const CloudSunIcon: SolarIcon;
  export const MoonIcon: SolarIcon;
  export const SunIcon: SolarIcon;
  export const ThermometerIcon: SolarIcon;
  export const WindIcon: SolarIcon;
  export const CompassIcon: SolarIcon;
  export const ConfettiIcon: SolarIcon;
  export const CopyIcon: SolarIcon;
  export const CpuBoltIcon: SolarIcon;
  export const CursorIcon: SolarIcon;
  export const DangerTriangleIcon: SolarIcon;
  export const DocumentIcon: SolarIcon;
  export const DownloadIcon: SolarIcon;
  export const EmojiFunnyCircleIcon: SolarIcon;
  export const EyeClosedIcon: SolarIcon;
  export const EyeIcon: SolarIcon;
  export const FireIcon: SolarIcon;
  export const FlagIcon: SolarIcon;
  export const FootballIcon: SolarIcon;
  export const ForbiddenIcon: SolarIcon;
  export const GalleryIcon: SolarIcon;
  export const GamepadIcon: SolarIcon;
  export const GiftIcon: SolarIcon;
  export const GlobeIcon: SolarIcon;
  export const GpsIcon: SolarIcon;
  export const GraphUpIcon: SolarIcon;
  export const HamburgerMenuIcon: SolarIcon;
  export const HeadphonesRoundIcon: SolarIcon;
  export const HeartIcon: SolarIcon;
  export const HomeIcon: SolarIcon;
  export const InboxIcon: SolarIcon;
  export const InfoCircleIcon: SolarIcon;
  export const KeyIcon: SolarIcon;
  export const LayersIcon: SolarIcon;
  export const LetterIcon: SolarIcon;
  export const LetterOpenedIcon: SolarIcon;
  export const LikeIcon: SolarIcon;
  export const LinkIcon: SolarIcon;
  export const ListIcon: SolarIcon;
  export const LockIcon: SolarIcon;
  export const LogoutIcon: SolarIcon;
  export const MagicWand3Icon: SolarIcon;
  export const MagnifierIcon: SolarIcon;
  export const MapPointIcon: SolarIcon;
  export const MaximizeIcon: SolarIcon;
  export const MegaphoneIcon: SolarIcon;
  export const MentionCircleIcon: SolarIcon;
  export const MenuDotsIcon: SolarIcon;
  export const MicrophoneIcon: SolarIcon;
  export const MusicNoteIcon: SolarIcon;
  export const PaletteIcon: SolarIcon;
  export const PauseIcon: SolarIcon;
  export const PawIcon: SolarIcon;
  export const PenIcon: SolarIcon;
  export const PenNewSquareIcon: SolarIcon;
  export const PhoneIcon: SolarIcon;
  export const PieChartIcon: SolarIcon;
  export const PlaneIcon: SolarIcon;
  export const PlayCircleIcon: SolarIcon;
  export const PlayIcon: SolarIcon;
  export const PlaylistIcon: SolarIcon;
  export const PostsCarouselHorizontalIcon: SolarIcon;
  export const PowerIcon: SolarIcon;
  export const QuestionCircleIcon: SolarIcon;
  export const QuitFullScreenIcon: SolarIcon;
  export const RadioIcon: SolarIcon;
  export const RefreshIcon: SolarIcon;
  export const RepeatIcon: SolarIcon;
  export const RssIcon: SolarIcon;
  export const SendSquareIcon: SolarIcon;
  export const SettingsIcon: SolarIcon;
  export const ShareIcon: SolarIcon;
  export const ShieldCheckIcon: SolarIcon;
  export const ShieldWarningIcon: SolarIcon;
  export const SidebarIcon: SolarIcon;
  export const SidebarMinimalisticIcon: SolarIcon;
  export const SmartphoneIcon: SolarIcon;
  export const SmileCircleIcon: SolarIcon;
  export const SquareTopUpIcon: SolarIcon;
  export const StarIcon: SolarIcon;
  export const StarsIcon: SolarIcon;
  export const StickerSmileCircleIcon: SolarIcon;
  export const StopIcon: SolarIcon;
  export const TagIcon: SolarIcon;
  export const TranslationIcon: SolarIcon;
  export const TrashBinMinimalisticIcon: SolarIcon;
  export const TuningIcon: SolarIcon;
  export const UploadIcon: SolarIcon;
  export const UploadSquareIcon: SolarIcon;
  export const UserCircleIcon: SolarIcon;
  export const UserIcon: SolarIcon;
  export const UserIdIcon: SolarIcon;
  export const UserMinusIcon: SolarIcon;
  export const UserPlusIcon: SolarIcon;
  export const UsersGroupRoundedIcon: SolarIcon;
  export const UsersGroupTwoRoundedIcon: SolarIcon;
  export const VerifiedCheckIcon: SolarIcon;
  export const VideocameraIcon: SolarIcon;
  export const VolumeLoudIcon: SolarIcon;
  export const WidgetIcon: SolarIcon;
}

declare module '@solar-icons/react/bold' {
  import type {
    ComponentPropsWithoutRef,
    ForwardRefExoticComponent,
    RefAttributes
  } from 'react';

  type SolarIconProps = ComponentPropsWithoutRef<'svg'> & {
    alt?: string;
    color?: string;
    size?: string | number;
    strokeWidth?: string | number;
    secondaryColor?: string;
    secondaryOpacity?: number;
    isolated?: boolean;
  };

  type SolarIcon = ForwardRefExoticComponent<
    Omit<SolarIconProps, 'ref'> & RefAttributes<SVGSVGElement>
  >;

  export const AddCircleIcon: SolarIcon;
  export const AddIcon: SolarIcon;
  export const ArrowUpIcon: SolarIcon;
  export const BellIcon: SolarIcon;
  export const BookmarkIcon: SolarIcon;
  export const CalendarIcon: SolarIcon;
  export const ChatRoundLineIcon: SolarIcon;
  export const CheckCircleIcon: SolarIcon;
  export const CheckIcon: SolarIcon;
  export const ChecklistIcon: SolarIcon;
  export const CloseIcon: SolarIcon;
  export const CompassIcon: SolarIcon;
  export const GlobeIcon: SolarIcon;
  export const HeadphonesRoundIcon: SolarIcon;
  export const HomeIcon: SolarIcon;
  export const LikeIcon: SolarIcon;
  export const PaletteIcon: SolarIcon;
  export const PauseIcon: SolarIcon;
  export const PlayIcon: SolarIcon;
  export const RepeatIcon: SolarIcon;
  export const UserCircleIcon: SolarIcon;
  export const VerifiedCheckIcon: SolarIcon;
}
