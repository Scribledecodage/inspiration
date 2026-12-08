import { UserAvatar } from '@components/user/user-avatar';
import { FollowButton } from '@components/ui/follow-button';
import { UserName } from './user-name';
import { UserFollowing } from './user-following';
import { UserUsername } from './user-username';
import type { User } from '@lib/types/user';

type UserCardProps = User & {
  modal?: boolean;
  follow?: boolean;
};

export function UserCard(user: UserCardProps): JSX.Element {
  const {
    id,
    bio,
    name,
    follow,
    username,
    verified,
    photoURL,
    gender,
    avatarShape,
    avatarFrame
  } = user;

  return (
    <div
      className='accent-tab grid grid-cols-[auto,1fr] items-center gap-3 px-4
                 py-2 hover:bg-light-primary/5 dark:hover:bg-dark-primary/5'
    >
      <UserAvatar
        src={photoURL}
        alt={name}
        username={username}
        gender={gender}
        frame={avatarFrame}
        shape={avatarShape}
      />
      <div className='flex min-w-0 flex-col gap-1'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex min-w-0 flex-col justify-center'>
            <UserName
              className='-mb-1'
              name={name}
              username={username}
              verified={verified}
            />
            <div className='flex min-w-0 items-center gap-1 text-light-secondary dark:text-dark-secondary'>
              <UserUsername
                className='!overflow-visible !whitespace-normal'
                username={username}
              />
              {follow && <UserFollowing userTargetId={id} />}
            </div>
          </div>
          <FollowButton userTargetId={id} userTargetUsername={username} />
        </div>
        {follow && bio && <p className='whitespace-normal'>{bio}</p>}
      </div>
    </div>
  );
}
