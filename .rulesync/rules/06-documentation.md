---
targets:
  - '*'
root: false
description: "This document provides the standards for creating and maintaining documentation within the project."
---
# 06: Documentation Guidelines

This document provides the standards for creating and maintaining documentation within the project.

## 1. General Principles

*   **Clarity and Conciseness:** Documentation should be easy to understand and to the point.
*   **Audience:** Write for the intended audience. For `/.github/instructions/`, the audience is an AI assistant. For other documents in `/docs/` or `ideas/`, the audience may be human developers.
*   **Markdown:** All documentation should be written in Markdown.

## 2. Document Length (for non-LLM documents)

To ensure that documentation is readable and maintainable, please adhere to the following length guidelines for any new documents you create. This rule does not apply to the LLM instruction files in `/.github/instructions/`, which are optimized for a different purpose.

*   **Target Length:** Aim for documents to be between **300 and 800 words**.
*   **Maximum Length:** A single document should not exceed **1,500 words**.
*   **Action for Long Documents:** If a topic requires more than 1,500 words, it must be broken down into multiple, smaller, linked documents. For example, instead of one long "Features" document, create `features/feature-a.md`, `features/feature-b.md`, and a `features/README.md` that links to them.

This practice keeps information focused and easy to digest for human readers.

## 3. Location of Documents

*   **`/.github/instructions/`**: For AI-specific guidelines.
*   **`/docs/`**: For technical documentation, architectural diagrams, and style guides.
*   **`/ideas/`**: For planning, feature specifications, and brainstorming.
*   **`README.md`**: Every major directory should have a `README.md` if its purpose is not immediately obvious.
