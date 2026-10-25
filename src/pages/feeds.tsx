import Link from 'next/link';
import { useState } from 'react';
import { query, where } from 'firebase/firestore';
import {
  TrendsLayout,
  ProtectedLayout
} from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { ChannelAvatar } from '@components/channel/channel-avatar';
import { ChannelHeader } from '@components/channel/channel-header';
import { Conversation } from '@components/messages/conversation';
import { MaterialIcon } from '@components/ui/material-icon';
import { useAuth } from '@lib/context/auth-context';
import { useCollection } from '@lib/hooks/useCollection';
import { userConversationsCollection } from '@lib/firebase/collections';
import type { ReactElement, ReactNode } from 'react';
import type { Conversation as ConversationData } from '@lib/types/message';

/**
 * « Fils d'actu » : les chaînes (fils) auxquels l'utilisateur est abonné.
 *
 * Un fil s'ouvre directement ici, sans changer de page, exactement comme
 * depuis Explorer.
 */
export default function Feeds(): JSX.Element {
  const { user } = useAuth();

  const { data: channelsRaw } = useCollection<ConversationData>(
    query(
      userConversationsCollection(user?.id ?? 'pending'),
      where('type', '==', 'channel')
    ),
    { allowNull: true, disabled: !user?.id }
  );

  const channels = [...(channelsRaw ?? [])].sort(
    (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
  );

  const [selectedChannel, setSelectedChannel] =
    useState<ConversationData | null>(null);

  if (selectedChannel && user) {
    return (
      <div className='flex h-[100dvh] w-full max-w-xl flex-col'>
        <ChannelHeader
          description={selectedChannel.description}
          name={selectedChannel.name ?? 'Fil'}
          onBack={(): void => setSelectedChannel(null)}
          photoURL={selectedChannel.photoURL}
          shape={selectedChannel.avatarShape}
        />
        <div className='flex min-h-0 flex-1 flex-col'>
          <Conversation
            group={selectedChannel}
            members={[]}
            onBack={() => setSelectedChannel(null)}
            standalone
            user={user}
          />
        </div>
      </div>
    );
  }

  return (
    <MainContainer>
      <SEO title="Fils d'actu / Netblog" />
      <MainHeader useMobileSidebar title="Fils d'actu" />
      <section className='flex flex-col gap-3 p-4'>
        <p className='text-sm text-light-secondary dark:text-dark-secondary'>
          Les fils auxquels vous êtes abonné apparaissent ici. Ouvrez-en un pour
          lire ses publications.
        </p>
        {channels.length === 0 ? (
          <div className='flex flex-col items-start gap-3 rounded-xl border border-light-border bg-main-search-background/20 p-4 dark:border-dark-border'>
            <p className='text-sm text-light-secondary dark:text-dark-secondary'>
              Vous ne suivez aucun fil pour le moment.
            </p>
            <Link href='/trends'>
              <a className='rounded-full bg-main-accent px-4 py-2 text-sm font-bold text-white transition hover:bg-main-accent/90'>
                Explorer les fils
              </a>
            </Link>
          </div>
        ) : (
          <div className='flex flex-col gap-2'>
            {channels.map((channel) => (
              <button
                className='flex items-center gap-3 rounded-xl border border-light-border bg-main-search-background/20 p-3 text-left transition hover:bg-main-search-background/40 dark:border-dark-border'
                key={channel.id}
                onClick={(): void => setSelectedChannel(channel)}
                type='button'
              >
                <ChannelAvatar
                  name={channel.name ?? 'Fil'}
                  photoURL={channel.photoURL}
                  shape={channel.avatarShape}
                  size={48}
                />
                <div className='min-w-0 flex-1'>
                  <p className='truncate font-bold text-light-primary dark:text-dark-primary'>
                    {channel.name}
                  </p>
                  {channel.description && (
                    <p className='truncate text-sm text-light-secondary dark:text-dark-secondary'>
                      {channel.description}
                    </p>
                  )}
                </div>
                <MaterialIcon
                  className='h-5 w-5 shrink-0 text-light-secondary dark:text-dark-secondary'
                  iconName='chevron_right'
                />
              </button>
            ))}
          </div>
        )}
      </section>
    </MainContainer>
  );
}

Feeds.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <TrendsLayout>{page}</TrendsLayout>
    </MainLayout>
  </ProtectedLayout>
);
