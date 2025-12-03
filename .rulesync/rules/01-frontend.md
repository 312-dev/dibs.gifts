---
root: false
targets:
  - '*'
description: >-
  This document outlines the best practices and conventions for frontend
  development in this project.
globs: []
---
# 01: Frontend Guidelines

This document outlines the best practices and conventions for frontend development in this project.

## 1. Component Structure

The project uses a clear, hierarchical component structure located in `packages/web/shared/`.

*   **`packages/web/shared/ui/`**: This directory is for generic, reusable UI primitives. These components should be highly reusable and unopinionated about where they are used.
    *   **Examples:** `Button.tsx`, `Card.tsx`, `Input.tsx`, `Modal.tsx`.
    *   **Rule:** Components in `ui/` should not import from `shared/components/` or specific page components. They are the building blocks.

*   **`packages/web/shared/components/`**: This directory is for more complex, application-specific components that are composed of smaller UI primitives and often contain business logic.
    *   **Examples:** `AppLayout.tsx`, `InviteMembersDialog.tsx`, `EventCard.tsx`.
    *   **Rule:** These components can import from `shared/ui/` and other `shared/components/`.

*   **Page Components**: Components that represent an entire page or a significant, non-reusable section of a page are located directly within the `packages/web/app/(routes)` directory structure (e.g., `packages/web/app/groups/[id]/settings/page.tsx`).

**File Naming:** Use `PascalCase` for all component files (e.g., `MyComponent.tsx`).

## 2. State Management

*   **Local Component State:** Use React's built-in hooks (`useState`, `useReducer`) for managing state that is local to a single component.
*   **Server State:** Use **tRPC hooks** (`useQuery`, `useMutation`) for fetching and updating data from the server. This is the preferred method for managing server cache and data synchronization.
    *   When a mutation successfully updates data, use the `utils.invalidate()` method from `trpc.useUtils()` to refetch relevant queries and keep the UI consistent. See `packages/web/app/groups/[id]/settings/page.tsx` for examples.
*   **Cross-Component State:** For state that needs to be shared across components, prefer lifting state up to the nearest common ancestor. If that becomes cumbersome, use React Context. Avoid introducing complex third-party state management libraries unless absolutely necessary.

## 3. Data Fetching

All data fetching from the backend should be done through **tRPC**.

*   **Queries (`useQuery`):** For fetching data. The hook provides `data`, `isLoading`, `error`, and `refetch` properties that should be used to handle the UI state.
*   **Mutations (`useMutation`):** For creating, updating, or deleting data. The hook provides an `mutateAsync` function to trigger the mutation. Handle success and error states to provide user feedback, typically through notifications.

## 4. Hooks

Custom hooks are a great way to extract and reuse component logic.

*   **Location:** Custom hooks should be placed in `packages/web/shared/hooks/`.
*   **Naming:** All custom hooks must start with the `use` prefix (e.g., `useConfirmModal.tsx`).

## 5. Forms

*   For simple forms, controlled components using `useState` are sufficient.
*   For more complex forms, consider using a library like `react-hook-form`, but this is not yet a project standard.
*   Input validation should be handled on the client-side for immediate feedback and re-validated on the server-side within the tRPC mutation for security.

## 6. Shared Types (Monorepo)

For types that need to be shared between web and mobile apps, use the `@dibgifts/shared` package:

```typescript
import { GroupRole, ItemPriority, NotificationType } from '@dibgifts/shared';
```

The shared package contains platform-agnostic types and utilities that work in both React (web) and React Native (mobile) environments.
