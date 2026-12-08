import { useEffect, useState } from 'react';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { manageFollow } from '@lib/firebase/utils';
import { preventBubbling } from '@lib/utils';
import { Button } from '@components/ui/button';

type FollowButtonProps = {
  userTargetId: string;
  userTargetUsername: string;
};

export function FollowButton({
  userTargetId,
  userTargetUsername
}: FollowButtonProps): JSX.Element | null {
  const { user } = useAuth();
  const [pending, setPending] = useState(false);
  const [followOverride, setFollowOverride] = useState<boolean | null>(null);

  const { id: userId, following } = user ?? {};

  const authSaysFollowed = !!following?.includes(userTargetId);
  const userIsFollowed = followOverride ?? authSaysFollowed;

  useEffect(() => {
    if (followOverride === authSaysFollowed) setFollowOverride(null);
  }, [authSaysFollowed, followOverride]);

  if (user?.id === userTargetId) return null;

  const handleFollow = async (): Promise<void> => {
    if (!userId || pending) return;
    setPending(true);
    setFollowOverride(true);
    try {
      await manageFollow('follow', userId, userTargetId);
    } catch {
      setFollowOverride(null);
      toast.error('Impossible de suivre ce compte. Réessaie.');
    } finally {
      setPending(false);
    }
  };

  const handleUnfollow = async (): Promise<void> => {
    if (!userId || pending) return;
    setPending(true);
    setFollowOverride(false);
    try {
      await manageFollow('unfollow', userId, userTargetId);
    } catch {
      setFollowOverride(null);
      toast.error('Impossible de se désabonner. Réessaie.');
    } finally {
      setPending(false);
    }
  };

  return (
    <Button
      className={cn(
        'group relative flex min-w-[104px] shrink-0 justify-center self-center whitespace-nowrap rounded-full px-4 py-1.5 font-bold transition-all duration-200 ease-out active:scale-95',
        userIsFollowed
          ? 'border border-light-line-reply hover:border-main-accent hover:bg-main-accent/10 hover:text-main-accent dark:border-light-secondary'
          : 'border border-main-accent bg-main-accent text-white hover:bg-main-accent/90 focus-visible:bg-main-accent/90 active:bg-main-accent/75'
      )}
      loading={pending}
      onClick={preventBubbling(userIsFollowed ? handleUnfollow : handleFollow)}
      aria-label={
        userIsFollowed
          ? `Ne plus suivre @${userTargetUsername}`
          : `Suivre @${userTargetUsername}`
      }
    >
      <span className='transition-transform duration-200 group-hover:scale-105'>
        {userIsFollowed ? 'Abonné' : 'Suivre'}
      </span>
    </Button>
  );
}
