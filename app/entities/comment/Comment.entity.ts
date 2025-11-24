import { Entity, PrimaryKey, Property, ManyToOne, OneToMany, Collection } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';

@Entity({ tableName: 'comment' })
export class Comment {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Item)
  item!: Item;

  @ManyToOne(() => User)
  user!: User;

  @ManyToOne(() => Group)
  group!: Group;

  @Property({ type: 'text' })
  content!: string;

  // Whether this comment is visible to the wishlist owner
  // Comments from the owner are always visible to everyone
  // Replies to owner comments are automatically visible to owner
  @Property({ type: 'boolean', default: false })
  visibleToOwner: boolean = false;

  // Parent comment for replies (null = top-level comment)
  // Note: Replies are always flattened to one level deep - this always points to a top-level comment
  @ManyToOne(() => Comment, { nullable: true })
  parentComment?: Comment;

  // The user this reply is directed at (for @mentions in nested replies)
  // When replying to a reply, we flatten the structure but track who the user was replying to
  @ManyToOne(() => User, { nullable: true })
  replyToUser?: User;

  // Replies to this comment
  @OneToMany(() => Comment, (comment) => comment.parentComment)
  replies = new Collection<Comment>(this);

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  constructor(item: Item, user: User, group: Group, content: string, visibleToOwner: boolean = false, parentComment?: Comment, replyToUser?: User) {
    this.item = item;
    this.user = user;
    this.group = group;
    this.content = content;
    this.visibleToOwner = visibleToOwner;
    this.parentComment = parentComment;
    this.replyToUser = replyToUser;
  }
}
