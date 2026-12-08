import { MaterialIcon } from './material-icon';
import type { IconName } from './material-icon';

const iconNames: Record<
  | 'PlusIcon'
  | 'MicrophoneIcon'
  | 'StopIcon'
  | 'ArrowUpIcon'
  | 'XMarkIcon'
  | 'ChatBubbleLeftIcon'
  | 'PencilSquareIcon'
  | 'TrashIcon'
  | 'Bars3Icon',
  IconName
> = {
  PlusIcon: 'add',
  MicrophoneIcon: 'mic',
  StopIcon: 'stop',
  ArrowUpIcon: 'send',
  XMarkIcon: 'close',
  ChatBubbleLeftIcon: 'chat_bubble',
  PencilSquareIcon: 'edit_square',
  TrashIcon: 'delete',
  Bars3Icon: 'menu'
};

type HeroIconProps = {
  className?: string;
  iconName: keyof typeof iconNames;
};

/** Compatibility names for the existing AI page, rendered with Material Symbols. */
export function HeroIcon({ className, iconName }: HeroIconProps): JSX.Element {
  return <MaterialIcon className={className} iconName={iconNames[iconName]} />;
}
