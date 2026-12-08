/* eslint-disable react-hooks/exhaustive-deps */

import { useState, useEffect, useMemo } from 'react';
import cn from 'clsx';
import {
  manageRetweet,
  manageLike,
  registerTweetView
} from '@lib/firebase/utils';
import { ViewTweetStats } from '@components/view/view-tweet-stats';
import { TweetOption } from './tweet-option';
import type { Tweet } from '@lib/types/tweet';

type TweetStatsProps = Pick<
  Tweet,
  'userLikes' | 'userRetweets' | 'userReplies' | 'views'
> & {
  reply?: boolean;
  userId: string;
  tweetId: string;
  viewTweet?: boolean;
  openModal?: () => void;
};

export function TweetStats({
  reply,
  userId,
  tweetId,
  userLikes,
  viewTweet,
  userRetweets,
  userReplies: totalReplies,
  openModal
}: TweetStatsProps): JSX.Element {
  const safeLikes = Array.isArray(userLikes) ? userLikes : [];
  const safeRetweets = Array.isArray(userRetweets) ? userRetweets : [];
  const totalLikes = safeLikes.length;
  const totalTweets = safeRetweets.length;

  const [{ currentReplies, currentTweets, currentLikes }, setCurrentStats] =
    useState({
      currentReplies: totalReplies,
      currentLikes: totalLikes,
      currentTweets: totalTweets
    });

  useEffect(() => {
    setCurrentStats({
      currentReplies: totalReplies,
      currentLikes: totalLikes,
      currentTweets: totalTweets
    });
  }, [totalReplies, totalLikes, totalTweets]);

  const replyMove = useMemo(
    () => (totalReplies > currentReplies ? -25 : 25),
    [totalReplies]
  );

  const likeMove = useMemo(
    () => (totalLikes > currentLikes ? -25 : 25),
    [totalLikes]
  );

  const tweetMove = useMemo(
    () => (totalTweets > currentTweets ? -25 : 25),
    [totalTweets]
  );

  const tweetIsLiked = safeLikes.includes(userId);
  const tweetIsRetweeted = safeRetweets.includes(userId);

  /* Sans compte, une action ouvre la connexion au lieu de tenter une
     écriture Firestore sans utilisateur. */
  const openAuth = (): void => {
    window.dispatchEvent(new CustomEvent('netblog:auth', { detail: 'signIn' }));
  };

  const isStatsVisible = !!(totalReplies || totalTweets || totalLikes);

  /* Compte une vue (une seule fois par publication et par session). */
  useEffect(() => {
    void registerTweetView(tweetId);
  }, [tweetId]);

  return (
    <>
      {viewTweet && (
        <ViewTweetStats
          likeMove={likeMove}
          userLikes={safeLikes}
          tweetMove={tweetMove}
          replyMove={replyMove}
          userRetweets={safeRetweets}
          currentLikes={currentLikes}
          currentTweets={currentTweets}
          currentReplies={currentReplies}
          isStatsVisible={isStatsVisible}
        />
      )}
      <div
        className={cn(
          'flex text-light-secondary inner:outline-none dark:text-dark-secondary',
          viewTweet
            ? 'justify-around py-2'
            : 'mx-auto w-full max-w-sm justify-between'
        )}
      >
        <TweetOption
          className='hover:text-main-accent focus-visible:text-main-accent'
          iconClassName='bg-transparent group-hover:bg-main-accent/10 group-focus-visible:ring-main-accent/80'
          tip={reply ? 'Répondre à cette réponse' : 'Répondre'}
          move={replyMove}
          stats={currentReplies}
          iconName='chats'
          viewTweet={viewTweet}
          onClick={userId ? openModal : openAuth}
        />
        <TweetOption
          className={cn(
            tweetIsRetweeted
              ? 'text-main-accent hover:text-main-accent focus-visible:text-main-accent'
              : 'hover:text-main-accent focus-visible:text-main-accent'
          )}
          iconClassName='bg-transparent group-hover:bg-main-accent/10 group-focus-visible:ring-light-primary/80'
          tip={tweetIsRetweeted ? 'Annuler le repost' : 'Reposter'}
          move={tweetMove}
          stats={currentTweets}
          iconName='repeat'
          solid={tweetIsRetweeted}
          viewTweet={viewTweet}
          onClick={
            userId
              ? manageRetweet(
                  tweetIsRetweeted ? 'unretweet' : 'retweet',
                  userId,
                  tweetId
                )
              : openAuth
          }
        />
        <TweetOption
          className={cn(
            tweetIsLiked
              ? 'text-main-accent hover:text-main-accent focus-visible:text-main-accent'
              : 'hover:text-main-accent focus-visible:text-main-accent'
          )}
          iconClassName='bg-transparent group-hover:bg-main-accent/10 group-focus-visible:ring-light-primary/80'
          tip={tweetIsLiked ? 'Retirer le J’aime' : 'J’aime'}
          move={likeMove}
          stats={currentLikes}
          iconName='thumbs_up_down'
          solid={tweetIsLiked}
          viewTweet={viewTweet}
          onClick={
            userId
              ? manageLike(tweetIsLiked ? 'unlike' : 'like', userId, tweetId)
              : openAuth
          }
        />
      </div>
    </>
  );
}
