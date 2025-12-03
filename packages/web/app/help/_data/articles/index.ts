import { type Article, type ArticleMetadata, type KBCategory } from '../types';

// Import all articles
// Getting Started
import WelcomeArticle, { metadata as welcomeMetadata } from './getting-started/welcome';
import CreatingAccountArticle, { metadata as creatingAccountMetadata } from './getting-started/creating-account';
import FirstWishlistArticle, { metadata as firstWishlistMetadata } from './getting-started/first-wishlist';
import JoiningGroupArticle, { metadata as joiningGroupMetadata } from './getting-started/joining-group';
import FindingYourWayArticle, { metadata as findingYourWayMetadata } from './getting-started/finding-your-way';

// Dibs
import WhatAreDibsArticle, { metadata as whatAreDibsMetadata } from './dibs/what-are-dibs';
import HowToDibArticle, { metadata as howToDibMetadata } from './dibs/how-to-dib';
import GroupDibsArticle, { metadata as groupDibsMetadata } from './dibs/group-dibs';

// Wishlists
import CreatingWishlistArticle, { metadata as creatingWishlistMetadata } from './wishlists/creating-wishlist';
import AddingItemsArticle, { metadata as addingItemsMetadata } from './wishlists/adding-items';

// Groups
import CreatingGroupArticle, { metadata as creatingGroupMetadata } from './groups/creating-group';
import InvitingMembersArticle, { metadata as invitingMembersMetadata } from './groups/inviting-members';

// Events
import CreatingEventsArticle, { metadata as creatingEventsMetadata } from './events/creating-events';

// Account
import ManagingProfileArticle, { metadata as managingProfileMetadata } from './account/managing-profile';

// Sharing
import SharingWishlistsArticle, { metadata as sharingWishlistsMetadata } from './sharing/sharing-wishlists';

// Troubleshooting
import ContactSupportArticle, { metadata as contactSupportMetadata } from './troubleshooting/contact-support';
import CantSeeWishlistArticle, { metadata as cantSeeWishlistMetadata } from './troubleshooting/cant-see-wishlist';

// Export all articles
export const articles: Article[] = [
  // Getting Started
  { metadata: welcomeMetadata, Content: WelcomeArticle },
  { metadata: creatingAccountMetadata, Content: CreatingAccountArticle },
  { metadata: firstWishlistMetadata, Content: FirstWishlistArticle },
  { metadata: joiningGroupMetadata, Content: JoiningGroupArticle },
  { metadata: findingYourWayMetadata, Content: FindingYourWayArticle },
  // Dibs
  { metadata: whatAreDibsMetadata, Content: WhatAreDibsArticle },
  { metadata: howToDibMetadata, Content: HowToDibArticle },
  { metadata: groupDibsMetadata, Content: GroupDibsArticle },
  // Wishlists
  { metadata: creatingWishlistMetadata, Content: CreatingWishlistArticle },
  { metadata: addingItemsMetadata, Content: AddingItemsArticle },
  // Groups
  { metadata: creatingGroupMetadata, Content: CreatingGroupArticle },
  { metadata: invitingMembersMetadata, Content: InvitingMembersArticle },
  // Events
  { metadata: creatingEventsMetadata, Content: CreatingEventsArticle },
  // Account
  { metadata: managingProfileMetadata, Content: ManagingProfileArticle },
  // Sharing
  { metadata: sharingWishlistsMetadata, Content: SharingWishlistsArticle },
  // Troubleshooting
  { metadata: contactSupportMetadata, Content: ContactSupportArticle },
  { metadata: cantSeeWishlistMetadata, Content: CantSeeWishlistArticle },
];

// Helper functions
export const getArticleBySlug = (slug: string): Article | undefined => {
  return articles.find((article) => article.metadata.slug === slug);
};

export const getArticlesByCategory = (category: KBCategory): Article[] => {
  return articles.filter((article) => article.metadata.category === category);
};

export const getAllMetadata = (): ArticleMetadata[] => {
  return articles.map((article) => article.metadata);
};

export const getArticleCountByCategory = (category: KBCategory): number => {
  return articles.filter((article) => article.metadata.category === category).length;
};
