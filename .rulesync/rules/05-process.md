---
targets:
  - '*'
root: false
description: "This document outlines the required process for making changes to the project. Adhering to this process is mandatory for all contributions."
---
# 05: Contribution Process

This document outlines the required process for making changes to the project. Adhering to this process is mandatory for all contributions.

## 1. Task Management (`BACKLOG.md`)

This project uses a simple file-based backlog to track tasks.

*   **Location:** The backlog is located at the project root: `/BACKLOG.md`.
*   **Process:**
    1.  Before starting a new task, ensure it is listed in `BACKLOG.md`.
    2.  When you begin working on a task, you may mark it as "in-progress" if you wish, but it is not required.
    3.  **Upon completion of a task, you must remove the corresponding line item from the `BACKLOG.md` file.**

## 2. Commits

Make small, atomic commits as you complete distinct pieces of work. Do not bundle many unrelated changes into a single large commit.

*   **Commit Messages:** Write clear and concise commit messages that describe the change.

## 3. Documentation Updates

Maintaining up-to-date documentation is as important as writing code.

*   **Process:** After you have successfully completed a task (e.g., added a new feature, changed a library, or modified a core convention), you **must** ask the following question:

    > "Now that this task is complete, should I update the project's standards and guidelines documentation in `/.github/instructions/` to reflect these changes?"

*   **Action:** Await a "yes" or "no" response. If the answer is "yes," proceed to update the relevant markdown files in the `/.github/instructions/` directory. Propose the changes for approval before applying them.

## 4. Best Practice Violations

If you encounter code that violates the best practices outlined in these documents, refer to the root-level `/VIOLATIONS.md` file for instructions on how to log it.
