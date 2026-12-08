/*
  Écrit le composant d'icônes de l'interface à partir de Phosphor Icons.

  Toutes les icônes de l'application passent par ce fichier : les écrans
  continuent d'écrire `iconName='home'`, et c'est la table ci-dessous qui
  choisit l'icône Phosphor correspondante.

  Usage : node scripts/generate-phosphor-icon.cjs
*/
const fs = require('fs');
const path = require('path');

const MAPPING = {
  accessibility: 'PersonArmsSpread',
  add: 'Plus',
  ads_click: 'CursorClick',
  alternate_email: 'At',
  appearance: 'Palette',
  arrow_back: 'ArrowLeft',
  arrow_forward: 'ArrowRight',
  auto_awesome_mosaic: 'SquaresFour',
  bar_chart: 'ChartBar',
  block: 'Prohibit',
  bolt: 'Lightning',
  bookmark: 'BookmarkSimple',
  bookmark_remove: 'BookmarkSimple',
  broadcast: 'Broadcast',
  calendar_month: 'CalendarBlank',
  call: 'Phone',
  campaign: 'Megaphone',
  chat_bubble: 'ChatCircle',
  chats: 'Chats',
  check: 'Check',
  check_circle: 'CheckCircle',
  chevron_left: 'CaretLeft',
  chevron_right: 'CaretRight',
  close: 'X',
  close_fullscreen: 'CornersIn',
  compass: 'Compass',
  content_copy: 'Copy',
  dashboard_customize: 'SquaresFour',
  delete: 'Trash',
  description: 'FileText',
  download: 'DownloadSimple',
  edit: 'PencilSimple',
  edit_square: 'NotePencil',
  favorite: 'Heart',
  film_slate: 'FilmSlate',
  fire: 'Fire',
  flag: 'Flag',
  format_list_bulleted: 'ListBullets',
  gif_box: 'Gif',
  gpp_bad: 'ShieldWarning',
  group: 'Users',
  help: 'Question',
  home: 'House',
  image: 'Image',
  info: 'Info',
  ios_share: 'Export',
  key: 'Key',
  keyboard_arrow_down: 'CaretDown',
  keyboard_arrow_up: 'CaretUp',
  link: 'Link',
  location_on: 'MapPin',
  lock: 'Lock',
  logout: 'SignOut',
  mail: 'Envelope',
  menu: 'List',
  mobile: 'DeviceMobile',
  mood: 'Smiley',
  more_horiz: 'DotsThree',
  north_east: 'ArrowUpRight',
  notifications: 'Bell',
  open_in_new: 'ArrowSquareOut',
  open_in_full: 'ArrowsOut',
  palette: 'Palette',
  pause: 'Pause',
  payments: 'CurrencyDollar',
  pending: 'Hourglass',
  person: 'User',
  person_add: 'UserPlus',
  person_remove: 'UserMinus',
  photo_camera: 'Camera',
  pie_chart: 'ChartPie',
  play_arrow: 'Play',
  power_settings_new: 'Power',
  public: 'Globe',
  redeem: 'Gift',
  refresh: 'ArrowsClockwise',
  repeat: 'Repeat',
  rss: 'Rss',
  search: 'MagnifyingGlass',
  send: 'PaperPlaneTilt',
  settings: 'Gear',
  smart_toy: 'Robot',
  sms: 'ChatCircleDots',
  space_dashboard: 'SquaresFour',
  sparkle: 'Sparkle',
  star: 'Star',
  stack: 'Stack',
  subscriptions: 'Queue',
  support_agent: 'Headset',
  tag: 'Hash',
  translate: 'Translate',
  trend_up: 'TrendUp',
  tune: 'SlidersHorizontal',
  upload: 'UploadSimple',
  user_circle: 'UserCircle',
  users_three: 'UsersThree',
  verified: 'SealCheck',
  verified_user: 'ShieldCheck',
  video_camera: 'VideoCamera',
  visibility: 'Eye',
  visibility_off: 'EyeSlash',
  volume_up: 'SpeakerHigh',
  warning: 'Warning'
};

const components = [...new Set(Object.values(MAPPING))].sort();

const lines = [];
lines.push('import {');
for (const name of components) lines.push(`  ${name},`);
lines.push("} from '@phosphor-icons/react';");
lines.push("import type { Icon } from '@phosphor-icons/react';");
lines.push('');
lines.push('/**');
lines.push(" * Icônes de l'interface.");
lines.push(' *');
lines.push(' * Bibliothèque **Phosphor Icons** (npm `@phosphor-icons/react`).');
lines.push(' * Les écrans gardent leurs noms historiques (`home`, `search`, …) :');
lines.push(' * cette table fait la correspondance avec le nom Phosphor.');
lines.push(' * `solid` affiche la variante pleine, comme avant.');
lines.push(' */');
lines.push('const icons = {');
for (const [key, name] of Object.entries(MAPPING))
  lines.push(`  ${key}: ${name},`);
lines.push('};');
lines.push('');
lines.push('export type IconName = keyof typeof icons;');
lines.push('');
lines.push('type MaterialIconProps = {');
lines.push('  /** Variante pleine (état actif), comme la paire contour/plein.');
lines.push('   */');
lines.push('  solid?: boolean;');
lines.push('  iconName: IconName;');
lines.push('  className?: string;');
lines.push('};');
lines.push('');
lines.push('export function MaterialIcon({');
lines.push('  solid,');
lines.push('  iconName,');
lines.push('  className');
lines.push('}: MaterialIconProps): JSX.Element {');
lines.push('  const Component: Icon = icons[iconName];');
lines.push('');
lines.push('  return (');
lines.push('    <Component');
lines.push("      aria-hidden='true'");
lines.push("      className={className ?? 'h-6 w-6'}");
lines.push("      focusable='false'");
lines.push("      weight={solid ? 'fill' : 'regular'}");
lines.push('    />');
lines.push('  );');
lines.push('}');
lines.push('');

const dest = path.join(__dirname, '..', 'src', 'components', 'ui', 'material-icon.tsx');
fs.writeFileSync(dest, lines.join('\n'), 'utf8');
console.log('écrit :', dest, '—', components.length, 'icônes Phosphor');
