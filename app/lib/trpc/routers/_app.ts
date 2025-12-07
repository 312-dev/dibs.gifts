import { router } from '../init';
import { userRouter } from './user';
import { groupRouter } from './group';
import { eventRouter } from './event';
import { wishlistRouter } from './wishlist';
import { wishlistLinkRouter } from './wishlistLink';
import { wishlistCollaboratorRouter } from './wishlistCollaborator';
import { wishlistRecipientRouter } from './wishlistRecipient';
import { wishlistFollowerRouter } from './wishlistFollower';
import { itemRouter } from './item';
import { dibRouter } from './dib';
import { commentRouter } from './comment';
import { reactionRouter } from './reaction';
import { notificationRouter } from './notification';
import { onboardingRouter } from './onboarding';
import { spendRouter } from './spend';
import { pushRouter } from './push';
import { inviteRouter } from './invite';
import { pinRouter } from './pin';
import { adminRouter } from './admin';

export const appRouter = router({
  user: userRouter,
  group: groupRouter,
  event: eventRouter,
  wishlist: wishlistRouter,
  wishlistLink: wishlistLinkRouter,
  wishlistCollaborator: wishlistCollaboratorRouter,
  wishlistRecipient: wishlistRecipientRouter,
  wishlistFollower: wishlistFollowerRouter,
  item: itemRouter,
  dib: dibRouter,
  comment: commentRouter,
  reaction: reactionRouter,
  notification: notificationRouter,
  onboarding: onboardingRouter,
  spend: spendRouter,
  push: pushRouter,
  invite: inviteRouter,
  pin: pinRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
