# Project Overview

This document provides a high-level overview of Dibgifts Wishlist project, its architecture, and the technology stack.

## Before Performing Any Task, Review Guidelines

Utilize the RuleSync MCP server to list and find relevant rules for reference for next steps.

If the RuleSync MCP server is unavailable, reference the files in `.rulesync/rules/`:

- [README.md](.rulesync/rules/README.md) - Entry point and table of contents
- [01-frontend.md](.rulesync/rules/01-frontend.md) - Frontend development best practices
- [02-backend.md](.rulesync/rules/02-backend.md) - Backend/API/database guidelines
- [03-styling.md](.rulesync/rules/03-styling.md) - Styling and UI guidelines
- [04-tool-instructions.md](.rulesync/rules/04-tool-instructions.md) - Required MCP tools
- [05-process.md](.rulesync/rules/05-process.md) - Development process
- [06-documentation.md](.rulesync/rules/06-documentation.md) - Documentation standards
- [daisyui.instructions.md](.rulesync/rules/daisyui.instructions.md) - DaisyUI 5 reference

## 1. Project Goal

Dibgifts is a web application designed to help families and groups manage wishlists for events and holidays. It allows users to create groups, invite members, create wishlists, and "dib" items on others' wishlists.

## 2. Technology Stack

The project is a modern full-stack TypeScript application.

- **Framework:** [Next.js](https://nextjs.org/) (using the App Router)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **API:** [tRPC](https://trpc.io/) for end-to-end typesafe APIs
- **Database:** [PostgreSQL](https://www.postgresql.org/)
- **ORM:** [MikroORM](https://mikro-orm.io/) for database access and migrations
- **Authentication:** [NextAuth.js](https://next-auth.js.org/)
- **UI Components:** [DaisyUI](https://daisyui.com/) on top of [Tailwind CSS](https://tailwindcss.com/)
- **UI Library:** Primarily custom components built with Tailwind CSS and DaisyUI, with occasional ShadCN UI primitives.
- **State Management:** React Hooks (`useState`, `useEffect`, `useCallback`) and tRPC's query and mutation hooks.

## 3. Architecture

The application is structured as a **pnpm monorepo** with Turborepo for build orchestration.

### Monorepo Structure:

```
wishlist/
├── packages/
│   ├── shared/     # @dibgifts/shared - Shared types, validation, utilities
│   ├── web/        # @dibgifts/web - Next.js web application
│   └── mobile/     # @dibgifts/mobile - Expo React Native app
├── docs/           # Project documentation
├── .rulesync/      # LLM collaboration guidelines
├── pnpm-workspace.yaml
├── turbo.json
└── package.json    # Root workspace config
```

### Key Directories:

**packages/web/** - The Next.js web application:
- `packages/web/app/`: Next.js App Router pages and API routes
- `packages/web/entities/`: MikroORM entity definitions (database schema)
- `packages/web/lib/`: Core application logic (tRPC, auth, utilities)
- `packages/web/shared/`: Reusable components, hooks, and UI elements
  - `packages/web/shared/components/`: Application-specific components
  - `packages/web/shared/ui/`: Generic UI elements (Button, Card, etc.)
- `packages/web/migrations/`: Database migration files

**packages/shared/** - Shared code between web and mobile:
- `packages/shared/src/types/`: Shared TypeScript enums and types
- `packages/shared/src/utils/`: Platform-agnostic utility functions

**packages/mobile/** - Expo React Native mobile app:
- `packages/mobile/app/`: Expo Router file-based routing
- `packages/mobile/components/`: Native UI components
- `packages/mobile/services/`: Mobile-specific services (auth, push)

### Package Scripts:

```bash
# Development
pnpm dev           # Run web dev server
pnpm dev:mobile    # Run Expo dev server

# Build
pnpm build         # Build all packages
pnpm build:web     # Build web only
pnpm build:shared  # Build shared only

# Mobile
pnpm ios           # Run iOS simulator
pnpm android       # Run Android emulator

# Database
pnpm migration:up  # Run migrations
pnpm db:reset      # Reset database
```
