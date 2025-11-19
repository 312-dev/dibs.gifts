---
targets:
  - '*'
root: false
description: "**IMPERATIVE:** You must confirm that you have access to and have loaded the required \"MCPs\" (Model Context Protocols, or tool instructions) before beginning any task."
---
# 04: Tool & "MCP" Instructions

**IMPERATIVE:** You must confirm that you have access to and have loaded the required "MCPs" (Model Context Protocols, or tool instructions) before beginning any task.

## 1. Pre-Task Checklist

Before you write or modify any code, you must verify the following:

1.  **DaisyUI Blueprint Loaded:** Confirm that you have loaded the `daisyui-blueprint` MCP. This is essential for all UI-related tasks. Your instructions are located in `/.github/instructions/assets/daisyui.instructions.md`.

2.  **Browser MCP Server Validation:** For any task involving UI changes, you must have a way to validate your work in a browser context. The original instructions mention a `browsermcp` server. You must confirm you have a method to visually verify your component and page layout work.

**If you cannot confirm both of these points, do not proceed. State what is missing and await further instructions.**

## 2. How to Use the Instructions

*   **DaisyUI:** When asked to create or modify UI, you should use the `daisyui-blueprint` tool to find the correct components and then implement them according to the guidelines in `03-styling.md`.

*   **Browser Validation:** After creating or modifying a component, you should use your browser validation tool to render the component and ensure it appears correctly, is responsive, and matches the requested design.

## 3. Development Server

The application's development server can be started from the `app/` directory.

*   **Command:** `npm run dev`
*   **URL:** The server typically runs on `http://localhost:3000`.

You may need to ensure this server is running to validate your changes, especially for page-level work.

## 4. Updating Rules

Everytime MCP or rules are adjusted, they're adjusted in `.rulesync/rules/*`. Then the following command is run:

```bash
npx rulesync generate --targets copilot,cursor,claudecode --features "*"
```
