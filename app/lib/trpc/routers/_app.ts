import { router } from '../init';
import { userRouter } from './user';
import { groupRouter } from './group';
import { eventRouter } from './event';
import { wishlistRouter } from './wishlist';
import { wishlistLinkRouter } from './wishlistLink';
import { wishlistCollaboratorRouter } from './wishlistCollaborator';
import { itemRouter } from './item';
import { dibRouter } from './dib';
import { giftIdeaRouter } from './giftIdea';
import { commentRouter } from './comment';
import { reactionRouter } from './reaction';
import { notificationRouter } from './notification';
import { onboardingRouter } from './onboarding';
import { spendRouter } from './spend';
import { pushRouter } from './push';
import { inviteRouter } from './invite';
import { pinRouter } from './pin';

export const appRouter = router({
  user: userRouter,
  group: groupRouter,
  event: eventRouter,
  wishlist: wishlistRouter,
  wishlistLink: wishlistLinkRouter,
  wishlistCollaborator: wishlistCollaboratorRouter,
  item: itemRouter,
  dib: dibRouter,
  giftIdea: giftIdeaRouter,
  comment: commentRouter,
  reaction: reactionRouter,
  notification: notificationRouter,
  onboarding: onboardingRouter,
  spend: spendRouter,
  push: pushRouter,
  invite: inviteRouter,
  pin: pinRouter,
});

export type AppRouter = typeof appRouter;
