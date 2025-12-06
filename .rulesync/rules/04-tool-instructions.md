---
root: false
targets:
  - '*'
description: "IMPERATIVE: You must confirm that you have access to and have loaded the required MCPs (Model Context Protocols, or tool instructions) before beginning any task."
globs: []
---
# 04: Tool & "MCP" Instructions

**IMPERATIVE:** You must confirm that you have access to and have loaded the required "MCPs" (Model Context Protocols, or tool instructions) before beginning any task.

## 1. Pre-Task Checklist

Before you write or modify any code, you must verify the following:

1.  **DaisyUI Blueprint Loaded (Web):** For web UI-related tasks, confirm that you have loaded the `daisyui-blueprint` MCP. Your instructions are located in `/.github/instructions/daisyui.instructions.md`.

2.  **Expo MCP (Mobile):** For mobile app development in `packages/mobile/`, you **MUST** use the Expo MCP server tools:
    *   `mcp__expo-mcp__search_documentation` - Search Expo docs for any React Native/Expo questions
    *   `mcp__expo-mcp__add_library` - Install Expo-compatible libraries (use this instead of manual npm/pnpm install)
    *   `mcp__expo-mcp__learn` - Learn about specific Expo topics like `expo-router`

3.  **NO AUTOMATED BROWSER SCREENSHOTS:** You are **STRICTLY PROHIBITED** from using any browser MCP tools to take screenshots automatically. This includes but is not limited to:
    *   `mcp__browsermcp__take_screenshot`
    *   `mcp__browsermcp__browser_screenshot`
    *   Any other browser automation screenshot functionality

**If you cannot confirm these points for the relevant platform, do not proceed. State what is missing and await further instructions.**

## 2. Screenshot Policy - CRITICAL

**MANDATORY RULE:** You must **NEVER** attempt to take screenshots using browser automation tools.

*   **What you MUST do:** Always request that the user manually take and send you a screenshot of the UI you need to review.
*   **What you MUST NOT do:** Never use browser MCP screenshot tools, navigate to pages to capture screenshots, or attempt any automated screenshot capture.
*   **Reasoning:** Manual screenshots ensure the user controls what is shared and prevents potential errors or unexpected behavior from automated browser tools.

### How to Request Screenshots

When you need to see the UI, use this approach:

```
To help you with [specific task], I need to see the current state of the UI. 

Please take a screenshot of [specific page/component] and share it with me. 
I'll then be able to provide feedback and suggestions.
```

**This rule applies to EVERY conversation and EVERY UI-related task without exception.**

## 3. How to Use the Instructions

### Web Development (DaisyUI)

When asked to create or modify web UI, you should use the `daisyui-blueprint` tool to find the correct components and then implement them according to the guidelines in `03-styling.md`.

### Mobile Development (Expo)

When working on files in `packages/mobile/`:

1.  **Always search Expo docs first:** Before implementing any feature, use `mcp__expo-mcp__search_documentation` to find the correct approach for Expo/React Native.

2.  **Install libraries via Expo MCP:** Use `mcp__expo-mcp__add_library` instead of running `npm install` or `pnpm add` directly. This ensures proper Expo compatibility.
    ```
    mcp__expo-mcp__add_library with projectRoot: "packages/mobile" and libraryName: "expo-haptics"
    ```

3.  **Learn Expo patterns:** Use `mcp__expo-mcp__learn` for topics like `expo-router` to understand best practices.

4.  **Key Expo libraries already installed:**
    *   `expo-router` - File-based routing
    *   `react-native-reanimated` - Animations
    *   `expo-blur` - Blur effects
    *   `expo-haptics` - Haptic feedback
    *   `expo-linear-gradient` - Gradients

### Browser Validation

The user will provide screenshots for you to review. You should analyze these screenshots to ensure components appear correctly, are responsive, and match the requested design.

## 4. Development Server

The application's development server can be started from the `app/` directory.

*   **Command:** `npm run dev`
*   **URL:** The server typically runs on `http://localhost:3000`.

The user should have this server running when they provide screenshots of their work.

## 5. Updating Rules

Everytime MCP or rules are adjusted, they're adjusted in `.rulesync/rules/*`. Then the following command is run:

```bash
npx rulesync generate --targets copilot,cursor,claudecode --features "*"
```
