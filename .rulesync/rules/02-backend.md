---
root: false
targets:
  - '*'
description: >-
  This document outlines the best practices for backend development, focusing on
  the API layer (tRPC) and the database layer (MikroORM).
globs: []
---
# 02: Backend Guidelines

This document outlines the best practices for backend development, focusing on the API layer (tRPC) and the database layer (MikroORM).

## 1. API Layer (tRPC)

All API endpoints are defined as tRPC procedures. The tRPC router is located in `packages/web/app/api/trpc/[trpc]/route.ts`, with individual routers organized by domain in `packages/web/lib/trpc/routers/`.

*   **Routers:** Create separate routers for each major domain (e.g., `user`, `group`, `wishlist`). These are combined in the main `appRouter` at `packages/web/lib/trpc/routers/_app.ts`.
*   **Procedures:**
    *   **Naming:** Name procedures clearly and consistently (e.g., `getById`, `listMembers`, `create`, `update`, `delete`).
    *   **Input Validation:** **Always** validate input using [Zod](https://zod.dev/). Define a Zod schema for the input of every procedure that accepts arguments. This ensures type safety and provides runtime validation.
    *   **Authentication:** Use tRPC middleware to protect procedures.
        *   `protectedProcedure`: For procedures that require an authenticated user. It ensures `ctx.session.user` is available.
        *   `publicProcedure`: For public procedures that do not require authentication.

### Example tRPC Procedure

```typescript
// In a router file, e.g., packages/web/lib/trpc/routers/group.ts

import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../trpc';

export const groupRouter = createTRPCRouter({
  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      // ctx.db is the MikroORM entity manager
      const group = await ctx.db.findOne(Group, { id: input.id });
      if (!group) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }
      return group;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      name: z.string().min(1),
      description: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.db.findOne(Group, { id: input.id });
      // ... authorization logic ...
      // ... update logic ...
      await ctx.db.flush();
      return group;
    }),
});
```

### AppRouter Type Export

The `AppRouter` type is exported from `packages/web/lib/trpc/routers/_app.ts` for use by both web and mobile clients:

```typescript
// In mobile app
import type { AppRouter } from '@dibgifts/web/lib/trpc/routers/_app';
```

## 2. Database Layer (MikroORM)

The project uses MikroORM to interact with the PostgreSQL database.

*   **Entities:** Database tables are defined as entity classes in the `packages/web/entities/` directory. Each entity has its own file (e.g., `packages/web/entities/user/user.entity.ts`).
    *   Use decorators (`@Entity`, `@Property`, `@ManyToOne`, etc.) to define the schema.
    *   Define relationships between entities clearly (`@OneToMany`, `@ManyToOne`, `@ManyToMany`).

*   **Database Access:**
    *   The MikroORM `EntityManager` instance is available in the tRPC context as `ctx.db`.
    *   Use the `EntityManager` to perform all database operations (`findOne`, `find`, `persistAndFlush`, `removeAndFlush`).
    *   Avoid writing raw SQL queries whenever possible.

*   **Migrations:**
    *   After making any changes to an entity's schema, you must generate a new migration.
    *   Use `pnpm migration:create` to generate a new migration file in `packages/web/migrations/`.
    *   Review the generated migration file to ensure it accurately reflects the schema changes.
    *   Use `pnpm migration:up` to apply migrations.

## 3. File Uploads & Storage

File uploads (avatars, banners) are handled by specific tRPC mutations.

*   The logic typically involves receiving a Base64 encoded image, processing it, saving it to the file system or cloud storage (S3), and storing the resulting URL in the database.
*   Follow the existing patterns in `packages/web/lib/trpc/routers/group.ts` for `uploadGroupAvatar` and other upload mutations.
