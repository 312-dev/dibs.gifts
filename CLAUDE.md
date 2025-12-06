Please also reference the following documents as needed:

@.claude/memories/01-frontend.md description: "This document outlines the best practices and conventions for frontend development in this project." globs: ""
@.claude/memories/02-backend.md description: "This document outlines the best practices for backend development, focusing on the API layer (tRPC) and the database layer (MikroORM)." globs: ""
@.claude/memories/03-styling.md description: "This document provides guidelines for styling components and pages in Dibgifts Wishlist project." globs: ""
@.claude/memories/04-tool-instructions.md description: "IMPERATIVE: You must confirm that you have access to and have loaded the required MCPs (Model Context Protocols, or tool instructions) before beginning any task." globs: ""
@.claude/memories/05-process.md description: "This document outlines the required process for making changes to the project. Adhering to this process is mandatory for all contributions." globs: ""
@.claude/memories/06-documentation.md description: "This document provides the standards for creating and maintaining documentation within the project." globs: ""
@.claude/memories/README.md description: "" globs: ""
@.claude/memories/daisyui.instructions.md description: "daisyUI 5" globs: ""
# 00: Project Overview

This document provides a high-level overview of Dibgifts Wishlist project, its architecture, and the technology stack.


## Before Performing Any Task, Review Guidelines By The Following Means...

Utilize the RuleSync MCP server to list and find relevant rules for reference for next steps.

If the RuleSync MCP server is unavailable, reference all files listed in the `README.md` file found in your models' rules folder.


## 1. Project Goal

Dibgifts is a web and mobile application designed to help families and groups manage wishlists for events and holidays. It allows users to create groups, invite members, create wishlists, and "dib" items on others' wishlists.

## 2. Technology Stack

The project is a modern full-stack TypeScript monorepo.

### Web Application
*   **Framework:** [Next.js](https://nextjs.org/) (using the App Router)
*   **Language:** [TypeScript](https://www.typescriptlang.org/)
*   **API:** [tRPC](https://trpc.io/) for end-to-end typesafe APIs
*   **Database:** [PostgreSQL](https://www.postgresql.org/)
*   **ORM:** [MikroORM](https://mikro-orm.io/) for database access and migrations
*   **Authentication:** [NextAuth.js](https://next-auth.js.org/)
*   **UI Components:** [DaisyUI](https://daisyui.com/) on top of [Tailwind CSS](https://tailwindcss.com/)
*   **State Management:** React Hooks and tRPC's query/mutation hooks

### Mobile Application
*   **Framework:** [Expo](https://expo.dev/) (React Native)
*   **Navigation:** Expo Router (file-based routing)
*   **API:** Same tRPC backend as web
*   **Auth Storage:** expo-secure-store

### Monorepo Tools
*   **Package Manager:** pnpm with workspaces
*   **Build Orchestration:** Turborepo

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
*   `packages/web/app/`: Next.js App Router pages and API routes
*   `packages/web/entities/`: MikroORM entity definitions (database schema)
*   `packages/web/lib/`: Core application logic (tRPC, auth, utilities)
*   `packages/web/shared/`: Reusable components, hooks, and UI elements
*   `packages/web/migrations/`: Database migration files

**packages/shared/** - Shared code between web and mobile:
*   `packages/shared/src/types/`: Shared TypeScript enums and types
*   `packages/shared/src/utils/`: Platform-agnostic utility functions

**packages/mobile/** - Expo React Native mobile app:
*   `packages/mobile/app/`: Expo Router file-based routing
*   `packages/mobile/components/`: Native UI components
*   `packages/mobile/services/`: Mobile-specific services (auth, push)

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

## 4. MCP Tools by Platform

### Web Development
*   Use **DaisyUI Blueprint MCP** (`mcp__daisyui-blueprint__*`) for UI components

### Mobile Development (packages/mobile/)
*   **ALWAYS** use the **Expo MCP** tools when working on the mobile app:
    *   `mcp__expo-mcp__search_documentation` - Search Expo docs before implementing features
    *   `mcp__expo-mcp__add_library` - Install libraries with Expo compatibility (use instead of pnpm add)
    *   `mcp__expo-mcp__learn` - Learn Expo-specific patterns (e.g., `expo-router`)
